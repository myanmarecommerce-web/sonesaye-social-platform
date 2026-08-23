/**
 * Checkout Confirmation Component
 * Displays order confirmation after successful checkout
 */

import React, { useEffect } from 'react';
import { useCheckout } from '../contexts/CheckoutContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CheckCircle, Package, Truck, Clock } from 'lucide-react';
import { useLocation } from 'wouter';

/**
 * Checkout Confirmation Component
 */
export function CheckoutConfirmation() {
  const {
    orderId,
    confirmationCode,
    businessGroups,
    selectedAddress,
    selectedShippingMethod,
    finalTotal,
  } = useCheckout();

  const [, setLocation] = useLocation();

  // Redirect if no order
  useEffect(() => {
    if (!orderId || !confirmationCode) {
      setLocation('/');
    }
  }, [orderId, confirmationCode]);

  if (!orderId || !confirmationCode) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Success message */}
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <CheckCircle className="w-16 h-16 text-green-600" />
            <div className="absolute inset-0 animate-ping opacity-25">
              <CheckCircle className="w-16 h-16 text-green-600" />
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-3xl font-bold text-green-600">Order Confirmed!</h2>
          <p className="text-muted-foreground mt-2">
            Thank you for your purchase. Your order has been successfully placed.
          </p>
        </div>
      </div>

      {/* Order details */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Order Details</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Order ID */}
          <div>
            <p className="text-sm text-muted-foreground">Order ID</p>
            <p className="font-mono font-semibold text-lg">{orderId}</p>
          </div>

          {/* Confirmation Code */}
          <div>
            <p className="text-sm text-muted-foreground">Confirmation Code</p>
            <p className="font-mono font-semibold text-lg">{confirmationCode}</p>
          </div>

          {/* Order Total */}
          <div>
            <p className="text-sm text-muted-foreground">Order Total</p>
            <p className="font-semibold text-lg">{finalTotal.toLocaleString()} MMK</p>
          </div>

          {/* Order Date */}
          <div>
            <p className="text-sm text-muted-foreground">Order Date</p>
            <p className="font-semibold">{new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </Card>

      {/* Delivery information */}
      {selectedAddress && (
        <Card className="p-6">
          <div className="flex items-start gap-4">
            <Truck className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h3 className="font-semibold mb-2">Delivery Information</h3>
              <div className="text-sm space-y-1">
                <div className="font-medium">{selectedAddress.fullName}</div>
                <div>{selectedAddress.address}</div>
                <div>
                  {selectedAddress.city}, {selectedAddress.state} {selectedAddress.zipCode}
                </div>
                <div className="text-muted-foreground">{selectedAddress.phone}</div>
              </div>

              {selectedShippingMethod && (
                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4" />
                    <span>
                      Estimated delivery:{' '}
                      {selectedShippingMethod.estimatedDays === 0
                        ? 'Next business day'
                        : `${selectedShippingMethod.estimatedDays}-${selectedShippingMethod.estimatedDays + 2} business days`}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Items summary */}
      <Card className="p-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Package className="w-5 h-5" />
          Items in Your Order
        </h3>

        <div className="space-y-4">
          {businessGroups.map((group) => (
            <div key={group.businessId}>
              <h4 className="font-medium text-sm mb-2">{group.businessName}</h4>
              <div className="space-y-2 ml-4">
                {group.items.map((item) => (
                  <div key={item.checkoutSessionId} className="flex justify-between text-sm">
                    <span>
                      {item.productName} × {item.quantity}
                    </span>
                    <span>{item.totalPrice.toLocaleString()} MMK</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Next steps */}
      <Card className="p-6 bg-blue-50 border-blue-200">
        <h3 className="font-semibold mb-3">What's Next?</h3>
        <ul className="space-y-2 text-sm">
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">1.</span>
            <span>You'll receive a confirmation email shortly with your order details.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">2.</span>
            <span>Your order will be prepared and shipped within 24 hours.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">3.</span>
            <span>You'll receive tracking information once your order ships.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">4.</span>
            <span>Track your order in the "My Orders" section of your account.</span>
          </li>
        </ul>
      </Card>

      {/* Action buttons */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          onClick={() => setLocation('/orders')}
          className="flex-1"
        >
          View My Orders
        </Button>
        <Button
          onClick={() => setLocation('/')}
          className="flex-1"
        >
          Continue Shopping
        </Button>
      </div>

      {/* Support info */}
      <Card className="p-4 bg-muted/50 text-center">
        <p className="text-sm text-muted-foreground">
          Need help? <a href="/support" className="text-primary hover:underline">Contact our support team</a>
        </p>
      </Card>
    </div>
  );
}
