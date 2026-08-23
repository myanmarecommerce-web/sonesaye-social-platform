/**
 * Checkout Payment Method Component
 * Allows selection of payment method
 */

import React, { useEffect } from 'react';
import { useCheckout, PaymentMethodData } from '../contexts/CheckoutContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Wallet, CreditCard, Building2, Fingerprint } from 'lucide-react';

/**
 * Checkout Payment Method Component
 */
export function CheckoutPaymentMethod() {
  const {
    paymentMethods,
    selectedPaymentMethod,
    setPaymentMethods,
    setSelectedPaymentMethod,
    useBiometric,
    setUseBiometric,
    goToNextStep,
    goToPreviousStep,
    isLoading,
    error,
    setError,
  } = useCheckout();

  // Initialize payment methods
  useEffect(() => {
    if (paymentMethods.length === 0) {
      const defaultMethods: PaymentMethodData[] = [
        {
          id: 'wallet',
          type: 'wallet',
          label: 'Sonesaye Wallet',
          isDefault: true,
        },
        {
          id: 'card',
          type: 'card',
          label: 'Credit/Debit Card',
          lastFour: '4242',
        },
        {
          id: 'bank',
          type: 'bank_transfer',
          label: 'Bank Transfer',
        },
      ];
      setPaymentMethods(defaultMethods);
      setSelectedPaymentMethod(defaultMethods[0]);
    }
  }, []);

  // Get payment icon
  const getPaymentIcon = (type: string) => {
    switch (type) {
      case 'wallet':
        return <Wallet className="w-5 h-5" />;
      case 'card':
        return <CreditCard className="w-5 h-5" />;
      case 'bank_transfer':
        return <Building2 className="w-5 h-5" />;
      default:
        return null;
    }
  };

  // Handle continue
  const handleContinue = () => {
    if (!selectedPaymentMethod) {
      setError('Please select a payment method');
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

      {/* Payment methods */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Select Payment Method</h3>

        <RadioGroup
          value={selectedPaymentMethod?.id || ''}
          onValueChange={(id) => {
            const method = paymentMethods.find((m) => m.id === id);
            if (method) {
              setSelectedPaymentMethod(method);
              setError(null);
            }
          }}
        >
          <div className="space-y-3">
            {paymentMethods.map((method) => (
              <Card
                key={method.id}
                className="p-4 cursor-pointer hover:bg-muted/50 transition border-2"
                style={{
                  borderColor:
                    selectedPaymentMethod?.id === method.id ? 'hsl(var(--primary))' : 'transparent',
                }}
              >
                <div className="flex items-start gap-4">
                  <RadioGroupItem value={method.id} id={method.id} />

                  <div className="flex-1">
                    <Label htmlFor={method.id} className="cursor-pointer">
                      <div className="flex items-center gap-2 mb-1">
                        {getPaymentIcon(method.type)}
                        <span className="font-semibold">{method.label}</span>
                        {method.isDefault && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                            Default
                          </span>
                        )}
                      </div>

                      {method.lastFour && (
                        <div className="text-sm text-muted-foreground ml-7">
                          Ending in {method.lastFour}
                        </div>
                      )}
                    </Label>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </RadioGroup>
      </div>

      {/* Biometric option */}
      {selectedPaymentMethod?.type === 'wallet' && (
        <Card className="p-4 bg-muted/50">
          <div className="flex items-center gap-3">
            <Checkbox
              id="biometric"
              checked={useBiometric}
              onCheckedChange={(checked) => setUseBiometric(checked as boolean)}
              disabled={isLoading}
            />
            <Label htmlFor="biometric" className="cursor-pointer flex items-center gap-2">
              <Fingerprint className="w-4 h-4" />
              <span>Use biometric authentication for this payment</span>
            </Label>
          </div>
        </Card>
      )}

      {/* Security info */}
      <Card className="p-4 bg-green-50 border-green-200">
        <p className="text-sm text-green-900">
          🔒 Your payment information is encrypted and secure. We never store your full card details.
        </p>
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
          onClick={handleContinue}
          disabled={isLoading || !selectedPaymentMethod}
          className="flex-1"
        >
          {isLoading ? 'Processing...' : 'Review Order'}
        </Button>
      </div>
    </div>
  );
}
