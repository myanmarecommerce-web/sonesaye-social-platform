import { router, protectedProcedure } from "../_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { db } from "../db";
import { 
  inventory, 
  inventoryHistory, 
  inventoryReservedStock, 
  inventoryAlerts 
} from "../../drizzle/schema-inventory";
import { eq, and, desc, sql } from "drizzle-orm";

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const GetInventoryInput = z.object({
  productId: z.string(),
  variantId: z.string().optional(),
});

const StockInInput = z.object({
  productId: z.string(),
  variantId: z.string().optional(),
  quantity: z.number().int().positive("Quantity must be positive"),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

const StockOutInput = z.object({
  productId: z.string(),
  variantId: z.string().optional(),
  quantity: z.number().int().positive("Quantity must be positive"),
  reason: z.string(),
  notes: z.string().optional(),
});

const StockAdjustmentInput = z.object({
  productId: z.string(),
  variantId: z.string().optional(),
  newQuantity: z.number().int().min(0, "Quantity cannot be negative"),
  reason: z.string(),
  notes: z.string().optional(),
});

const ReserveStockInput = z.object({
  productId: z.string(),
  variantId: z.string().optional(),
  quantity: z.number().int().positive("Quantity must be positive"),
  reason: z.string(),
  referenceType: z.string().optional(),
  referenceId: z.string().optional(),
  expiresAt: z.date().optional(),
  notes: z.string().optional(),
});

const ReleaseReservedStockInput = z.object({
  reservedStockId: z.string(),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

const GetInventoryHistoryInput = z.object({
  productId: z.string().optional(),
  action: z.string().optional(),
  limit: z.number().int().positive().default(50),
  offset: z.number().int().nonnegative().default(0),
});

// ============================================================================
// INVENTORY ROUTER
// ============================================================================

export const inventoryRouter = router({
  // Get inventory for a product
  getInventory: protectedProcedure
    .input(GetInventoryInput)
    .query(async ({ input, ctx }) => {
      try {
        const inv = await db.query.inventory.findFirst({
          where: and(
            eq(inventory.productId, input.productId),
            input.variantId ? eq(inventory.variantId, input.variantId) : undefined
          ),
        });

        if (!inv) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Inventory not found for this product",
          });
        }

        return inv;
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch inventory",
        });
      }
    }),

  // Stock In - Add stock to inventory
  stockIn: protectedProcedure
    .input(StockInInput)
    .mutation(async ({ input, ctx }) => {
      try {
        // Get current inventory
        const inv = await db.query.inventory.findFirst({
          where: and(
            eq(inventory.productId, input.productId),
            input.variantId ? eq(inventory.variantId, input.variantId) : undefined
          ),
        });

        if (!inv) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Inventory not found",
          });
        }

        // Verify business ownership
        if (inv.businessId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You do not have permission to manage this inventory",
          });
        }

        const previousStock = inv.currentStock;
        const newStock = previousStock + input.quantity;
        const newAvailable = newStock - inv.reservedStock;

        // Update inventory
        await db
          .update(inventory)
          .set({
            currentStock: newStock,
            availableStock: newAvailable,
            status: newStock === 0 ? "out_of_stock" : "active",
            updatedAt: new Date(),
          })
          .where(eq(inventory.id, inv.id));

        // Record history
        await db.insert(inventoryHistory).values({
          id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          inventoryId: inv.id,
          productId: input.productId,
          businessId: inv.businessId,
          action: "stock_in",
          quantity: input.quantity,
          reason: input.reason || "Stock received",
          previousStock,
          newStock,
          previousReserved: inv.reservedStock,
          newReserved: inv.reservedStock,
          userId: ctx.user.id,
          userName: ctx.user.displayName || ctx.user.username,
          notes: input.notes,
          createdAt: new Date(),
        });

        return {
          success: true,
          previousStock,
          newStock,
          quantity: input.quantity,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to process stock in",
        });
      }
    }),

  // Stock Out - Remove stock from inventory
  stockOut: protectedProcedure
    .input(StockOutInput)
    .mutation(async ({ input, ctx }) => {
      try {
        // Get current inventory
        const inv = await db.query.inventory.findFirst({
          where: and(
            eq(inventory.productId, input.productId),
            input.variantId ? eq(inventory.variantId, input.variantId) : undefined
          ),
        });

        if (!inv) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Inventory not found",
          });
        }

        // Verify business ownership
        if (inv.businessId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You do not have permission to manage this inventory",
          });
        }

        // Validate sufficient stock
        if (inv.availableStock < input.quantity) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Insufficient stock. Available: ${inv.availableStock}, Requested: ${input.quantity}`,
          });
        }

        const previousStock = inv.currentStock;
        const newStock = previousStock - input.quantity;
        const newAvailable = inv.availableStock - input.quantity;

        // Determine new status
        let newStatus = inv.status;
        if (newStock === 0) {
          newStatus = "out_of_stock";
        } else if (newStock <= inv.lowStockThreshold) {
          newStatus = "low_stock";
        } else {
          newStatus = "active";
        }

        // Update inventory
        await db
          .update(inventory)
          .set({
            currentStock: newStock,
            availableStock: newAvailable,
            status: newStatus,
            updatedAt: new Date(),
          })
          .where(eq(inventory.id, inv.id));

        // Record history
        await db.insert(inventoryHistory).values({
          id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          inventoryId: inv.id,
          productId: input.productId,
          businessId: inv.businessId,
          action: "stock_out",
          quantity: input.quantity,
          reason: input.reason,
          previousStock,
          newStock,
          previousReserved: inv.reservedStock,
          newReserved: inv.reservedStock,
          userId: ctx.user.id,
          userName: ctx.user.displayName || ctx.user.username,
          notes: input.notes,
          createdAt: new Date(),
        });

        return {
          success: true,
          previousStock,
          newStock,
          quantity: input.quantity,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to process stock out",
        });
      }
    }),

  // Stock Adjustment - Set stock to specific quantity
  adjustStock: protectedProcedure
    .input(StockAdjustmentInput)
    .mutation(async ({ input, ctx }) => {
      try {
        // Get current inventory
        const inv = await db.query.inventory.findFirst({
          where: and(
            eq(inventory.productId, input.productId),
            input.variantId ? eq(inventory.variantId, input.variantId) : undefined
          ),
        });

        if (!inv) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Inventory not found",
          });
        }

        // Verify business ownership
        if (inv.businessId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You do not have permission to manage this inventory",
          });
        }

        const previousStock = inv.currentStock;
        const adjustmentQuantity = input.newQuantity - previousStock;
        const newAvailable = input.newQuantity - inv.reservedStock;

        // Determine new status
        let newStatus = "active";
        if (input.newQuantity === 0) {
          newStatus = "out_of_stock";
        } else if (input.newQuantity <= inv.lowStockThreshold) {
          newStatus = "low_stock";
        } else if (input.newQuantity > inv.maxStockLevel) {
          newStatus = "overstock";
        }

        // Update inventory
        await db
          .update(inventory)
          .set({
            currentStock: input.newQuantity,
            availableStock: newAvailable,
            status: newStatus,
            updatedAt: new Date(),
          })
          .where(eq(inventory.id, inv.id));

        // Record history
        await db.insert(inventoryHistory).values({
          id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          inventoryId: inv.id,
          productId: input.productId,
          businessId: inv.businessId,
          action: "adjustment",
          quantity: Math.abs(adjustmentQuantity),
          reason: input.reason,
          previousStock,
          newStock: input.newQuantity,
          previousReserved: inv.reservedStock,
          newReserved: inv.reservedStock,
          userId: ctx.user.id,
          userName: ctx.user.displayName || ctx.user.username,
          notes: input.notes,
          createdAt: new Date(),
        });

        return {
          success: true,
          previousStock,
          newStock: input.newQuantity,
          adjustment: adjustmentQuantity,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to adjust stock",
        });
      }
    }),

  // Reserve Stock - Reserve stock for orders
  reserveStock: protectedProcedure
    .input(ReserveStockInput)
    .mutation(async ({ input, ctx }) => {
      try {
        // Get current inventory
        const inv = await db.query.inventory.findFirst({
          where: and(
            eq(inventory.productId, input.productId),
            input.variantId ? eq(inventory.variantId, input.variantId) : undefined
          ),
        });

        if (!inv) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Inventory not found",
          });
        }

        // Verify business ownership
        if (inv.businessId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You do not have permission to manage this inventory",
          });
        }

        // Validate sufficient available stock
        if (inv.availableStock < input.quantity) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Insufficient available stock. Available: ${inv.availableStock}, Requested: ${input.quantity}`,
          });
        }

        const newReserved = inv.reservedStock + input.quantity;
        const newAvailable = inv.availableStock - input.quantity;

        // Update inventory
        await db
          .update(inventory)
          .set({
            reservedStock: newReserved,
            availableStock: newAvailable,
            updatedAt: new Date(),
          })
          .where(eq(inventory.id, inv.id));

        // Create reserved stock record
        const reservedId = `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await db.insert(inventoryReservedStock).values({
          id: reservedId,
          inventoryId: inv.id,
          productId: input.productId,
          businessId: inv.businessId,
          quantity: input.quantity,
          reason: input.reason,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          userId: ctx.user.id,
          isActive: 1,
          expiresAt: input.expiresAt,
          notes: input.notes,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Record history
        await db.insert(inventoryHistory).values({
          id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          inventoryId: inv.id,
          productId: input.productId,
          businessId: inv.businessId,
          action: "reserve",
          quantity: input.quantity,
          reason: input.reason,
          previousStock: inv.currentStock,
          newStock: inv.currentStock,
          previousReserved: inv.reservedStock,
          newReserved,
          userId: ctx.user.id,
          userName: ctx.user.displayName || ctx.user.username,
          notes: input.notes,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          createdAt: new Date(),
        });

        return {
          success: true,
          reservedId,
          quantity: input.quantity,
          newReserved,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to reserve stock",
        });
      }
    }),

  // Release Reserved Stock
  releaseReservedStock: protectedProcedure
    .input(ReleaseReservedStockInput)
    .mutation(async ({ input, ctx }) => {
      try {
        // Get reserved stock record
        const reserved = await db.query.inventoryReservedStock.findFirst({
          where: eq(inventoryReservedStock.id, input.reservedStockId),
        });

        if (!reserved) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Reserved stock record not found",
          });
        }

        // Verify business ownership
        if (reserved.businessId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You do not have permission to release this reservation",
          });
        }

        // Get inventory
        const inv = await db.query.inventory.findFirst({
          where: eq(inventory.id, reserved.inventoryId),
        });

        if (!inv) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Inventory not found",
          });
        }

        const newReserved = inv.reservedStock - reserved.quantity;
        const newAvailable = inv.availableStock + reserved.quantity;

        // Update inventory
        await db
          .update(inventory)
          .set({
            reservedStock: newReserved,
            availableStock: newAvailable,
            updatedAt: new Date(),
          })
          .where(eq(inventory.id, inv.id));

        // Mark reserved stock as inactive
        await db
          .update(inventoryReservedStock)
          .set({
            isActive: 0,
            updatedAt: new Date(),
          })
          .where(eq(inventoryReservedStock.id, input.reservedStockId));

        // Record history
        await db.insert(inventoryHistory).values({
          id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          inventoryId: inv.id,
          productId: reserved.productId,
          businessId: reserved.businessId,
          action: "release",
          quantity: reserved.quantity,
          reason: input.reason || "Reserved stock released",
          previousStock: inv.currentStock,
          newStock: inv.currentStock,
          previousReserved: inv.reservedStock,
          newReserved,
          userId: ctx.user.id,
          userName: ctx.user.displayName || ctx.user.username,
          notes: input.notes,
          referenceType: reserved.referenceType,
          referenceId: reserved.referenceId,
          createdAt: new Date(),
        });

        return {
          success: true,
          quantity: reserved.quantity,
          newReserved,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to release reserved stock",
        });
      }
    }),

  // Get Inventory History
  getHistory: protectedProcedure
    .input(GetInventoryHistoryInput)
    .query(async ({ input, ctx }) => {
      try {
        const whereConditions = [];

        if (input.productId) {
          whereConditions.push(eq(inventoryHistory.productId, input.productId));
        }

        if (input.action) {
          whereConditions.push(eq(inventoryHistory.action, input.action as any));
        }

        const history = await db.query.inventoryHistory.findMany({
          where: whereConditions.length > 0 ? and(...whereConditions) : undefined,
          orderBy: desc(inventoryHistory.createdAt),
          limit: input.limit,
          offset: input.offset,
        });

        return history;
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch inventory history",
        });
      }
    }),

  // Get Inventory Alerts
  getAlerts: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        const alerts = await db.query.inventoryAlerts.findMany({
          where: and(
            eq(inventoryAlerts.businessId, ctx.user.id),
            eq(inventoryAlerts.isActive, 1)
          ),
          orderBy: desc(inventoryAlerts.createdAt),
        });

        return alerts;
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch inventory alerts",
        });
      }
    }),
});
