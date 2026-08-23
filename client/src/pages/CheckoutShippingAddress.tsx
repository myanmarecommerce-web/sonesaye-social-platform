/**
 * Checkout Shipping Address Component
 * Allows selection and management of shipping addresses
 */

import React, { useState } from 'react';
import { useCheckout, ShippingAddress } from '../contexts/CheckoutContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Plus, Trash2 } from 'lucide-react';

/**
 * Checkout Shipping Address Component
 */
export function CheckoutShippingAddress() {
  const {
    savedAddresses,
    selectedAddress,
    setSelectedAddress,
    addAddress,
    removeAddress,
    goToNextStep,
    goToPreviousStep,
    isLoading,
    error,
    setError,
  } = useCheckout();

  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState<ShippingAddress>({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
  });

  // Handle form input
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle add address
  const handleAddAddress = () => {
    // Validate form
    if (
      !formData.fullName ||
      !formData.phone ||
      !formData.address ||
      !formData.city ||
      !formData.state ||
      !formData.zipCode
    ) {
      setError('Please fill in all fields');
      return;
    }

    addAddress(formData);
    setFormData({
      fullName: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
    });
    setShowAddForm(false);
    setError(null);
  };

  // Handle continue
  const handleContinue = () => {
    if (!selectedAddress) {
      setError('Please select a shipping address');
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

      {/* Saved addresses */}
      {savedAddresses.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Saved Addresses</h3>
          <RadioGroup
            value={selectedAddress?.id || ''}
            onValueChange={(id) => {
              const address = savedAddresses.find((addr) => addr.id === id);
              if (address) {
                setSelectedAddress(address);
                setError(null);
              }
            }}
          >
            <div className="space-y-3">
              {savedAddresses.map((address) => (
                <Card key={address.id} className="p-4 cursor-pointer hover:bg-muted/50 transition">
                  <div className="flex items-start gap-4">
                    <RadioGroupItem value={address.id || ''} id={address.id} />
                    <div className="flex-1">
                      <Label htmlFor={address.id} className="cursor-pointer">
                        <div className="font-medium">{address.fullName}</div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {address.address}
                          <br />
                          {address.city}, {address.state} {address.zipCode}
                          <br />
                          {address.phone}
                        </div>
                      </Label>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAddress(address.id || '')}
                      disabled={isLoading}
                      className="text-destructive hover:text-destructive"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </RadioGroup>
        </div>
      )}

      {/* Add new address form */}
      {showAddForm ? (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Add New Address</h3>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="fullName">Full Name *</Label>
                <Input
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="John Doe"
                  disabled={isLoading}
                />
              </div>

              <div>
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+1 (555) 123-4567"
                  disabled={isLoading}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address">Street Address *</Label>
              <Input
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="123 Main Street"
                disabled={isLoading}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="New York"
                  disabled={isLoading}
                />
              </div>

              <div>
                <Label htmlFor="state">State/Province *</Label>
                <Input
                  id="state"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  placeholder="NY"
                  disabled={isLoading}
                />
              </div>

              <div>
                <Label htmlFor="zipCode">Zip Code *</Label>
                <Input
                  id="zipCode"
                  name="zipCode"
                  value={formData.zipCode}
                  onChange={handleInputChange}
                  placeholder="10001"
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleAddAddress}
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? 'Adding...' : 'Add Address'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddForm(false);
                  setError(null);
                }}
                disabled={isLoading}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <Button
          onClick={() => setShowAddForm(true)}
          variant="outline"
          className="w-full"
          disabled={isLoading}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add New Address
        </Button>
      )}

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
          disabled={isLoading || !selectedAddress}
          className="flex-1"
        >
          {isLoading ? 'Processing...' : 'Continue to Shipping'}
        </Button>
      </div>
    </div>
  );
}
