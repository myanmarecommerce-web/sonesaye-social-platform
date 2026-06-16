import { db } from '../db';
import { digitalProducts } from '../../drizzle/schema-creator-economy';
import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export class DigitalProductService {
  /**
   * Create digital product
   */
  static async createProduct(creatorId: string, data: {
    name: string;
    description?: string;
    price: string;
    fileUrl: string;
    fileSize: number;
    category?: string;
  }) {
    try {
      const id = `dprod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const downloadUrl = `${process.env.VITE_FRONTEND_FORGE_API_URL}/download/${id}`;

      const product = await db.insert(digitalProducts).values({
        id,
        creatorId,
        name: data.name,
        description: data.description,
        price: data.price,
        fileUrl: data.fileUrl,
        fileSize: data.fileSize,
        downloadUrl,
        category: data.category,
        sales: 0,
        revenue: '0',
        active: true,
      }).returning();

      return product[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create digital product',
      });
    }
  }

  /**
   * Get products by creator
   */
  static async getProductsByCreator(creatorId: string, limit: number = 20, offset: number = 0) {
    try {
      const products = await db.query.digitalProducts.findMany({
        where: eq(digitalProducts.creatorId, creatorId),
        limit,
        offset,
      });

      return products;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch digital products',
      });
    }
  }

  /**
   * Get product by ID
   */
  static async getProductById(productId: string) {
    try {
      const product = await db.query.digitalProducts.findFirst({
        where: eq(digitalProducts.id, productId),
      });

      if (!product) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Digital product not found',
        });
      }

      return product;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch digital product',
      });
    }
  }

  /**
   * Update product
   */
  static async updateProduct(productId: string, data: {
    name?: string;
    description?: string;
    price?: string;
    category?: string;
    active?: boolean;
  }) {
    try {
      const product = await db.update(digitalProducts)
        .set({
          name: data.name,
          description: data.description,
          price: data.price,
          category: data.category,
          active: data.active,
          updatedAt: new Date(),
        })
        .where(eq(digitalProducts.id, productId))
        .returning();

      if (!product.length) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Digital product not found',
        });
      }

      return product[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update digital product',
      });
    }
  }

  /**
   * Record purchase
   */
  static async recordPurchase(productId: string, price: string) {
    try {
      const product = await db.query.digitalProducts.findFirst({
        where: eq(digitalProducts.id, productId),
      });

      if (!product) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Digital product not found',
        });
      }

      const newRevenue = (parseFloat(product.revenue) + parseFloat(price)).toString();

      const updated = await db.update(digitalProducts)
        .set({
          sales: (product.sales || 0) + 1,
          revenue: newRevenue,
          updatedAt: new Date(),
        })
        .where(eq(digitalProducts.id, productId))
        .returning();

      return updated[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to record purchase',
      });
    }
  }

  /**
   * Get products by category
   */
  static async getProductsByCategory(category: string, limit: number = 20, offset: number = 0) {
    try {
      const products = await db.query.digitalProducts.findMany({
        where: eq(digitalProducts.category, category),
        limit,
        offset,
      });

      return products;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch products by category',
      });
    }
  }

  /**
   * Get top selling products
   */
  static async getTopSellingProducts(limit: number = 10) {
    try {
      const products = await db.query.digitalProducts.findMany({
        where: eq(digitalProducts.active, true),
        limit,
        orderBy: (products: any) => [products.sales],
      });

      return products;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch top selling products',
      });
    }
  }

  /**
   * Delete product
   */
  static async deleteProduct(productId: string) {
    try {
      await db.update(digitalProducts)
        .set({
          active: false,
          updatedAt: new Date(),
        })
        .where(eq(digitalProducts.id, productId));

      return { success: true };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete digital product',
      });
    }
  }

  /**
   * Get product statistics
   */
  static async getProductStats(productId: string) {
    try {
      const product = await db.query.digitalProducts.findFirst({
        where: eq(digitalProducts.id, productId),
      });

      if (!product) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Digital product not found',
        });
      }

      return {
        sales: product.sales || 0,
        revenue: product.revenue || '0',
        averagePrice: product.price,
        category: product.category,
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch product statistics',
      });
    }
  }

  /**
   * Get all products (alias for getProductsByCreator)
   */
  static async getProducts(creatorId: string, limit: number = 20, offset: number = 0) {
    return this.getProductsByCreator(creatorId, limit, offset);
  }

  /**
   * Purchase digital product
   */
  static async purchaseProduct(userId: string, productId: string) {
    try {
      const product = await db.query.digitalProducts.findFirst({
        where: eq(digitalProducts.id, productId),
      });

      if (!product) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Digital product not found',
        });
      }

      // Update product sales
      const updated = await db.update(digitalProducts)
        .set({
          sales: (product.sales || 0) + 1,
          updatedAt: new Date(),
        })
        .where(eq(digitalProducts.id, productId))
        .returning();

      return {
        productId,
        userId,
        downloadUrl: product.downloadUrl,
        purchasedAt: new Date(),
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to purchase digital product',
      });
    }
  }
}
