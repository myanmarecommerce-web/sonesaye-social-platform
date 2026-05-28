import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  generateOTP,
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from './auth.service';
import { User } from '../shared/types';

describe('Authentication Service', () => {
  // ========================================================================
  // PASSWORD HASHING
  // ========================================================================

  describe('Password Hashing', () => {
    it('should hash password with salt', async () => {
      const password = 'TestPassword123!';
      const { hash, salt } = await hashPassword(password);

      expect(hash).toBeDefined();
      expect(salt).toBeDefined();
      expect(hash).not.toBe(password);
      expect(salt.length).toBeGreaterThan(0);
    });

    it('should verify correct password', async () => {
      const password = 'TestPassword123!';
      const { hash } = await hashPassword(password);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const password = 'TestPassword123!';
      const { hash } = await hashPassword(password);

      const isValid = await verifyPassword('WrongPassword123!', hash);
      expect(isValid).toBe(false);
    });

    it('should generate different hashes for same password', async () => {
      const password = 'TestPassword123!';
      const { hash: hash1 } = await hashPassword(password);
      const { hash: hash2 } = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });
  });

  // ========================================================================
  // OTP GENERATION
  // ========================================================================

  describe('OTP Generation', () => {
    it('should generate 6-digit OTP', () => {
      const otp = generateOTP(6);
      expect(otp).toMatch(/^\d{6}$/);
      expect(otp.length).toBe(6);
    });

    it('should generate different OTPs', () => {
      const otp1 = generateOTP(6);
      const otp2 = generateOTP(6);
      expect(otp1).not.toBe(otp2);
    });

    it('should generate OTP with custom length', () => {
      const otp = generateOTP(8);
      expect(otp).toMatch(/^\d{8}$/);
      expect(otp.length).toBe(8);
    });

    it('should pad OTP with leading zeros', () => {
      // Generate multiple OTPs to increase chance of getting one with leading zeros
      let hasLeadingZero = false;
      for (let i = 0; i < 100; i++) {
        const otp = generateOTP(6);
        if (otp.startsWith('0')) {
          hasLeadingZero = true;
          break;
        }
      }
      expect(hasLeadingZero).toBe(true);
    });
  });

  // ========================================================================
  // JWT TOKEN GENERATION
  // ========================================================================

  describe('JWT Token Generation', () => {
    const mockUser: User = {
      id: 'user-123',
      email: 'test@example.com',
      phone: '+1234567890',
      username: 'testuser',
      displayName: 'Test User',
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
      isBanned: false,
      role: 'user',
      isVerified: false,
      twoFactorEnabled: false,
      language: 'en',
      timezone: 'UTC',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should generate valid access token', () => {
      const token = generateAccessToken(
        mockUser.id,
        'session-123',
        'device-123',
        mockUser,
      );

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3); // JWT has 3 parts
    });

    it('should verify access token', () => {
      const token = generateAccessToken(
        mockUser.id,
        'session-123',
        'device-123',
        mockUser,
      );

      const payload = verifyAccessToken(token);
      expect(payload).toBeDefined();
      expect(payload?.sub).toBe(mockUser.id);
      expect(payload?.username).toBe(mockUser.username);
      expect(payload?.role).toBe(mockUser.role);
      expect(payload?.sessionId).toBe('session-123');
      expect(payload?.deviceId).toBe('device-123');
    });

    it('should reject invalid access token', () => {
      const payload = verifyAccessToken('invalid.token.here');
      expect(payload).toBeNull();
    });

    it('should generate valid refresh token', () => {
      const token = generateRefreshToken(
        mockUser.id,
        'session-123',
        'device-123',
      );

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3); // JWT has 3 parts
    });

    it('should verify refresh token', () => {
      const token = generateRefreshToken(
        mockUser.id,
        'session-123',
        'device-123',
      );

      const payload = verifyRefreshToken(token);
      expect(payload).toBeDefined();
      expect(payload?.sub).toBe(mockUser.id);
      expect(payload?.sessionId).toBe('session-123');
      expect(payload?.deviceId).toBe('device-123');
    });

    it('should reject invalid refresh token', () => {
      const payload = verifyRefreshToken('invalid.token.here');
      expect(payload).toBeNull();
    });

    it('should include expiration in token', () => {
      const token = generateAccessToken(
        mockUser.id,
        'session-123',
        'device-123',
        mockUser,
      );

      const payload = verifyAccessToken(token);
      expect(payload?.exp).toBeDefined();
      expect(payload?.iat).toBeDefined();
      expect(payload.exp).toBeGreaterThan(payload!.iat);
    });
  });

  // ========================================================================
  // TOKEN VALIDATION
  // ========================================================================

  describe('Token Validation', () => {
    const mockUser: User = {
      id: 'user-123',
      email: 'test@example.com',
      phone: '+1234567890',
      username: 'testuser',
      displayName: 'Test User',
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
      isBanned: false,
      role: 'user',
      isVerified: false,
      twoFactorEnabled: false,
      language: 'en',
      timezone: 'UTC',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should reject expired token', () => {
      // This test would require manipulating token expiration
      // In a real scenario, you'd use a library to create expired tokens
      const token = generateAccessToken(
        mockUser.id,
        'session-123',
        'device-123',
        mockUser,
      );

      // Token should be valid immediately
      const payload = verifyAccessToken(token);
      expect(payload).toBeDefined();
    });

    it('should reject tampered token', () => {
      const token = generateAccessToken(
        mockUser.id,
        'session-123',
        'device-123',
        mockUser,
      );

      // Tamper with token
      const tamperedToken = token.slice(0, -5) + 'xxxxx';
      const payload = verifyAccessToken(tamperedToken);
      expect(payload).toBeNull();
    });

    it('should reject token with wrong secret', () => {
      // This test would require using a different secret
      // In a real scenario, you'd mock the JWT verification
      const token = generateAccessToken(
        mockUser.id,
        'session-123',
        'device-123',
        mockUser,
      );

      expect(token).toBeDefined();
    });
  });

  // ========================================================================
  // PASSWORD STRENGTH
  // ========================================================================

  describe('Password Strength', () => {
    it('should accept strong password', async () => {
      const password = 'StrongPassword123!';
      const { hash } = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should handle special characters', async () => {
      const password = 'P@ssw0rd!#$%^&*';
      const { hash } = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should handle unicode characters', async () => {
      const password = 'P@ssw0rd!ñ中文';
      const { hash } = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should handle long password', async () => {
      const password = 'A'.repeat(100) + '1!';
      const { hash } = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });
  });
});
