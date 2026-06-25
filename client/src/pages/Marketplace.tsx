import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { Avatar } from '@/components/Avatar';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { Heart, Grid3x3, List, ChevronDown } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';

interface FilterState {
  category: string;
  search: string;
  minPrice: number;
  maxPrice: number;
  sortBy: 'newest' | 'popular' | 'price-low' | 'price-high';
}

export default function Marketplace() {
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState<FilterState>({
    category: 'all',
    search: '',
    minPrice: 0,
    maxPrice: 10000,
    sortBy: 'newest',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [offset, setOffset] = useState(0);
  const [allProducts, setAllProducts] = useState<any[]>([]);

  // Fetch products
  const { data: productsData, isLoading } = trpc.marketplace.getProductsByCategory.useQuery(
    {
      categoryId: filters.category !== 'all' ? filters.category : 'all',
      limit: 20,
      offset,
    },
    { enabled: true }
  );

  // Fetch categories
  const { data: categories } = trpc.marketplace.getCategories.useQuery();

  // Like product mutation
  const likeMutation = trpc.marketplace.likeProduct.useMutation({
    onSuccess: () => {
      trpc.useUtils().marketplace.getProductsByCategory.invalidate();
    },
  });

  // Update products when data arrives
  useEffect(() => {
    if (productsData?.items) {
      if (offset === 0) {
        setAllProducts(productsData.items);
      } else {
        setAllProducts(prev => [...prev, ...productsData.items]);
      }
    }
  }, [productsData, offset]);

  const handleFilterChange = useCallback((newFilters: Partial<FilterState>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setOffset(0);
    setAllProducts([]);
  }, []);

  const handleLoadMore = useCallback(() => {
    setOffset(prev => prev + 20);
  }, []);

  const handleLike = (productId: string, isLiked: boolean) => {
    if (isLiked) {
      likeMutation.mutate({ productId });
    } else {
      likeMutation.mutate({ productId });
    }
  };

  return (
    <SonesayeLayout headerTitle={t('common.marketplace')}>
      <div className="container mx-auto max-w-6xl px-4 py-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-foreground">{t('common.marketplace')}</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              <Grid3x3 size={20} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              <List size={20} />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg hover:bg-muted transition-colors mb-4"
          >
            <span className="font-medium text-foreground">{t('common.filter')}</span>
            <ChevronDown
              size={18}
              className={`transition-transform ${showFilters ? 'rotate-180' : ''}`}
            />
          </button>

          {showFilters && (
            <div className="bg-card border border-border rounded-lg p-4 space-y-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('common.search')}
                </label>
                <input
                  type="text"
                  placeholder={t('marketplace.searchProducts')}
                  value={filters.search}
                  onChange={(e) => handleFilterChange({ search: e.target.value })}
                  className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('marketplace.category')}
                </label>
                <select
                  value={filters.category}
                  onChange={(e) => handleFilterChange({ category: e.target.value })}
                  className="w-full bg-muted text-foreground rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="all">{t('marketplace.allCategories')}</option>
                  {categories?.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price Range */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    {t('marketplace.minPrice')}
                  </label>
                  <input
                    type="number"
                    value={filters.minPrice}
                    onChange={(e) => handleFilterChange({ minPrice: Number(e.target.value) })}
                    className="w-full bg-muted text-foreground rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    {t('marketplace.maxPrice')}
                  </label>
                  <input
                    type="number"
                    value={filters.maxPrice}
                    onChange={(e) => handleFilterChange({ maxPrice: Number(e.target.value) })}
                    className="w-full bg-muted text-foreground rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Sort */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('marketplace.sortBy')}
                </label>
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange({ sortBy: e.target.value as any })}
                  className="w-full bg-muted text-foreground rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="newest">{t('marketplace.newest')}</option>
                  <option value="popular">{t('marketplace.mostPopular')}</option>
                  <option value="price-low">{t('marketplace.priceLowToHigh')}</option>
                  <option value="price-high">{t('marketplace.priceHighToLow')}</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Products */}
        {isLoading && allProducts.length === 0 ? (
          <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-4'}`}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className={viewMode === 'grid' ? 'h-64' : 'h-24'} />
            ))}
          </div>
        ) : allProducts.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">🛍️</div>
            <h3 className="text-xl font-semibold text-foreground mb-2">{t('marketplace.noProductsFound')}</h3>
            <p className="text-muted-foreground">{t('marketplace.tryAdjustingFilters')}</p>
          </div>
        ) : (
          <>
            <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-4'}>
              {allProducts.map(product => (
                <div
                  key={product.id}
                  onClick={() => navigate(`/marketplace/product/${product.id}`)}
                  className={`bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer ${
                    viewMode === 'list' ? 'flex gap-4 p-4' : ''
                  }`}
                >
                  {/* Image */}
                  <div className={`relative ${viewMode === 'list' ? 'w-24 h-24 flex-shrink-0' : 'w-full h-48'} bg-muted`}>
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        📷
                      </div>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLike(product.id, product.isLiked);
                      }}
                      className="absolute top-2 right-2 p-2 bg-background/80 rounded-full hover:bg-background transition-colors"
                    >
                      <Heart
                        size={18}
                        className={product.isLiked ? 'fill-destructive text-destructive' : 'text-muted-foreground'}
                      />
                    </button>
                  </div>

                  {/* Content */}
                  <div className={`${viewMode === 'list' ? 'flex-1' : 'p-4'}`}>
                    {viewMode === 'grid' && (
                      <>
                        <h3 className="font-semibold text-foreground line-clamp-2 mb-2">
                          {product.name}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                          {product.description}
                        </p>
                      </>
                    )}

                    {viewMode === 'list' && (
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">
                          {product.name}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-2">
                          {product.description}
                        </p>
                      </div>
                    )}

                    {/* Seller */}
                    <div className="flex items-center gap-2 mb-3">
                      <Avatar
                        name={product.sellerName}
                        src={product.sellerAvatar}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">
                          {product.sellerName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          ⭐ {product.sellerRating.toFixed(1)}
                        </p>
                      </div>
                    </div>

                    {/* Price & Stock */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-lg font-bold text-accent">
                          ${product.price.toFixed(2)}
                        </p>
                        {product.originalPrice && (
                          <p className="text-xs text-muted-foreground line-through">
                            ${product.originalPrice.toFixed(2)}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className={`text-xs font-medium ${
                          product.stock > 0 ? 'text-secondary' : 'text-destructive'
                        }`}>
                          {product.stock > 0 ? `${product.stock} ${t('marketplace.inStock')}` : t('marketplace.outOfStock')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {product.sales} {t('marketplace.sold')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Load More */}
            {productsData?.hasMore && (
              <div className="mt-8 text-center">
                <button
                  onClick={handleLoadMore}
                  disabled={isLoading}
                  className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {isLoading ? t('common.loading') : t('marketplace.loadMoreProducts')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </SonesayeLayout>
  );
}
