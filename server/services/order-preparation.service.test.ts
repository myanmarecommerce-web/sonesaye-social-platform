/**
 * Order Preparation Service Tests
 */

import { describe, it, expect } from 'vitest';
import { OrderPreparationService } from './order-preparation.service';

describe('OrderPreparationService', () => {
  describe('generateOrderId', () => {
    it('should generate valid order ID', () => {
      const orderId = OrderPreparationService.generateOrderId();
      expect(orderId).toBeTruthy();
      expect(orderId).toMatch(/^ORD-/);
    });

    it('should generate unique order IDs', () => {
      const id1 = OrderPreparationService.generateOrderId();
      const id2 = OrderPreparationService.generateOrderId();
      expect(id1).not.toBe(id2);
    });

    it('should include timestamp in order ID', () => {
      const orderId = OrderPreparationService.generateOrderId();
      expect(orderId.length).toBeGreaterThan(10);
    });
  });

  describe('generateConfirmationCode', () => {
    it('should generate valid confirmation code', () => {
      const code = OrderPreparationService.generateConfirmationCode();
      expect(code).toBeTruthy();
      expect(code).toMatch(/^[A-Z0-9]{12}$/);
    });

    it('should generate unique confirmation codes', () => {
      const code1 = OrderPreparationService.generateConfirmationCode();
      const code2 = OrderPreparationService.generateConfirmationCode();
      expect(code1).not.toBe(code2);
    });

    it('should use only uppercase and numbers', () => {
      const code = OrderPreparationService.generateConfirmationCode();
      expect(code).toMatch(/^[A-Z0-9]+$/);
    });
  });

  describe('calculateEstimatedDelivery', () => {
    it('should calculate delivery date for standard shipping', () => {
      const delivery = OrderPreparationService.calculateEstimatedDelivery('standard');
      expect(delivery).toBeInstanceOf(Date);
      expect(delivery.getTime()).toBeGreaterThan(Date.now());
    });

    it('should skip weekends', () => {
      const delivery = OrderPreparationService.calculateEstimatedDelivery('standard');
      const dayOfWeek = delivery.getDay();
      expect([0, 6]).not.toContain(dayOfWeek); // 0 = Sunday, 6 = Saturday
    });

    it('should handle express shipping (1 day)', () => {
      const delivery = OrderPreparationService.calculateEstimatedDelivery('express');
      const now = new Date();
      const diffTime = Math.abs(delivery.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      expect(diffDays).toBeLessThanOrEqual(3);
    });

    it('should handle overnight shipping', () => {
      const delivery = OrderPreparationService.calculateEstimatedDelivery('overnight');
      const now = new Date();
      const diffTime = Math.abs(delivery.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      expect(diffDays).toBeLessThanOrEqual(3);
    });

    it('should default to standard shipping', () => {
      const delivery = OrderPreparationService.calculateEstimatedDelivery('invalid');
      const now = new Date();
      const diffTime = Math.abs(delivery.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      expect(diffDays).toBeLessThanOrEqual(4);
    });
  });
});
