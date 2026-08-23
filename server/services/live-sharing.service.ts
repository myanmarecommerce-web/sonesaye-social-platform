/**
 * Live Sharing Service
 * Universal sharing system for live sessions
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Sharing creation result
 */
export interface SharingCreationResult {
  sharingId: string;
  sessionId: string;
  userId: string;
  shareType: string;
  shareUrl: string;
  createdAt: number;
}

/**
 * Live Sharing Service
 */
export class LiveSharingService {
  /**
   * Generate share URL
   */
  static generateShareUrl(sessionId: string, shareType: string): string {
    const baseUrl = process.env.VITE_APP_URL || 'https://sonesaye.com';
    return `${baseUrl}/live/${sessionId}?share=${shareType}`;
  }

  /**
   * Generate QR code
   */
  static generateQRCode(sessionId: string): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(this.generateShareUrl(sessionId, 'qr'))}`;
  }

  /**
   * Generate deep link
   */
  static generateDeepLink(sessionId: string, platform: string): string {
    const baseUrl = 'sonesaye://live';
    return `${baseUrl}/${sessionId}?platform=${platform}`;
  }

  /**
   * Share with friend
   */
  static async shareWithFriend(
    sessionId: string,
    userId: string,
    friendId: string
  ): Promise<SharingCreationResult> {
    try {
      const sharingId = uuidv4();
      const now = Date.now();
      const shareUrl = this.generateShareUrl(sessionId, 'friend');

      return {
        sharingId,
        sessionId,
        userId,
        shareType: 'friend',
        shareUrl,
        createdAt: now,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to share with friend: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Share with group
   */
  static async shareWithGroup(
    sessionId: string,
    userId: string,
    groupId: string
  ): Promise<SharingCreationResult> {
    try {
      const sharingId = uuidv4();
      const now = Date.now();
      const shareUrl = this.generateShareUrl(sessionId, 'group');

      return {
        sharingId,
        sessionId,
        userId,
        shareType: 'group',
        shareUrl,
        createdAt: now,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to share with group: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Share to story
   */
  static async shareToStory(sessionId: string, userId: string): Promise<SharingCreationResult> {
    try {
      const sharingId = uuidv4();
      const now = Date.now();
      const shareUrl = this.generateShareUrl(sessionId, 'story');

      return {
        sharingId,
        sessionId,
        userId,
        shareType: 'story',
        shareUrl,
        createdAt: now,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to share to story: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Share to business page
   */
  static async shareToBusinessPage(
    sessionId: string,
    userId: string,
    pageId: string
  ): Promise<SharingCreationResult> {
    try {
      const sharingId = uuidv4();
      const now = Date.now();
      const shareUrl = this.generateShareUrl(sessionId, 'page');

      return {
        sharingId,
        sessionId,
        userId,
        shareType: 'page',
        shareUrl,
        createdAt: now,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to share to business page: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Generate QR code for sharing
   */
  static async generateQRCodeShare(sessionId: string, userId: string): Promise<SharingCreationResult> {
    try {
      const sharingId = uuidv4();
      const now = Date.now();
      const qrCodeUrl = this.generateQRCode(sessionId);
      const shareUrl = this.generateShareUrl(sessionId, 'qr_code');

      return {
        sharingId,
        sessionId,
        userId,
        shareType: 'qr_code',
        shareUrl,
        createdAt: now,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to generate QR code: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Generate deep link for sharing
   */
  static async generateDeepLinkShare(
    sessionId: string,
    userId: string,
    platform: string
  ): Promise<SharingCreationResult> {
    try {
      const sharingId = uuidv4();
      const now = Date.now();
      const deepLink = this.generateDeepLink(sessionId, platform);
      const shareUrl = this.generateShareUrl(sessionId, 'deep_link');

      return {
        sharingId,
        sessionId,
        userId,
        shareType: 'deep_link',
        shareUrl,
        createdAt: now,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to generate deep link: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Track share click
   */
  static async trackShareClick(sharingId: string): Promise<{
    sharingId: string;
    clickCount: number;
  }> {
    try {
      return {
        sharingId,
        clickCount: 1,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to track click: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get sharing statistics
   */
  static async getSharingStats(sessionId: string): Promise<{
    sessionId: string;
    totalShares: number;
    totalViews: number;
    totalClicks: number;
    shareBreakdown: Record<string, number>;
  }> {
    try {
      return {
        sessionId,
        totalShares: 0,
        totalViews: 0,
        totalClicks: 0,
        shareBreakdown: {},
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get sharing stats: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }
}

/**
 * Export singleton instance
 */
export const liveSharingService = LiveSharingService;
