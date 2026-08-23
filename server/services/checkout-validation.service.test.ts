/**
 * Checkout Validation Service Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CheckoutValidationService } from './checkout-validation.service';
import { db } from '../db';

// Mock database
vi.mock('../db', () => ({
  db: {
    query: {
      checkoutSessions: {
        findFirst: vi.fn(),
      },
      pinnedProducts: {
        findFirst: vi.fn(),
      },
      walletAccounts: {
        findFirst: vi.fn(),
      },
      warehouseStock: {
        findFirst: vi.fn(),
      },
    },
  },
}));

describe('CheckoutValidationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('validateCheckoutSession', () => {
    it('should validate valid checkout session', async () => {
      const mockSession = {
        id: 'session-123',
        buyerId: 'user-123',
        status: 'pending',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        pinnedProductId: 'product-123',
      };

      vi.mocked(db.query.checkoutSessions.findFirst).mockResolvedValue(mockSession as any);
      vi.mocked(db.query.pinnedProducts.findFirst).mockResolvedValue({
        id: 'product-123',
        isActive: true,
      } as any);

      const result = await CheckoutValidationService.validateCheckoutSession(
        'session-123',
        'user-123'
      );

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject expired session', async () => {
      const mockSession = {
        id: 'session-123',
        buyerId: 'user-123',
        status: 'pending',
        expiresAt: new Date(Date.now() - 10 * 60 * 1000),
        pinnedProductId: 'product-123',
      };

      vi.mocked(db.query.checkoutSessions.findFirst).mockResolvedValue(mockSession as any);

      const result = await CheckoutValidationService.validateCheckoutSession(
        'session-123',
        'user-123'
      );

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Checkout session has expired');
    });

    it('should reject non-existent session', async () => {
      vi.mocked(db.query.checkoutSessions.findFirst).mockResolvedValue(null);

      const result = await CheckoutValidationService.validateCheckoutSession(
        'session-123',
        'user-123'
      );

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Checkout session not found or unauthorized access');
    });
  });

  describe('validateShippingAddress', () => {
    it('should validate complete address', () => {
      const address = {
        fullName: 'John Doe',
        phone: '+1234567890',
        address: '123 Main Street',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
      };

      const result = CheckoutValidationService.validateShippingAddress(address);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject short full name', () => {
      const address = {
        fullName: 'J',
        phone: '+1234567890',
        address: '123 Main Street',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
      };

      const result = CheckoutValidationService.validateShippingAddress(address);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Full name must be at least 2 characters');
    });

    it('should reject invalid phone', () => {
      const address = {
        fullName: 'John Doe',
        phone: 'invalid',
        address: '123 Main Street',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
      };

      const result = CheckoutValidationService.validateShippingAddress(address);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Phone number contains invalid characters');
    });

    it('should reject short address', () => {
      const address = {
        fullName: 'John Doe',
        phone: '+1234567890',
        address: '123',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
      };

      const result = CheckoutValidationService.validateShippingAddress(address);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Address must be at least 5 characters');
    });
  });

  describe('validatePaymentMethod', () => {
    it('should validate wallet payment', () => {
      const result = CheckoutValidationService.validatePaymentMethod('wallet', 100);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate card payment', () => {
      const result = CheckoutValidationService.validatePaymentMethod('card', 500);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid payment method', () => {
      const result = CheckoutValidationService.validatePaymentMethod('crypto', 100);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid payment method: crypto');
    });

    it('should reject zero amount', () => {
      const result = CheckoutValidationService.validatePaymentMethod('wallet', 0);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Payment amount must be greater than 0');
    });

    it('should reject negative amount', () => {
      const result = CheckoutValidationService.validatePaymentMethod('wallet', -100);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Payment amount must be greater than 0');
    });
  });

  describe('validateWalletPayment', () => {
    it('should validate sufficient wallet balance', async () => {
      const mockWallet = {
        id: 'wallet-123',
        userId: 'user-123',
        balance: '500',
        status: 'active',
      };

      vi.mocked(db.query.walletAccounts.findFirst).mockResolvedValue(mockWallet as any);

      const result = await CheckoutValidationService.validateWalletPayment('user-123', 100);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject insufficient balance', async () => {
      const mockWallet = {
        id: 'wallet-123',
        userId: 'user-123',
        balance: '50',
        status: 'active',
      };

      vi.mocked(db.query.walletAccounts.findFirst).mockResolvedValue(mockWallet as any);

      const result = await CheckoutValidationService.validateWalletPayment('user-123', 100);

      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Insufficient wallet balance');
    });

    it('should reject frozen wallet', async () => {
      const mockWallet = {
        id: 'wallet-123',
        userId: 'user-123',
        balance: '500',
        status: 'frozen',
      };

      vi.mocked(db.query.walletAccounts.findFirst).mockResolvedValue(mockWallet as any);

      const result = await CheckoutValidationService.validateWalletPayment('user-123', 100);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Wallet is frozen');
    });
  });

  describe('validateShippingMethod', () => {
    it('should validate standard shipping', () => {
      const result = CheckoutValidationService.validateShippingMethod('standard', 3);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate express shipping', () => {
      const result = CheckoutValidationService.validateShippingMethod('express', 1);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid shipping method', () => {
      const result = CheckoutValidationService.validateShippingMethod('teleport', 1);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid shipping method: teleport');
    });

    it('should reject zero days', () => {
      const result = CheckoutValidationService.validateShippingMethod('standard', 0);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Estimated delivery days must be at least 1');
    });

    it('should warn on long delivery', () => {
      const result = CheckoutValidationService.validateShippingMethod('standard', 45);

      expect(result.isValid).toBe(true);
      expect(result.warnings).toContain('Estimated delivery is more than 30 days');
    });
  });

  describe('validateInventoryAvailability', () => {
    it('should validate available inventory', async () => {
      vi.mocked(db.query.pinnedProducts.findFirst).mockResolvedValue({
        id: 'product-123',
        productId: 'prod-123',
        isActive: true,
        product: { id: 'prod-123' },
      } as any);

      vi.mocked(db.query.warehouseStock.findFirst).mockResolvedValue({
        id: 'stock-123',
        productId: 'prod-123',
        availableQuantity: '100',
      } as any);

      const result = await CheckoutValidationService.validateInventoryAvailability(
        'product-123',
        10
      );

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject insufficient inventory', async () => {
      vi.mocked(db.query.pinnedProducts.findFirst).mockResolvedValue({
        id: 'product-123',
        productId: 'prod-123',
        isActive: true,
        product: { id: 'prod-123' },
      } as any);

      vi.mocked(db.query.warehouseStock.findFirst).mockResolvedValue({
        id: 'stock-123',
        productId: 'prod-123',
        availableQuantity: '5',
      } as any);

      const result = await CheckoutValidationService.validateInventoryAvailability(
        'product-123',
        10
      );

      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain('Insufficient stock');
    });
  });

  describe('validateAuditRequirements', () => {
    it('should validate complete audit data', () => {
      const auditData = {
        userId: 'user-123',
        checkoutSessionId: 'session-123',
        action: 'checkout_initiated',
        timestamp: new Date(),
      };

      const result = CheckoutValidationService.validateAuditRequirements(auditData);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject missing user ID', () => {
      const auditData = {
        checkoutSessionId: 'session-123',
        action: 'checkout_initiated',
        timestamp: new Date(),
      };

      const result = CheckoutValidationService.validateAuditRequirements(auditData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('User ID is required for audit logging');
    });

    it('should warn on unknown action', () => {
      const auditData = {
        userId: 'user-123',
        checkoutSessionId: 'session-123',
        action: 'unknown_action',
        timestamp: new Date(),
      };

      const result = CheckoutValidationService.validateAuditRequirements(auditData);

      expect(result.isValid).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });

  describe('throwIfInvalid', () => {
    it('should not throw on valid result', () => {
      const result = { isValid: true, errors: [], warnings: [] };

      expect(() => {
        CheckoutValidationService.throwIfInvalid(result, 'Test');
      }).not.toThrow();
    });

    it('should throw on invalid result', () => {
      const result = { isValid: false, errors: ['Error 1', 'Error 2'], warnings: [] };

      expect(() => {
        CheckoutValidationService.throwIfInvalid(result, 'Test');
      }).toThrow();
    });
  });
});
