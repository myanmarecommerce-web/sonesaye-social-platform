/**
 * Checkout Order Review Component
 * Final review of order before confirmation
 */

import React, { useState } from 'react';
import { useCheckout } from '../contexts/CheckoutContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MapPin, Truck, CreditCard, Package } from 'lucide-react';

/**
 * Checkout Order Review Component
 */
export function CheckoutOrderReview() {
  const {
    businessGroups,
    selectedAddress,
    selectedShippingMethod,
    selectedPaymentMethod,
    couponCode,
    setCouponCode,
    subtotal,
    shippingTotal,
    taxTotal,
    discountTotal,
    finalTotal,
    goToNextStep,
    goToPreviousStep,
    isLoading,
    error,
    setError,
  } = useCheckout();

  const [couponInput, setCouponInput] = useState('');
  const [agreeToTerms, setAgreeToTerms] = useState(false);

  // Handle apply coupon
  const handleApplyCoupon = () => {
    if (!couponInput.trim()) {
      setError('Please enter a coupon code');
      return;
    }
    // In a real app, validate coupon with backend
    setCouponCode(couponInput);
    setCouponInput('');
    setError(null);
  };

  // Handle place order
  const handlePlaceOrder = () => {
    if (!agreeToTerms) {
      setError('Please agree to the terms and conditions');
      return;
    }
    goToNextStep();
  };

  return (
    <div className="space-y-6">
      {/* Error message */}
      {error && (
        <div className="bg-destructive/10 border border-destructive text-destructive px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Tabs for different sections */}
      <Tabs defaultValue="items" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="items">
            <Package className="w-4 h-4 mr-2" />
            Items
          </TabsTrigger>
          <TabsTrigger value="shipping">
            <MapPin className="w-4 h-4 mr-2" />
            Shipping
          </TabsTrigger>
          <TabsTrigger value="payment">
            <CreditCard className="w-4 h-4 mr-2" />
            Payment
          </TabsTrigger>
          <TabsTrigger value="summary">
            <Truck className="w-4 h-4 mr-2" />
            Summary
          </TabsTrigger>
        </TabsList>

        {/* Items tab */}
        <TabsContent value="items" className="space-y-4">
          {businessGroups.map((group) => (
            <Card key={group.businessId} className="p-4">
              <h4 className="font-semibold mb-3">{group.businessName}</h4>
              <div className="space-y-2">
                {group.items.map((item) => (
                  <div key={item.checkoutSessionId} className="flex justify-between text-sm">
                    <span>
                      {item.productName} × {item.quantity}
                    </span>
                    <span>{item.totalPrice.toLocaleString()} MMK</span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </TabsContent>

        {/* Shipping tab */}
        <TabsContent value="shipping" className="space-y-4">
          {selectedAddress && (
            <Card className="p-4">
              <h4 className="font-semibold mb-3">Delivery Address</h4>
              <div className="text-sm space-y-1">
                <div>{selectedAddress.fullName}</div>
                <div>{selectedAddress.address}</div>
                <div>
                  {selectedAddress.city}, {selectedAddress.state} {selectedAddress.zipCode}
                </div>
                <div>{selectedAddress.phone}</div>
              </div>
            </Card>
          )}

          {selectedShippingMethod && (
            <Card className="p-4">
              <h4 className="font-semibold mb-3">Shipping Method</h4>
              <div className="text-sm space-y-1">
                <div className="font-medium">{selectedShippingMethod.name}</div>
                <div className="text-muted-foreground">{selectedShippingMethod.description}</div>
                <div className="mt-2">
                  Cost: {selectedShippingMethod.cost === 0 ? 'FREE' : `${selectedShippingMethod.cost.toLocaleString()} MMK`}
                </div>
              </div>
            </Card>
          )}
        </TabsContent>

        {/* Payment tab */}
        <TabsContent value="payment" className="space-y-4">
          {selectedPaymentMethod && (
            <Card className="p-4">
              <h4 className="font-semibold mb-3">Payment Method</h4>
              <div className="text-sm space-y-1">
                <div className="font-medium">{selectedPaymentMethod.label}</div>
                {selectedPaymentMethod.lastFour && (
                  <div className="text-muted-foreground">Ending in {selectedPaymentMethod.lastFour}</div>
                )}
              </div>
            </Card>
          )}
        </TabsContent>

        {/* Summary tab */}
        <TabsContent value="summary" className="space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{subtotal.toLocaleString()} MMK</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{shippingTotal.toLocaleString()} MMK</span>
            </div>
            <div className="flex justify-between">
              <span>Tax (5%)</span>
              <span>{taxTotal.toLocaleString()} MMK</span>
            </div>
            {discountTotal > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-{discountTotal.toLocaleString()} MMK</span>
              </div>
            )}
            <div className="border-t pt-3">
              <div className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span>{finalTotal.toLocaleString()} MMK</span>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Coupon section */}
      <Card className="p-4">
        <h4 className="font-semibold mb-3">Apply Coupon</h4>
        <div className="flex gap-2">
          <Input
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value)}
            placeholder="Enter coupon code"
            disabled={isLoading}
          />
          <Button
            onClick={handleApplyCoupon}
            disabled={isLoading}
            variant="outline"
          >
            Apply
          </Button>
        </div>
        {couponCode && (
          <div className="text-sm text-green-600 mt-2">
            ✓ Coupon "{couponCode}" applied
          </div>
        )}
      </Card>

      {/* Terms and conditions */}
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="terms"
            checked={agreeToTerms}
            onCheckedChange={(checked) => setAgreeToTerms(checked as boolean)}
            disabled={isLoading}
          />
          <Label htmlFor="terms" className="cursor-pointer text-sm">
            I agree to the terms and conditions and privacy policy. I understand that this is a
            purchase and cannot be undone.
          </Label>
        </div>
      </Card>

      {/* Navigation buttons */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          onClick={goToPreviousStep}
          disabled={isLoading}
          className="flex-1"
        >
          Back
        </Button>
        <Button
          onClick={handlePlaceOrder}
          disabled={isLoading || !agreeToTerms}
          className="flex-1"
          size="lg"
        >
          {isLoading ? 'Processing...' : 'Place Order'}
        </Button>
      </div>
    </div>
  );
}
