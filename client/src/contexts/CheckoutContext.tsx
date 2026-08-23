/**
 * Checkout Context
 * Manages multi-step checkout flow state
 */

import React, { createContext, useContext, useState, useCallback } from 'react';

/**
 * Checkout step types
 */
export type CheckoutStep = 'cart' | 'address' | 'shipping' | 'payment' | 'review' | 'confirmation';

/**
 * Shipping address type
 */
export interface ShippingAddress {
  id?: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country?: string;
  isDefault?: boolean;
}

/**
 * Shipping method type
 */
export interface ShippingMethod {
  id: string;
  name: string;
  description: string;
  estimatedDays: number;
  cost: number;
}

/**
 * Payment method type
 */
export interface PaymentMethodData {
  id: string;
  type: 'wallet' | 'card' | 'bank_transfer';
  label: string;
  isDefault?: boolean;
  lastFour?: string;
}

/**
 * Cart item in checkout
 */
export interface CheckoutCartItem {
  checkoutSessionId: string;
  pinnedProductId: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  variantSelections?: Record<string, string>;
  businessId: string;
  businessName: string;
}

/**
 * Business group in checkout
 */
export interface BusinessGroup {
  businessId: string;
  businessName: string;
  items: CheckoutCartItem[];
  subtotal: number;
  shippingCost: number;
  tax: number;
  total: number;
}

/**
 * Checkout context state
 */
export interface CheckoutContextState {
  // Navigation
  currentStep: CheckoutStep;
  setCurrentStep: (step: CheckoutStep) => void;
  goToNextStep: () => void;
  goToPreviousStep: () => void;

  // Cart data
  cartItems: CheckoutCartItem[];
  businessGroups: BusinessGroup[];
  setCartItems: (items: CheckoutCartItem[]) => void;

  // Addresses
  savedAddresses: ShippingAddress[];
  selectedAddress: ShippingAddress | null;
  setSavedAddresses: (addresses: ShippingAddress[]) => void;
  setSelectedAddress: (address: ShippingAddress) => void;
  addAddress: (address: ShippingAddress) => void;
  removeAddress: (id: string) => void;

  // Shipping
  shippingMethods: ShippingMethod[];
  selectedShippingMethod: ShippingMethod | null;
  setShippingMethods: (methods: ShippingMethod[]) => void;
  setSelectedShippingMethod: (method: ShippingMethod) => void;

  // Payment
  paymentMethods: PaymentMethodData[];
  selectedPaymentMethod: PaymentMethodData | null;
  setPaymentMethods: (methods: PaymentMethodData[]) => void;
  setSelectedPaymentMethod: (method: PaymentMethodData) => void;

  // Coupon/Discount
  couponCode: string;
  discountAmount: number;
  setCouponCode: (code: string) => void;
  setDiscountAmount: (amount: number) => void;

  // Totals
  subtotal: number;
  shippingTotal: number;
  taxTotal: number;
  discountTotal: number;
  finalTotal: number;
  calculateTotals: () => void;

  // Checkout session
  checkoutSessionIds: string[];
  setCheckoutSessionIds: (ids: string[]) => void;
  orderId?: string;
  setOrderId: (id: string) => void;
  confirmationCode?: string;
  setConfirmationCode: (code: string) => void;

  // UI state
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  error: string | null;
  setError: (error: string | null) => void;
  useBiometric: boolean;
  setUseBiometric: (use: boolean) => void;
}

/**
 * Create checkout context
 */
const CheckoutContext = createContext<CheckoutContextState | undefined>(undefined);

/**
 * Checkout context provider
 */
export function CheckoutProvider({ children }: { children: React.ReactNode }) {
  const [currentStep, setCurrentStep] = useState<CheckoutStep>('cart');
  const [cartItems, setCartItems] = useState<CheckoutCartItem[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<ShippingAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<ShippingAddress | null>(null);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<ShippingMethod | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodData[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethodData | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [checkoutSessionIds, setCheckoutSessionIds] = useState<string[]>([]);
  const [orderId, setOrderId] = useState<string>();
  const [confirmationCode, setConfirmationCode] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useBiometric, setUseBiometric] = useState(false);

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  const shippingTotal = selectedShippingMethod?.cost || 0;
  const taxTotal = subtotal * 0.05; // 5% tax placeholder
  const discountTotal = discountAmount;
  const finalTotal = subtotal + shippingTotal + taxTotal - discountTotal;

  // Group items by business
  const businessGroups: BusinessGroup[] = Array.from(
    new Map(
      cartItems.map((item) => [
        item.businessId,
        {
          businessId: item.businessId,
          businessName: item.businessName,
          items: cartItems.filter((i) => i.businessId === item.businessId),
          subtotal: cartItems
            .filter((i) => i.businessId === item.businessId)
            .reduce((sum, i) => sum + i.totalPrice, 0),
          shippingCost: shippingTotal / cartItems.length, // Distribute shipping
          tax: (cartItems
            .filter((i) => i.businessId === item.businessId)
            .reduce((sum, i) => sum + i.totalPrice, 0) *
            5) /
            100,
          total: 0, // Will be calculated
        },
      ])
    ).values()
  ).map((group) => ({
    ...group,
    total: group.subtotal + group.shippingCost + group.tax,
  }));

  // Navigation functions
  const goToNextStep = useCallback(() => {
    const steps: CheckoutStep[] = ['cart', 'address', 'shipping', 'payment', 'review', 'confirmation'];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]);
    }
  }, [currentStep]);

  const goToPreviousStep = useCallback(() => {
    const steps: CheckoutStep[] = ['cart', 'address', 'shipping', 'payment', 'review', 'confirmation'];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]);
    }
  }, [currentStep]);

  // Address management
  const addAddress = useCallback((address: ShippingAddress) => {
    setSavedAddresses((prev) => [...prev, { ...address, id: `addr-${Date.now()}` }]);
  }, []);

  const removeAddress = useCallback((id: string) => {
    setSavedAddresses((prev) => prev.filter((addr) => addr.id !== id));
    if (selectedAddress?.id === id) {
      setSelectedAddress(null);
    }
  }, [selectedAddress]);

  // Calculate totals
  const calculateTotals = useCallback(() => {
    // Totals are calculated automatically via state
  }, []);

  const value: CheckoutContextState = {
    currentStep,
    setCurrentStep,
    goToNextStep,
    goToPreviousStep,
    cartItems,
    businessGroups,
    setCartItems,
    savedAddresses,
    selectedAddress,
    setSavedAddresses,
    setSelectedAddress,
    addAddress,
    removeAddress,
    shippingMethods,
    selectedShippingMethod,
    setShippingMethods,
    setSelectedShippingMethod,
    paymentMethods,
    selectedPaymentMethod,
    setPaymentMethods,
    setSelectedPaymentMethod,
    couponCode,
    discountAmount,
    setCouponCode,
    setDiscountAmount,
    subtotal,
    shippingTotal,
    taxTotal,
    discountTotal,
    finalTotal,
    calculateTotals,
    checkoutSessionIds,
    setCheckoutSessionIds,
    orderId,
    setOrderId,
    confirmationCode,
    setConfirmationCode,
    isLoading,
    setIsLoading,
    error,
    setError,
    useBiometric,
    setUseBiometric,
  };

  return <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>;
}

/**
 * Use checkout context hook
 */
export function useCheckout(): CheckoutContextState {
  const context = useContext(CheckoutContext);
  if (!context) {
    throw new Error('useCheckout must be used within CheckoutProvider');
  }
  return context;
}
