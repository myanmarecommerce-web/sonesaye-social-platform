/**
 * Verification Submission Page
 * Combines form and document upload for complete verification workflow
 */

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { VerificationForm } from './VerificationForm';
import { KYCDocumentUpload } from '@/components/KYCDocumentUpload';
import { useLocation } from 'wouter';

interface VerificationStep {
  id: string;
  label: string;
  completed: boolean;
}

export function VerificationSubmit() {
  const [, navigate] = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadedDocuments, setUploadedDocuments] = useState<{
    business_license?: boolean;
    owner_id?: boolean;
    tax_certificate?: boolean;
    address_proof?: boolean;
  }>({});

  const steps: VerificationStep[] = [
    { id: 'form', label: 'Business Information', completed: false },
    { id: 'documents', label: 'Upload Documents', completed: false },
    { id: 'review', label: 'Review & Submit', completed: false },
  ];

  const allDocumentsUploaded = Object.values(uploadedDocuments).every((v) => v === true);

  // Use tRPC mutation for submission
  const submitMutation = trpc.userVerification.resubmitWithDocuments.useMutation({
    onSuccess: () => {
      navigate('/verification');
    },
    onError: (error) => {
      setSubmitError(error.message || 'Failed to submit verification');
    },
  });

  const handleStepChange = (step: number) => {
    if (step < currentStep || step === currentStep) {
      setCurrentStep(step);
    }
  };

  const handleDocumentUpload = (docType: string) => {
    setUploadedDocuments((prev) => ({
      ...prev,
      [docType]: true,
    }));
  };

  const handleSubmit = async () => {
    setSubmitError(null);

    try {
      // For MVP: Submit with document types
      // In production: Include document URLs from S3 storage
      submitMutation.mutate({
        businessName: 'Business Name',
        businessCategory: 'Category',
        businessDescription: 'Description',
        businessAddress: 'Address',
        businessPhone: '1234567890',
        businessEmail: 'business@example.com',
        businessWebsite: '',
        ownerName: 'Owner Name',
        ownerEmail: 'owner@example.com',
        ownerPhone: '1234567890',
        registrationNumber: 'REG123',
        taxId: 'TAX123',
        documents: Object.entries(uploadedDocuments)
          .filter(([, uploaded]) => uploaded)
          .map(([type]) => type),
      });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Failed to submit verification');
    }
  };

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Complete Your Verification</h1>
          <p className="text-gray-600">Follow these steps to get your business verified</p>
        </div>

        {/* Error Alert */}
        {submitError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        {/* Progress Steps */}
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {steps.map((step, index) => (
                <div
                  key={step.id}
                  className="flex items-center gap-4 cursor-pointer"
                  onClick={() => handleStepChange(index)}
                >
                  <div
                    className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-medium ${
                      index < currentStep
                        ? 'bg-green-500 text-white'
                        : index === currentStep
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {index < currentStep ? <CheckCircle2 className="w-5 h-5" /> : index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{step.label}</p>
                    <p className="text-sm text-gray-600">
                      {index < currentStep
                        ? 'Completed'
                        : index === currentStep
                          ? 'In progress'
                          : 'Pending'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Step Content */}
        <div className="space-y-6">
          {/* Step 1: Business Information Form */}
          {currentStep === 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Step 1: Business Information</CardTitle>
                <CardDescription>Provide details about your business</CardDescription>
              </CardHeader>
              <CardContent>
                <VerificationForm />
                <div className="flex gap-3 mt-6">
                  <Button
                    onClick={() => setCurrentStep(1)}
                    className="ml-auto"
                  >
                    Continue to Documents
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Document Upload */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Step 2: Upload Documents</CardTitle>
                  <CardDescription>Upload required documents for verification</CardDescription>
                </CardHeader>
              </Card>

              <KYCDocumentUpload
                documentType="business_license"
                required
                onUploadComplete={() => handleDocumentUpload('business_license')}
              />

              <KYCDocumentUpload
                documentType="owner_id"
                required
                onUploadComplete={() => handleDocumentUpload('owner_id')}
              />

              <KYCDocumentUpload
                documentType="tax_certificate"
                required
                onUploadComplete={() => handleDocumentUpload('tax_certificate')}
              />

              <KYCDocumentUpload
                documentType="address_proof"
                required
                onUploadComplete={() => handleDocumentUpload('address_proof')}
              />

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setCurrentStep(0)}>
                  Back
                </Button>
                <Button
                  onClick={() => setCurrentStep(2)}
                  disabled={!allDocumentsUploaded}
                  className="ml-auto"
                >
                  Review & Submit
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Review & Submit */}
          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <CardTitle>Step 3: Review & Submit</CardTitle>
                <CardDescription>Review your information before submitting</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Checklist */}
                <div className="space-y-3">
                  <h4 className="font-medium">Verification Checklist</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <span className="text-sm">Business information completed</span>
                    </div>
                    {uploadedDocuments.business_license && (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                        <span className="text-sm">Business license uploaded</span>
                      </div>
                    )}
                    {uploadedDocuments.owner_id && (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                        <span className="text-sm">Owner ID uploaded</span>
                      </div>
                    )}
                    {uploadedDocuments.tax_certificate && (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                        <span className="text-sm">Tax certificate uploaded</span>
                      </div>
                    )}
                    {uploadedDocuments.address_proof && (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                        <span className="text-sm">Address proof uploaded</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Terms */}
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    By submitting, you confirm that all information provided is accurate and complete.
                    False information may result in account suspension.
                  </AlertDescription>
                </Alert>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCurrentStep(1)}>
                    Back
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={submitMutation.isPending}
                    className="ml-auto"
                  >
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
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
