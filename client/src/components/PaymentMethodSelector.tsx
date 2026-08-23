/**
 * Payment Method Selector Component
 * Allows users to select payment method (wallet, card, bank transfer)
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Wallet, CreditCard, Building2 } from 'lucide-react';

interface PaymentMethod {
  id: string;
  type: 'wallet' | 'card' | 'bank';
  label: string;
  icon: React.ReactNode;
  description: string;
  available: boolean;
  details?: string;
}

interface PaymentMethodSelectorProps {
  selectedMethod: string;
  onMethodChange: (method: string) => void;
  walletBalance?: number;
  amount?: number;
}

export function PaymentMethodSelector({
  selectedMethod,
  onMethodChange,
  walletBalance = 0,
  amount = 0,
}: PaymentMethodSelectorProps) {
  const paymentMethods: PaymentMethod[] = [
    {
      id: 'wallet',
      type: 'wallet',
      label: 'Wallet Balance',
      icon: <Wallet className="w-5 h-5" />,
      description: 'Pay using your Sonesaye wallet',
      available: walletBalance >= amount,
      details: `Available: ${walletBalance.toFixed(2)} MMK`,
    },
    {
      id: 'card',
      type: 'card',
      label: 'Credit/Debit Card',
      icon: <CreditCard className="w-5 h-5" />,
      description: 'Pay with Visa, Mastercard, or local cards',
      available: true,
      details: 'Secure payment via Stripe',
    },
    {
      id: 'bank',
      type: 'bank',
      label: 'Bank Transfer',
      icon: <Building2 className="w-5 h-5" />,
      description: 'Direct bank transfer to Sonesaye',
      available: true,
      details: 'Manual verification required',
    },
  ];

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Select Payment Method</CardTitle>
      </CardHeader>
      <CardContent>
        <RadioGroup value={selectedMethod} onValueChange={onMethodChange}>
          <div className="space-y-3">
            {paymentMethods.map((method) => (
              <div
                key={method.id}
                className={`relative flex items-start space-x-3 p-4 border rounded-lg cursor-pointer transition ${
                  selectedMethod === method.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                } ${!method.available ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={() => method.available && onMethodChange(method.id)}
              >
                <RadioGroupItem
                  value={method.id}
                  id={method.id}
                  disabled={!method.available}
                  className="mt-1"
                />
                <Label
                  htmlFor={method.id}
                  className="flex-1 cursor-pointer"
                >
                  <div className="flex items-center gap-2 mb-1">
                    {method.icon}
                    <span className="font-semibold">{method.label}</span>
                    {!method.available && (
                      <Badge variant="destructive" className="text-xs">
                        Unavailable
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 ml-7">{method.description}</p>
                  {method.details && (
                    <p className="text-xs text-gray-500 ml-7 mt-1">{method.details}</p>
                  )}
                </Label>

                {/* Wallet-specific warning */}
                {method.id === 'wallet' && !method.available && (
                  <div className="absolute right-4 top-4">
                    <div className="flex items-center gap-1 text-red-600 text-xs">
                      <AlertCircle className="w-4 h-4" />
                      <span>Insufficient balance</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </RadioGroup>

        {/* Additional info */}
        <div className="mt-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900">
            💡 <strong>Tip:</strong> Using your wallet balance is the fastest payment method. Add funds to your wallet for instant checkout.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
