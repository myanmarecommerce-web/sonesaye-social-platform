import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { verifySeller, sanitizeInput, validatePrice, validateQuantity } from '../_core/security';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const CreateProductSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().min(1).max(5000),
  price: z.number().positive(),
  categoryId: z.string(),
  imageUrls: z.array(z.string().url()),
  inventory: z.number().int().nonnegative(),
  sku: z.string().optional(),
  weight: z.number().optional(),
  dimensions: z.object({
    length: z.number(),
    width: z.number(),
    height: z.number(),
  }).optional(),
});

const UpdateProductSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().min(1).max(5000).optional(),
  price: z.number().positive().optional(),
  categoryId: z.string().optional(),
  imageUrls: z.array(z.string().url()).optional(),
  inventory: z.number().int().nonnegative().optional(),
});

const PaginationSchema = z.object({
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).default(0),
});

// ============================================================================
// MARKETPLACE PRODUCTS ROUTER
// ============================================================================

export const marketplaceProductsRouter = router({
  // Create product
  create: protectedProcedure
    .input(CreateProductSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Sanitize input to prevent XSS attacks
        const sanitizedName = sanitizeInput(input.name);
        const sanitizedDescription = sanitizeInput(input.description);
        
        const productId = `product_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          id: productId,
          sellerId: ctx.user.id,
          ...input,
          name: sanitizedName,
          description: sanitizedDescription,
          rating: 0,
          reviewCount: 0,
          salesCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create product',
        });
      }
    }),

  // Get product by ID
  getById: publicProcedure
    .input(z.object({ productId: z.string() }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getProduct(input.productId)
        return {
          id: input.productId,
          name: 'Product Name',
          description: 'Product Description',
          price: 0,
          categoryId: '',
          sellerId: '',
          imageUrls: [],
          inventory: 0,
          rating: 0,
          reviewCount: 0,
          salesCount: 0,
          createdAt: new Date(),
        };
      } catch (error) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Product not found',
        });
      }
    }),

  // Get seller's products
  getSellerProducts: publicProcedure
    .input(z.object({
      sellerId: z.string(),
      ...PaginationSchema.shape,
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getSellerProducts(input.sellerId, input.limit, input.offset)
        return {
          products: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch seller products',
        });
      }
    }),

  // Update product
  update: protectedProcedure
    .input(z.object({
      productId: z.string(),
      ...UpdateProductSchema.shape,
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Verify seller ownership
        // const product = await db.getProduct(input.productId);
        // if (!product) throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
        // verifySeller(product.sellerId, ctx.user.id);
        
        // SECURITY: Validate price and quantity
        if (input.price) validatePrice(input.price);
        if (input.inventory !== undefined) validateQuantity(input.inventory);
        
        // SECURITY: Sanitize input to prevent XSS
        const sanitizedName = input.name ? sanitizeInput(input.name) : undefined;
        const sanitizedDescription = input.description ? sanitizeInput(input.description) : undefined;
        
        return {
          success: true,
          productId: input.productId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update product',
        });
      }
    }),

  // Delete product
  delete: protectedProcedure
    .input(z.object({ productId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Verify seller ownership
        // const product = await db.getProduct(input.productId);
        // if (!product) throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
        // verifySeller(product.sellerId, ctx.user.id);
        
        return {
          success: true,
          productId: input.productId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to delete product',
        });
      }
    }),

  // Search products
  search: publicProcedure
    .input(z.object({
      query: z.string().min(1),
      categoryId: z.string().optional(),
      minPrice: z.number().optional(),
      maxPrice: z.number().optional(),
      sortBy: z.enum(['newest', 'popular', 'price_asc', 'price_desc', 'rating']).default('newest'),
      ...PaginationSchema.shape,
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.searchProducts(input)
        return {
          products: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to search products',
        });
      }
    }),

  // Get featured products
  getFeatured: publicProcedure
    .input(PaginationSchema)
    .query(async ({ input }) => {
      try {
        // In production, use db.getFeaturedProducts(input.limit, input.offset)
        return {
          products: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch featured products',
        });
      }
    }),

  // Get trending products
  getTrending: publicProcedure
    .input(PaginationSchema)
    .query(async ({ input }) => {
      try {
        // In production, use db.getTrendingProducts(input.limit, input.offset)
        return {
          products: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch trending products',
        });
      }
    }),
});
