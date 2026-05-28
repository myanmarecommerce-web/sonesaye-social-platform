import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import crypto from 'crypto';
import { storagePut } from '../storage';

const execPromise = promisify(exec);

// ============================================================================
// TYPES
// ============================================================================

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  fps: number;
  bitrate: number;
  videoCodec: string;
  audioCodec: string;
  fileSize: number;
}

export interface TranscodingProfile {
  quality: string;
  bitrate: number;
  resolution: string;
  width: number;
  height: number;
  fps: number;
}

export interface TranscodingResult {
  quality: string;
  playlistUrl: string;
  fileSize: number;
  duration: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const TRANSCODING_PROFILES: TranscodingProfile[] = [
  {
    quality: '360p',
    bitrate: 500,
    resolution: '640x360',
    width: 640,
    height: 360,
    fps: 24,
  },
  {
    quality: '480p',
    bitrate: 1000,
    resolution: '854x480',
    width: 854,
    height: 480,
    fps: 24,
  },
  {
    quality: '720p',
    bitrate: 2500,
    resolution: '1280x720',
    width: 1280,
    height: 720,
    fps: 30,
  },
  {
    quality: '1080p',
    bitrate: 5000,
    resolution: '1920x1080',
    width: 1920,
    height: 1080,
    fps: 30,
  },
];

const TEMP_DIR = process.env.TEMP_DIR || '/tmp/video-processing';
const OUTPUT_DIR = process.env.OUTPUT_DIR || '/tmp/video-output';

// ============================================================================
// INITIALIZATION
// ============================================================================

async function ensureDirectories() {
  try {
    await fs.mkdir(TEMP_DIR, { recursive: true });
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
  } catch (error) {
    console.error('Error creating directories:', error);
  }
}

ensureDirectories();

// ============================================================================
// VIDEO METADATA EXTRACTION
// ============================================================================

/**
 * Extract video metadata using FFprobe
 */
export async function extractVideoMetadata(filePath: string): Promise<VideoMetadata> {
  try {
    const command = `ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,duration,bit_rate,codec_name -select_streams a:0 -show_entries stream=codec_name -of json "${filePath}"`;

    const { stdout } = await execPromise(command);
    const data = JSON.parse(stdout);

    if (!data.streams || data.streams.length === 0) {
      throw new Error('No video streams found');
    }

    const videoStream = data.streams.find((s: any) => s.codec_type === 'video') || data.streams[0];
    const audioStream = data.streams.find((s: any) => s.codec_type === 'audio');

    // Parse frame rate
    let fps = 24;
    if (videoStream.r_frame_rate) {
      const [num, den] = videoStream.r_frame_rate.split('/');
      fps = parseInt(num) / parseInt(den);
    }

    // Get file size
    const stats = await fs.stat(filePath);

    return {
      duration: parseFloat(videoStream.duration) || 0,
      width: videoStream.width || 1920,
      height: videoStream.height || 1080,
      fps: Math.round(fps),
      bitrate: parseInt(videoStream.bit_rate) || 0,
      videoCodec: videoStream.codec_name || 'h264',
      audioCodec: audioStream?.codec_name || 'aac',
      fileSize: stats.size,
    };
  } catch (error) {
    console.error('Error extracting video metadata:', error);
    throw new Error('Failed to extract video metadata');
  }
}

// ============================================================================
// VIDEO TRANSCODING
// ============================================================================

/**
 * Transcode video to multiple HLS variants
 */
export async function transcodeVideoToHLS(
  inputPath: string,
  reelId: string,
  onProgress?: (progress: number) => void,
): Promise<TranscodingResult[]> {
  try {
    const results: TranscodingResult[] = [];
    const outputDir = path.join(OUTPUT_DIR, reelId);

    // Create output directory
    await fs.mkdir(outputDir, { recursive: true });

    // Transcode to each profile
    for (const profile of TRANSCODING_PROFILES) {
      console.log(`Transcoding to ${profile.quality}...`);

      const variantDir = path.join(outputDir, profile.quality);
      await fs.mkdir(variantDir, { recursive: true });

      // FFmpeg HLS transcoding command
      const command = `
        ffmpeg -i "${inputPath}" \
          -vf "scale=${profile.width}:${profile.height}" \
          -c:v libx264 \
          -preset fast \
          -b:v ${profile.bitrate}k \
          -c:a aac \
          -b:a 128k \
          -f hls \
          -hls_time 10 \
          -hls_list_size 0 \
          -hls_segment_filename "${variantDir}/segment_%03d.ts" \
          "${variantDir}/playlist.m3u8"
      `;

      try {
        await execPromise(command);

        // Get file size
        const playlistPath = path.join(variantDir, 'playlist.m3u8');
        const stats = await fs.stat(playlistPath);

        // Upload to storage
        const playlistContent = await fs.readFile(playlistPath, 'utf-8');
        const { url: playlistUrl } = await storagePut(
          `reels/${reelId}/${profile.quality}/playlist.m3u8`,
          playlistContent,
          'application/x-mpegURL',
        );

        // Upload segments
        const segmentFiles = await fs.readdir(variantDir);
        for (const file of segmentFiles) {
          if (file.endsWith('.ts')) {
            const segmentPath = path.join(variantDir, file);
            const segmentContent = await fs.readFile(segmentPath);
            await storagePut(
              `reels/${reelId}/${profile.quality}/${file}`,
              segmentContent,
              'video/mp2t',
            );
          }
        }

        results.push({
          quality: profile.quality,
          playlistUrl,
          fileSize: stats.size,
          duration: 0, // Will be updated from metadata
        });

        if (onProgress) {
          onProgress(Math.round((results.length / TRANSCODING_PROFILES.length) * 100));
        }
      } catch (error) {
        console.error(`Error transcoding to ${profile.quality}:`, error);
        throw error;
      }
    }

    // Create master playlist
    const masterPlaylist = generateMasterPlaylist(results, reelId);
    const { url: masterUrl } = await storagePut(
      `reels/${reelId}/master.m3u8`,
      masterPlaylist,
      'application/x-mpegURL',
    );

    console.log(`✅ Video transcoding completed for ${reelId}`);
    return results;
  } catch (error) {
    console.error('Error transcoding video:', error);
    throw new Error('Video transcoding failed');
  }
}

/**
 * Generate HLS master playlist
 */
function generateMasterPlaylist(results: TranscodingResult[], reelId: string): string {
  let playlist = '#EXTM3U\n';
  playlist += '#EXT-X-VERSION:3\n';
  playlist += '#EXT-X-INDEPENDENT-SEGMENTS\n\n';

  for (const result of results) {
    const profile = TRANSCODING_PROFILES.find((p) => p.quality === result.quality);
    if (!profile) continue;

    playlist += `#EXT-X-STREAM-INF:BANDWIDTH=${profile.bitrate * 1000},RESOLUTION=${profile.resolution}\n`;
    playlist += `${result.quality}/playlist.m3u8\n\n`;
  }

  return playlist;
}

// ============================================================================
// VIDEO COMPRESSION
// ============================================================================

/**
 * Compress video to reduce file size
 */
export async function compressVideo(
  inputPath: string,
  outputPath: string,
  quality: 'low' | 'medium' | 'high' = 'medium',
  onProgress?: (progress: number) => void,
): Promise<{ fileSize: number; duration: number }> {
  try {
    const crf = quality === 'low' ? 28 : quality === 'medium' ? 23 : 18;

    const command = `
      ffmpeg -i "${inputPath}" \
        -c:v libx264 \
        -crf ${crf} \
        -preset medium \
        -c:a aac \
        -b:a 128k \
        -movflags +faststart \
        "${outputPath}"
    `;

    await execPromise(command);

    const stats = await fs.stat(outputPath);
    const metadata = await extractVideoMetadata(outputPath);

    if (onProgress) {
      onProgress(100);
    }

    return {
      fileSize: stats.size,
      duration: metadata.duration,
    };
  } catch (error) {
    console.error('Error compressing video:', error);
    throw new Error('Video compression failed');
  }
}

// ============================================================================
// THUMBNAIL GENERATION
// ============================================================================

/**
 * Generate thumbnail from video
 */
export async function generateThumbnail(
  inputPath: string,
  timestamp: number = 0,
  width: number = 320,
  height: number = 180,
): Promise<Buffer> {
  try {
    const tempFile = path.join(TEMP_DIR, `thumb_${crypto.randomUUID()}.jpg`);

    const command = `
      ffmpeg -i "${inputPath}" \
        -ss ${timestamp} \
        -vf "scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2" \
        -vframes 1 \
        -q:v 5 \
        "${tempFile}"
    `;

    await execPromise(command);

    const buffer = await fs.readFile(tempFile);

    // Clean up temp file
    await fs.unlink(tempFile).catch(() => {});

    return buffer;
  } catch (error) {
    console.error('Error generating thumbnail:', error);
    throw new Error('Thumbnail generation failed');
  }
}

/**
 * Generate multiple thumbnails (for preview)
 */
export async function generateThumbnailStrip(
  inputPath: string,
  count: number = 5,
  width: number = 160,
  height: number = 90,
): Promise<Buffer[]> {
  try {
    const metadata = await extractVideoMetadata(inputPath);
    const interval = metadata.duration / (count + 1);

    const thumbnails: Buffer[] = [];

    for (let i = 1; i <= count; i++) {
      const timestamp = interval * i;
      const thumb = await generateThumbnail(inputPath, timestamp, width, height);
      thumbnails.push(thumb);
    }

    return thumbnails;
  } catch (error) {
    console.error('Error generating thumbnail strip:', error);
    throw new Error('Thumbnail strip generation failed');
  }
}

// ============================================================================
// VIDEO VALIDATION
// ============================================================================

/**
 * Validate video file
 */
export async function validateVideoFile(filePath: string): Promise<{
  isValid: boolean;
  error?: string;
  metadata?: VideoMetadata;
}> {
  try {
    // Check file exists
    await fs.access(filePath);

    // Check file size (max 5GB)
    const stats = await fs.stat(filePath);
    if (stats.size > 5 * 1024 * 1024 * 1024) {
      return {
        isValid: false,
        error: 'File size exceeds 5GB limit',
      };
    }

    // Extract metadata
    const metadata = await extractVideoMetadata(filePath);

    // Check duration (max 10 minutes)
    if (metadata.duration > 600) {
      return {
        isValid: false,
        error: 'Video duration exceeds 10 minutes',
      };
    }

    // Check resolution
    if (metadata.width < 320 || metadata.height < 240) {
      return {
        isValid: false,
        error: 'Video resolution too low (minimum 320x240)',
      };
    }

    return {
      isValid: true,
      metadata,
    };
  } catch (error) {
    return {
      isValid: false,
      error: `Video validation failed: ${error}`,
    };
  }
}

// ============================================================================
// CLEANUP
// ============================================================================

/**
 * Clean up temporary files
 */
export async function cleanupTempFiles(reelId: string) {
  try {
    const reelDir = path.join(OUTPUT_DIR, reelId);
    await fs.rm(reelDir, { recursive: true, force: true });
    console.log(`✅ Cleaned up temp files for ${reelId}`);
  } catch (error) {
    console.error('Error cleaning up temp files:', error);
  }
}

/**
 * Get video duration
 */
export async function getVideoDuration(filePath: string): Promise<number> {
  try {
    const metadata = await extractVideoMetadata(filePath);
    return metadata.duration;
  } catch (error) {
    console.error('Error getting video duration:', error);
    return 0;
  }
}

/**
 * Resize video to specific dimensions
 */
export async function resizeVideo(
  inputPath: string,
  outputPath: string,
  width: number,
  height: number,
): Promise<void> {
  try {
    const command = `
      ffmpeg -i "${inputPath}" \
        -vf "scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2" \
        -c:v libx264 \
        -c:a aac \
        "${outputPath}"
    `;

    await execPromise(command);
    console.log(`✅ Video resized to ${width}x${height}`);
  } catch (error) {
    console.error('Error resizing video:', error);
    throw new Error('Video resizing failed');
  }
}

/**
 * Extract audio from video
 */
export async function extractAudio(inputPath: string, outputPath: string): Promise<void> {
  try {
    const command = `
      ffmpeg -i "${inputPath}" \
        -q:a 0 \
        -map a \
        "${outputPath}"
    `;

    await execPromise(command);
    console.log(`✅ Audio extracted from video`);
  } catch (error) {
    console.error('Error extracting audio:', error);
    throw new Error('Audio extraction failed');
  }
}

/**
 * Add watermark to video
 */
export async function addWatermark(
  inputPath: string,
  watermarkPath: string,
  outputPath: string,
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' = 'bottom-right',
): Promise<void> {
  try {
    const positions: Record<string, string> = {
      'top-left': '10:10',
      'top-right': 'main_w-overlay_w-10:10',
      'bottom-left': '10:main_h-overlay_h-10',
      'bottom-right': 'main_w-overlay_w-10:main_h-overlay_h-10',
    };

    const command = `
      ffmpeg -i "${inputPath}" \
        -i "${watermarkPath}" \
        -filter_complex "overlay=${positions[position]}" \
        "${outputPath}"
    `;

    await execPromise(command);
    console.log(`✅ Watermark added to video`);
  } catch (error) {
    console.error('Error adding watermark:', error);
    throw new Error('Watermark addition failed');
  }
}
