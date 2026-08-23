/**
 * Checkout Flow Component
 * Multi-step checkout process with payment and shipping
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, CheckCircle2, Clock, Package } from 'lucide-react';

type CheckoutStep = 'review' | 'shipping' | 'payment' | 'confirmation';

interface CheckoutState {
  pinnedProductId: string;
  quantity: number;
  variantSelections?: Record<string, string>;
  shippingAddress?: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
  paymentMethod?: 'wallet' | 'card' | 'bank_transfer';
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<CheckoutStep>('review');
  const [checkoutState, setCheckoutState] = useState<CheckoutState>({
    pinnedProductId: '',
    quantity: 1,
    shippingAddress: {
      fullName: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
    },
  });
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Get checkout session from URL or props
  const checkoutSessionId = new URLSearchParams(window.location.search).get('sessionId');

  // Fetch checkout session details
  const { data: checkoutSession, isLoading: isLoadingSession } =
    trpc.checkout.getCheckoutSession.useQuery(
      { checkoutSessionId: checkoutSessionId || '' },
      { enabled: !!checkoutSessionId }
    );

  // Fetch wallet balance
  const { data: walletBalance } = trpc.checkout.getWalletBalance.useQuery(
    undefined,
    { enabled: !!user?.id }
  );

  // Initialize checkout mutation
  const initializeCheckout = trpc.checkout.initializeCheckout.useMutation({
    onSuccess: (data) => {
      setCheckoutState((prev) => ({
        ...prev,
        pinnedProductId: data.checkoutSessionId,
      }));
      setCurrentStep('shipping');
    },
    onError: (error) => {
      setError(error.message || 'Failed to initialize checkout');
    },
  });

  // Process payment mutation
  const processPayment = trpc.checkout.processPayment.useMutation({
    onSuccess: (data) => {
      setCurrentStep('confirmation');
    },
    onError: (error) => {
      setError(error.message || 'Payment failed');
      setIsProcessing(false);
    },
  });

  // Cancel checkout mutation
  const cancelCheckout = trpc.checkout.cancelCheckout.useMutation({
    onSuccess: () => {
      window.location.href = '/marketplace';
    },
    onError: (error) => {
      setError(error.message || 'Failed to cancel checkout');
    },
  });

  if (!user) {
    return (
      <div className="container max-w-2xl py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Please log in to continue checkout</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isLoadingSession) {
    return (
      <div className="container max-w-2xl py-8 flex justify-center">
        <Spinner />
      </div>
    );
  }

  const handleInitializeCheckout = async () => {
    setIsProcessing(true);
    setError(null);

    try {
      await initializeCheckout.mutateAsync({
        pinnedProductId: checkoutState.pinnedProductId,
        quantity: checkoutState.quantity,
        variantSelections: checkoutState.variantSelections,
      });
    } catch (err) {
      setIsProcessing(false);
    }
  };

  const handleProcessPayment = async () => {
    if (!checkoutSessionId) {
      setError('Invalid checkout session');
      return;
    }

    if (!checkoutState.paymentMethod) {
      setError('Please select a payment method');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      if (!checkoutState.shippingAddress) {
        setError('Shipping address is required');
        return;
      }
      await processPayment.mutateAsync({
        checkoutSessionId,
        paymentMethod: checkoutState.paymentMethod,
        shippingAddress: checkoutState.shippingAddress,
      });
    } catch (err) {
      setIsProcessing(false);
    }
  };

  const handleCancel = async () => {
    if (checkoutSessionId) {
      await cancelCheckout.mutateAsync({ checkoutSessionId });
    } else {
      window.location.href = '/marketplace';
    }
  };

  return (
    <div className="container max-w-4xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Checkout</h1>
        <p className="text-muted-foreground">Complete your purchase</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main checkout flow */}
        <div className="lg:col-span-2">
          <Tabs value={currentStep} onValueChange={(value) => setCurrentStep(value as CheckoutStep)}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="review" disabled={isProcessing}>
                <span className="hidden sm:inline">Review</span>
                <Package className="sm:hidden h-4 w-4" />
              </TabsTrigger>
              <TabsTrigger value="shipping" disabled={isProcessing || currentStep === 'review'}>
                <span className="hidden sm:inline">Shipping</span>
                <Package className="sm:hidden h-4 w-4" />
              </TabsTrigger>
              <TabsTrigger value="payment" disabled={isProcessing || currentStep === 'review'}>
                <span className="hidden sm:inline">Payment</span>
                <Clock className="sm:hidden h-4 w-4" />
              </TabsTrigger>
              <TabsTrigger value="confirmation" disabled={isProcessing || currentStep !== 'confirmation'}>
                <span className="hidden sm:inline">Done</span>
                <CheckCircle2 className="sm:hidden h-4 w-4" />
              </TabsTrigger>
            </TabsList>

            {/* Review Step */}
            <TabsContent value="review" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Order Review</CardTitle>
                  <CardDescription>Review your order details before proceeding</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {checkoutSession ? (
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Product:</span>
                        <span className="font-medium">{checkoutSession.pinnedProduct?.product?.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Quantity:</span>
                        <span className="font-medium">{checkoutSession.quantity}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Unit Price:</span>
                        <span className="font-medium">
                          ₭{parseFloat(checkoutSession.pinnedProduct?.product?.basePrice?.toString() || '0').toLocaleString()}
                        </span>
                      </div>
                      <div className="border-t pt-3 flex justify-between font-bold">
                        <span>Total:</span>
                        <span className="text-lg">
                          ₭{(
                            parseFloat(checkoutSession.pinnedProduct?.product?.basePrice?.toString() || '0') *
                            checkoutSession.quantity
                          ).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No items in checkout</p>
                  )}

                  <Button
                    onClick={() => setCurrentStep('shipping')}
                    className="w-full"
                    disabled={isProcessing}
                  >
                    Continue to Shipping
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Shipping Step */}
            <TabsContent value="shipping" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Shipping Address</CardTitle>
                  <CardDescription>Enter your delivery address</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Full Name"
                      className="w-full px-3 py-2 border rounded-md"
                      value={checkoutState.shippingAddress?.fullName || ''}
                      onChange={(e) =>
                        setCheckoutState((prev) => ({
                          ...prev,
                          shippingAddress: {
                            ...prev.shippingAddress,
                            fullName: e.target.value,
                          } as any,
                        }))
                      }
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number"
                      className="w-full px-3 py-2 border rounded-md"
                      value={checkoutState.shippingAddress?.phone || ''}
                      onChange={(e) =>
                        setCheckoutState((prev) => ({
                          ...prev,
                          shippingAddress: {
                            ...prev.shippingAddress,
                            phone: e.target.value,
                          } as any,
                        }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Address"
                      className="w-full px-3 py-2 border rounded-md"
                      value={checkoutState.shippingAddress?.address || ''}
                      onChange={(e) =>
                        setCheckoutState((prev) => ({
                          ...prev,
                          shippingAddress: {
                            ...prev.shippingAddress,
                            address: e.target.value,
                          } as any,
                        }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="City"
                      className="w-full px-3 py-2 border rounded-md"
                      value={checkoutState.shippingAddress?.city || ''}
                      onChange={(e) =>
                        setCheckoutState((prev) => ({
                          ...prev,
                          shippingAddress: {
                            ...prev.shippingAddress,
                            city: e.target.value,
                          } as any,
                        }))
                      }
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentStep('review')}
                      className="flex-1"
                      disabled={isProcessing}
                    >
                      Back
                    </Button>
                    <Button
                      onClick={() => setCurrentStep('payment')}
                      className="flex-1"
                      disabled={isProcessing || !checkoutState.shippingAddress?.fullName}
                    >
                      Continue to Payment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Payment Step */}
            <TabsContent value="payment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Payment Method</CardTitle>
                  <CardDescription>Choose your payment method</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <label className="flex items-center p-3 border rounded-md cursor-pointer hover:bg-accent">
                      <input
                        type="radio"
                        name="payment"
                        value="wallet"
                        checked={checkoutState.paymentMethod === 'wallet'}
                        onChange={(e) =>
                          setCheckoutState((prev) => ({
                            ...prev,
                            paymentMethod: e.target.value as any,
                          }))
                        }
                        className="mr-3"
                      />
                      <div>
                        <p className="font-medium">Wallet</p>
                        <p className="text-sm text-muted-foreground">
                          Balance: ₭{walletBalance?.balance?.toLocaleString() || '0'}
                        </p>
                      </div>
                    </label>

                    <label className="flex items-center p-3 border rounded-md cursor-pointer hover:bg-accent">
                      <input
                        type="radio"
                        name="payment"
                        value="card"
                        checked={checkoutState.paymentMethod === 'card'}
                        onChange={(e) =>
                          setCheckoutState((prev) => ({
                            ...prev,
                            paymentMethod: e.target.value as any,
                          }))
                        }
                        className="mr-3"
                      />
                      <div>
                        <p className="font-medium">Credit/Debit Card</p>
                        <p className="text-sm text-muted-foreground">Visa, Mastercard, etc.</p>
                      </div>
                    </label>

                    <label className="flex items-center p-3 border rounded-md cursor-pointer hover:bg-accent">
                      <input
                        type="radio"
                        name="payment"
                        value="bank_transfer"
                        checked={checkoutState.paymentMethod === 'bank_transfer'}
                        onChange={(e) =>
                          setCheckoutState((prev) => ({
                            ...prev,
                            paymentMethod: e.target.value as any,
                          }))
                        }
                        className="mr-3"
                      />
                      <div>
                        <p className="font-medium">Bank Transfer</p>
                        <p className="text-sm text-muted-foreground">Direct bank transfer</p>
                      </div>
                    </label>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentStep('shipping')}
                      className="flex-1"
                      disabled={isProcessing}
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleProcessPayment}
                      className="flex-1"
                      disabled={isProcessing || !checkoutState.paymentMethod}
                    >
                      {isProcessing ? <Spinner className="mr-2 h-4 w-4" /> : null}
                      {isProcessing ? 'Processing...' : 'Complete Purchase'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Confirmation Step */}
            <TabsContent value="confirmation" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                    Order Confirmed
                  </CardTitle>
                  <CardDescription>Your order has been successfully placed</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      Thank you for your purchase! Your order is being processed.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      You will receive a confirmation email shortly with your order details and tracking information.
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => (window.location.href = '/orders')}
                      className="flex-1"
                    >
                      View Orders
                    </Button>
                    <Button
                      onClick={() => (window.location.href = '/marketplace')}
                      className="flex-1"
                    >
                      Continue Shopping
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {checkoutSession ? (
                <>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span>
                        ₭
                        {(
                          parseFloat(checkoutSession.pinnedProduct?.product?.basePrice?.toString() || '0') *
                          checkoutSession.quantity
                        ).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Shipping:</span>
                      <span>₭3,000</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Tax:</span>
                      <span>₭0</span>
                    </div>
                  </div>

                  <div className="border-t pt-2 flex justify-between font-bold">
                    <span>Total:</span>
                    <span>
                      ₭
                      {(
                        parseFloat(checkoutSession.pinnedProduct?.product?.basePrice?.toString() || '0') *
                          checkoutSession.quantity +
                        3000
                      ).toLocaleString()}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground text-sm">Loading order details...</p>
              )}

              <Button
                variant="outline"
                onClick={handleCancel}
                className="w-full"
                disabled={isProcessing}
              >
                Cancel Order
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
