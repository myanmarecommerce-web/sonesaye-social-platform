/**
 * Live Checkout Slide-Up Component
 * Checkout without leaving live stream
 */

import React, { useState, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, CreditCard, Wallet, Building2, X } from 'lucide-react';

export interface LiveCheckoutSlideUpProps {
  isOpen: boolean;
  onClose: () => void;
  pinnedProductId: string;
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  availableStock: number;
  sessionId: string;
}

export default function LiveCheckoutSlideUp({
  isOpen,
  onClose,
  pinnedProductId,
  productId,
  productName,
  productImage,
  price,
  availableStock,
  sessionId,
}: LiveCheckoutSlideUpProps) {
  const { user } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'wallet' | 'card' | 'bank_transfer'>('wallet');
  const [variantSelections, setVariantSelections] = useState<Record<string, string>>({});
  const [shippingAddress, setShippingAddress] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
  });

  // Fetch wallet balance
  const { data: walletBalance } = trpc.checkout.getWalletBalance.useQuery(
    { userId: user?.id || '' },
    { enabled: !!user?.id }
  );

  // Initialize checkout
  const initializeCheckout = trpc.checkout.initializeCheckout.useMutation();

  // Process payment
  const processPayment = trpc.checkout.processPayment.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        onClose();
        // Show success notification
      }
    },
  });

  const totalPrice = useMemo(() => price * quantity, [price, quantity]);

  const canAffordWithWallet = useMemo(
    () => (walletBalance?.balance || 0) >= totalPrice,
    [walletBalance, totalPrice]
  );

  const handleInitializeCheckout = async () => {
    try {
      const result = await initializeCheckout.mutateAsync({
        pinnedProductId,
        productId,
        quantity,
        variantSelections,
        paymentMethod: selectedPaymentMethod,
      });

      if (result.checkoutSessionId) {
        // Proceed with payment
        await handleProcessPayment(result.checkoutSessionId);
      }
    } catch (error) {
      console.error('Error initializing checkout:', error);
    }
  };

  const handleProcessPayment = async (checkoutSessionId: string) => {
    try {
      await processPayment.mutateAsync({
        checkoutSessionId,
        paymentMethod: selectedPaymentMethod,
        shippingAddress,
      });
    } catch (error) {
      console.error('Error processing payment:', error);
    }
  };

  const handleQuantityChange = (newQuantity: number) => {
    setQuantity(Math.min(Math.max(1, newQuantity), availableStock));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex justify-between items-start">
            <DialogTitle>Quick Checkout</DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Product Summary */}
          <div className="flex gap-3 p-3 bg-muted rounded-lg">
            {productImage && (
              <img
                src={productImage}
                alt={productName}
                className="w-16 h-16 object-cover rounded"
              />
            )}
            <div className="flex-1">
              <h3 className="font-semibold text-sm">{productName}</h3>
              <p className="text-sm text-muted-foreground">₭{price.toLocaleString()}</p>
              <Badge variant="secondary" className="mt-1">
                {availableStock} in stock
              </Badge>
            </div>
          </div>

          {/* Quantity Selector */}
          <div>
            <label className="text-sm font-medium mb-2 block">Quantity</label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuantityChange(quantity - 1)}
                disabled={quantity <= 1}
              >
                −
              </Button>
              <input
                type="number"
                value={quantity}
                onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
                className="w-12 text-center border rounded px-2 py-1"
                min="1"
                max={availableStock}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleQuantityChange(quantity + 1)}
                disabled={quantity >= availableStock}
              >
                +
              </Button>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Shipping Address</label>
            <input
              type="text"
              placeholder="Full Name"
              value={shippingAddress.fullName}
              onChange={(e) =>
                setShippingAddress({ ...shippingAddress, fullName: e.target.value })
              }
              className="w-full px-3 py-2 border rounded-md text-sm"
            />
            <input
              type="tel"
              placeholder="Phone Number"
              value={shippingAddress.phone}
              onChange={(e) =>
                setShippingAddress({ ...shippingAddress, phone: e.target.value })
              }
              className="w-full px-3 py-2 border rounded-md text-sm"
            />
            <input
              type="text"
              placeholder="Address"
              value={shippingAddress.address}
              onChange={(e) =>
                setShippingAddress({ ...shippingAddress, address: e.target.value })
              }
              className="w-full px-3 py-2 border rounded-md text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="City"
                value={shippingAddress.city}
                onChange={(e) =>
                  setShippingAddress({ ...shippingAddress, city: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md text-sm"
              />
              <input
                type="text"
                placeholder="State"
                value={shippingAddress.state}
                onChange={(e) =>
                  setShippingAddress({ ...shippingAddress, state: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Postal Code"
              value={shippingAddress.postalCode}
              onChange={(e) =>
                setShippingAddress({ ...shippingAddress, postalCode: e.target.value })
              }
              className="w-full px-3 py-2 border rounded-md text-sm"
            />
          </div>

          {/* Payment Method Selection */}
          <div>
            <label className="text-sm font-medium mb-3 block">Payment Method</label>
            <Tabs value={selectedPaymentMethod} onValueChange={(v: any) => setSelectedPaymentMethod(v)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="wallet" className="flex items-center gap-1">
                  <Wallet className="h-4 w-4" />
                  <span className="hidden sm:inline">Wallet</span>
                </TabsTrigger>
                <TabsTrigger value="card" className="flex items-center gap-1">
                  <CreditCard className="h-4 w-4" />
                  <span className="hidden sm:inline">Card</span>
                </TabsTrigger>
                <TabsTrigger value="bank_transfer" className="flex items-center gap-1">
                  <Building2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Bank</span>
                </TabsTrigger>
              </TabsList>

              {/* Wallet Payment */}
              <TabsContent value="wallet" className="space-y-3">
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-muted-foreground mb-2">Available Balance</p>
                    <p className="text-2xl font-bold">
                      ₭{(walletBalance?.balance || 0).toLocaleString()}
                    </p>
                  </CardContent>
                </Card>

                {!canAffordWithWallet && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Insufficient wallet balance. Need ₭
                      {(totalPrice - (walletBalance?.balance || 0)).toLocaleString()} more.
                    </AlertDescription>
                  </Alert>
                )}
              </TabsContent>

              {/* Card Payment */}
              <TabsContent value="card" className="space-y-3">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Card payment will open a secure payment gateway
                  </AlertDescription>
                </Alert>
              </TabsContent>

              {/* Bank Transfer */}
              <TabsContent value="bank_transfer" className="space-y-3">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Bank transfer details will be provided after checkout
                  </AlertDescription>
                </Alert>
              </TabsContent>
            </Tabs>
          </div>

          {/* Price Breakdown */}
          <div className="space-y-2 p-3 bg-muted rounded-lg">
            <div className="flex justify-between text-sm">
              <span>Subtotal ({quantity}x)</span>
              <span>₭{(price * quantity).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="border-t pt-2 flex justify-between font-bold">
              <span>Total</span>
              <span>₭{totalPrice.toLocaleString()}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleInitializeCheckout}
              disabled={
                !shippingAddress.fullName ||
                !shippingAddress.phone ||
                !shippingAddress.address ||
                (selectedPaymentMethod === 'wallet' && !canAffordWithWallet) ||
                initializeCheckout.isPending ||
                processPayment.isPending
              }
              className="flex-1"
            >
              {initializeCheckout.isPending || processPayment.isPending ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Processing...
                </>
              ) : (
                `Pay ₭${totalPrice.toLocaleString()}`
              )}
            </Button>
          </div>

          {/* Error Message */}
          {(initializeCheckout.error || processPayment.error) && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {(initializeCheckout.error as any)?.message ||
                  (processPayment.error as any)?.message ||
                  'An error occurred'}
              </AlertDescription>
            </Alert>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
