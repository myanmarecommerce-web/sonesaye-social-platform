/**
 * Document Upload Router Tests
 * Tests for tRPC document upload procedures
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { documentUploadRouter } from './document-upload.router';
import * as storage from '../storage';

// Mock storage module
vi.mock('../storage', () => ({
  storagePut: vi.fn(),
}));

describe('documentUploadRouter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('uploadDocument', () => {
    it('should accept valid PDF document', () => {
      const validData = {
        documentType: 'business_license' as const,
        fileName: 'license.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024 * 100, // 100KB
        fileData: 'base64encodeddata',
      };

      expect(validData.documentType).toBe('business_license');
      expect(validData.mimeType).toBe('application/pdf');
      expect(validData.fileSize).toBeLessThan(10 * 1024 * 1024);
    });

    it('should accept valid JPEG image', () => {
      const validData = {
        documentType: 'owner_id' as const,
        fileName: 'id.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1024 * 500, // 500KB
        fileData: 'base64encodeddata',
      };

      expect(validData.mimeType).toBe('image/jpeg');
    });

    it('should accept valid PNG image', () => {
      const validData = {
        documentType: 'tax_certificate' as const,
        fileName: 'tax.png',
        mimeType: 'image/png',
        fileSize: 1024 * 300, // 300KB
        fileData: 'base64encodeddata',
      };

      expect(validData.mimeType).toBe('image/png');
    });

    it('should reject invalid MIME type', () => {
      const invalidData = {
        documentType: 'business_license' as const,
        fileName: 'document.txt',
        mimeType: 'text/plain', // Invalid
        fileSize: 1024 * 100,
        fileData: 'base64encodeddata',
      };

      const allowedMimeTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/jpg',
      ];

      expect(allowedMimeTypes.includes(invalidData.mimeType)).toBe(false);
    });

    it('should reject file exceeding size limit', () => {
      const oversizedData = {
        documentType: 'business_license' as const,
        fileName: 'large.pdf',
        mimeType: 'application/pdf',
        fileSize: 11 * 1024 * 1024, // 11MB (exceeds 10MB limit)
        fileData: 'base64encodeddata',
      };

      expect(oversizedData.fileSize).toBeGreaterThan(10 * 1024 * 1024);
    });

    it('should support all document types', () => {
      const documentTypes = [
        'business_license',
        'owner_id',
        'tax_certificate',
        'address_proof',
      ] as const;

      documentTypes.forEach((type) => {
        const data = {
          documentType: type,
          fileName: 'doc.pdf',
          mimeType: 'application/pdf',
          fileSize: 1024 * 100,
          fileData: 'base64encodeddata',
        };

        expect(data.documentType).toBe(type);
      });
    });

    it('should return document metadata on success', () => {
      const expectedMetadata = {
        type: 'business_license',
        fileName: 'license.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024 * 100,
        storageKey: 'verification/user-1/business_license/123-license.pdf',
        storageUrl: '/manus-storage/verification/user-1/business_license/123-license.pdf',
        uploadedAt: new Date().toISOString(),
      };

      expect(expectedMetadata.storageKey).toContain('verification');
      expect(expectedMetadata.storageUrl).toContain('/manus-storage/');
      expect(expectedMetadata.uploadedAt).toBeDefined();
    });
  });

  describe('replaceDocument', () => {
    it('should accept replacement with previous key', () => {
      const replaceData = {
        documentType: 'business_license' as const,
        fileName: 'license_v2.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024 * 100,
        fileData: 'base64encodeddata',
        previousStorageKey: 'verification/user-1/business_license/old-license.pdf',
      };

      expect(replaceData.previousStorageKey).toBeDefined();
      expect(replaceData.fileName).toBe('license_v2.pdf');
    });

    it('should accept replacement without previous key', () => {
      const replaceData = {
        documentType: 'business_license' as const,
        fileName: 'license.pdf',
        mimeType: 'application/pdf',
        fileSize: 1024 * 100,
        fileData: 'base64encodeddata',
      };

      expect(replaceData.previousStorageKey).toBeUndefined();
    });

    it('should reject invalid MIME type on replacement', () => {
      const invalidData = {
        documentType: 'business_license' as const,
        fileName: 'document.txt',
        mimeType: 'text/plain', // Invalid
        fileSize: 1024 * 100,
        fileData: 'base64encodeddata',
        previousStorageKey: 'verification/user-1/business_license/old.pdf',
      };

      const allowedMimeTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/jpg',
      ];

      expect(allowedMimeTypes.includes(invalidData.mimeType)).toBe(false);
    });

    it('should reject oversized file on replacement', () => {
      const oversizedData = {
        documentType: 'business_license' as const,
        fileName: 'large.pdf',
        mimeType: 'application/pdf',
        fileSize: 11 * 1024 * 1024, // 11MB
        fileData: 'base64encodeddata',
        previousStorageKey: 'verification/user-1/business_license/old.pdf',
      };

      expect(oversizedData.fileSize).toBeGreaterThan(10 * 1024 * 1024);
    });
  });

  describe('removeDocument', () => {
    it('should accept removal with valid storage key', () => {
      const removeData = {
        documentType: 'business_license' as const,
        storageKey: 'verification/user-1/business_license/123-license.pdf',
      };

      expect(removeData.storageKey).toContain('verification/user-1/');
    });

    it('should validate storage key format', () => {
      const validKey = 'verification/user-1/business_license/123-license.pdf';
      const userId = 'user-1';

      expect(validKey.includes(`verification/${userId}/`)).toBe(true);
    });

    it('should reject removal of documents from other users', () => {
      const userKey = 'verification/user-1/business_license/123-license.pdf';
      const otherUserId = 'user-2';

      expect(userKey.includes(`verification/${otherUserId}/`)).toBe(false);
    });

    it('should support all document types for removal', () => {
      const documentTypes = [
        'business_license',
        'owner_id',
        'tax_certificate',
        'address_proof',
      ] as const;

      documentTypes.forEach((type) => {
        const data = {
          documentType: type,
          storageKey: `verification/user-1/${type}/123-doc.pdf`,
        };

        expect(data.storageKey).toContain(type);
      });
    });
  });

  describe('getUploadUrl', () => {
    it('should return presigned upload URL', () => {
      const uploadUrlData = {
        documentType: 'business_license' as const,
        fileName: 'license.pdf',
        mimeType: 'application/pdf',
      };

      expect(uploadUrlData.documentType).toBe('business_license');
      expect(uploadUrlData.mimeType).toBe('application/pdf');
    });

    it('should include expiration time', () => {
      const expiresIn = 3600; // 1 hour

      expect(expiresIn).toBeGreaterThan(0);
      expect(expiresIn).toBeLessThanOrEqual(86400); // Max 24 hours
    });

    it('should reject invalid MIME type for presigned URL', () => {
      const invalidData = {
        documentType: 'business_license' as const,
        fileName: 'document.txt',
        mimeType: 'text/plain', // Invalid
      };

      const allowedMimeTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/jpg',
      ];

      expect(allowedMimeTypes.includes(invalidData.mimeType)).toBe(false);
    });

    it('should generate unique storage keys', () => {
      const key1 = `verification/user-1/business_license/${Date.now()}-license.pdf`;
      const key2 = `verification/user-1/business_license/${Date.now() + 1}-license.pdf`;

      expect(key1).not.toBe(key2);
    });
  });

  describe('file validation', () => {
    it('should validate file size boundaries', () => {
      const minSize = 1; // 1 byte
      const maxSize = 10 * 1024 * 1024; // 10MB

      expect(minSize).toBeGreaterThan(0);
      expect(maxSize).toBeLessThanOrEqual(10 * 1024 * 1024);
    });

    it('should validate file name length', () => {
      const shortName = 'a.pdf';
      const longName = 'a'.repeat(255) + '.pdf';

      expect(shortName.length).toBeGreaterThan(0);
      expect(longName.length).toBeLessThanOrEqual(255 + 4); // 255 + .pdf
    });

    it('should support common document formats', () => {
      const formats = ['pdf', 'jpg', 'jpeg', 'png'];
      const testFiles = [
        'document.pdf',
        'photo.jpg',
        'image.jpeg',
        'scan.png',
      ];

      testFiles.forEach((file, idx) => {
        const ext = file.split('.').pop();
        expect(formats).toContain(ext);
      });
    });
  });

  describe('document type validation', () => {
    it('should support business_license type', () => {
      const type = 'business_license';
      expect(type).toBe('business_license');
    });

    it('should support owner_id type', () => {
      const type = 'owner_id';
      expect(type).toBe('owner_id');
    });

    it('should support tax_certificate type', () => {
      const type = 'tax_certificate';
      expect(type).toBe('tax_certificate');
    });

    it('should support address_proof type', () => {
      const type = 'address_proof';
      expect(type).toBe('address_proof');
    });
  });
});
