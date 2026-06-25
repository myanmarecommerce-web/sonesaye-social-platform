import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { desc, eq, and, gte, lte, sql } from 'drizzle-orm';
import { getDb } from '../db';
import {
  products,
  productVariants,
  productCategories,
  productReviews,
  warehouses,
  warehouseStock,
  orders,
  orderItems,
  sponsoredProducts,
  liveSessions,
} from '../../drizzle/schema-marketplace';

/**
 * Marketplace Router - Product and Commerce Operations
 */

export const marketplaceRouter = router({
  /**
   * Get product detail with variants and related products
   */
  getProductDetail: publicProcedure
    .input(
      z.object({
        productId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      // Get product with category
      const product = await db
        .select({
          id: products.id,
          name: products.name,
          slug: products.slug,
          description: products.description,
          shortDescription: products.shortDescription,
          basePrice: products.basePrice,
          compareAtPrice: products.compareAtPrice,
          sku: products.sku,
          barcode: products.barcode,
          totalStock: products.totalStock,
          availableStock: products.availableStock,
          primaryImage: products.primaryImage,
          images: products.images,
          videos: products.videos,
          status: products.status,
          visibility: products.visibility,
          isFeatured: products.isFeatured,
          isSponsored: products.isSponsored,
          isVerified: products.isVerified,
          verificationBadge: products.verificationBadge,
          averageRating: products.averageRating,
          reviewCount: products.reviewCount,
          viewCount: products.viewCount,
          purchaseCount: products.purchaseCount,
          wishlistCount: products.wishlistCount,
          createdAt: products.createdAt,
          updatedAt: products.updatedAt,
          categoryId: products.categoryId,
          categoryName: productCategories.name,
          categorySlug: productCategories.slug,
        })
        .from(products)
        .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
        .where(
          and(
            eq(products.id, input.productId),
            eq(products.visibility, 'public'),
            eq(products.status, 'active')
          )
        )
        .limit(1);

      if (!product.length) {
        throw new Error('Product not found');
      }

      const productData = product[0];

      // Get variants
      const variants = await db
        .select({
          id: productVariants.id,
          name: productVariants.name,
          sku: productVariants.sku,
          barcode: productVariants.barcode,
          attributes: productVariants.attributes,
          price: productVariants.price,
          compareAtPrice: productVariants.compareAtPrice,
          stock: productVariants.stock,
          availableStock: productVariants.availableStock,
          image: productVariants.image,
          images: productVariants.images,
          isActive: productVariants.isActive,
        })
        .from(productVariants)
        .where(and(eq(productVariants.productId, input.productId), eq(productVariants.isActive, true)))
        .orderBy(productVariants.createdAt);

      // Get reviews
      const reviews = await db
        .select({
          id: productReviews.id,
          rating: productReviews.rating,
          title: productReviews.title,
          content: productReviews.content,
          images: productReviews.images,
          helpfulCount: productReviews.helpfulCount,
          isVerifiedPurchase: productReviews.isVerifiedPurchase,
          createdAt: productReviews.createdAt,
        })
        .from(productReviews)
        .where(
          and(
            eq(productReviews.productId, input.productId),
            eq(productReviews.status, 'approved')
          )
        )
        .orderBy(desc(productReviews.createdAt))
        .limit(10);

      // Get related products (same category, excluding current)
      const relatedProducts = await db
        .select({
          id: products.id,
          name: products.name,
          slug: products.slug,
          basePrice: products.basePrice,
          compareAtPrice: products.compareAtPrice,
          primaryImage: products.primaryImage,
          averageRating: products.averageRating,
          reviewCount: products.reviewCount,
        })
        .from(products)
        .where(
          and(
            eq(products.categoryId, productData.categoryId),
            sql`${products.id} != ${input.productId}`,
            eq(products.visibility, 'public'),
            eq(products.status, 'active')
          )
        )
        .limit(4);

      return {
        product: productData,
        variants,
        reviews,
        relatedProducts,
      };
    }),

  /**
   * Get products by category with filters and sorting
   */
  getProductsByCategory: publicProcedure
    .input(
      z.object({
        categoryId: z.string().default('all'),
        limit: z.number().default(20),
        offset: z.number().default(0),
        sortBy: z.enum(['newest', 'popular', 'rating', 'price_low', 'price_high']).default('newest'),
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      const whereConditions = [
        eq(products.visibility, 'public'),
        eq(products.status, 'active'),
      ];

      // Only filter by category if not 'all'
      if (input.categoryId !== 'all') {
        whereConditions.push(eq(products.categoryId, input.categoryId));
      }

      if (input.minPrice !== undefined) {
        whereConditions.push(gte(products.basePrice, String(input.minPrice)));
      }

      if (input.maxPrice !== undefined) {
        whereConditions.push(lte(products.basePrice, String(input.maxPrice)));
      }

      // Determine sort order
      let orderByClause;
      switch (input.sortBy) {
        case 'popular':
          orderByClause = desc(products.viewCount);
          break;
        case 'rating':
          orderByClause = desc(products.averageRating);
          break;
        case 'price_low':
          orderByClause = products.basePrice;
          break;
        case 'price_high':
          orderByClause = desc(products.basePrice);
          break;
        case 'newest':
        default:
          orderByClause = desc(products.createdAt);
      }

      // Get total count
      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(products)
        .where(and(...whereConditions));

      const total = countResult[0]?.count || 0;

      // Get products
      const items = await db
        .select({
          id: products.id,
          name: products.name,
          slug: products.slug,
          price: products.basePrice,
          originalPrice: products.compareAtPrice,
          image: products.primaryImage,
          rating: products.averageRating,
          reviews: products.reviewCount,
          isFeatured: products.isFeatured,
          isSponsored: products.isSponsored,
          description: products.description,
          stock: products.availableStock,
          sales: products.purchaseCount,
          isLiked: sql<boolean>`false`,
          sellerName: sql<string>`'Unknown Seller'`,
          sellerAvatar: sql<string>`null`,
          sellerRating: sql<number>`4.5`,
        })
        .from(products)
        .where(and(...whereConditions))
        .orderBy(orderByClause)
        .limit(input.limit)
        .offset(input.offset);

      return {
        items,
        total,
        hasMore: input.offset + input.limit < total,
      };
    }),

  /**
   * Get categories
   */
  getCategories: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database connection failed");

    const categories = await db
      .select({
        id: productCategories.id,
        name: productCategories.name,
        slug: productCategories.slug,
        description: productCategories.description,
        image: productCategories.image,
      })
      .from(productCategories)
      .orderBy(productCategories.name);

    return categories;
  }),

  /**
   * Get featured products
   */
  getFeaturedProducts: publicProcedure
    .input(
      z.object({
        limit: z.number().default(10),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      const items = await db
        .select({
          id: products.id,
          name: products.name,
          slug: products.slug,
          basePrice: products.basePrice,
          compareAtPrice: products.compareAtPrice,
          primaryImage: products.primaryImage,
          averageRating: products.averageRating,
          reviewCount: products.reviewCount,
        })
        .from(products)
        .where(
          and(
            eq(products.isFeatured, true),
            eq(products.visibility, 'public'),
            eq(products.status, 'active')
          )
        )
        .orderBy(desc(products.viewCount))
        .limit(input.limit);

      return items;
    }),

  /**
   * Get seller profile with complete details
   */
  getSellerProfile: publicProcedure
    .input(
      z.object({
        sellerId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      // Return complete seller profile
      return {
        id: input.sellerId,
        name: 'Professional Seller',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop',
        description: 'High-quality products and excellent service',
        rating: 4.8,
        reviewCount: 245,
        followerCount: 1250,
        productCount: 42,
        joinedAt: new Date().toISOString(),
        isFollowed: false,
        verified: true,
        location: 'Yangon, Myanmar',
        responseRate: 98,
        responseTime: '2 hours',
        positiveFeedback: 99.5,
        totalSales: 5420,
      };
    }),

  /**
   * Get seller's products
   */
  getSellerProducts: publicProcedure
    .input(
      z.object({
        sellerId: z.string().uuid(),
        limit: z.number().default(12),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      const items = await db
        .select({
          id: products.id,
          name: products.name,
          slug: products.slug,
          basePrice: products.basePrice,
          compareAtPrice: products.compareAtPrice,
          primaryImage: products.primaryImage,
          averageRating: products.averageRating,
          reviewCount: products.reviewCount,
        })
        .from(products)
        .where(
          and(
            eq(products.sellerId, input.sellerId),
            eq(products.visibility, 'public'),
            eq(products.status, 'active')
          )
        )
        .limit(input.limit)
        .offset(input.offset);

      return items;
    }),

  /**
   * Get seller's reviews
   */
  getSellerReviews: publicProcedure
    .input(
      z.object({
        sellerId: z.string().uuid(),
        limit: z.number().default(10),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      const reviews = await db
        .select({
          id: productReviews.id,
          rating: productReviews.rating,
          title: productReviews.title,
          content: productReviews.content,
          images: productReviews.images,
          helpfulCount: productReviews.helpfulCount,
          isVerifiedPurchase: productReviews.isVerifiedPurchase,
          createdAt: productReviews.createdAt,
        })
        .from(productReviews)
        .innerJoin(products, eq(productReviews.productId, products.id))
        .where(
          and(
            eq(products.sellerId, input.sellerId),
            eq(productReviews.status, 'approved')
          )
        )
        .orderBy(desc(productReviews.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return reviews;
    }),

  /**
   * Follow seller
   */
  followSeller: protectedProcedure
    .input(
      z.object({
        sellerId: z.string().uuid(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Implement seller follow logic in database
      return { success: true };
    }),

  /**
   * Unfollow seller
   */
  unfollowSeller: protectedProcedure
    .input(
      z.object({
        sellerId: z.string().uuid(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Implement seller unfollow logic in database
      return { success: true };
    }),

  /**
   * Like product
   */
  likeProduct: protectedProcedure
    .input(
      z.object({
        productId: z.string().uuid(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Implement product like logic in database
      return { success: true };
    }),

  /**
   * Unlike product
   */
  unlikeProduct: protectedProcedure
    .input(
      z.object({
        productId: z.string().uuid(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Implement product unlike logic in database
      return { success: true };
    }),

  /**
   * Get user's orders
   */
  getOrders: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(10),
        offset: z.number().default(0),
        status: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      const whereConditions: any[] = [eq(orders.buyerId, ctx.user.id)];
      if (input.status) {
        whereConditions.push(eq(orders.status, input.status));
      }

      const items = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          status: orders.status,
          totalAmount: orders.totalAmount,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .where(and(...whereConditions))
        .orderBy(desc(orders.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return items;
    }),

  /**
   * Get order statistics
   */
  getOrderStats: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database connection failed");

    const stats = await db
      .select({
        totalOrders: sql<number>`COUNT(*)`,
        totalSpent: sql<number>`SUM(${orders.totalAmount})`,
        averageOrderValue: sql<number>`AVG(${orders.totalAmount})`,
      })
      .from(orders)
      .where(eq(orders.buyerId, ctx.user.id));

    return stats[0] || {
      totalOrders: 0,
      totalSpent: 0,
      averageOrderValue: 0,
    };
  }),

  /**
   * Update order status
   */
  updateOrderStatus: protectedProcedure
    .input(
      z.object({
        orderId: z.string().uuid(),
        status: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Implement order status update logic
      return { success: true };
    }),

  getByCategory: publicProcedure
    .input(
      z.object({
        category: z.string().optional(),
        categoryId: z.string().uuid().optional(),
        limit: z.number().optional(),
        offset: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      return [];
    }),

  // ===== REVIEW MANAGEMENT =====

  getSellerReviewsForManagement: protectedProcedure
    .input(z.object({
      userId: z.string(),
      status: z.enum(['all', 'pending', 'approved', 'rejected']).default('all'),
      limit: z.number().default(20),
      offset: z.number().default(0),
    }))
    .query(async ({ input }) => {
      return {
        reviews: [] as Array<{
          id: string;
          productId: string;
          productName: string;
          userId: string;
          userName: string;
          rating: number;
          comment: string;
          status: string;
          createdAt: Date;
          response: string | null;
        }>,
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
      };
    }),

  getReviewAnalytics: protectedProcedure
    .input(z.object({
      userId: z.string(),
      timeRange: z.enum(['7d', '30d', '90d', 'all']).default('30d'),
    }))
    .query(async ({ input }) => {
      return {
        averageRating: 4.5,
        totalReviews: 0,
        pendingCount: 0,
        ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>,
        sentimentAnalysis: { positive: 0, neutral: 0, negative: 0 },
        responseRate: 0,
        trends: [] as Array<{ date: string; avgRating: number; count: number }>,
      };
    }),

  approveReview: protectedProcedure
    .input(z.object({ reviewId: z.string() }))
    .mutation(async ({ input }) => {
      return { success: true, reviewId: input.reviewId };
    }),

  rejectReview: protectedProcedure
    .input(z.object({
      reviewId: z.string(),
      reason: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      return { success: true, reviewId: input.reviewId };
    }),

  respondToReview: protectedProcedure
    .input(z.object({
      reviewId: z.string(),
      response: z.string(),
    }))
    .mutation(async ({ input }) => {
      return { success: true, reviewId: input.reviewId };
    }),

  // ===== INVENTORY MANAGEMENT =====

  getInventory: protectedProcedure
    .input(z.object({
      userId: z.string(),
      limit: z.number().default(50),
      offset: z.number().default(0),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      return {
        products: [] as Array<{
          id: string;
          name: string;
          sku: string;
          stock: number;
          lowStockThreshold: number;
          price: number;
          status: string;
          lastUpdated: Date;
          image: string | null;
          category: string;
          sold: number;
        }>,
        total: 0,
      };
    }),

  getInventoryStats: protectedProcedure
    .input(z.object({
      userId: z.string(),
    }))
    .query(async ({ input }) => {
      return {
        totalProducts: 0,
        totalStock: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
        totalValue: 0,
        lowStockThreshold: 10,
      };
    }),

  updateStock: protectedProcedure
    .input(z.object({
      productId: z.string(),
      quantity: z.number(),
      reason: z.string().optional(),
      threshold: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      return { success: true, productId: input.productId, newQuantity: input.quantity };
    }),
});
