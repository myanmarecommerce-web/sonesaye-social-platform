/**
 * Admin Orders Dashboard
 * Manage orders, process refunds, and view sales statistics
 */

import React, { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TrendingUp, Package, DollarSign, AlertCircle, RefreshCw } from 'lucide-react';

export default function AdminOrdersPage() {
  const { user } = useAuth();
  const [currentPage, setCurrentPage] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [showRefundDialog, setShowRefundDialog] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'completed' | 'cancelled'>('all');

  // Fetch orders
  const { data: ordersData, isLoading: isLoadingOrders, refetch: refetchOrders } =
    trpc.adminOrders.getAllOrders.useQuery({
      limit: 20,
      offset: currentPage * 20,
      status: filterStatus === 'all' ? undefined : filterStatus,
    });

  // Fetch sales stats
  const { data: salesStats, isLoading: isLoadingStats } = trpc.adminOrders.getSalesStats.useQuery({});

  // Fetch payment reconciliation
  const { data: paymentRecon, isLoading: isLoadingPaymentRecon } =
    trpc.adminOrders.getPaymentReconciliation.useQuery({});

  // Fetch order details
  const { data: orderDetails } = trpc.adminOrders.getOrderDetails.useQuery(
    { checkoutSessionId: selectedOrder?.id || '' },
    { enabled: !!selectedOrder?.id }
  );

  // Update order status mutation
  const updateOrderStatus = trpc.adminOrders.updateOrderStatus.useMutation({
    onSuccess: () => {
      refetchOrders();
      setSelectedOrder(null);
    },
  });

  // Process refund mutation
  const processRefund = trpc.adminOrders.processRefund.useMutation({
    onSuccess: () => {
      refetchOrders();
      setShowRefundDialog(false);
      setRefundAmount('');
      setRefundReason('');
      setSelectedOrder(null);
    },
  });

  if (!user || user.role !== 'admin') {
    return (
      <div className="container max-w-4xl py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>You do not have permission to access this page</AlertDescription>
        </Alert>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="container max-w-7xl py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Admin Orders Dashboard</h1>
        <p className="text-muted-foreground">Manage orders and view sales statistics</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {isLoadingStats ? (
          <>
            <Card>
              <CardContent className="pt-6">
                <Spinner />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <Spinner />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <Spinner />
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ₭{(salesStats?.totalRevenue || 0).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  {salesStats?.totalOrders || 0} orders completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Order Value</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ₭{(salesStats?.averageOrderValue || 0).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">Per order</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{salesStats?.totalOrders || 0}</div>
                <p className="text-xs text-muted-foreground">Completed orders</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Main Content */}
      <Tabs defaultValue="orders" className="space-y-4">
        <TabsList>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>

        {/* Orders Tab */}
        <TabsContent value="orders" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Orders</CardTitle>
                  <CardDescription>Manage customer orders</CardDescription>
                </div>
                <Button onClick={() => refetchOrders()} size="sm" variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Filter Buttons */}
              <div className="flex gap-2 mb-4">
                {(['all', 'pending', 'completed', 'cancelled'] as const).map((status) => (
                  <Button
                    key={status}
                    variant={filterStatus === status ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      setFilterStatus(status);
                      setCurrentPage(0);
                    }}
                    className="capitalize"
                  >
                    {status}
                  </Button>
                ))}
              </div>

              {/* Orders Table */}
              {isLoadingOrders ? (
                <div className="flex justify-center p-8">
                  <Spinner />
                </div>
              ) : ordersData?.orders && ordersData.orders.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Buyer</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ordersData.orders.map((order: any) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-sm">{order.id.slice(0, 8)}...</TableCell>
                          <TableCell>{order.buyerId.slice(0, 8)}...</TableCell>
                          <TableCell>{order.pinnedProduct?.product?.name || 'N/A'}</TableCell>
                          <TableCell>₭{parseFloat(order.totalPrice?.toString() || '0').toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(order.status)}>
                              {order.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedOrder(order)}
                            >
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No orders found</p>
              )}

              {/* Pagination */}
              {ordersData && ordersData.orders && ordersData.orders.length > 0 && (
                <div className="flex justify-between items-center mt-4">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                    disabled={currentPage === 0}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {currentPage + 1}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={!ordersData.orders || ordersData.orders.length < 20}
                  >
                    Next
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment Reconciliation</CardTitle>
              <CardDescription>Payment method breakdown and status</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingPaymentRecon ? (
                <div className="flex justify-center p-8">
                  <Spinner />
                </div>
              ) : paymentRecon ? (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="grid grid-cols-2 gap-4">
                    <Card>
                      <CardContent className="pt-6">
                        <p className="text-sm text-muted-foreground">Total Transactions</p>
                        <p className="text-2xl font-bold">{paymentRecon.totalTransactions}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <p className="text-sm text-muted-foreground">Total Amount</p>
                        <p className="text-2xl font-bold">
                          ₭{paymentRecon.totalAmount.toLocaleString()}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* By Status */}
                  <div>
                    <h4 className="font-medium mb-3">By Status</h4>
                    <div className="grid grid-cols-3 gap-3">
                      <Card>
                        <CardContent className="pt-6">
                          <p className="text-sm text-muted-foreground">Succeeded</p>
                          <p className="text-xl font-bold text-green-600">
                            {paymentRecon.byStatus.succeeded}
                          </p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <p className="text-sm text-muted-foreground">Failed</p>
                          <p className="text-xl font-bold text-red-600">
                            {paymentRecon.byStatus.failed}
                          </p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <p className="text-sm text-muted-foreground">Pending</p>
                          <p className="text-xl font-bold text-yellow-600">
                            {paymentRecon.byStatus.pending}
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                  {/* By Method */}
                  <div>
                    <h4 className="font-medium mb-3">By Payment Method</h4>
                    <div className="grid grid-cols-3 gap-3">
                      <Card>
                        <CardContent className="pt-6">
                          <p className="text-sm text-muted-foreground">Wallet</p>
                          <p className="text-xl font-bold">{paymentRecon.byMethod.wallet}</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <p className="text-sm text-muted-foreground">Card</p>
                          <p className="text-xl font-bold">{paymentRecon.byMethod.card}</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <p className="text-sm text-muted-foreground">Bank Transfer</p>
                          <p className="text-xl font-bold">{paymentRecon.byMethod.bank_transfer}</p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No payment data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>
              Order ID: {selectedOrder?.id.slice(0, 12)}...
            </DialogDescription>
          </DialogHeader>

          {orderDetails ? (
            <div className="space-y-6">
              {/* Order Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className={getStatusColor(selectedOrder.status)}>
                    {selectedOrder.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="font-bold">
                    ₭{parseFloat(selectedOrder.totalPrice?.toString() || '0').toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Product Info */}
              <div>
                <h4 className="font-medium mb-2">Product</h4>
                <p>{selectedOrder.pinnedProduct?.product?.name}</p>
                <p className="text-sm text-muted-foreground">
                  Qty: {selectedOrder.quantity}
                </p>
              </div>

              {/* Shipping Address */}
              {orderDetails.order.shippingAddresses && orderDetails.order.shippingAddresses.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Shipping Address</h4>
                  {orderDetails.order.shippingAddresses.map((addr: any) => (
                    <div key={addr.id} className="text-sm">
                      <p>{addr.fullName}</p>
                      <p>{addr.address}</p>
                      <p>{addr.city}, {addr.state} {addr.postalCode}</p>
                      <p>{addr.phone}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                {selectedOrder.status === 'pending' && (
                  <Button
                    onClick={() =>
                      updateOrderStatus.mutate({
                        checkoutSessionId: selectedOrder.id,
                        status: 'completed',
                      })
                    }
                    disabled={updateOrderStatus.isPending}
                  >
                    Mark as Completed
                  </Button>
                )}

                {selectedOrder.status === 'completed' && (
                  <Button
                    variant="destructive"
                    onClick={() => setShowRefundDialog(true)}
                  >
                    Process Refund
                  </Button>
                )}

                {selectedOrder.status !== 'cancelled' && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      updateOrderStatus.mutate({
                        checkoutSessionId: selectedOrder.id,
                        status: 'cancelled',
                      })
                    }
                    disabled={updateOrderStatus.isPending}
                  >
                    Cancel Order
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex justify-center p-8">
              <Spinner />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Refund Dialog */}
      <Dialog open={showRefundDialog} onOpenChange={setShowRefundDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Process Refund</DialogTitle>
            <DialogDescription>
              Refund order {selectedOrder?.id.slice(0, 12)}...
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Refund Amount (MMK)</label>
              <input
                type="number"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full mt-1 px-3 py-2 border rounded-md"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Reason</label>
              <textarea
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Enter refund reason"
                className="w-full mt-1 px-3 py-2 border rounded-md"
                rows={3}
              />
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowRefundDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  processRefund.mutate({
                    checkoutSessionId: selectedOrder.id,
                    amount: parseFloat(refundAmount),
                    reason: refundReason,
                  });
                }}
                disabled={!refundAmount || !refundReason || processRefund.isPending}
                className="flex-1"
              >
                {processRefund.isPending ? 'Processing...' : 'Process Refund'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
