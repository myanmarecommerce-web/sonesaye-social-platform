/**
 * Order Confirmation Component
 * Displays order confirmation details
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Package, Truck, MapPin, Phone, Mail } from 'lucide-react';

interface OrderConfirmationProps {
  orderId: string;
  confirmationCode: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered';
  orderDate: Date;
  totalPrice: number;
  paymentMethod: string;
  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
  };
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    price: number;
    image?: string;
  }>;
  estimatedDelivery?: Date;
  trackingNumber?: string;
}

export function OrderConfirmation({
  orderId,
  confirmationCode,
  status,
  orderDate,
  totalPrice,
  paymentMethod,
  shippingAddress,
  items,
  estimatedDelivery,
  trackingNumber,
}: OrderConfirmationProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-purple-100 text-purple-800';
      case 'shipped':
        return 'bg-indigo-100 text-indigo-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle2 className="h-5 w-5" />;
      case 'shipped':
        return <Truck className="h-5 w-5" />;
      case 'processing':
        return <Package className="h-5 w-5" />;
      default:
        return <Package className="h-5 w-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex justify-center mb-4">
          <CheckCircle2 className="h-16 w-16 text-green-600" />
        </div>
        <h1 className="text-3xl font-bold">Order Confirmed!</h1>
        <p className="text-muted-foreground">Thank you for your purchase</p>
      </div>

      {/* Order Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Order Number */}
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground mb-1">Order Number</p>
            <p className="text-lg font-bold font-mono">{orderId}</p>
            <p className="text-xs text-muted-foreground mt-2">Confirmation: {confirmationCode}</p>
          </CardContent>
        </Card>

        {/* Order Status */}
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground mb-2">Status</p>
            <Badge className={`${getStatusColor(status)} capitalize`}>
              {getStatusIcon(status)}
              <span className="ml-2">{status}</span>
            </Badge>
            <p className="text-xs text-muted-foreground mt-2">
              {new Date(orderDate).toLocaleDateString()}
            </p>
          </CardContent>
        </Card>

        {/* Tracking */}
        {trackingNumber && (
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground mb-1">Tracking Number</p>
              <p className="text-lg font-bold font-mono">{trackingNumber}</p>
              {estimatedDelivery && (
                <p className="text-xs text-muted-foreground mt-2">
                  Est. Delivery: {new Date(estimatedDelivery).toLocaleDateString()}
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Order Items */}
      <Card>
        <CardHeader>
          <CardTitle>Order Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex gap-4 pb-3 border-b last:border-0">
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-16 w-16 rounded-md object-cover"
                  />
                )}
                <div className="flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                </div>
                <p className="font-medium">₭{(item.price * item.quantity).toLocaleString()}</p>
              </div>
            ))}
          </div>

          {/* Order Total */}
          <div className="mt-4 pt-4 border-t space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal:</span>
              <span>₭{totalPrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping:</span>
              <span>₭3,000</span>
            </div>
            <div className="flex justify-between font-bold text-lg pt-2 border-t">
              <span>Total:</span>
              <span>₭{(totalPrice + 3000).toLocaleString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Shipping Address */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Shipping Address
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            <p className="font-medium">{shippingAddress.fullName}</p>
            <p className="text-sm">{shippingAddress.address}</p>
            <p className="text-sm">
              {shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}
            </p>
            <div className="flex items-center gap-2 mt-3 text-sm">
              <Phone className="h-4 w-4" />
              <span>{shippingAddress.phone}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Details */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Payment Method:</span>
            <span className="font-medium capitalize">{paymentMethod.replace('_', ' ')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status:</span>
            <Badge variant="outline" className="bg-green-50">
              Paid
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" className="flex-1" onClick={() => window.print()}>
          Print Receipt
        </Button>
        <Button
          className="flex-1"
          onClick={() => (window.location.href = '/orders')}
        >
          View All Orders
        </Button>
      </div>

      {/* Support Info */}
      <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200">
        <CardContent className="pt-6">
          <p className="text-sm font-medium mb-2 flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Need Help?
          </p>
          <p className="text-sm text-muted-foreground">
            A confirmation email has been sent to your registered email address. You can track your order status anytime in your account.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default OrderConfirmation;
