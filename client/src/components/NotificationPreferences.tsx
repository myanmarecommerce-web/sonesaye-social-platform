/**
 * NotificationPreferences Component
 * User notification settings and preferences
 */

import React, { useState, useEffect } from 'react';
import { Bell, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/lib/trpc';

interface PreferenceOption {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
}

export function NotificationPreferences() {
  const [preferences, setPreferences] = useState({
    verificationUpdates: true,
    emailNotifications: true,
    adminAlerts: false,
    digestFrequency: 'immediate' as 'immediate' | 'daily' | 'weekly',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // Fetch current preferences
  const { data: preferencesData, isLoading } = trpc.notifications.getPreferences.useQuery();

  // Update preferences mutation
  const updatePreferencesMutation = trpc.notifications.updatePreferences.useMutation({
    onSuccess: () => {
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    },
    onError: () => {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 3000);
    },
  });

  // Load preferences on mount
  useEffect(() => {
    if (preferencesData?.data) {
      setPreferences({
        verificationUpdates: preferencesData.data.verificationUpdates ?? true,
        emailNotifications: preferencesData.data.emailNotifications ?? true,
        adminAlerts: preferencesData.data.adminAlerts ?? false,
        digestFrequency: (preferencesData.data.digestFrequency as any) ?? 'immediate',
      });
    }
  }, [preferencesData]);

  const handleToggle = (key: keyof typeof preferences) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: typeof prev[key] === 'boolean' ? !prev[key] : prev[key],
    }));
  };

  const handleFrequencyChange = (value: string) => {
    setPreferences((prev) => ({
      ...prev,
      digestFrequency: value as any,
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updatePreferencesMutation.mutateAsync(preferences);
    } finally {
      setIsSaving(false);
    }
  };

  const preferenceOptions: PreferenceOption[] = [
    {
      id: 'verificationUpdates',
      label: 'Verification Updates',
      description: 'Get notified about your business verification status changes',
      icon: <AlertCircle className="h-5 w-5" />,
    },
    {
      id: 'emailNotifications',
      label: 'Email Notifications',
      description: 'Receive important updates via email',
      icon: <Mail className="h-5 w-5" />,
    },
    {
      id: 'adminAlerts',
      label: 'Admin Alerts',
      description: 'Receive system and admin alerts (if you are an admin)',
      icon: <Bell className="h-5 w-5" />,
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Notification Preferences</h2>
        <p className="text-gray-600">Manage how you receive notifications and updates</p>
      </div>

      {/* Status Messages */}
      {saveStatus === 'success' && (
        <Alert className="border-green-300 bg-green-50">
          <AlertCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Your preferences have been saved successfully.
          </AlertDescription>
        </Alert>
      )}

      {saveStatus === 'error' && (
        <Alert className="border-red-300 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            Failed to save preferences. Please try again.
          </AlertDescription>
        </Alert>
      )}

      {/* Notification Types */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Notification Types</h3>
        <div className="space-y-4">
          {preferenceOptions.map((option) => (
            <div
              key={option.id}
              className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="text-gray-400">{option.icon}</div>
                <div>
                  <h4 className="font-medium text-gray-900">{option.label}</h4>
                  <p className="text-sm text-gray-600">{option.description}</p>
                </div>
              </div>
              <Switch
                checked={preferences[option.id as keyof typeof preferences] as boolean}
                onCheckedChange={() => handleToggle(option.id as keyof typeof preferences)}
                disabled={isSaving}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Digest Frequency */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Digest Frequency</h3>
        <p className="text-sm text-gray-600 mb-4">
          How often would you like to receive notification digests?
        </p>
        <Select value={preferences.digestFrequency} onValueChange={handleFrequencyChange}>
          <SelectTrigger className="w-full sm:w-64">
            <SelectValue placeholder="Select frequency" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="immediate">
              <div>
                <div className="font-medium">Immediate</div>
                <div className="text-xs text-gray-500">Get notified right away</div>
              </div>
            </SelectItem>
            <SelectItem value="daily">
              <div>
                <div className="font-medium">Daily Digest</div>
                <div className="text-xs text-gray-500">Once per day in the morning</div>
              </div>
            </SelectItem>
            <SelectItem value="weekly">
              <div>
                <div className="font-medium">Weekly Digest</div>
                <div className="text-xs text-gray-500">Once per week on Monday</div>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {/* Privacy Notice */}
      <Alert className="border-blue-300 bg-blue-50">
        <AlertCircle className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          We respect your privacy. Your notification preferences are stored securely and never shared with third parties.
        </AlertDescription>
      </Alert>

      {/* Save Button */}
      <div className="flex gap-3">
        <Button
          onClick={handleSave}
          disabled={isSaving || updatePreferencesMutation.isPending}
          className="gap-2"
        >
          {isSaving || updatePreferencesMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Preferences'
          )}
        </Button>
        <Button variant="outline" disabled={isSaving}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
