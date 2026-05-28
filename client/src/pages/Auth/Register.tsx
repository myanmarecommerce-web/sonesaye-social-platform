import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useLocation } from 'wouter';
import { registerSchema, type RegisterInput } from '../../shared/validation';
import { trpc } from '../../lib/trpc';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export function Register() {
  const [, navigate] = useLocation();
  const [registerType, setRegisterType] = useState<'email' | 'phone'>('email');
  const [userId, setUserId] = useState<string | null>(null);
  const [step, setStep] = useState<'register' | 'verify'>('register');

  const registerMutation = trpc.auth.register.useMutation();
  const sendOTPMutation = trpc.auth.sendOTP.useMutation();
  const verifyOTPMutation = trpc.auth.verifyOTP.useMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    reset,
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      language: 'en',
      timezone: 'UTC',
    },
  });

  const password = watch('password');

  const onRegisterSubmit = async (data: RegisterInput) => {
    try {
      if (registerType === 'email') {
        data.phone = undefined;
      } else {
        data.email = undefined;
      }

      const result = await registerMutation.mutateAsync(data);
      setUserId(result.userId);
      setStep('verify');

      // Send OTP
      await sendOTPMutation.mutateAsync({
        email: data.email,
        phone: data.phone,
        type: registerType === 'email' ? 'email_verification' : 'phone_verification',
      });

      toast.success('Registration successful! Please verify your email/phone.');
    } catch (error: any) {
      toast.error(error.message || 'Registration failed');
    }
  };

  const onVerifySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const code = formData.get('otp') as string;

    if (!code || code.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    try {
      const emailValue = watch('email');
      const phoneValue = watch('phone');

      await verifyOTPMutation.mutateAsync({
        email: registerType === 'email' ? emailValue : undefined,
        phone: registerType === 'phone' ? phoneValue : undefined,
        code,
        type:
          registerType === 'email'
            ? 'email_verification'
            : 'phone_verification',
      });

      toast.success('Email/Phone verified successfully!');
      navigate('/login');
    } catch (error: any) {
      toast.error(error.message || 'OTP verification failed');
    }
  };

  if (step === 'verify') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="w-full max-w-md">
          <div className="p-8">
            <h1 className="text-2xl font-bold text-center mb-2">Verify {registerType === 'email' ? 'Email' : 'Phone'}</h1>
            <p className="text-center text-gray-600 mb-6">
              Enter the OTP code sent to your {registerType}
            </p>

            <form onSubmit={onVerifySubmit} className="space-y-4">
              <div>
                <Label htmlFor="otp">OTP Code</Label>
                <Input
                  id="otp"
                  name="otp"
                  type="text"
                  placeholder="000000"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  className="text-center text-2xl tracking-widest"
                  autoFocus
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={verifyOTPMutation.isPending}
              >
                {verifyOTPMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Verify OTP
              </Button>
            </form>

            <div className="mt-4 text-center">
              <button
                onClick={() => {
                  setStep('register');
                  reset();
                }}
                className="text-sm text-blue-600 hover:underline"
              >
                Back to Registration
              </button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <div className="p-8">
          <h1 className="text-3xl font-bold text-center mb-2">Create Account</h1>
          <p className="text-center text-gray-600 mb-6">
            Join our community today
          </p>

          <Tabs value={registerType} onValueChange={(v: any) => setRegisterType(v)} className="mb-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="email">Email</TabsTrigger>
              <TabsTrigger value="phone">Phone</TabsTrigger>
            </TabsList>
          </Tabs>

          <form onSubmit={handleSubmit(onRegisterSubmit)} className="space-y-4">
            {registerType === 'email' ? (
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-sm text-red-500 mt-1">{errors.email.message}</p>
                )}
              </div>
            ) : (
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+1234567890"
                  {...register('phone')}
                />
                {errors.phone && (
                  <p className="text-sm text-red-500 mt-1">{errors.phone.message}</p>
                )}
              </div>
            )}

            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="username"
                {...register('username')}
              />
              {errors.username && (
                <p className="text-sm text-red-500 mt-1">{errors.username.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="displayName">Display Name (Optional)</Label>
              <Input
                id="displayName"
                type="text"
                placeholder="Your Full Name"
                {...register('displayName')}
              />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                {...register('password')}
              />
              {errors.password && (
                <p className="text-sm text-red-500 mt-1">{errors.password.message}</p>
              )}
              {password && (
                <div className="mt-2 text-sm space-y-1">
                  <p className={password.length >= 8 ? 'text-green-600' : 'text-gray-500'}>
                    ✓ At least 8 characters
                  </p>
                  <p className={/[A-Z]/.test(password) ? 'text-green-600' : 'text-gray-500'}>
                    ✓ One uppercase letter
                  </p>
                  <p className={/[a-z]/.test(password) ? 'text-green-600' : 'text-gray-500'}>
                    ✓ One lowercase letter
                  </p>
                  <p className={/\d/.test(password) ? 'text-green-600' : 'text-gray-500'}>
                    ✓ One number
                  </p>
                  <p className={/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) ? 'text-green-600' : 'text-gray-500'}>
                    ✓ One special character
                  </p>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-sm text-red-500 mt-1">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting || registerMutation.isPending}
            >
              {(isSubmitting || registerMutation.isPending) && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Account
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              Already have an account?{' '}
              <a href="/login" className="text-blue-600 hover:underline font-semibold">
                Sign in
              </a>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
