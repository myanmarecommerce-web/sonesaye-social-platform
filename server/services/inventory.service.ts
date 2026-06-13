import { db } from '../db';
import {
  inventory,
  warehouses,
  stockMovements,
} from '../../drizzle/schema-business-suite';
import { eq, and, lt, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export class InventoryService {
  /**
   * Create warehouse
   */
  static async createWarehouse(userId: string, data: {
    name: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    capacity?: number;
    isDefault?: boolean;
  }) {
    const warehouse = await db.insert(warehouses).values({
      id: uuidv4(),
      userId,
      name: data.name,
      address: data.address,
      city: data.city,
      state: data.state,
      country: data.country,
      capacity: data.capacity,
      isDefault: data.isDefault || false,
    }).returning();

    return warehouse[0];
  }

  /**
   * Get warehouses for user
   */
  static async getWarehouses(userId: string) {
    const results = await db.select()
      .from(warehouses)
      .where(eq(warehouses.userId, userId))
      .orderBy(desc(warehouses.createdAt));

    return results;
  }

  /**
   * Create inventory item
   */
  static async createInventoryItem(userId: string, data: {
    productId: string;
    warehouseId?: string;
    quantity: number;
    reorderLevel?: number;
    reorderQuantity?: number;
  }) {
    const item = await db.insert(inventory).values({
      id: uuidv4(),
      userId,
      productId: data.productId,
      warehouseId: data.warehouseId,
      quantity: data.quantity,
      reorderLevel: data.reorderLevel || 10,
      reorderQuantity: data.reorderQuantity || 50,
      status: data.quantity > (data.reorderLevel || 10) ? 'in_stock' : 'low_stock',
    }).returning();

    return item[0];
  }

  /**
   * Get inventory item
   */
  static async getInventoryItem(itemId: string) {
    const result = await db.select().from(inventory).where(eq(inventory.id, itemId));
    return result[0] || null;
  }

  /**
   * Get inventory for product
   */
  static async getProductInventory(userId: string, productId: string) {
    const results = await db.select()
      .from(inventory)
      .where(
        and(
          eq(inventory.userId, userId),
          eq(inventory.productId, productId)
        )
      );

    return results;
  }

  /**
   * Update inventory quantity
   */
  static async updateInventoryQuantity(itemId: string, quantity: number) {
    const item = await this.getInventoryItem(itemId);
    if (!item) throw new Error('Inventory item not found');

    const status = quantity > (item.reorderLevel || 10) ? 'in_stock' : 
                   quantity === 0 ? 'out_of_stock' : 'low_stock';

    const result = await db.update(inventory)
      .set({
        quantity,
        status,
        updatedAt: new Date(),
      })
      .where(eq(inventory.id, itemId))
      .returning();

    return result[0];
  }

  /**
   * Reserve stock
   */
  static async reserveStock(itemId: string, quantity: number, reference?: string) {
    const item = await this.getInventoryItem(itemId);
    if (!item) throw new Error('Inventory item not found');
    if (item.quantity < quantity) throw new Error('Insufficient stock');

    const newQuantity = item.quantity - quantity;
    await this.updateInventoryQuantity(itemId, newQuantity);

    await db.insert(stockMovements).values({
      id: uuidv4(),
      inventoryId: itemId,
      movementType: 'out',
      quantity,
      reason: 'reservation',
      reference,
    });

    return { success: true, newQuantity };
  }

  /**
   * Release reserved stock
   */
  static async releaseStock(itemId: string, quantity: number, reference?: string) {
    const item = await this.getInventoryItem(itemId);
    if (!item) throw new Error('Inventory item not found');

    const newQuantity = item.quantity + quantity;
    await this.updateInventoryQuantity(itemId, newQuantity);

    await db.insert(stockMovements).values({
      id: uuidv4(),
      inventoryId: itemId,
      movementType: 'in',
      quantity,
      reason: 'release',
      reference,
    });

    return { success: true, newQuantity };
  }

  /**
   * Transfer stock between warehouses
   */
  static async transferStock(
    fromItemId: string,
    toItemId: string,
    quantity: number
  ) {
    const fromItem = await this.getInventoryItem(fromItemId);
    const toItem = await this.getInventoryItem(toItemId);

    if (!fromItem || !toItem) throw new Error('Inventory items not found');
    if (fromItem.quantity < quantity) throw new Error('Insufficient stock in source warehouse');

    // Deduct from source
    await this.updateInventoryQuantity(fromItemId, fromItem.quantity - quantity);
    await db.insert(stockMovements).values({
      id: uuidv4(),
      inventoryId: fromItemId,
      movementType: 'transfer',
      quantity,
      reason: 'warehouse_transfer',
      reference: toItemId,
    });

    // Add to destination
    await this.updateInventoryQuantity(toItemId, toItem.quantity + quantity);
    await db.insert(stockMovements).values({
      id: uuidv4(),
      inventoryId: toItemId,
      movementType: 'transfer',
      quantity,
      reason: 'warehouse_transfer',
      reference: fromItemId,
    });

    return { success: true };
  }

  /**
   * Adjust stock (inventory audit)
   */
  static async adjustStock(itemId: string, adjustmentQuantity: number, reason: string) {
    const item = await this.getInventoryItem(itemId);
    if (!item) throw new Error('Inventory item not found');

    const newQuantity = Math.max(0, item.quantity + adjustmentQuantity);
    await this.updateInventoryQuantity(itemId, newQuantity);

    await db.insert(stockMovements).values({
      id: uuidv4(),
      inventoryId: itemId,
      movementType: 'adjustment',
      quantity: Math.abs(adjustmentQuantity),
      reason,
    });

    return { success: true, newQuantity };
  }

  /**
   * Get low stock items
   */
  static async getLowStockItems(userId: string) {
    const results = await db.select()
      .from(inventory)
      .where(
        and(
          eq(inventory.userId, userId),
          lt(inventory.quantity, inventory.reorderLevel)
        )
      )
      .orderBy(inventory.quantity);

    return results;
  }

  /**
   * Get stock movement history
   */
  static async getStockMovementHistory(itemId: string, limit = 100) {
    const results = await db.select()
      .from(stockMovements)
      .where(eq(stockMovements.inventoryId, itemId))
      .limit(limit)
      .orderBy(desc(stockMovements.createdAt));

    return results;
  }

  /**
   * Get inventory valuation
   */
  static async getInventoryValuation(userId: string) {
    const items = await db.select()
      .from(inventory)
      .where(eq(inventory.userId, userId));

    let totalValue = 0;
    let totalItems = 0;

    items.forEach((item: any) => {
      totalItems += item.quantity || 0;
      // Note: In production, would fetch product cost from products table
      // For now, using placeholder
      totalValue += (item.quantity || 0) * 10; // Placeholder: $10 per unit
    });

    return {
      totalItems,
      totalValue,
      itemCount: items.length,
    };
  }

  /**
   * Get inventory summary
   */
  static async getInventorySummary(userId: string) {
    const items = await db.select()
      .from(inventory)
      .where(eq(inventory.userId, userId));

    const summary = {
      totalItems: items.length,
      totalQuantity: items.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0),
      inStock: items.filter((item: any) => item.status === 'in_stock').length,
      lowStock: items.filter((item: any) => item.status === 'low_stock').length,
      outOfStock: items.filter((item: any) => item.status === 'out_of_stock').length,
    };

    return summary;
  }
}
