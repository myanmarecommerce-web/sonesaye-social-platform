import { useState } from 'react';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { Package, Truck, CheckCircle, Clock, AlertCircle, Download } from 'lucide-react';
import { toast } from 'sonner';

export default function OrderManagement() {
  const { user } = useAuth();
  const [viewType, setViewType] = useState<'buyer' | 'seller'>('buyer');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'>('all');
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);

  // Fetch orders
  const { data: orders, isLoading } = trpc.marketplace.getOrders.useQuery(
    { userId: user?.id || '', type: viewType, status: filterStatus },
    { enabled: !!user?.id }
  );

  // Fetch order statistics
  const { data: stats } = trpc.marketplace.getOrderStats.useQuery(
    { userId: user?.id || '', type: viewType },
    { enabled: !!user?.id }
  );

  // Update order status mutation
  const updateStatusMutation = trpc.marketplace.updateOrderStatus.useMutation({
    onSuccess: () => {
      toast.success('Order status updated');
      trpc.useUtils().marketplace.getOrders.invalidate();
      trpc.useUtils().marketplace.getOrderStats.invalidate();
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'shipped':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'delivered':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock size={16} />;
      case 'processing':
        return <Package size={16} />;
      case 'shipped':
        return <Truck size={16} />;
      case 'delivered':
        return <CheckCircle size={16} />;
      case 'cancelled':
        return <AlertCircle size={16} />;
      default:
        return <Package size={16} />;
    }
  };

  if (isLoading) {
    return (
      <SonesayeLayout headerTitle="Order Management">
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

  return (
    <SonesayeLayout headerTitle="Order Management">
      <div className="container mx-auto max-w-6xl px-4 py-6">
        {/* View Toggle */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setViewType('buyer')}
            className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
              viewType === 'buyer'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/80'
            }`}
          >
            My Purchases
          </button>
          <button
            onClick={() => setViewType('seller')}
            className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
              viewType === 'seller'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/80'
            }`}
          >
            My Sales
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-1">Total Orders</p>
            <p className="text-3xl font-bold text-foreground">{stats?.totalOrders || 0}</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-1">Pending</p>
            <p className="text-3xl font-bold text-yellow-600">{stats?.pendingCount || 0}</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-1">Shipped</p>
            <p className="text-3xl font-bold text-purple-600">{stats?.shippedCount || 0}</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <p className="text-sm text-muted-foreground mb-1">Total Revenue</p>
            <p className="text-3xl font-bold text-secondary">${stats?.totalRevenue.toFixed(2) || '0.00'}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-4 py-2 bg-muted text-foreground rounded-lg outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Orders</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Orders List */}
        <div className="space-y-4">
          {orders && orders.length > 0 ? (
            orders.map((order: any) => (
              <div key={order.id} className="bg-card border border-border rounded-lg overflow-hidden">
                {/* Order Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 border-b border-border">
                  <div className="flex-1 mb-4 sm:mb-0">
                    <div className="flex items-center gap-3 mb-2">
                      <p className="font-semibold text-foreground">Order #{order.id.slice(0, 8).toUpperCase()}</p>
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                        {getStatusIcon(order.status)}
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{order.createdAt}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-foreground">${order.total.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">{order.itemCount} item{order.itemCount !== 1 ? 's' : ''}</p>
                  </div>
                </div>

                {/* Order Items */}
                <div className="p-6 space-y-3 border-b border-border">
                  {order.items.map((item: any) => (
                    <div key={item.id} className="flex gap-4">
                      <div className="w-16 h-16 bg-muted rounded flex items-center justify-center flex-shrink-0">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded" />
                        ) : (
                          <span className="text-lg">📦</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground line-clamp-1">{item.name}</p>
                        <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                        <p className="text-sm font-semibold text-foreground">${item.price.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6 border-b border-border">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">
                      {viewType === 'buyer' ? 'Seller' : 'Buyer'}
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                        {order.otherPartyAvatar ? (
                          <img src={order.otherPartyAvatar} alt={order.otherPartyName} className="w-full h-full rounded-full object-cover" />
                        ) : (
                          <span>👤</span>
                        )}
                      </div>
                      <p className="font-medium text-foreground">{order.otherPartyName}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Shipping Address</p>
                    <p className="text-sm text-foreground">{order.shippingAddress}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 p-6">
                  {viewType === 'seller' && order.status === 'pending' && (
                    <button
                      onClick={() => updateStatusMutation.mutate({ orderId: order.id, status: 'processing' })}
                      className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                    >
                      Accept Order
                    </button>
                  )}

                  {viewType === 'seller' && order.status === 'processing' && (
                    <button
                      onClick={() => updateStatusMutation.mutate({ orderId: order.id, status: 'shipped' })}
                      className="flex-1 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90 transition-colors font-medium"
                    >
                      Mark as Shipped
                    </button>
                  )}

                  {viewType === 'buyer' && order.status === 'shipped' && (
                    <button
                      onClick={() => updateStatusMutation.mutate({ orderId: order.id, status: 'delivered' })}
                      className="flex-1 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90 transition-colors font-medium"
                    >
                      Confirm Delivery
                    </button>
                  )}

                  <button
                    onClick={() => setSelectedOrder(selectedOrder === order.id ? null : order.id)}
                    className="flex-1 px-4 py-2 border border-border text-foreground rounded-lg hover:bg-muted transition-colors font-medium"
                  >
                    {selectedOrder === order.id ? 'Hide Details' : 'View Details'}
                  </button>

                  <button className="flex-1 px-4 py-2 border border-border text-foreground rounded-lg hover:bg-muted transition-colors font-medium flex items-center justify-center gap-2">
                    <Download size={16} />
                    Invoice
                  </button>
                </div>

                {/* Expanded Details */}
                {selectedOrder === order.id && (
                  <div className="bg-muted/50 p-6 border-t border-border">
                    <h4 className="font-semibold text-foreground mb-4">Order Timeline</h4>
                    <div className="space-y-3">
                      {order.timeline && order.timeline.map((event: any, idx: number) => (
                        <div key={idx} className="flex gap-4">
                          <div className="w-3 h-3 rounded-full bg-primary flex-shrink-0 mt-1.5" />
                          <div>
                            <p className="font-medium text-foreground">{event.status}</p>
                            <p className="text-sm text-muted-foreground">{event.timestamp}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No orders found</p>
            </div>
          )}
        </div>
      </div>
    </SonesayeLayout>
  );
}
