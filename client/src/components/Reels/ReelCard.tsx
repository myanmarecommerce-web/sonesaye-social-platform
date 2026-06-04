import { useRef, useState, useEffect, useCallback } from 'react';
import { Heart, MessageCircle, Share2, Bookmark, Volume2, VolumeX } from 'lucide-react';
import { trpc } from '../../lib/trpc';
import { toast } from 'sonner';
import { useVerifiedBadge } from '../../hooks/useVerifiedBadge';
import { VerifiedBadge } from '../VerifiedBadge';

interface ReelCardProps {
  reel: any;
  isActive: boolean;
}

const ReelCard: React.FC<ReelCardProps> = ({ reel, isActive }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(reel.likeCount || 0);
  const [lastTapTime, setLastTapTime] = useState(0);
  const [showLikeAnimation, setShowLikeAnimation] = useState(false);
  
  const { shouldShowBadge } = useVerifiedBadge({
    userId: reel.userId || '',
    accountType: 'user',
    enabled: !!reel.userId,
  });

  const likeReelMutation = trpc.reels.likeReel.useMutation();
  const saveReelMutation = trpc.reels.saveReel.useMutation();
  const shareReelMutation = trpc.reels.shareReel.useMutation();
  const trackViewMutation = trpc.reels.trackView.useMutation();

  // Auto-play when active
  useEffect(() => {
    if (isActive && videoRef.current) {
      videoRef.current.play().catch(() => {
        console.log('Autoplay prevented');
      });
      setIsPlaying(true);
    } else if (!isActive && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, [isActive]);

  // Track view
  useEffect(() => {
    if (isActive && videoRef.current) {
      const timer = setTimeout(() => {
        trackViewMutation.mutate({
          reelId: reel.id,
          watchDuration: videoRef.current?.currentTime || 0,
          completionRate: 0,
          deviceType: 'mobile',
        });
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [isActive, reel.id, trackViewMutation]);

  // Handle double tap like
  const handleDoubleTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTapTime < 300) {
      // Double tap detected
      if (!isLiked) {
        handleLike();
        setShowLikeAnimation(true);
        setTimeout(() => setShowLikeAnimation(false), 600);
      }
    }
    setLastTapTime(now);
  }, [lastTapTime, isLiked]);

  // Handle like
  const handleLike = useCallback(() => {
    likeReelMutation.mutate(
      { reelId: reel.id },
      {
        onSuccess: (data) => {
          setIsLiked(data.liked);
          setLikeCount((prev: number) => (data.liked ? prev + 1 : prev - 1));
          if (data.liked) {
            toast.success('Liked!');
          }
        },
        onError: () => {
          toast.error('Failed to like reel');
        },
      },
    );
  }, [reel.id, likeReelMutation]);

  // Handle save
  const handleSave = useCallback(() => {
    saveReelMutation.mutate(
      { reelId: reel.id },
      {
        onSuccess: (data) => {
          setIsSaved(data.saved);
          toast.success(data.saved ? 'Saved!' : 'Removed from saves');
        },
        onError: () => {
          toast.error('Failed to save reel');
        },
      },
    );
  }, [reel.id, saveReelMutation]);

  // Handle share
  const handleShare = useCallback(() => {
    shareReelMutation.mutate(
      {
        reelId: reel.id,
        shareType: 'external',
        externalUrl: window.location.href,
      },
      {
        onSuccess: () => {
          toast.success('Shared!');
        },
        onError: () => {
          toast.error('Failed to share reel');
        },
      },
    );
  }, [reel.id, shareReelMutation]);

  // Handle mute toggle
  const handleMuteToggle = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  }, [isMuted]);

  return (
    <div className="relative w-full h-full bg-black group">
      {/* Video Player */}
      <video
        ref={videoRef}
        src={reel.videoUrl}
        className="w-full h-full object-cover"
        onClick={handleDoubleTap}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        loop
        playsInline
      />

      {/* Like Animation */}
      {showLikeAnimation && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Heart
            className="w-24 h-24 text-red-500 animate-ping"
            fill="currentColor"
          />
        </div>
      )}

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/40" />

      {/* Right Side Controls */}
      <div className="absolute right-4 bottom-20 z-10 flex flex-col gap-4">
        {/* Like Button */}
        <button
          onClick={handleLike}
          className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform"
        >
          <Heart
            className="w-8 h-8"
            fill={isLiked ? 'currentColor' : 'none'}
            color={isLiked ? '#ef4444' : 'currentColor'}
          />
          <span className="text-xs font-semibold">{likeCount}</span>
        </button>

        {/* Comment Button */}
        <button className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform">
          <MessageCircle className="w-8 h-8" />
          <span className="text-xs font-semibold">{reel.commentCount || 0}</span>
        </button>

        {/* Share Button */}
        <button
          onClick={handleShare}
          className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform"
        >
          <Share2 className="w-8 h-8" />
          <span className="text-xs font-semibold">{reel.shareCount || 0}</span>
        </button>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform"
        >
          <Bookmark
            className="w-8 h-8"
            fill={isSaved ? 'currentColor' : 'none'}
          />
          <span className="text-xs font-semibold">{reel.saveCount || 0}</span>
        </button>

        {/* Mute Button */}
        <button
          onClick={handleMuteToggle}
          className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform"
        >
          {isMuted ? (
            <VolumeX className="w-8 h-8" />
          ) : (
            <Volume2 className="w-8 h-8" />
          )}
        </button>
      </div>

      {/* Bottom Info */}
      <div className="absolute bottom-0 left-0 right-0 p-4 z-10">
        {/* User Info */}
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 bg-white/30 rounded-full" />
          <div className="flex-1">
            <div className="flex items-center gap-1">
              <p className="text-white font-semibold text-sm">@username</p>
              {shouldShowBadge && <VerifiedBadge size="sm" />}
            </div>
            <p className="text-white/70 text-xs">{reel.title}</p>
          </div>
          <button className="px-4 py-1 bg-red-500 text-white rounded-full text-sm font-semibold hover:bg-red-600 transition-colors">
            Follow
          </button>
        </div>

        {/* Description */}
        {reel.description && (
          <p className="text-white text-sm mb-2 line-clamp-2">{reel.description}</p>
        )}

        {/* Hashtags */}
        {reel.hashtags && reel.hashtags.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {reel.hashtags.slice(0, 3).map((tag: string, idx: number) => (
              <span key={idx} className="text-blue-300 text-xs">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Play/Pause Overlay */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <div className="w-16 h-16 bg-white/30 rounded-full flex items-center justify-center">
            <div className="w-0 h-0 border-l-8 border-l-white border-t-5 border-t-transparent border-b-5 border-b-transparent ml-1" />
          </div>
        </div>
      )}
    </div>
  );
};

export default ReelCard;
