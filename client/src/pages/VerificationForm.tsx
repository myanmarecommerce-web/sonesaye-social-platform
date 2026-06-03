/**
 * Verification Request Form
 * Collects business information, identity information, and company details
 */

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { AlertCircle, CheckCircle2, Save } from 'lucide-react';
import { useLocation } from 'wouter';

// Form validation schema
const VerificationFormSchema = z.object({
  businessName: z.string().min(2, 'Business name is required').max(255),
  businessCategory: z.string().min(1, 'Business category is required'),
  businessDescription: z.string().min(10, 'Description must be at least 10 characters').max(1000),
  businessAddress: z.string().min(5, 'Business address is required').max(500),
  businessPhone: z.string().min(7, 'Valid phone number is required'),
  businessEmail: z.string().email('Valid email is required'),
  ownerName: z.string().min(2, 'Owner name is required').max(255),
  ownerEmail: z.string().email('Valid email is required'),
  ownerPhone: z.string().min(7, 'Valid phone number is required'),
  businessRegistrationNumber: z.string().min(1, 'Registration number is required').max(100),
  taxId: z.string().min(1, 'Tax ID is required').max(100),
  businessWebsite: z.string().url('Valid URL is required').optional().or(z.literal('')),
});

type VerificationFormData = z.infer<typeof VerificationFormSchema>;

export function VerificationForm() {
  const [, navigate] = useLocation();
  const [savedDraft, setSavedDraft] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<VerificationFormData>({
    resolver: zodResolver(VerificationFormSchema),
    defaultValues: {
      businessName: '',
      businessCategory: '',
      businessDescription: '',
      businessAddress: '',
      businessPhone: '',
      businessEmail: '',
      ownerName: '',
      ownerEmail: '',
      ownerPhone: '',
      businessRegistrationNumber: '',
      taxId: '',
      businessWebsite: '',
    },
  });

  // Use tRPC mutation for submission
  const submitMutation = trpc.userVerification.submitRequest.useMutation({
    onSuccess: () => {
      setSavedDraft(true);
      setTimeout(() => navigate('/verification'), 1500);
    },
    onError: (error) => {
      setSubmitError(error.message || 'Failed to submit verification');
    },
  });

  const onSubmit = async (data: VerificationFormData) => {
    setSubmitError(null);
    submitMutation.mutate({
      businessName: data.businessName,
      businessCategory: data.businessCategory,
      businessDescription: data.businessDescription,
      businessAddress: data.businessAddress,
      businessPhone: data.businessPhone,
      businessEmail: data.businessEmail,
      businessWebsite: data.businessWebsite,
      ownerName: data.ownerName,
      ownerEmail: data.ownerEmail,
      ownerPhone: data.ownerPhone,
      registrationNumber: data.businessRegistrationNumber,
      taxId: data.taxId,
      documents: [],
    });
  };

  // Use tRPC mutation for draft save
  const draftMutation = trpc.userVerification.updateDraft.useMutation({
    onSuccess: () => {
      setSavedDraft(true);
      setTimeout(() => setSavedDraft(false), 3000);
    },
    onError: (error) => {
      setSubmitError(error.message || 'Failed to save draft');
    },
  });

  const onSaveDraft = async () => {
    const data = form.getValues();
    draftMutation.mutate({
      businessName: data.businessName,
      businessCategory: data.businessCategory,
      businessDescription: data.businessDescription,
      businessAddress: data.businessAddress,
      businessPhone: data.businessPhone,
      businessEmail: data.businessEmail,
      businessWebsite: data.businessWebsite,
      ownerName: data.ownerName,
      ownerEmail: data.ownerEmail,
      ownerPhone: data.ownerPhone,
      registrationNumber: data.businessRegistrationNumber,
      taxId: data.taxId,
    });
  };

  return (
    <div className="container mx-auto py-8 max-w-2xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Business Verification Form</h1>
          <p className="text-gray-600">Provide accurate information to complete your verification</p>
        </div>

        {/* Success Message */}
        {savedDraft && (
          <Alert className="bg-green-50 border-green-200">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">Draft saved successfully</AlertDescription>
          </Alert>
        )}

        {/* Error Message */}
        {submitError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        {/* Business Information */}
        <Card>
          <CardHeader>
            <CardTitle>Business Information</CardTitle>
            <CardDescription>Tell us about your business</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="businessName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Your business name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="businessCategory"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Category</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Retail, Services, Manufacturing" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="businessDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Describe your business activities" rows={4} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="businessAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Address</FormLabel>
                      <FormControl>
                        <Input placeholder="Street address, city, state, postal code" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="businessPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business Phone</FormLabel>
                        <FormControl>
                          <Input type="tel" placeholder="+1 (555) 000-0000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="businessEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="business@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="businessWebsite"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Website (Optional)</FormLabel>
                      <FormControl>
                        <Input type="url" placeholder="https://example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Owner Information */}
        <Card>
          <CardHeader>
            <CardTitle>Owner Information</CardTitle>
            <CardDescription>Information about the business owner</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="ownerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Owner Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="ownerEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Owner Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="owner@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="ownerPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Owner Phone</FormLabel>
                        <FormControl>
                          <Input type="tel" placeholder="+1 (555) 000-0000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Company Registration */}
        <Card>
          <CardHeader>
            <CardTitle>Company Registration</CardTitle>
            <CardDescription>Legal registration information</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="businessRegistrationNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Registration Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Registration/License number" {...field} />
                      </FormControl>
                      <FormDescription>From your business license or registration certificate</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="taxId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tax ID / Tax Registration Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Tax ID" {...field} />
                      </FormControl>
                      <FormDescription>Your business tax identification number</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={onSaveDraft} disabled={submitMutation.isPending || draftMutation.isPending}>
            <Save className="w-4 h-4 mr-2" />
            {draftMutation.isPending ? 'Saving...' : 'Save Draft'}
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} disabled={submitMutation.isPending}>
            {submitMutation.isPending ? (
              <>
                <Spinner className="w-4 h-4 mr-2" />
                Submitting...
              </>
            ) : (
              'Submit for Review'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
