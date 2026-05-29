import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'wouter';
import { signUpSchema, SignUpFormData } from '@/shared/auth-validation';
import { Button } from '@/components/shared/ui/Button';
import { Input } from '@/components/shared/ui/Input';
import { Card } from '@/components/shared/ui/Card';
import { Spinner } from '@/components/shared/ui/spinner';
import { useApi } from '@/hooks';
import { parseApiError } from '@/utils/errorHandler';
import { announceToScreenReader } from '@/utils/accessibility';
import { toast } from 'sonner';

export const SignUp: React.FC = () => {
  const [, navigate] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    mode: 'onChange',
  });

  const onSubmit = async (data: SignUpFormData) => {
    try {
      setIsSubmitting(true);
      setApiError(null);

      // Call backend sign-up API
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone,
          password: data.password,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Sign-up failed');
      }

      const result = await response.json();

      // Store auth token
      localStorage.setItem('auth_token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));

      // Announce success to screen readers
      announceToScreenReader('Account created successfully. Redirecting to home page.', 'polite');

      toast.success('Account created successfully!');

      // Reset form
      reset();

      // Redirect to home
      setTimeout(() => {
        navigate('/');
      }, 1000);
    } catch (error) {
      const apiError = parseApiError(error);
      setApiError(apiError.message);
      announceToScreenReader(`Sign-up failed: ${apiError.message}`, 'assertive');
      toast.error(apiError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-light to-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <div className="p-6 md:p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Create Account
            </h1>
            <p className="text-muted-foreground">
              Join Myanmarecommerce Social today
            </p>
          </div>

          {/* Error Alert */}
          {apiError && (
            <div
              className="mb-6 p-4 bg-error/10 border border-error rounded-lg"
              role="alert"
              aria-live="polite"
            >
              <p className="text-error text-sm font-medium">{apiError}</p>
            </div>
          )}

          {/* Sign-up Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* First Name */}
            <div>
              <Input
                type="text"
                placeholder="First Name"
                label="First Name"
                aria-label="First Name"
                aria-invalid={!!errors.firstName}
                aria-describedby={errors.firstName ? 'firstName-error' : undefined}
                {...register('firstName')}
                error={errors.firstName?.message}
              />
              {errors.firstName && (
                <span id="firstName-error" className="sr-only">
                  {errors.firstName.message}
                </span>
              )}
            </div>

            {/* Last Name */}
            <div>
              <Input
                type="text"
                placeholder="Last Name"
                label="Last Name"
                aria-label="Last Name"
                aria-invalid={!!errors.lastName}
                aria-describedby={errors.lastName ? 'lastName-error' : undefined}
                {...register('lastName')}
                error={errors.lastName?.message}
              />
              {errors.lastName && (
                <span id="lastName-error" className="sr-only">
                  {errors.lastName.message}
                </span>
              )}
            </div>

            {/* Email */}
            <div>
              <Input
                type="email"
                placeholder="Email Address"
                label="Email Address"
                aria-label="Email Address"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email')}
                error={errors.email?.message}
              />
              {errors.email && (
                <span id="email-error" className="sr-only">
                  {errors.email.message}
                </span>
              )}
            </div>

            {/* Phone */}
            <div>
              <Input
                type="tel"
                placeholder="+95 9 XXXX XXXX"
                label="Phone Number"
                aria-label="Phone Number"
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'phone-error' : undefined}
                {...register('phone')}
                error={errors.phone?.message}
              />
              {errors.phone && (
                <span id="phone-error" className="sr-only">
                  {errors.phone.message}
                </span>
              )}
            </div>

            {/* Password */}
            <div>
              <Input
                type="password"
                placeholder="Password"
                label="Password"
                aria-label="Password"
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-error' : 'password-hint'}
                {...register('password')}
                error={errors.password?.message}
                helperText="At least 8 characters with uppercase, lowercase, number, and special character"
              />
              {errors.password && (
                <span id="password-error" className="sr-only">
                  {errors.password.message}
                </span>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <Input
                type="password"
                placeholder="Confirm Password"
                label="Confirm Password"
                aria-label="Confirm Password"
                aria-invalid={!!errors.confirmPassword}
                aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
                {...register('confirmPassword')}
                error={errors.confirmPassword?.message}
              />
              {errors.confirmPassword && (
                <span id="confirm-password-error" className="sr-only">
                  {errors.confirmPassword.message}
                </span>
              )}
            </div>

            {/* Terms & Conditions */}
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="agreeToTerms"
                aria-label="I agree to the terms and conditions"
                aria-invalid={!!errors.agreeToTerms}
                aria-describedby={errors.agreeToTerms ? 'terms-error' : undefined}
                {...register('agreeToTerms')}
                className="mt-1 w-4 h-4 rounded border-border cursor-pointer"
              />
              <label htmlFor="agreeToTerms" className="text-sm text-muted-foreground">
                I agree to the{' '}
                <Link href="/terms" className="text-primary hover:underline">
                  terms and conditions
                </Link>
              </label>
              {errors.agreeToTerms && (
                <span id="terms-error" className="sr-only">
                  {errors.agreeToTerms.message}
                </span>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={!isValid || isSubmitting}
              isLoading={isSubmitting}
              className="w-full mt-6"
              aria-busy={isSubmitting}
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-muted-foreground text-sm">
              Already have an account?{' '}
              <Link href="/login" className="text-primary hover:underline font-medium">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SignUp;
