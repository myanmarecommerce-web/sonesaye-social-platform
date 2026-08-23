import { db } from "../db";
import {
  inventory,
  inventoryHistory,
  inventoryReservedStock,
  inventoryAlerts,
} from "../../drizzle/schema-inventory";
import { eq, and } from "drizzle-orm";
import {
  calculateAvailableStock,
  determineInventoryStatus,
  validateStockOperation,
  checkDuplicateOperation,
  createInventoryAlert,
} from "../db-inventory";

// ============================================================================
// INVENTORY SERVICE - Business Logic & Validation
// ============================================================================

export class InventoryService {
  /**
   * Process stock in operation with validation
   */
  static async processStockIn(
    inventoryId: string,
    quantity: number,
    reason: string,
    userId: string,
    userName: string,
    notes?: string
  ) {
    // Validate operation
    const validation = await validateStockOperation(inventoryId, "in", quantity);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Check for duplicates
    const isDuplicate = await checkDuplicateOperation(
      inventoryId,
      "stock_in",
      quantity
    );
    if (isDuplicate) {
      throw new Error("Duplicate stock in operation detected");
    }

    // Get current inventory
    const inv = await db.query.inventory.findFirst({
      where: eq(inventory.id, inventoryId),
    });

    if (!inv) {
      throw new Error("Inventory not found");
    }

    const previousStock = inv.currentStock;
    const newStock = previousStock + quantity;
    const newAvailable = calculateAvailableStock(newStock, inv.reservedStock);
    const newStatus = determineInventoryStatus(
      newStock,
      inv.lowStockThreshold,
      inv.maxStockLevel
    );

    // Update inventory
    await db
      .update(inventory)
      .set({
        currentStock: newStock,
        availableStock: newAvailable,
        status: newStatus,
        updatedAt: new Date(),
      })
      .where(eq(inventory.id, inventoryId));

    // Record history
    await db.insert(inventoryHistory).values({
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      inventoryId,
      productId: inv.productId,
      businessId: inv.businessId,
      action: "stock_in",
      quantity,
      reason,
      previousStock,
      newStock,
      previousReserved: inv.reservedStock,
      newReserved: inv.reservedStock,
      userId,
      userName,
      notes,
      createdAt: new Date(),
    });

    // Generate alerts if needed
    await this.generateInventoryAlerts(inventoryId, inv, newStock);

    return {
      success: true,
      previousStock,
      newStock,
      quantity,
    };
  }

  /**
   * Process stock out operation with validation
   */
  static async processStockOut(
    inventoryId: string,
    quantity: number,
    reason: string,
    userId: string,
    userName: string,
    notes?: string
  ) {
    // Validate operation
    const validation = await validateStockOperation(inventoryId, "out", quantity);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Check for duplicates
    const isDuplicate = await checkDuplicateOperation(
      inventoryId,
      "stock_out",
      quantity
    );
    if (isDuplicate) {
      throw new Error("Duplicate stock out operation detected");
    }

    // Get current inventory
    const inv = await db.query.inventory.findFirst({
      where: eq(inventory.id, inventoryId),
    });

    if (!inv) {
      throw new Error("Inventory not found");
    }

    // Validate sufficient available stock
    if (inv.availableStock < quantity) {
      throw new Error(
        `Insufficient stock. Available: ${inv.availableStock}, Requested: ${quantity}`
      );
    }

    const previousStock = inv.currentStock;
    const newStock = previousStock - quantity;
    const newAvailable = inv.availableStock - quantity;
    const newStatus = determineInventoryStatus(
      newStock,
      inv.lowStockThreshold,
      inv.maxStockLevel
    );

    // Update inventory
    await db
      .update(inventory)
      .set({
        currentStock: newStock,
        availableStock: newAvailable,
        status: newStatus,
        updatedAt: new Date(),
      })
      .where(eq(inventory.id, inventoryId));

    // Record history
    await db.insert(inventoryHistory).values({
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      inventoryId,
      productId: inv.productId,
      businessId: inv.businessId,
      action: "stock_out",
      quantity,
      reason,
      previousStock,
      newStock,
      previousReserved: inv.reservedStock,
      newReserved: inv.reservedStock,
      userId,
      userName,
      notes,
      createdAt: new Date(),
    });

    // Generate alerts if needed
    await this.generateInventoryAlerts(inventoryId, inv, newStock);

    return {
      success: true,
      previousStock,
      newStock,
      quantity,
    };
  }

  /**
   * Process stock adjustment with validation
   */
  static async processStockAdjustment(
    inventoryId: string,
    newQuantity: number,
    reason: string,
    userId: string,
    userName: string,
    notes?: string
  ) {
    // Get current inventory
    const inv = await db.query.inventory.findFirst({
      where: eq(inventory.id, inventoryId),
    });

    if (!inv) {
      throw new Error("Inventory not found");
    }

    if (newQuantity < 0) {
      throw new Error("Quantity cannot be negative");
    }

    const previousStock = inv.currentStock;
    const adjustment = newQuantity - previousStock;
    const newAvailable = calculateAvailableStock(newQuantity, inv.reservedStock);
    const newStatus = determineInventoryStatus(
      newQuantity,
      inv.lowStockThreshold,
      inv.maxStockLevel
    );

    // Update inventory
    await db
      .update(inventory)
      .set({
        currentStock: newQuantity,
        availableStock: newAvailable,
        status: newStatus,
        updatedAt: new Date(),
      })
      .where(eq(inventory.id, inventoryId));

    // Record history
    await db.insert(inventoryHistory).values({
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      inventoryId,
      productId: inv.productId,
      businessId: inv.businessId,
      action: "adjustment",
      quantity: Math.abs(adjustment),
      reason,
      previousStock,
      newStock: newQuantity,
      previousReserved: inv.reservedStock,
      newReserved: inv.reservedStock,
      userId,
      userName,
      notes,
      createdAt: new Date(),
    });

    // Generate alerts if needed
    await this.generateInventoryAlerts(inventoryId, inv, newQuantity);

    return {
      success: true,
      previousStock,
      newStock: newQuantity,
      adjustment,
    };
  }

  /**
   * Process stock reservation with validation
   */
  static async processStockReservation(
    inventoryId: string,
    quantity: number,
    reason: string,
    userId: string,
    userName: string,
    referenceType?: string,
    referenceId?: string,
    expiresAt?: Date,
    notes?: string
  ) {
    // Validate operation
    const validation = await validateStockOperation(inventoryId, "reserve", quantity);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Get current inventory
    const inv = await db.query.inventory.findFirst({
      where: eq(inventory.id, inventoryId),
    });

    if (!inv) {
      throw new Error("Inventory not found");
    }

    const newReserved = inv.reservedStock + quantity;
    const newAvailable = inv.availableStock - quantity;

    // Update inventory
    await db
      .update(inventory)
      .set({
        reservedStock: newReserved,
        availableStock: newAvailable,
        updatedAt: new Date(),
      })
      .where(eq(inventory.id, inventoryId));

    // Create reserved stock record
    const reservedId = `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    await db.insert(inventoryReservedStock).values({
      id: reservedId,
      inventoryId,
      productId: inv.productId,
      businessId: inv.businessId,
      quantity,
      reason,
      referenceType,
      referenceId,
      userId,
      isActive: 1,
      expiresAt,
      notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Record history
    await db.insert(inventoryHistory).values({
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      inventoryId,
      productId: inv.productId,
      businessId: inv.businessId,
      action: "reserve",
      quantity,
      reason,
      previousStock: inv.currentStock,
      newStock: inv.currentStock,
      previousReserved: inv.reservedStock,
      newReserved,
      userId,
      userName,
      notes,
      referenceType,
      referenceId,
      createdAt: new Date(),
    });

    // Generate alerts if needed
    await this.generateInventoryAlerts(inventoryId, inv, inv.currentStock);

    return {
      success: true,
      reservedId,
      quantity,
      newReserved,
    };
  }

  /**
   * Process stock release with validation
   */
  static async processStockRelease(
    reservedStockId: string,
    userId: string,
    userName: string,
    reason?: string,
    notes?: string
  ) {
    // Get reserved stock record
    const reserved = await db.query.inventoryReservedStock.findFirst({
      where: eq(inventoryReservedStock.id, reservedStockId),
    });

    if (!reserved) {
      throw new Error("Reserved stock record not found");
    }

    if (reserved.isActive === 0) {
      throw new Error("This reservation has already been released");
    }

    // Get inventory
    const inv = await db.query.inventory.findFirst({
      where: eq(inventory.id, reserved.inventoryId),
    });

    if (!inv) {
      throw new Error("Inventory not found");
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
      .where(eq(inventoryReservedStock.id, reservedStockId));

    // Record history
    await db.insert(inventoryHistory).values({
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      inventoryId: inv.id,
      productId: reserved.productId,
      businessId: reserved.businessId,
      action: "release",
      quantity: reserved.quantity,
      reason: reason || "Reserved stock released",
      previousStock: inv.currentStock,
      newStock: inv.currentStock,
      previousReserved: inv.reservedStock,
      newReserved,
      userId,
      userName,
      notes,
      referenceType: reserved.referenceType,
      referenceId: reserved.referenceId,
      createdAt: new Date(),
    });

    return {
      success: true,
      quantity: reserved.quantity,
      newReserved,
    };
  }

  /**
   * Generate inventory alerts based on stock levels
   */
  static async generateInventoryAlerts(
    inventoryId: string,
    inv: any,
    currentStock: number
  ) {
    // Clear existing alerts for this inventory
    await db
      .update(inventoryAlerts)
      .set({ isActive: 0 })
      .where(eq(inventoryAlerts.inventoryId, inventoryId));

    // Generate new alerts based on stock level
    if (currentStock === 0) {
      await createInventoryAlert(
        inventoryId,
        inv.productId,
        inv.businessId,
        "out_of_stock",
        "critical",
        `Product is out of stock`
      );
    } else if (currentStock <= inv.lowStockThreshold) {
      await createInventoryAlert(
        inventoryId,
        inv.productId,
        inv.businessId,
        "low_stock",
        "warning",
        `Stock level is low (${currentStock}/${inv.lowStockThreshold})`
      );
    } else if (currentStock > inv.maxStockLevel) {
      await createInventoryAlert(
        inventoryId,
        inv.productId,
        inv.businessId,
        "overstock",
        "info",
        `Stock level exceeds maximum (${currentStock}/${inv.maxStockLevel})`
      );
    }
  }

  /**
   * Validate inventory consistency
   */
  static async validateInventoryConsistency(inventoryId: string): Promise<{
    valid: boolean;
    errors: string[];
  }> {
    const errors: string[] = [];

    const inv = await db.query.inventory.findFirst({
      where: eq(inventory.id, inventoryId),
    });

    if (!inv) {
      return { valid: false, errors: ["Inventory not found"] };
    }

    // Check available stock calculation
    const expectedAvailable = inv.currentStock - inv.reservedStock;
    if (inv.availableStock !== expectedAvailable) {
      errors.push(
        `Available stock mismatch. Expected: ${expectedAvailable}, Actual: ${inv.availableStock}`
      );
    }

    // Check reserved stock doesn't exceed current stock
    if (inv.reservedStock > inv.currentStock) {
      errors.push(
        `Reserved stock (${inv.reservedStock}) exceeds current stock (${inv.currentStock})`
      );
    }

    // Check low stock threshold is reasonable
    if (inv.lowStockThreshold < 0) {
      errors.push("Low stock threshold cannot be negative");
    }

    // Check max stock level is reasonable
    if (inv.maxStockLevel < inv.lowStockThreshold) {
      errors.push(
        "Max stock level should be greater than low stock threshold"
      );
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Auto-release expired reservations
   */
  static async releaseExpiredReservations() {
    const now = new Date();

    const expiredReservations = await db.query.inventoryReservedStock.findMany({
      where: and(
        eq(inventoryReservedStock.isActive, 1)
      ),
    });

    const released = [];

    for (const reserved of expiredReservations) {
      if (reserved.expiresAt && reserved.expiresAt < now) {
        try {
          await this.processStockRelease(
            reserved.id,
            "system",
            "System",
            "Automatic release of expired reservation"
          );
          released.push(reserved.id);
        } catch (error) {
          console.error(`Failed to release expired reservation ${reserved.id}:`, error);
        }
      }
    }

    return {
      released: released.length,
      ids: released,
    };
  }
}
