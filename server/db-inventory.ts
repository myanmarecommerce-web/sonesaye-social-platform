import { db } from "./db";
import { 
  inventory, 
  inventoryHistory, 
  inventoryReservedStock, 
  inventoryAlerts
} from "../drizzle/schema-inventory";
import { products, productVariants } from "../drizzle/schema-marketplace";
import { eq, and, or } from "drizzle-orm";

// ============================================================================
// INVENTORY INITIALIZATION
// ============================================================================

/**
 * Create inventory record for a product
 */
export async function createInventoryForProduct(
  productId: string,
  businessId: string,
  variantId?: string,
  options?: {
    lowStockThreshold?: number;
    reorderQuantity?: number;
    maxStockLevel?: number;
  }
) {
  const invId = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await db.insert(inventory).values({
    id: invId,
    productId,
    variantId,
    businessId,
    currentStock: 0,
    reservedStock: 0,
    availableStock: 0,
    lowStockThreshold: options?.lowStockThreshold || 10,
    reorderQuantity: options?.reorderQuantity || 50,
    maxStockLevel: options?.maxStockLevel || 1000,
    status: "active",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return invId;
}

/**
 * Get inventory by product ID
 */
export async function getInventoryByProductId(
  productId: string,
  variantId?: string
) {
  const inv = await db.query.inventory.findFirst({
    where: and(
      eq(inventory.productId, productId),
      variantId ? eq(inventory.variantId, variantId) : undefined
    ),
    with: {
      product: true,
      variant: true,
    },
  });

  return inv;
}

/**
 * Get all inventory for a business
 */
export async function getInventoryByBusinessId(businessId: string) {
  const invList = await db.query.inventory.findMany({
    where: eq(inventory.businessId, businessId),
    with: {
      product: true,
      variant: true,
    },
  });

  return invList;
}

/**
 * Calculate available stock
 */
export function calculateAvailableStock(
  currentStock: number,
  reservedStock: number
): number {
  return Math.max(0, currentStock - reservedStock);
}

/**
 * Determine inventory status
 */
export function determineInventoryStatus(
  currentStock: number,
  lowStockThreshold: number,
  maxStockLevel: number
): string {
  if (currentStock === 0) return "out_of_stock";
  if (currentStock <= lowStockThreshold) return "low_stock";
  if (currentStock > maxStockLevel) return "overstock";
  return "active";
}

// ============================================================================
// INVENTORY HISTORY
// ============================================================================

/**
 * Get inventory history for a product
 */
export async function getInventoryHistoryByProductId(
  productId: string,
  limit: number = 50,
  offset: number = 0
) {
  const history = await db.query.inventoryHistory.findMany({
    where: eq(inventoryHistory.productId, productId),
    limit,
    offset,
    with: {
      user: true,
    },
  });

  return history;
}

/**
 * Get inventory history by action
 */
export async function getInventoryHistoryByAction(
  action: string,
  limit: number = 50,
  offset: number = 0
) {
  const history = await db.query.inventoryHistory.findMany({
    where: eq(inventoryHistory.action, action as any),
    limit,
    offset,
  });

  return history;
}

// ============================================================================
// RESERVED STOCK
// ============================================================================

/**
 * Get active reserved stock for inventory
 */
export async function getActiveReservedStock(inventoryId: string) {
  const reserved = await db.query.inventoryReservedStock.findMany({
    where: and(
      eq(inventoryReservedStock.inventoryId, inventoryId),
      eq(inventoryReservedStock.isActive, 1)
    ),
  });

  return reserved;
}

/**
 * Get total reserved quantity
 */
export async function getTotalReservedQuantity(inventoryId: string): Promise<number> {
  const reserved = await getActiveReservedStock(inventoryId);
  return reserved.reduce((sum: number, r: any) => sum + r.quantity, 0);
}

/**
 * Get expired reservations
 */
export async function getExpiredReservations() {
  const now = new Date();
  const expired = await db.query.inventoryReservedStock.findMany({
    where: and(
      eq(inventoryReservedStock.isActive, 1),
      or(
        eq(inventoryReservedStock.expiresAt, now)
      )
    ),
  });

  return expired;
}

// ============================================================================
// INVENTORY ALERTS
// ============================================================================

/**
 * Create inventory alert
 */
export async function createInventoryAlert(
  inventoryId: string,
  productId: string,
  businessId: string,
  alertType: string,
  severity: string,
  message: string
) {
  const alertId = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  await db.insert(inventoryAlerts).values({
    id: alertId,
    inventoryId,
    productId,
    businessId,
    alertType,
    severity,
    message,
    isActive: 1,
    isAcknowledged: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return alertId;
}

/**
 * Get active alerts for business
 */
export async function getActiveAlertsByBusinessId(businessId: string) {
  const alerts = await db.query.inventoryAlerts.findMany({
    where: and(
      eq(inventoryAlerts.businessId, businessId),
      eq(inventoryAlerts.isActive, 1)
    ),
    with: {
      inventory: true,
      product: true,
    },
  });

  return alerts;
}

/**
 * Get alert summary for business
 */
export async function getAlertSummaryByBusinessId(businessId: string) {
  const alerts = await getActiveAlertsByBusinessId(businessId);

  return {
    total: alerts.length,
    critical: alerts.filter((alert: any) => alert.severity === "critical").length,
    warning: alerts.filter((alert: any) => alert.severity === "warning").length,
    info: alerts.filter((alert: any) => alert.severity === "info").length,
  };
}

/**
 * Acknowledge alert
 */
export async function acknowledgeAlert(
  alertId: string,
  userId: string
) {
  await db
    .update(inventoryAlerts)
    .set({
      isAcknowledged: 1,
      acknowledgedAt: new Date(),
      acknowledgedBy: userId,
      updatedAt: new Date(),
    })
    .where(eq(inventoryAlerts.id, alertId));
}

// ============================================================================
// INVENTORY SYNC
// ============================================================================

/**
 * Sync inventory with product stock
 * This ensures inventory and product tables stay in sync
 */
export async function syncInventoryWithProduct(productId: string) {
  const prod = await db.query.products.findFirst({
    where: eq(products.id, productId),
  });

  if (!prod) return null;

  const inv = await getInventoryByProductId(productId);

  if (!inv) {
    // Create inventory if it doesn't exist
    return await createInventoryForProduct(productId, prod.businessId);
  }

  // Sync stock quantity
  if (prod.stockQuantity !== inv.currentStock) {
    await db
      .update(inventory)
      .set({
        currentStock: prod.stockQuantity,
        availableStock: calculateAvailableStock(prod.stockQuantity, inv.reservedStock),
        updatedAt: new Date(),
      })
      .where(eq(inventory.id, inv.id));
  }

  return inv.id;
}

/**
 * Sync all product variants with inventory
 */
export async function syncVariantInventory(productId: string) {
  const variants = await db.query.productVariants.findMany({
    where: eq(productVariants.productId, productId),
  });

  for (const variant of variants) {
    const inv = await getInventoryByProductId(productId, variant.id);

    if (!inv) {
      // Create inventory for variant
      await createInventoryForProduct(
        productId,
        "system", // Will be updated with business ID
        variant.id
      );
    } else if (variant.stockQuantity !== inv.currentStock) {
      // Sync variant stock
      await db
        .update(inventory)
        .set({
          currentStock: variant.stockQuantity,
          availableStock: calculateAvailableStock(variant.stockQuantity, inv.reservedStock),
          updatedAt: new Date(),
        })
        .where(eq(inventory.id, inv.id));
    }
  }
}

// ============================================================================
// INVENTORY VALIDATION
// ============================================================================

/**
 * Validate stock operation
 */
export async function validateStockOperation(
  inventoryId: string,
  operation: "in" | "out" | "reserve",
  quantity: number
): Promise<{ valid: boolean; error?: string }> {
  const inv = await db.query.inventory.findFirst({
    where: eq(inventory.id, inventoryId),
  });

  if (!inv) {
    return { valid: false, error: "Inventory not found" };
  }

  if (quantity <= 0) {
    return { valid: false, error: "Quantity must be positive" };
  }

  if (operation === "out" && inv.availableStock < quantity) {
    return {
      valid: false,
      error: `Insufficient stock. Available: ${inv.availableStock}, Requested: ${quantity}`,
    };
  }

  if (operation === "reserve" && inv.availableStock < quantity) {
    return {
      valid: false,
      error: `Cannot reserve. Available: ${inv.availableStock}, Requested: ${quantity}`,
    };
  }

  return { valid: true };
}

/**
 * Check for duplicate operations
 */
export async function checkDuplicateOperation(
  inventoryId: string,
  action: string,
  quantity: number,
  referenceId?: string,
  timeWindowMs: number = 60000
): Promise<boolean> {
  const cutoffTime = new Date(Date.now() - timeWindowMs);

  const whereConditions = [
    eq(inventoryHistory.inventoryId, inventoryId),
    eq(inventoryHistory.action, action as any),
    eq(inventoryHistory.quantity, quantity),
  ];

  if (referenceId) {
    whereConditions.push(eq(inventoryHistory.referenceId, referenceId));
  }

  const duplicate = await db.query.inventoryHistory.findFirst({
    where: and(...whereConditions),
  });

  return !!duplicate;
}
