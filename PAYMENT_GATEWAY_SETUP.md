# Payment Gateway Setup Guide

This guide provides instructions for integrating payment gateways with the commerce system.

## Supported Payment Methods

The commerce system supports three payment methods:

1. **Wallet Payment** - Internal wallet system
2. **Card Payment** - Credit/Debit cards via Stripe
3. **Bank Transfer** - Direct bank transfers

---

## 1. Wallet Payment Setup

### Overview

The wallet system is already integrated and ready to use. Users can:
- Top up their wallet balance
- Use wallet balance for purchases
- Receive refunds to their wallet

### Implementation

The wallet system is implemented in `server/services/wallet.service.ts` and is fully functional.

**Key Features:**
- Automatic wallet initialization
- Balance tracking
- Transaction history
- Freeze/unfreeze functionality

### Testing

To test wallet payments:

```bash
# 1. Get wallet balance
curl -X POST http://localhost:3000/api/trpc/checkout.getWalletBalance \
  -H "Content-Type: application/json" \
  -d '{"userId":"user-123"}'

# 2. Process wallet payment
curl -X POST http://localhost:3000/api/trpc/checkout.processPayment \
  -H "Content-Type: application/json" \
  -d '{
    "checkoutSessionId":"checkout-123",
    "paymentMethod":"wallet"
  }'
```

---

## 2. Stripe Card Payment Setup

### Prerequisites

1. Create a Stripe account at https://stripe.com
2. Get your API keys from the Stripe Dashboard

### Installation

```bash
npm install stripe
```

### Environment Variables

Add these to your `.env` file or Manus secrets:

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Implementation

Create a new file `server/services/stripe-payment.service.ts`:

```typescript
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-04-10',
});

export class StripePaymentService {
  async createPaymentIntent(amount: number, currency: string = 'usd') {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      payment_method_types: ['card'],
    });

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    };
  }

  async confirmPayment(paymentIntentId: string) {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    return {
      status: paymentIntent.status,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency,
    };
  }

  async refundPayment(paymentIntentId: string, amount?: number) {
    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount: amount ? Math.round(amount * 100) : undefined,
    });

    return {
      refundId: refund.id,
      status: refund.status,
      amount: refund.amount / 100,
    };
  }
}

export const stripePaymentService = new StripePaymentService();
```

### Update Payment Processor

Modify `server/services/payment-processor.service.ts` to use Stripe:

```typescript
import { stripePaymentService } from './stripe-payment.service';

async processCardPayment(userId: string, amount: number, paymentIntentId: string) {
  try {
    const paymentResult = await stripePaymentService.confirmPayment(paymentIntentId);

    if (paymentResult.status !== 'succeeded') {
      throw new Error('Payment not confirmed');
    }

    // Record transaction
    await this.recordTransaction({
      userId,
      amount,
      status: 'succeeded',
      paymentMethod: 'card',
      gatewayTransactionId: paymentIntentId,
    });

    return { success: true, transactionId: paymentIntentId };
  } catch (error) {
    console.error('Card payment failed:', error);
    throw error;
  }
}
```

### Frontend Integration

Update `client/src/pages/Checkout.tsx` to handle Stripe:

```typescript
import { loadStripe } from '@stripe/js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-js';

const stripePromise = loadStripe(process.env.VITE_STRIPE_PUBLIC_KEY);

// In checkout component
const handleCardPayment = async () => {
  const stripe = useStripe();
  const elements = useElements();

  // Create payment intent on backend
  const { clientSecret } = await fetch('/api/create-payment-intent', {
    method: 'POST',
    body: JSON.stringify({ amount: totalPrice }),
  }).then(r => r.json());

  // Confirm payment
  const result = await stripe.confirmCardPayment(clientSecret, {
    payment_method: {
      card: elements.getElement(CardElement),
    },
  });

  if (result.paymentIntent.status === 'succeeded') {
    // Process payment
    await processPayment.mutateAsync({
      checkoutSessionId,
      paymentMethod: 'card',
      paymentIntentId: result.paymentIntent.id,
    });
  }
};
```

### Testing

Use Stripe test cards:

- **Success:** 4242 4242 4242 4242
- **Decline:** 4000 0000 0000 0002
- **Require Auth:** 4000 2500 0000 3155

---

## 3. Bank Transfer Setup

### Overview

Bank transfer payments require manual processing. The system records the transaction and marks it as pending until confirmed.

### Implementation

The bank transfer system is partially implemented. To complete it:

1. **Create Bank Account Model**

```typescript
export const bankAccounts = sqliteTable('bank_accounts', {
  id: text('id').primaryKey(),
  accountNumber: text('account_number').notNull(),
  bankName: text('bank_name').notNull(),
  accountHolder: text('account_holder').notNull(),
  routingNumber: text('routing_number'),
  swiftCode: text('swift_code'),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).defaultNow(),
});
```

2. **Create Bank Transfer Service**

```typescript
export class BankTransferService {
  async createTransferRequest(userId: string, amount: number) {
    const transferRequest = {
      id: generateId(),
      userId,
      amount,
      status: 'pending',
      reference: generateReference(),
      bankDetails: await this.getBankDetails(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    };

    // Save to database
    await db.insert(schema.paymentTransactions).values({
      amount: amount.toString(),
      status: 'pending',
      paymentMethod: 'bank_transfer',
      gatewayResponse: JSON.stringify(transferRequest),
    });

    return transferRequest;
  }

  async confirmTransfer(referenceNumber: string) {
    // Verify transfer with bank
    // Update transaction status
    // Process payment
  }

  private async getBankDetails() {
    return {
      accountNumber: process.env.BANK_ACCOUNT_NUMBER,
      bankName: process.env.BANK_NAME,
      accountHolder: process.env.BANK_ACCOUNT_HOLDER,
      swiftCode: process.env.BANK_SWIFT_CODE,
    };
  }
}
```

3. **Admin Confirmation**

Add procedure to admin router:

```typescript
confirmBankTransfer: adminProcedure
  .input(z.object({
    referenceNumber: z.string(),
    transactionId: z.string(),
  }))
  .mutation(async ({ input }) => {
    // Verify and confirm transfer
    // Update payment status
    // Process order
  })
```

---

## Payment Flow Diagram

```
User Initiates Checkout
        ↓
    ┌───────────────────────────┐
    │  Select Payment Method    │
    └───────────────────────────┘
        ↓
    ┌─────────────────────────────────────────┐
    │                                         │
  Wallet              Card              Bank Transfer
    │                 │                       │
    ↓                 ↓                       ↓
Process          Create Payment         Create Transfer
Wallet           Intent (Stripe)        Request
    │                 │                       │
    ↓                 ↓                       ↓
Record            Confirm with          Send Bank
Transaction       Stripe                Details
    │                 │                       │
    ↓                 ↓                       ↓
Update            Record                Mark Pending
Order             Transaction               │
    │                 │                       ↓
    └─────────────────┴───────────────────────┘
                      ↓
            Finalize Inventory
                      ↓
            Generate Confirmation
                      ↓
            Send Notification
```

---

## Security Best Practices

### PCI DSS Compliance

1. **Never store card data locally**
   - Use Stripe's hosted payment forms
   - Use tokenization for recurring payments

2. **Use HTTPS everywhere**
   - All payment endpoints must use HTTPS
   - Redirect HTTP to HTTPS

3. **Validate all inputs**
   - Verify payment amounts
   - Check user authorization
   - Validate transaction signatures

### Webhook Security

```typescript
// Verify Stripe webhook signature
import crypto from 'crypto';

export function verifyStripeWebhook(req: Request) {
  const signature = req.headers['stripe-signature'];
  const body = req.body;

  try {
    const event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
    return event;
  } catch (error) {
    console.error('Webhook verification failed:', error);
    throw new Error('Invalid webhook signature');
  }
}
```

### Rate Limiting

```typescript
// Implement rate limiting on payment endpoints
import rateLimit from 'express-rate-limit';

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: 'Too many payment attempts, please try again later',
});

app.post('/api/trpc/checkout.processPayment', paymentLimiter, ...);
```

---

## Testing Checklist

- [ ] Wallet payment flow
- [ ] Card payment with Stripe test cards
- [ ] Bank transfer request creation
- [ ] Payment confirmation
- [ ] Refund processing
- [ ] Error handling
- [ ] Webhook handling
- [ ] Rate limiting
- [ ] Security validation

---

## Troubleshooting

### Stripe Connection Issues

```bash
# Test Stripe connection
curl https://api.stripe.com/v1/account \
  -u sk_test_...:
```

### Payment Intent Errors

- **Insufficient Funds:** Use test card 4000 0000 0000 0002
- **Authentication Required:** Use test card 4000 2500 0000 3155
- **Declined:** Check card details and try again

### Webhook Issues

- Verify webhook signature
- Check endpoint URL is accessible
- Review webhook logs in Stripe Dashboard
- Implement retry logic for failed webhooks

---

## Support

For Stripe support: https://support.stripe.com
For bank transfer issues: Contact your bank
For application issues: Check logs in `.manus-logs/`

---

## Next Steps

1. Set up Stripe account and get API keys
2. Install Stripe SDK
3. Implement Stripe payment service
4. Update payment processor
5. Add frontend Stripe integration
6. Test with test cards
7. Set up webhook handlers
8. Deploy to production
