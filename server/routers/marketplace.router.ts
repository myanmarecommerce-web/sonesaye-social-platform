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
            // @ts-ignore - SQL condition
            sql`${products.id} != ${input.productId}`,
            eq(products.visibility, 'public'),
            eq(products.status, 'active')
          )
        )
        .orderBy(desc(products.viewCount))
        .limit(6);

      // Increment view count
      await db
        .update(products)
        .set({ viewCount: sql`${products.viewCount} + 1` })
        .where(eq(products.id, input.productId));

      return {
        product: productData,
        variants,
        reviews,
        relatedProducts,
      };
    }),

  /**
   * Get products by category with filtering and pagination
   */
  getProductsByCategory: publicProcedure
    .input(
      z.object({
        categorySlug: z.string(),
        page: z.number().int().positive().default(1),
        limit: z.number().int().positive().max(100).default(20),
        sortBy: z.enum(['newest', 'popular', 'rating', 'price_low', 'price_high']).default('newest'),
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");
      const offset = (input.page - 1) * input.limit;

      // Get category
      const category = await db
        .select()
        .from(productCategories)
        .where(eq(productCategories.slug, input.categorySlug))
        .limit(1);

      if (!category.length) {
        throw new Error('Category not found');
      }

      const categoryId = category[0].id;

      // Build where clause
      const whereConditions = [
        eq(products.categoryId, categoryId),
        eq(products.visibility, 'public'),
        eq(products.status, 'active'),
      ];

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
          basePrice: products.basePrice,
          compareAtPrice: products.compareAtPrice,
          primaryImage: products.primaryImage,
          averageRating: products.averageRating,
          reviewCount: products.reviewCount,
          isFeatured: products.isFeatured,
          isSponsored: products.isSponsored,
        })
        .from(products)
        .where(and(...whereConditions))
        .orderBy(orderByClause)
        .limit(input.limit)
        .offset(offset);

      return {
        items,
        pagination: {
          page: input.page,
          limit: input.limit,
          total,
          pages: Math.ceil(total / input.limit),
        },
      };
    }),

  /**
   * Search products
   */
  searchProducts: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(100),
        page: z.number().int().positive().default(1),
        limit: z.number().int().positive().max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");
      const offset = (input.page - 1) * input.limit;

      // Search by name or description
      const searchQuery = `%${input.query}%`;

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(products)
        .where(
          and(
            sql`(${products.name} ILIKE ${searchQuery} OR ${products.description} ILIKE ${searchQuery})`,
            eq(products.visibility, 'public'),
            eq(products.status, 'active')
          )
        );

      const total = countResult[0]?.count || 0;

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
            sql`(${products.name} ILIKE ${searchQuery} OR ${products.description} ILIKE ${searchQuery})`,
            eq(products.visibility, 'public'),
            eq(products.status, 'active')
          )
        )
        .orderBy(desc(products.viewCount))
        .limit(input.limit)
        .offset(offset);

      return {
        items,
        pagination: {
          page: input.page,
          limit: input.limit,
          total,
          pages: Math.ceil(total / input.limit),
        },
      };
    }),

  /**
   * Get all categories
   */
  getCategories: publicProcedure.query(async () => {
    const db = await getDb();
      if (!db) throw new Error("Database connection failed");

    const categories = await db
      .select({
        id: productCategories.id,
        name: productCategories.name,
        slug: productCategories.slug,
        image: productCategories.image,
        displayOrder: productCategories.displayOrder,
      })
      .from(productCategories)
      .where(eq(productCategories.isActive, true))
      .orderBy(productCategories.displayOrder);

    return categories;
  }),

  /**
   * Get featured products
   */
  getFeaturedProducts: publicProcedure
    .input(
      z.object({
        limit: z.number().int().positive().max(50).default(12),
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
          isFeatured: products.isFeatured,
          isSponsored: products.isSponsored,
        })
        .from(products)
        .where(
          and(
            eq(products.isFeatured, true),
            eq(products.visibility, 'public'),
            eq(products.status, 'active')
          )
        )
        .orderBy(desc(products.createdAt))
        .limit(input.limit);

      return items;
    }),

  /**
   * Add product review (protected)
   */
  addReview: protectedProcedure
    .input(
      z.object({
        productId: z.string().uuid(),
        rating: z.number().int().min(1).max(5),
        title: z.string().max(255).optional(),
        content: z.string().max(5000).optional(),
        images: z.array(z.string().url()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      // Verify user has purchased this product
      const purchase = await db
        .select()
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .where(
          and(
            eq(orders.buyerId, ctx.user.id),
            // Check if product variant belongs to this product
            sql`EXISTS (SELECT 1 FROM ${productVariants} WHERE ${productVariants.id} = ${orderItems.variantId} AND ${productVariants.productId} = ${input.productId})`
          )
        )
        .limit(1);

      if (!purchase.length) {
        throw new Error('You can only review products you have purchased');
      }

      // Create review
      const review = await db
        .insert(productReviews)
        .values({
          productId: input.productId,
          buyerId: ctx.user.id,
          rating: input.rating,
          title: input.title,
          content: input.content,
          images: input.images || [],
          isVerifiedPurchase: true,
          status: 'pending',
        })
        .returning();

      // Update product rating
      const allReviews = await db
        .select({
          avgRating: sql<number>`AVG(${productReviews.rating})`,
          count: sql<number>`COUNT(*)`,
        })
        .from(productReviews)
        .where(
          and(
            eq(productReviews.productId, input.productId),
            eq(productReviews.status, 'approved')
          )
        );

      if (allReviews.length > 0) {
        await db
          .update(products)
          .set({
            averageRating: String(allReviews[0].avgRating),
            reviewCount: allReviews[0].count,
          })
          .where(eq(products.id, input.productId));
      }

      return review[0];
    }),

  /**
   * Get seller profile with stats
   */
  getSellerProfile: publicProcedure
    .input(
      z.object({
        sellerId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database connection failed");

      // Get seller stats
      const stats = await db
        .select({
          totalProducts: sql<number>`COUNT(DISTINCT ${products.id})`,
          totalReviews: sql<number>`COUNT(DISTINCT ${productReviews.id})`,
          avgRating: sql<number>`AVG(${products.averageRating})`,
          totalSales: sql<number>`COUNT(DISTINCT ${orders.id})`,
        })
        .from(products)
        .leftJoin(productReviews, eq(products.id, productReviews.productId))
        .leftJoin(orders, eq(products.sellerId, orders.sellerId))
        .where(eq(products.sellerId, input.sellerId));

      return {
        sellerId: input.sellerId,
        stats: stats[0] || {
          totalProducts: 0,
          totalReviews: 0,
          avgRating: 0,
          totalSales: 0,
        },
      };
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
});
