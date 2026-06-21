import { useState } from 'react';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, TrendingUp, Package, Eye } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';

export default function InventoryDashboard() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [newStock, setNewStock] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('10');

  // Fetch inventory data
  const { data: inventory, isLoading } = trpc.marketplace.getInventory.useQuery(
    { userId: user?.id || '' },
    { enabled: !!user?.id }
  );

  // Fetch inventory statistics
  const { data: stats } = trpc.marketplace.getInventoryStats.useQuery(
    { userId: user?.id || '' },
    { enabled: !!user?.id }
  );

  // Update stock mutation
  const updateStockMutation = trpc.marketplace.updateStock.useMutation({
    onSuccess: () => {
      toast.success('Stock updated');
      trpc.useUtils().marketplace.getInventory.invalidate();
      trpc.useUtils().marketplace.getInventoryStats.invalidate();
      setSelectedProduct(null);
      setNewStock('');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update stock');
    },
  });

  const handleUpdateStock = (productId: string) => {
    if (!newStock || isNaN(Number(newStock))) {
      toast.error('Please enter a valid stock quantity');
      return;
    }

    updateStockMutation.mutate({
      productId,
      quantity: parseInt(newStock),
      threshold: parseInt(lowStockThreshold),
    });
  };

  if (isLoading) {
    return (
      <SonesayeLayout headerTitle="Inventory Dashboard">
        <div className="container mx-auto max-w-6xl px-4 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </SonesayeLayout>
    );
  }

  const lowStockProducts = inventory?.products.filter(p => p.stock <= (stats?.lowStockThreshold || 10)) || [];
  const outOfStockProducts = inventory?.products.filter(p => p.stock === 0) || [];

  return (
    <SonesayeLayout headerTitle="Inventory Dashboard">
      <div className="container mx-auto max-w-6xl px-4 py-6">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Products</p>
                <p className="text-3xl font-bold text-foreground">{stats?.totalProducts || 0}</p>
              </div>
              <Package size={32} className="text-primary opacity-20" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Stock</p>
                <p className="text-3xl font-bold text-foreground">{stats?.totalStock || 0}</p>
              </div>
              <TrendingUp size={32} className="text-secondary opacity-20" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Low Stock</p>
                <p className="text-3xl font-bold text-accent">{lowStockProducts.length}</p>
              </div>
              <AlertTriangle size={32} className="text-accent opacity-20" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Out of Stock</p>
                <p className="text-3xl font-bold text-destructive">{outOfStockProducts.length}</p>
              </div>
              <Eye size={32} className="text-destructive opacity-20" />
            </div>
          </div>
        </div>

        {/* Low Stock Alerts */}
        {lowStockProducts.length > 0 && (
          <div className="bg-accent/10 border border-accent rounded-lg p-4 mb-8">
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="text-accent flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-foreground mb-1">Low Stock Alert</h3>
                <p className="text-sm text-muted-foreground">
                  {lowStockProducts.length} product{lowStockProducts.length !== 1 ? 's' : ''} below threshold
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Inventory Table */}
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Product</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">SKU</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-foreground">Stock</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-foreground">Sold</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-foreground">Value</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-foreground">Status</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-foreground">Action</th>
                </tr>
              </thead>
              <tbody>
                {inventory?.products && inventory.products.length > 0 ? (
                  inventory.products.map(product => (
                    <tr key={product.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-muted rounded flex items-center justify-center flex-shrink-0">
                            {product.image ? (
                              <img src={product.image} alt={product.name} className="w-full h-full object-cover rounded" />
                            ) : (
                              <span className="text-lg">📦</span>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-foreground line-clamp-1">{product.name}</p>
                            <p className="text-xs text-muted-foreground">{product.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">{product.sku || 'N/A'}</td>
                      <td className="px-6 py-4 text-right">
                        <span className={`text-sm font-semibold ${
                          product.stock === 0 ? 'text-destructive' :
                          product.stock <= (stats?.lowStockThreshold || 10) ? 'text-accent' :
                          'text-secondary'
                        }`}>
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-sm text-muted-foreground">{product.sold || 0}</td>
                      <td className="px-6 py-4 text-right text-sm font-medium text-foreground">
                        ${(product.stock * product.price).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                          product.stock === 0 ? 'bg-destructive/10 text-destructive' :
                          product.stock <= (stats?.lowStockThreshold || 10) ? 'bg-accent/10 text-accent' :
                          'bg-secondary/10 text-secondary'
                        }`}>
                          {product.stock === 0 ? 'Out' : product.stock <= (stats?.lowStockThreshold || 10) ? 'Low' : 'OK'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => setSelectedProduct(product.id)}
                          className="px-3 py-1 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                      No products in inventory
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Update Stock Modal */}
        {selectedProduct && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full">
              <h3 className="text-lg font-bold text-foreground mb-4">Update Stock</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    New Stock Quantity
                  </label>
                  <input
                    type="number"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    placeholder="Enter quantity"
                    className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Low Stock Threshold
                  </label>
                  <input
                    type="number"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    placeholder="Enter threshold"
                    className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setSelectedProduct(null);
                    setNewStock('');
                  }}
                  className="flex-1 px-4 py-2 border border-border text-foreground rounded-lg hover:bg-muted transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleUpdateStock(selectedProduct)}
                  disabled={updateStockMutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium disabled:opacity-50"
                >
                  {updateStockMutation.isPending ? 'Updating...' : 'Update'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </SonesayeLayout>
  );
}
