/**
 * Inventory Reservation Service
 * Manages temporary stock holds during checkout (5-minute timeout)
 */

import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, and, gt, lt } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export interface ReservationRequest {
  checkoutSessionId: string;
  pinnedProductId: string;
  quantity: number;
  variantSelections?: Record<string, string>;
}

export interface ReservationResult {
  reservationId: string;
  status: 'reserved' | 'released' | 'finalized';
  expiresAt: Date;
  expiresIn: number; // seconds
}

/**
 * Inventory Reservation Service
 */
export class InventoryReservationService {
  // Reservation timeout: 5 minutes
  private static readonly RESERVATION_TIMEOUT_MS = 5 * 60 * 1000;

  /**
   * Reserve inventory for checkout
   */
  static async reserveInventory(request: ReservationRequest): Promise<ReservationResult> {
    try {
      // Get pinned product
      const pinnedProduct = await db.query.pinnedProducts.findFirst({
        where: eq(schema.pinnedProducts.id, request.pinnedProductId as any),
      });

      if (!pinnedProduct) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Product not found',
        });
      }

      // Check available stock (considering existing reservations)
      const availableStock = await this.getAvailableStock(request.pinnedProductId);

      if (availableStock < request.quantity) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Insufficient stock. Available: ${availableStock}, Requested: ${request.quantity}`,
        });
      }

      // Create reservation
      const expiresAt = new Date(Date.now() + this.RESERVATION_TIMEOUT_MS);

      const reservation = await db
        .insert(schema.inventoryReservations)
        .values({
          checkoutSessionId: request.checkoutSessionId as any,
          pinnedProductId: request.pinnedProductId as any,
          quantity: request.quantity,
          variantSelections: request.variantSelections
            ? JSON.stringify(request.variantSelections)
            : null,
          status: 'reserved',
          expiresAt,
        })
        .returning();

      if (!reservation[0]) {
        throw new Error('Failed to create reservation');
      }

      // Schedule auto-release on expiration
      this.scheduleAutoRelease(reservation[0].id as string);

      return {
        reservationId: reservation[0].id as string,
        status: 'reserved',
        expiresAt,
        expiresIn: Math.floor(this.RESERVATION_TIMEOUT_MS / 1000),
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error instanceof Error ? error.message : 'Reservation failed',
      });
    }
  }

  /**
   * Release reservation (when checkout is cancelled or expires)
   */
  static async releaseReservation(reservationId: string): Promise<void> {
    try {
      await db
        .update(schema.inventoryReservations)
        .set({
          status: 'released',
          updatedAt: new Date(),
        })
        .where(eq(schema.inventoryReservations.id, reservationId as any));
    } catch (error) {
      console.error('[InventoryReservation] Failed to release reservation:', error);
    }
  }

  /**
   * Finalize reservation (convert to actual stock deduction after payment)
   */
  static async finalizeReservation(reservationId: string): Promise<void> {
    try {
      const reservation = await db.query.inventoryReservations.findFirst({
        where: eq(schema.inventoryReservations.id, reservationId as any),
      });

      if (!reservation) {
        throw new Error('Reservation not found');
      }

      if (reservation.status !== 'reserved') {
        throw new Error('Reservation is not in reserved state');
      }

      // Update pinned product stock
      const pinnedProduct = await db.query.pinnedProducts.findFirst({
        where: eq(schema.pinnedProducts.id, reservation.pinnedProductId),
      });

      if (!pinnedProduct) {
        throw new Error('Pinned product not found');
      }

      const newStock = pinnedProduct.availableStock - reservation.quantity;

      await db
        .update(schema.pinnedProducts)
        .set({
          availableStock: newStock,
          updatedAt: new Date(),
        })
        .where(eq(schema.pinnedProducts.id, reservation.pinnedProductId));

      // Mark reservation as finalized
      await db
        .update(schema.inventoryReservations)
        .set({
          status: 'finalized',
          updatedAt: new Date(),
        })
        .where(eq(schema.inventoryReservations.id, reservationId as any));

      // Create stock snapshot
      await db.insert(schema.stockSnapshots).values({
        sessionId: pinnedProduct.sessionId,
        pinnedProductId: pinnedProduct.id,
        previousStock: pinnedProduct.availableStock,
        newStock,
        changeQuantity: -reservation.quantity,
        changeReason: 'purchase',
      });
    } catch (error) {
      console.error('[InventoryReservation] Failed to finalize reservation:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error instanceof Error ? error.message : 'Finalization failed',
      });
    }
  }

  /**
   * Get available stock (considering active reservations)
   */
  static async getAvailableStock(pinnedProductId: string): Promise<number> {
    try {
      const pinnedProduct = await db.query.pinnedProducts.findFirst({
        where: eq(schema.pinnedProducts.id, pinnedProductId as any),
      });

      if (!pinnedProduct) {
        return 0;
      }

      // Get active reservations (not expired, not released)
      const now = new Date();
      const activeReservations = await db.query.inventoryReservations.findMany({
        where: and(
          eq(schema.inventoryReservations.pinnedProductId, pinnedProductId as any),
          eq(schema.inventoryReservations.status, 'reserved'),
          gt(schema.inventoryReservations.expiresAt, now)
        ),
      });

      const reservedQuantity = activeReservations.reduce((sum: number, r: any) => sum + r.quantity, 0);

      return Math.max(0, pinnedProduct.availableStock - reservedQuantity);
    } catch (error) {
      console.error('[InventoryReservation] Error getting available stock:', error);
      return 0;
    }
  }

  /**
   * Get reservation details
   */
  static async getReservation(reservationId: string) {
    try {
      const reservation = await db.query.inventoryReservations.findFirst({
        where: eq(schema.inventoryReservations.id, reservationId as any),
        with: {
          checkoutSession: true,
          pinnedProduct: true,
        },
      });

      if (!reservation) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Reservation not found',
        });
      }

      return reservation;
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch reservation',
      });
    }
  }

  /**
   * Clean up expired reservations (run periodically)
   */
  static async cleanupExpiredReservations(): Promise<number> {
    try {
      const now = new Date();

      // Find expired reservations that are still reserved
      const expiredReservations = await db.query.inventoryReservations.findMany({
        where: and(
          eq(schema.inventoryReservations.status, 'reserved'),
          lt(schema.inventoryReservations.expiresAt, now)
        ),
      });

      // Release them
      for (const reservation of expiredReservations) {
        await this.releaseReservation(reservation.id as string);
      }

      console.log(`[InventoryReservation] Cleaned up ${expiredReservations.length} expired reservations`);

      return expiredReservations.length;
    } catch (error) {
      console.error('[InventoryReservation] Error cleaning up expired reservations:', error);
      return 0;
    }
  }

  /**
   * Schedule auto-release on expiration
   */
  private static scheduleAutoRelease(reservationId: string): void {
    setTimeout(() => {
      this.releaseReservation(reservationId).catch((error) => {
        console.error('[InventoryReservation] Auto-release failed:', error);
      });
    }, this.RESERVATION_TIMEOUT_MS);
  }

  /**
   * Get reservation statistics
   */
  static async getStatistics() {
    try {
      const now = new Date();

      const totalReservations = await db.query.inventoryReservations.findMany({});

      const activeReservations = await db.query.inventoryReservations.findMany({
        where: and(
          eq(schema.inventoryReservations.status, 'reserved'),
          gt(schema.inventoryReservations.expiresAt, now)
        ),
      });

      const finalizedReservations = await db.query.inventoryReservations.findMany({
        where: eq(schema.inventoryReservations.status, 'finalized'),
      });

      const releasedReservations = await db.query.inventoryReservations.findMany({
        where: eq(schema.inventoryReservations.status, 'released'),
      });

      const totalQuantityReserved = activeReservations.reduce((sum: number, r: any) => sum + r.quantity, 0);

      return {
        total: totalReservations.length,
        active: activeReservations.length,
        finalized: finalizedReservations.length,
        released: releasedReservations.length,
        totalQuantityReserved,
      };
    } catch (error) {
      console.error('[InventoryReservation] Error getting statistics:', error);
      return {
        total: 0,
        active: 0,
        finalized: 0,
        released: 0,
        totalQuantityReserved: 0,
      };
    }
  }
}
