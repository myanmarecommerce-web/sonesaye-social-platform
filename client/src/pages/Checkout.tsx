/**
 * Checkout Page
 * Main checkout flow orchestrator with multi-step process
 */

import React, { useEffect } from 'react';
import { useCheckout, CheckoutProvider } from '../contexts/CheckoutContext';
import { CheckoutCartReview } from './CheckoutCartReview';
import { CheckoutShippingAddress } from './CheckoutShippingAddress';
import { CheckoutShippingMethod } from './CheckoutShippingMethod';
import { CheckoutPaymentMethod } from './CheckoutPaymentMethod';
import { CheckoutOrderReview } from './CheckoutOrderReview';
import { CheckoutConfirmation } from './CheckoutConfirmation';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useLocation } from 'wouter';

/**
 * Checkout step configuration
 */
const CHECKOUT_STEPS = [
  { id: 'cart', label: 'Cart Review', order: 1 },
  { id: 'address', label: 'Shipping Address', order: 2 },
  { id: 'shipping', label: 'Shipping Method', order: 3 },
  { id: 'payment', label: 'Payment Method', order: 4 },
  { id: 'review', label: 'Review Order', order: 5 },
  { id: 'confirmation', label: 'Confirmation', order: 6 },
];

/**
 * Checkout Content Component
 */
function CheckoutContent() {
  const { currentStep, cartItems } = useCheckout();
  const [, setLocation] = useLocation();

  // Redirect if no items
  useEffect(() => {
    if (cartItems.length === 0 && currentStep !== 'confirmation') {
      setLocation('/');
    }
  }, [cartItems, currentStep]);

  // Get current step info
  const currentStepInfo = CHECKOUT_STEPS.find((step) => step.id === currentStep);
  const progress = currentStepInfo ? (currentStepInfo.order / CHECKOUT_STEPS.length) * 100 : 0;

  // Render step component
  const renderStep = () => {
    switch (currentStep) {
      case 'cart':
        return <CheckoutCartReview />;
      case 'address':
        return <CheckoutShippingAddress />;
      case 'shipping':
        return <CheckoutShippingMethod />;
      case 'payment':
        return <CheckoutPaymentMethod />;
      case 'review':
        return <CheckoutOrderReview />;
      case 'confirmation':
        return <CheckoutConfirmation />;
      default:
        return <CheckoutCartReview />;
    }
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Checkout</h1>
          <p className="text-muted-foreground">
            Step {currentStepInfo?.order || 1} of {CHECKOUT_STEPS.length}: {currentStepInfo?.label || 'Cart Review'}
          </p>
        </div>

        {/* Progress bar */}
        {currentStep !== 'confirmation' && (
          <div className="mb-8">
            <Progress value={progress} className="h-2" />
            <div className="flex justify-between mt-4">
              {CHECKOUT_STEPS.map((step) => (
                <div
                  key={step.id}
                  className={`flex flex-col items-center gap-2 ${
                    step.order <= (currentStepInfo?.order || 0) ? 'opacity-100' : 'opacity-50'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      step.order < (currentStepInfo?.order || 0)
                        ? 'bg-green-600 text-white'
                        : step.order === (currentStepInfo?.order || 0)
                          ? 'bg-primary text-white'
                          : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {step.order < (currentStepInfo?.order || 0) ? '✓' : step.order}
                  </div>
                  <span className="text-xs text-center hidden md:block">{step.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main content */}
        <Card className="p-6 md:p-8">
          {renderStep()}
        </Card>

        {/* Help text */}
        {currentStep !== 'confirmation' && (
          <div className="mt-8 text-center text-sm text-muted-foreground">
            <p>
              Need help?{' '}
              <a href="/support" className="text-primary hover:underline">
                Contact our support team
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Checkout Page Component
 */
export default function CheckoutPage() {
  return (
    <CheckoutProvider>
      <CheckoutContent />
    </CheckoutProvider>
  );
}
