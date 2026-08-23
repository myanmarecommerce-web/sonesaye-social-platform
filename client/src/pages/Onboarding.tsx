import { useState } from 'react';
import { useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';

import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

// Type for TRPCError
type TRPCErrorType = any;

type OnboardingStep = 'profile' | 'account-purpose' | 'business-category' | 'complete';

const BUSINESS_CATEGORIES = [
  'gems_jewelry' as const,
  'machinery_equipment' as const,
  'electronics' as const,
  'clothing_fashion' as const,
  'food_grocery' as const,
  'animals_pets' as const,
  'beauty_cosmetics' as const,
  'home_furniture' as const,
  'agriculture' as const,
  'vehicle_auto' as const,
  'services' as const,
  'other' as const,
]

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [step, setStep] = useState<OnboardingStep>('profile');
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [gender, setGender] = useState('');
  const [accountPurpose, setAccountPurpose] = useState<'personal' | 'business'>('personal');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const updateProfileMutation = trpc.user.updateProfile.useMutation();

  if (!user) {
    setLocation('/auth');
    return null;
  }

  const handleNext = async () => {
    if (step === 'profile') {
      if (!displayName.trim()) {
        alert(t('onboarding.displayNameRequired'));
        return;
      }
      setStep('account-purpose');
    } else if (step === 'account-purpose') {
      setStep(accountPurpose === 'business' ? 'business-category' : 'complete');
    } else if (step === 'business-category') {
      setStep('complete');
    } else if (step === 'complete') {
      await handleComplete();
    }
  };

  const handleBack = () => {
    if (step === 'account-purpose') {
      setStep('profile');
    } else if (step === 'business-category') {
      setStep('account-purpose');
    } else if (step === 'complete') {
      setStep(accountPurpose === 'business' ? 'business-category' : 'account-purpose');
    }
  };

  const handleComplete = async () => {
    setIsLoading(true);
    try {
      await updateProfileMutation.mutateAsync({
        onboardingCompleted: true,
        accountPurpose,
        gender,
        businessCategories:
          accountPurpose === 'business' ? selectedCategories : [],
      });
      setLocation('/feed');
    } catch (error: any) {
      console.error('Onboarding completion failed:', error);
      alert(t('onboarding.completionFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const getProgress = () => {
    const steps: OnboardingStep[] = ['profile', 'account-purpose', 'business-category', 'complete'];
    const currentIndex = steps.indexOf(step);
    return Math.round(((currentIndex + 1) / steps.length) * 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl">
        {/* Progress Bar */}
        <div className="h-1 bg-gray-200 rounded-t-lg overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-300"
            style={{ width: `${getProgress()}%` }}
          />
        </div>

        <div className="p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-primary mb-2">
              {t('onboarding.title')}
            </h1>
            <p className="text-muted-foreground">
              {step === 'profile' && t('onboarding.profileStep')}
              {step === 'account-purpose' && t('onboarding.purposeStep')}
              {step === 'business-category' && t('onboarding.categoryStep')}
              {step === 'complete' && t('onboarding.completeStep')}
            </p>
          </div>

          {/* Profile Step */}
          {step === 'profile' && (
            <div className="space-y-6">
              <div>
                <Label htmlFor="displayName" className="text-sm font-medium">
                  {t('onboarding.displayName')}
                </Label>
                <Input
                  id="displayName"
                  type="text"
                  placeholder={t('onboarding.displayNamePlaceholder')}
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className="mt-2"
                />
              </div>

              <div>
                <Label className="text-sm font-medium mb-3 block">
                  {t('onboarding.gender')}
                </Label>
                <RadioGroup value={gender} onValueChange={setGender}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="male" id="male" />
                    <Label htmlFor="male" className="font-normal cursor-pointer">
                      {t('onboarding.male')}
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="female" id="female" />
                    <Label htmlFor="female" className="font-normal cursor-pointer">
                      {t('onboarding.female')}
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="prefer_not_to_say" id="prefer" />
                    <Label htmlFor="prefer" className="font-normal cursor-pointer">
                      {t('onboarding.preferNotToSay')}
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          )}

          {/* Account Purpose Step */}
          {step === 'account-purpose' && (
            <div className="space-y-4">
              <RadioGroup
  value={accountPurpose}
  onValueChange={(value) =>
    setAccountPurpose(value as 'personal' | 'business')
  }
>
                <div className="flex items-center space-x-2 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <RadioGroupItem value="personal" id="personal" />
                  <div className="flex-1">
                    <Label htmlFor="personal" className="font-medium cursor-pointer">
                      {t('onboarding.personalAccount')}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {t('onboarding.personalDescription')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <RadioGroupItem value="business" id="business" />
                  <div className="flex-1">
                    <Label htmlFor="business" className="font-medium cursor-pointer">
                      {t('onboarding.businessAccount')}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {t('onboarding.businessDescription')}
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </div>
          )}

          {/* Business Category Step */}
          {step === 'business-category' && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {t('onboarding.selectCategories')}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {BUSINESS_CATEGORIES.map(category => (
                  <div key={category} className="flex items-center space-x-2">
                    <Checkbox
                      id={category}
                      checked={selectedCategories.includes(category)}
                      onCheckedChange={() => toggleCategory(category)}
                    />
                    <Label
                      htmlFor={category}
                      className="font-normal cursor-pointer text-sm"
                    >
                      {t(`onboarding.category_${category}`)}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Complete Step */}
          {step === 'complete' && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-primary">
                  {t('onboarding.readyToStart')}
                </h2>
                <p className="text-muted-foreground mt-2">
                  {t('onboarding.readyDescription')}
                </p>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-3 mt-8">
            {step !== 'profile' && (
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={isLoading}
              className="flex-1"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              {t('common.back')}
              </Button>
            )}
            <Button
              onClick={handleNext}
              disabled={isLoading}
              className="flex-1"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                <>
                  {step === 'complete' ? t('common.finish') : t('common.next')}
                  {step !== 'complete' && <ChevronRight className="w-4 h-4 ml-2" />}
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
