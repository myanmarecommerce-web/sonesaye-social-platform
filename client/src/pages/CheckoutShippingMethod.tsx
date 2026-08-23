/**
 * Checkout Shipping Method Component
 * Allows selection of shipping method
 */

import React, { useEffect } from 'react';
import { useCheckout, ShippingMethod } from '../contexts/CheckoutContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Truck, Clock } from 'lucide-react';

/**
 * Checkout Shipping Method Component
 */
export function CheckoutShippingMethod() {
  const {
    shippingMethods,
    selectedShippingMethod,
    setShippingMethods,
    setSelectedShippingMethod,
    goToNextStep,
    goToPreviousStep,
    isLoading,
    error,
    setError,
  } = useCheckout();

  // Initialize shipping methods
  useEffect(() => {
    if (shippingMethods.length === 0) {
      const defaultMethods: ShippingMethod[] = [
        {
          id: 'standard',
          name: 'Standard Shipping',
          description: 'Delivery in 3-5 business days',
          estimatedDays: 3,
          cost: 0,
        },
        {
          id: 'express',
          name: 'Express Shipping',
          description: 'Delivery in 1-2 business days',
          estimatedDays: 1,
          cost: 5000,
        },
        {
          id: 'overnight',
          name: 'Overnight Shipping',
          description: 'Next business day delivery',
          estimatedDays: 0,
          cost: 10000,
        },
      ];
      setShippingMethods(defaultMethods);
      setSelectedShippingMethod(defaultMethods[0]);
    }
  }, []);

  // Handle continue
  const handleContinue = () => {
    if (!selectedShippingMethod) {
      setError('Please select a shipping method');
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

      {/* Shipping methods */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Select Shipping Method</h3>

        <RadioGroup
          value={selectedShippingMethod?.id || ''}
          onValueChange={(id) => {
            const method = shippingMethods.find((m) => m.id === id);
            if (method) {
              setSelectedShippingMethod(method);
              setError(null);
            }
          }}
        >
          <div className="space-y-3">
            {shippingMethods.map((method) => (
              <Card
                key={method.id}
                className="p-4 cursor-pointer hover:bg-muted/50 transition border-2"
                style={{
                  borderColor:
                    selectedShippingMethod?.id === method.id ? 'hsl(var(--primary))' : 'transparent',
                }}
              >
                <div className="flex items-start gap-4">
                  <RadioGroupItem value={method.id} id={method.id} />

                  <div className="flex-1">
                    <Label htmlFor={method.id} className="cursor-pointer">
                      <div className="flex items-center gap-2 mb-1">
                        <Truck className="w-4 h-4" />
                        <span className="font-semibold">{method.name}</span>
                      </div>

                      <div className="text-sm text-muted-foreground ml-6">
                        {method.description}
                      </div>

                      <div className="flex items-center gap-2 mt-2 ml-6 text-sm">
                        <Clock className="w-4 h-4" />
                        <span>
                          {method.estimatedDays === 0
                            ? 'Next business day'
                            : `${method.estimatedDays}-${method.estimatedDays + 2} business days`}
                        </span>
                      </div>
                    </Label>
                  </div>

                  <div className="text-right">
                    <div className="font-semibold">
                      {method.cost === 0 ? 'FREE' : `${method.cost.toLocaleString()} MMK`}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </RadioGroup>
      </div>

      {/* Info box */}
      <Card className="p-4 bg-blue-50 border-blue-200">
        <p className="text-sm text-blue-900">
          💡 Shipping costs will be calculated based on your delivery address and selected method.
          You can change your shipping method at any time before confirming your order.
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
          disabled={isLoading || !selectedShippingMethod}
          className="flex-1"
        >
          {isLoading ? 'Processing...' : 'Continue to Payment'}
        </Button>
      </div>
    </div>
  );
}
