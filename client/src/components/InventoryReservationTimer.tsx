/**
 * Inventory Reservation Timer Component
 * Shows countdown timer for reserved inventory
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, AlertTriangle } from 'lucide-react';

interface InventoryReservationTimerProps {
  expiresAt: Date;
  onExpire?: () => void;
  quantity: number;
  productName: string;
}

export function InventoryReservationTimer({
  expiresAt,
  onExpire,
  quantity,
  productName,
}: InventoryReservationTimerProps) {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isExpired, setIsExpired] = useState(false);
  const [percentage, setPercentage] = useState(100);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const expireTime = new Date(expiresAt).getTime();
      const distance = expireTime - now;

      if (distance <= 0) {
        setTimeLeft('Expired');
        setIsExpired(true);
        setPercentage(0);
        onExpire?.();
        return;
      }

      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeLeft(`${minutes}:${seconds.toString().padStart(2, '0')}`);

      // Calculate percentage for progress bar
      const totalTime = 5 * 60 * 1000; // 5 minutes in milliseconds
      const elapsed = totalTime - distance;
      const pct = Math.max(0, Math.min(100, (elapsed / totalTime) * 100));
      setPercentage(pct);
    };

    calculateTimeLeft();

    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [expiresAt, onExpire]);

  const isWarning = percentage > 80;
  const isCritical = percentage > 95;

  if (isExpired) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Your reservation for {quantity}x {productName} has expired. Please add the item to your cart again.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className={`border-2 ${isCritical ? 'border-red-500' : isWarning ? 'border-yellow-500' : 'border-blue-500'}`}>
      <CardContent className="pt-6">
        <div className="space-y-3">
          {/* Timer Display */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className={`h-5 w-5 ${isCritical ? 'text-red-600' : isWarning ? 'text-yellow-600' : 'text-blue-600'}`} />
              <span className="text-sm font-medium">Reservation Expires In</span>
            </div>
            <span className={`text-2xl font-bold font-mono ${isCritical ? 'text-red-600' : isWarning ? 'text-yellow-600' : 'text-blue-600'}`}>
              {timeLeft}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 ${
                isCritical ? 'bg-red-600' : isWarning ? 'bg-yellow-600' : 'bg-blue-600'
              }`}
              style={{ width: `${percentage}%` }}
            />
          </div>

          {/* Info Text */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>• {quantity}x {productName} is reserved for you</p>
            <p>• Complete your purchase before time runs out</p>
            {isWarning && (
              <p className={`font-medium ${isCritical ? 'text-red-600' : 'text-yellow-600'}`}>
                ⚠ Hurry up! Your reservation will expire soon
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default InventoryReservationTimer;
