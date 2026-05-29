# Marketplace Foundation Architecture

## Overview

This document describes the enterprise-grade marketplace foundation architecture designed for scalability, ERP integration, inventory management, invoicing, and live selling capabilities.

---

## Architecture Philosophy

The marketplace is built with these core principles:

1. **Scalability First** - Designed to handle millions of products and transactions
2. **ERP Ready** - Schema supports warehouse, inventory, and invoicing systems
3. **Future-Proof** - Prepared for live selling, sponsored products, and advanced features
4. **Type-Safe** - Full TypeScript support with tRPC contracts
5. **Performance Optimized** - Strategic indexing and denormalization for quick queries

---

## Database Schema

### Core Product Tables

#### Products Table
The main product table with denormalized analytics for performance.

```sql
-- Key fields:
- id: UUID (primary key)
- sellerId: UUID (links to seller/user)
- categoryId: UUID (product category)
- name: VARCHAR (product name)
- sku: VARCHAR (stock keeping unit)
- basePrice: DECIMAL (selling price)
- costPrice: DECIMAL (for ERP/profitability)
- totalStock: INTEGER (total inventory)
- reservedStock: INTEGER (pending orders)
- availableStock: INTEGER (totalStock - reservedStock)
- primaryImage: TEXT (main product image)
- images: JSONB (array of image URLs)
- videos: JSONB (array of video URLs)
- status: VARCHAR (draft, active, archived)
- visibility: VARCHAR (public, private, unlisted)
- averageRating: DECIMAL (denormalized from reviews)
- reviewCount: INTEGER (denormalized count)
- viewCount: INTEGER (analytics)
- purchaseCount: INTEGER (analytics)
- isVerified: BOOLEAN (verification badge)
- isSponsored: BOOLEAN (sponsored product flag)
- metadata: JSONB (future: SEO, custom fields)
```

**Indexes**: seller_id, category_id, slug, sku, status, visibility, featured, rating

#### Product Variants Table
Supports products with multiple options (size, color, etc).

```sql
-- Key fields:
- id: UUID
- productId: UUID (references products)
- name: VARCHAR (e.g., "Red - Large")
- sku: VARCHAR (variant-specific SKU)
- attributes: JSONB (e.g., { color: 'red', size: 'large' })
- price: DECIMAL (variant-specific price)
- stock: INTEGER (variant inventory)
- image: TEXT (variant image)
```

**Use Case**: A shirt product might have variants for each size/color combination.

#### Product Categories Table
Hierarchical category structure.

```sql
-- Key fields:
- id: UUID
- name: VARCHAR
- slug: VARCHAR (URL-friendly)
- parentId: UUID (for subcategories)
- image: TEXT (category image)
- displayOrder: INTEGER (sorting)
```

---

### Inventory & Warehouse Tables (ERP Ready)

#### Warehouses Table
Multi-warehouse support for inventory management.

```sql
-- Key fields:
- id: UUID
- sellerId: UUID
- name: VARCHAR (warehouse name)
- address: TEXT
- city, state, country, zipCode: VARCHAR
- isDefault: BOOLEAN
- isActive: BOOLEAN
```

**Purpose**: Supports multiple warehouse locations for inventory distribution.

#### Warehouse Stock Table
Inventory per warehouse per product variant.

```sql
-- Key fields:
- id: UUID
- warehouseId: UUID
- variantId: UUID
- quantity: INTEGER (total in warehouse)
- reservedQuantity: INTEGER (allocated to orders)
- availableQuantity: INTEGER (quantity - reserved)
```

**Unique Constraint**: (warehouseId, variantId) - one record per warehouse/variant

#### Stock Movements Table
Audit trail for all inventory changes.

```sql
-- Key fields:
- id: UUID
- warehouseId: UUID
- variantId: UUID
- type: VARCHAR (in, out, adjustment, return)
- quantity: INTEGER
- reference: VARCHAR (order ID, invoice ID, etc)
- createdBy: UUID (user who made the movement)
- createdAt: TIMESTAMP
```

**Purpose**: Complete audit trail for inventory reconciliation and compliance.

---

### Orders & Invoicing Tables

#### Orders Table
Main order record with payment and shipping status.

```sql
-- Key fields:
- id: UUID
- orderNumber: VARCHAR (unique, human-readable)
- buyerId: UUID
- sellerId: UUID
- status: VARCHAR (pending, confirmed, shipped, delivered, cancelled)
- paymentStatus: VARCHAR (pending, paid, failed)
- shippingStatus: VARCHAR (pending, shipped, delivered)
- subtotal, taxAmount, shippingCost, discountAmount, totalAmount: DECIMAL
- invoiceNumber: VARCHAR (links to invoice)
- invoiceUrl: TEXT (PDF URL)
- qrInvoiceUrl: TEXT (QR code invoice)
```

**Purpose**: Central order record with full financial tracking.

#### Order Items Table
Individual items in an order.

```sql
-- Key fields:
- id: UUID
- orderId: UUID
- variantId: UUID
- quantity: INTEGER
- pricePerUnit: DECIMAL
- totalPrice: DECIMAL
```

#### Invoices Table
Invoice records for accounting and compliance.

```sql
-- Key fields:
- id: UUID
- invoiceNumber: VARCHAR (unique)
- orderId: UUID
- sellerId: UUID
- status: VARCHAR (draft, issued, paid, cancelled)
- issueDate, dueDate: TIMESTAMP
- subtotal, taxAmount, totalAmount, paidAmount: DECIMAL
- pdfUrl: TEXT (generated PDF)
- qrCodeUrl: TEXT (QR code for payment)
```

**Purpose**: Complete invoice management with PDF generation and QR code support.

---

### Live Selling & Sponsored Products Tables

#### Live Sessions Table
For live selling/streaming events.

```sql
-- Key fields:
- id: UUID
- sellerId: UUID
- title: VARCHAR
- status: VARCHAR (scheduled, live, ended)
- streamUrl: TEXT
- scheduledStartAt, actualStartAt, endedAt: TIMESTAMP
- viewerCount: INTEGER
- productsSold: INTEGER
- revenue: DECIMAL
- featuredProducts: JSONB (array of product IDs)
```

**Purpose**: Support for live selling with real-time product promotion.

#### Sponsored Products Table
Sponsored product campaigns.

```sql
-- Key fields:
- id: UUID
- productId: UUID
- sellerId: UUID
- campaignName: VARCHAR
- status: VARCHAR (active, paused, ended)
- dailyBudget, totalBudget: DECIMAL
- costPerClick: DECIMAL
- impressions, clicks, conversions: INTEGER
- revenue: DECIMAL
- startDate, endDate: TIMESTAMP
```

**Purpose**: Sponsored product advertising with performance tracking.

---

### Reviews & Ratings Tables

#### Product Reviews Table
Customer reviews and ratings.

```sql
-- Key fields:
- id: UUID
- productId: UUID
- buyerId: UUID
- rating: INTEGER (1-5)
- title, content: VARCHAR/TEXT
- images: JSONB (review images)
- isVerifiedPurchase: BOOLEAN
- status: VARCHAR (pending, approved, rejected)
```

**Purpose**: Customer feedback with verification and moderation.

---

## API Procedures (tRPC)

### Public Procedures

#### getProductDetail
Retrieve complete product information with variants and reviews.

```typescript
Input: { productId: UUID }
Output: {
  product: { /* product data */ },
  variants: [ /* variant array */ ],
  reviews: [ /* review array */ ],
  relatedProducts: [ /* related products */ ]
}
```

**Features**:
- Increments view count
- Returns related products from same category
- Includes verified reviews only
- Supports variant selection

#### getProductsByCategory
Browse products by category with filtering and sorting.

```typescript
Input: {
  categorySlug: string,
  page: number,
  limit: number,
  sortBy: 'newest' | 'popular' | 'rating' | 'price_low' | 'price_high',
  minPrice?: number,
  maxPrice?: number
}
Output: {
  items: [ /* products */ ],
  pagination: { page, limit, total, pages }
}
```

**Features**:
- Price range filtering
- Multiple sort options
- Pagination support
- Performance optimized

#### searchProducts
Full-text search across product names and descriptions.

```typescript
Input: {
  query: string,
  page: number,
  limit: number
}
Output: {
  items: [ /* products */ ],
  pagination: { page, limit, total, pages }
}
```

#### getCategories
Retrieve all active product categories.

```typescript
Output: [
  { id, name, slug, image, displayOrder }
]
```

#### getFeaturedProducts
Get featured products for homepage display.

```typescript
Input: { limit: number }
Output: [ /* featured products */ ]
```

#### getSellerProfile
Get seller statistics and reputation.

```typescript
Input: { sellerId: UUID }
Output: {
  sellerId: UUID,
  stats: {
    totalProducts: number,
    totalReviews: number,
    avgRating: number,
    totalSales: number
  }
}
```

### Protected Procedures

#### addReview
Add a product review (requires verified purchase).

```typescript
Input: {
  productId: UUID,
  rating: 1-5,
  title?: string,
  content?: string,
  images?: string[]
}
Output: { /* review object */ }
```

**Validation**:
- User must have purchased the product
- Rating must be 1-5
- Content limited to 5000 characters

---

## Frontend Components

### Product Detail Page
Mobile-first responsive layout with:
- Image gallery with zoom
- Variant selector
- Price display with comparison
- Stock availability indicator
- Seller profile section
- Reviews section
- Related products carousel
- Save/Share actions

### Product Listing
Grid layout with:
- Product cards
- Price display
- Rating display
- Image thumbnail
- Quick view option
- Add to cart button

### Variant Selector
Interactive component for:
- Attribute selection (size, color, etc)
- Price updates
- Stock availability
- Image switching

### Seller Profile Card
Displays:
- Seller name/avatar
- Verification badge
- Rating and review count
- Total products
- Response time (future)

---

## Data Flow

### Product View Flow
```
1. User visits product detail page
2. Frontend calls getProductDetail(productId)
3. Backend queries:
   - Product data with category
   - All active variants
   - Approved reviews (latest 10)
   - Related products (same category)
4. Backend increments view count
5. Frontend renders product detail
```

### Purchase Flow (Future)
```
1. User adds variant to cart
2. Stock is reserved (reservedStock += quantity)
3. Order is created
4. Stock is deducted (totalStock -= quantity)
5. Invoice is generated
6. Stock movement is logged
7. Order status updates trigger notifications
```

### Review Flow
```
1. User submits review (after purchase verification)
2. Review status set to 'pending'
3. Seller/admin reviews and approves
4. Product rating is recalculated
5. Review appears on product page
```

---

## Performance Optimizations

### Database Indexes
Strategic indexes on frequently queried fields:
- seller_id (for seller products)
- category_id (for category browsing)
- slug (for URL lookups)
- sku (for inventory management)
- status, visibility (for filtering)
- featured, sponsored (for homepage)
- rating (for sorting)
- created_at (for chronological sorting)

### Denormalization
Denormalized fields for performance:
- averageRating, reviewCount (avoid aggregation on every query)
- viewCount, purchaseCount (analytics without separate table)
- availableStock (calculated field for quick availability check)

### Query Optimization
- Limit review queries to 10 per page
- Limit related products to 6
- Use pagination for category browsing
- Cache featured products (future: Redis)

---

## Future Integration Points

### ERP Integration
- Stock movements feed into ERP system
- Cost price used for profitability calculations
- Warehouse structure supports multi-location ERP

### Invoicing System
- Invoice table ready for PDF generation
- QR invoice URL field for payment QR codes
- Invoice number linked to order

### Live Selling
- Live sessions table with viewer tracking
- Featured products in live session
- Revenue tracking per session

### Sponsored Products
- Campaign management with budget tracking
- Performance metrics (impressions, clicks, conversions)
- Cost per click calculation

### Verified Business Badges
- isVerified field on products
- verificationBadge field for badge type
- Seller profile stats for trust indicators

---

## Security Considerations

### Access Control
- Only sellers can modify their own products
- Only buyers can review products they purchased
- Admin-only: product verification, sponsored campaigns

### Data Validation
- All inputs sanitized (see Core Stability Guide)
- SKU/barcode uniqueness enforced
- Price fields use DECIMAL for precision

### Audit Trail
- Stock movements logged with user ID
- Order status changes tracked
- Review moderation history (future)

---

## Scalability Notes

### Current Capacity
- Designed for millions of products
- Supports thousands of concurrent users
- Efficient pagination for large result sets

### Future Scaling
- Consider read replicas for analytics queries
- Redis caching for featured/trending products
- Elasticsearch for full-text search
- Separate analytics database (future)

---

## API Documentation

### Endpoint: GET /api/products/:id
Retrieve product detail with variants and reviews.

**Response** (200):
```json
{
  "product": {
    "id": "uuid",
    "name": "Product Name",
    "basePrice": "99.99",
    "averageRating": "4.5",
    "reviewCount": 42,
    "images": ["url1", "url2"]
  },
  "variants": [
    {
      "id": "uuid",
      "name": "Red - Large",
      "price": "99.99",
      "stock": 10
    }
  ],
  "reviews": [
    {
      "id": "uuid",
      "rating": 5,
      "content": "Great product!",
      "isVerifiedPurchase": true
    }
  ],
  "relatedProducts": [ /* array */ ]
}
```

---

## Next Steps

1. **Database Migration** - Run Drizzle migrations
2. **Frontend Components** - Build product detail page
3. **Seller Dashboard** - Product management UI
4. **Checkout System** - Order creation and payment
5. **Invoice Generation** - PDF and QR code generation
6. **Live Selling** - Stream integration
7. **Analytics** - Sales and performance tracking

---

**Last Updated**: May 2026
**Status**: Foundation Ready
**Next Phase**: Frontend Product Detail Page
