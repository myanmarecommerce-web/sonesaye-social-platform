/**
 * Checkout Cart Review Component
 * Displays cart items grouped by business with ability to modify quantities
 */

import React from 'react';
import { useCheckout } from '../contexts/CheckoutContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Trash2, Plus, Minus } from 'lucide-react';

/**
 * Checkout Cart Review Component
 */
export function CheckoutCartReview() {
  const {
    businessGroups,
    cartItems,
    setCartItems,
    goToNextStep,
    subtotal,
    finalTotal,
    isLoading,
    error,
  } = useCheckout();

  // Handle quantity change
  const handleQuantityChange = (checkoutSessionId: string, newQuantity: number) => {
    if (newQuantity < 1) {
      // Remove item
      setCartItems(cartItems.filter((item) => item.checkoutSessionId !== checkoutSessionId));
    } else {
      // Update quantity
      setCartItems(
        cartItems.map((item) =>
          item.checkoutSessionId === checkoutSessionId
            ? {
                ...item,
                quantity: newQuantity,
                totalPrice: item.unitPrice * newQuantity,
              }
            : item
        )
      );
    }
  };

  // Handle remove item
  const handleRemoveItem = (checkoutSessionId: string) => {
    setCartItems(cartItems.filter((item) => item.checkoutSessionId !== checkoutSessionId));
  };

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-lg text-muted-foreground mb-4">Your cart is empty</p>
        <Button variant="outline">Continue Shopping</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error message */}
      {error && (
        <div className="bg-destructive/10 border border-destructive text-destructive px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Business groups */}
      {businessGroups.map((group) => (
        <Card key={group.businessId} className="p-6">
          {/* Business header */}
          <h3 className="text-lg font-semibold mb-4">{group.businessName}</h3>

          {/* Items */}
          <div className="space-y-4">
            {group.items.map((item) => (
              <div
                key={item.checkoutSessionId}
                className="flex gap-4 pb-4 border-b last:border-b-0 last:pb-0"
              >
                {/* Product image */}
                <div className="flex-shrink-0 w-20 h-20 bg-muted rounded-lg overflow-hidden">
                  {item.productImage ? (
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      No image
                    </div>
                  )}
                </div>

                {/* Product details */}
                <div className="flex-1">
                  <h4 className="font-medium">{item.productName}</h4>

                  {/* Variants */}
                  {item.variantSelections && Object.keys(item.variantSelections).length > 0 && (
                    <div className="text-sm text-muted-foreground mt-1">
                      {Object.entries(item.variantSelections).map(([key, value]) => (
                        <div key={key}>
                          {key}: {value}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Price */}
                  <div className="text-sm font-medium mt-2">
                    {item.unitPrice.toLocaleString()} MMK × {item.quantity}
                  </div>
                </div>

                {/* Quantity control */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuantityChange(item.checkoutSessionId, item.quantity - 1)}
                    disabled={isLoading}
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <span className="w-8 text-center font-medium">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuantityChange(item.checkoutSessionId, item.quantity + 1)}
                    disabled={isLoading}
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                {/* Total price */}
                <div className="flex flex-col items-end justify-center">
                  <div className="font-semibold">
                    {item.totalPrice.toLocaleString()} MMK
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveItem(item.checkoutSessionId)}
                    disabled={isLoading}
                    className="text-destructive hover:text-destructive mt-1"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Subtotal for business */}
          <div className="mt-4 pt-4 border-t">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{group.subtotal.toLocaleString()} MMK</span>
            </div>
          </div>
        </Card>
      ))}

      {/* Order summary */}
      <Card className="p-6 bg-muted/50">
        <h3 className="font-semibold mb-4">Order Summary</h3>

        <div className="space-y-3 text-sm mb-4">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{subtotal.toLocaleString()} MMK</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span className="text-muted-foreground">To be calculated</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax</span>
            <span className="text-muted-foreground">To be calculated</span>
          </div>
        </div>

        <div className="border-t pt-3 mb-4">
          <div className="flex justify-between font-semibold">
            <span>Estimated Total</span>
            <span className="text-lg">{finalTotal.toLocaleString()} MMK</span>
          </div>
        </div>

        <Button
          onClick={goToNextStep}
          disabled={isLoading || cartItems.length === 0}
          className="w-full"
          size="lg"
        >
          {isLoading ? 'Processing...' : 'Continue to Shipping'}
        </Button>
      </Card>
    </div>
  );
}
