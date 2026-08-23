import { useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar } from '@/components/Avatar';
import { toast } from 'sonner';
import {
  User,
  Lock,
  Bell,
  Globe,
  Eye,
  Palette,
  LogOut,
  ChevronRight,
  Upload,
  Store,
} from 'lucide-react';

export default function Settings() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState('account');
  const [isSaving, setIsSaving] = useState(false);

  // Profile photo
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const uploadAvatarMutation = trpc.posts.uploadMedia.useMutation();
  const updateProfileMutation = trpc.user.updateProfile.useMutation();

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file');
      event.target.value = '';
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error('Image must be 15MB or smaller');
      event.target.value = '';
      return;
    }

    setAvatarFile(file);

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreview(reader.result);
      }
    };

    reader.readAsDataURL(file);
  };

  const handleUploadAvatar = async () => {
    if (!avatarFile) {
      avatarInputRef.current?.click();
      return;
    }

    setIsSaving(true);

    try {
      const fileData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          if (typeof reader.result !== 'string') {
            reject(new Error('Failed to read image'));
            return;
          }

          const base64 = reader.result.includes(',')
            ? reader.result.split(',')[1]
            : reader.result;

          resolve(base64);
        };

        reader.onerror = () => {
          reject(reader.error ?? new Error('Failed to read image'));
        };

        reader.readAsDataURL(avatarFile);
      });

      const uploaded = await uploadAvatarMutation.mutateAsync({
        fileName: avatarFile.name,
        mimeType: avatarFile.type,
        fileSize: avatarFile.size,
        fileData,
        mediaType: 'image',
      });

      await updateProfileMutation.mutateAsync({
        profilePicture: uploaded.url,
      });

      setAvatarPreview(uploaded.url);
      setAvatarFile(null);

      toast.success('Profile photo updated successfully');
    } catch (error) {
      console.error('Profile photo update failed:', error);
      toast.error('Failed to update profile photo');
    } finally {
      setIsSaving(false);
    }
  };

  // Account settings state
  const [accountSettings, setAccountSettings] = useState({
    displayName: user?.displayName || '',
    username: user?.username || '',
    bio: user?.bio || '',
    gender: '',
    phoneNumber: user?.phone || '',
    email: user?.email || '',
    dateOfBirth: '',
    language: 'en',
    timeZone: 'UTC',
  });

  // Business settings state
  const [businessSettings, setBusinessSettings] = useState({
    businessName: '',
    businessDescription: '',
    businessCategory: '',
    businessContact: '',
    businessLocation: '',
  });

  // Privacy settings state
  const [privacySettings, setPrivacySettings] = useState({
    profileVisibility: 'public',
    phoneVisibility: 'private',
    emailVisibility: 'private',
    postVisibility: 'public',
    followersVisibility: 'public',
    friendRequests: 'everyone',
    searchVisibility: 'public',
  });

  // Notification settings state
  const [notificationSettings, setNotificationSettings] = useState({
    pushNotifications: true,
    emailNotifications: true,
    smsNotifications: false,
    marketplaceNotifications: true,
    chatNotifications: true,
    liveStreamingNotifications: true,
  });

  // Appearance settings state
  const [appearanceSettings, setAppearanceSettings] = useState({
    theme: 'light',
  });

  const handleAccountChange = (field: string, value: string) => {
    setAccountSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleBusinessChange = (field: string, value: string) => {
    setBusinessSettings(prev => ({ ...prev, [field]: value }));
  };

  const handlePrivacyChange = (field: string, value: string) => {
    setPrivacySettings(prev => ({ ...prev, [field]: value }));
  };

  const handleNotificationChange = (field: string, value: boolean) => {
    setNotificationSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleAppearanceChange = (field: string, value: string) => {
    setAppearanceSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveAccountSettings = async () => {
    setIsSaving(true);
    try {
      await updateProfileMutation.mutateAsync({
        displayName: accountSettings.displayName.trim(),
        bio: accountSettings.bio.trim(),
      });

      toast.success(t('settings.savedSuccessfully') || 'Settings saved successfully');
    } catch (error) {
      toast.error(t('settings.saveFailed') || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveBusinessSettings = async () => {
    setIsSaving(true);
    try {
      // TODO: Call tRPC mutation to save business settings
      await new Promise(resolve => setTimeout(resolve, 500));
      toast.success(t('settings.savedSuccessfully') || 'Settings saved successfully');
    } catch (error) {
      toast.error(t('settings.saveFailed') || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePrivacySettings = async () => {
    setIsSaving(true);
    try {
      // TODO: Call tRPC mutation to save privacy settings
      await new Promise(resolve => setTimeout(resolve, 500));
      toast.success(t('settings.savedSuccessfully') || 'Settings saved successfully');
    } catch (error) {
      toast.error(t('settings.saveFailed') || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNotificationSettings = async () => {
    setIsSaving(true);
    try {
      // TODO: Call tRPC mutation to save notification settings
      await new Promise(resolve => setTimeout(resolve, 500));
      toast.success(t('settings.savedSuccessfully') || 'Settings saved successfully');
    } catch (error) {
      toast.error(t('settings.saveFailed') || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAppearanceSettings = async () => {
    setIsSaving(true);
    try {
      // TODO: Call tRPC mutation to save appearance settings
      await new Promise(resolve => setTimeout(resolve, 500));
      toast.success(t('settings.savedSuccessfully') || 'Settings saved successfully');
    } catch (error) {
      toast.error(t('settings.saveFailed') || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SonesayeLayout showHeader={true} headerTitle={t('settings.title') || 'Settings'}>
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7 mb-8">
            <TabsTrigger value="account" className="flex items-center gap-2">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">{t('settings.account')}</span>
            </TabsTrigger>
            <TabsTrigger value="business" className="flex items-center gap-2">
              <Store className="w-4 h-4" />
              <span className="hidden sm:inline">{t('settings.business')}</span>
            </TabsTrigger>
            <TabsTrigger value="privacy" className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              <span className="hidden sm:inline">{t('settings.privacy')}</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Lock className="w-4 h-4" />
              <span className="hidden sm:inline">{t('settings.security')}</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">{t('settings.notifications')}</span>
            </TabsTrigger>
            <TabsTrigger value="language" className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">{t('settings.language')}</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="w-4 h-4" />
              <span className="hidden sm:inline">{t('settings.appearance')}</span>
            </TabsTrigger>
          </TabsList>

          {/* Account Settings */}
          <TabsContent value="account" className="space-y-6">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6">{t('settings.account')}</h2>

              {/* Profile Photo */}
            <div className="mb-8">
              <Label className="block mb-4 font-semibold">
                {t('settings.profilePhoto')}
              </Label>

              <div className="flex items-center gap-4">
                <Avatar
                  name={user?.displayName || 'User'}
                  src={avatarPreview || user?.avatar}
                  size="lg"
                />

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />

                <Button
                  type="button"
                  variant="outline"
                  className="gap-2"
                  disabled={isSaving}
                  onClick={() => {
                    if (avatarFile) {
                      void handleUploadAvatar();
                    } else {
                      avatarInputRef.current?.click();
                    }
                  }}
                >
                  <Upload className="w-4 h-4" />
                  {isSaving
                    ? 'Uploading...'
                    : avatarFile
                      ? 'Save Photo'
                      : t('settings.uploadPhoto')}
                </Button>
              </div>

              {avatarFile && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Photo selected. Tap Save Photo to update your profile.
                </p>
              )}
            </div>

            {/* Display Name */}
              <div className="mb-6">
                <Label htmlFor="displayName" className="block mb-2 font-semibold">
                  {t('settings.displayName')}
                </Label>
                <Input
                  id="displayName"
                  value={accountSettings.displayName}
                  onChange={(e) => handleAccountChange('displayName', e.target.value)}
                  placeholder={t('settings.enterDisplayName')}
                />
              </div>

              {/* Username */}
              <div className="mb-6">
                <Label htmlFor="username" className="block mb-2 font-semibold">
                  {t('settings.username')}
                </Label>
                <Input
                  id="username"
                  value={accountSettings.username}
                  onChange={(e) => handleAccountChange('username', e.target.value)}
                  placeholder={t('settings.enterUsername')}
                  disabled
                />
              </div>

              {/* Bio */}
              <div className="mb-6">
                <Label htmlFor="bio" className="block mb-2 font-semibold">
                  {t('settings.bio')}
                </Label>
                <Textarea
                  id="bio"
                  value={accountSettings.bio}
                  onChange={(e) => handleAccountChange('bio', e.target.value)}
                  placeholder={t('settings.enterBio')}
                  rows={4}
                />
              </div>

              {/* Gender */}
              <div className="mb-6">
                <Label htmlFor="gender" className="block mb-2 font-semibold">
                  {t('settings.gender')}
                </Label>
                <Select value={accountSettings.gender} onValueChange={(value) => handleAccountChange('gender', value)}>
                  <SelectTrigger id="gender">
                    <SelectValue placeholder={t('settings.selectGender')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">{t('onboarding.male')}</SelectItem>
                    <SelectItem value="female">{t('onboarding.female')}</SelectItem>
                    <SelectItem value="other">{t('onboarding.other')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Phone Number */}
              <div className="mb-6">
                <Label htmlFor="phoneNumber" className="block mb-2 font-semibold">
                  {t('settings.phoneNumber')}
                </Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  value={accountSettings.phoneNumber}
                  onChange={(e) => handleAccountChange('phoneNumber', e.target.value)}
                  placeholder={t('settings.enterPhoneNumber')}
                />
              </div>

              {/* Email */}
              <div className="mb-6">
                <Label htmlFor="email" className="block mb-2 font-semibold">
                  {t('settings.email')}
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={accountSettings.email}
                  onChange={(e) => handleAccountChange('email', e.target.value)}
                  placeholder={t('settings.enterEmail')}
                />
              </div>

              {/* Language */}
              <div className="mb-6">
                <Label htmlFor="language" className="block mb-2 font-semibold">
                  {t('settings.language')}
                </Label>
                <Select value={accountSettings.language} onValueChange={(value) => handleAccountChange('language', value)}>
                  <SelectTrigger id="language">
                    <SelectValue placeholder={t('settings.selectLanguage')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="my">မြန်မာ</SelectItem>
                    <SelectItem value="zh">简体中文</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Save Button */}
              <Button onClick={handleSaveAccountSettings} disabled={isSaving} className="w-full">
                {isSaving ? t('common.saving') : t('settings.saveChanges')}
              </Button>
            </Card>
          </TabsContent>

          {/* Business Settings */}
          <TabsContent value="business" className="space-y-6">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6">{t('settings.business')}</h2>

              {true ? (
                <>
                  {/* Business Name */}
                  <div className="mb-6">
                    <Label htmlFor="businessName" className="block mb-2 font-semibold">
                      {t('settings.businessName')}
                    </Label>
                    <Input
                      id="businessName"
                      value={businessSettings.businessName}
                      onChange={(e) => handleBusinessChange('businessName', e.target.value)}
                      placeholder={t('settings.enterBusinessName')}
                    />
                  </div>

                  {/* Business Description */}
                  <div className="mb-6">
                    <Label htmlFor="businessDescription" className="block mb-2 font-semibold">
                      {t('settings.businessDescription')}
                    </Label>
                    <Textarea
                      id="businessDescription"
                      value={businessSettings.businessDescription}
                      onChange={(e) => handleBusinessChange('businessDescription', e.target.value)}
                      placeholder={t('settings.enterBusinessDescription')}
                      rows={4}
                    />
                  </div>

                  {/* Business Category */}
                  <div className="mb-6">
                    <Label htmlFor="businessCategory" className="block mb-2 font-semibold">
                      {t('settings.businessCategory')}
                    </Label>
                    <Select value={businessSettings.businessCategory} onValueChange={(value) => handleBusinessChange('businessCategory', value)}>
                      <SelectTrigger id="businessCategory">
                        <SelectValue placeholder={t('settings.selectBusinessCategory')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="retail">{t('onboarding.categoryRetailStore')}</SelectItem>
                        <SelectItem value="food">{t('onboarding.categoryFoodGrocery')}</SelectItem>
                        <SelectItem value="technology">{t('onboarding.categoryTechnology')}</SelectItem>
                        <SelectItem value="services">{t('onboarding.categoryServices')}</SelectItem>
                        <SelectItem value="other">{t('onboarding.categoryOther')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Business Contact */}
                  <div className="mb-6">
                    <Label htmlFor="businessContact" className="block mb-2 font-semibold">
                      {t('settings.businessContact')}
                    </Label>
                    <Input
                      id="businessContact"
                      type="tel"
                      value={businessSettings.businessContact}
                      onChange={(e) => handleBusinessChange('businessContact', e.target.value)}
                      placeholder={t('settings.enterBusinessContact')}
                    />
                  </div>

                  {/* Business Location */}
                  <div className="mb-6">
                    <Label htmlFor="businessLocation" className="block mb-2 font-semibold">
                      {t('settings.businessLocation')}
                    </Label>
                    <Input
                      id="businessLocation"
                      value={businessSettings.businessLocation}
                      onChange={(e) => handleBusinessChange('businessLocation', e.target.value)}
                      placeholder={t('settings.enterBusinessLocation')}
                    />
                  </div>

                  {/* Save Button */}
                  <Button onClick={handleSaveBusinessSettings} disabled={isSaving} className="w-full">
                    {isSaving ? t('common.saving') : t('settings.saveChanges')}
                  </Button>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">{t('settings.personalAccountMessage')}</p>
                  <Button onClick={() => navigate('/onboarding')}>{t('settings.switchToBusinessAccount')}</Button>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* Privacy Settings */}
          <TabsContent value="privacy" className="space-y-6">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6">{t('settings.privacy')}</h2>

              {/* Profile Visibility */}
              <div className="mb-6 pb-6 border-b">
                <div className="flex items-center justify-between">
                  <Label className="font-semibold">{t('settings.profileVisibility')}</Label>
                  <Select value={privacySettings.profileVisibility} onValueChange={(value) => handlePrivacyChange('profileVisibility', value)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">{t('settings.public')}</SelectItem>
                      <SelectItem value="friends">{t('settings.friendsOnly')}</SelectItem>
                      <SelectItem value="private">{t('settings.private')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Phone Visibility */}
              <div className="mb-6 pb-6 border-b">
                <div className="flex items-center justify-between">
                  <Label className="font-semibold">{t('settings.phoneVisibility')}</Label>
                  <Select value={privacySettings.phoneVisibility} onValueChange={(value) => handlePrivacyChange('phoneVisibility', value)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">{t('settings.public')}</SelectItem>
                      <SelectItem value="friends">{t('settings.friendsOnly')}</SelectItem>
                      <SelectItem value="private">{t('settings.private')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Email Visibility */}
              <div className="mb-6 pb-6 border-b">
                <div className="flex items-center justify-between">
                  <Label className="font-semibold">{t('settings.emailVisibility')}</Label>
                  <Select value={privacySettings.emailVisibility} onValueChange={(value) => handlePrivacyChange('emailVisibility', value)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">{t('settings.public')}</SelectItem>
                      <SelectItem value="friends">{t('settings.friendsOnly')}</SelectItem>
                      <SelectItem value="private">{t('settings.private')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Post Visibility */}
              <div className="mb-6 pb-6 border-b">
                <div className="flex items-center justify-between">
                  <Label className="font-semibold">{t('settings.postVisibility')}</Label>
                  <Select value={privacySettings.postVisibility} onValueChange={(value) => handlePrivacyChange('postVisibility', value)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">{t('settings.public')}</SelectItem>
                      <SelectItem value="friends">{t('settings.friendsOnly')}</SelectItem>
                      <SelectItem value="private">{t('settings.private')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Save Button */}
              <Button onClick={handleSavePrivacySettings} disabled={isSaving} className="w-full">
                {isSaving ? t('common.saving') : t('settings.saveChanges')}
              </Button>
            </Card>
          </TabsContent>

          {/* Security Settings */}
          <TabsContent value="security" className="space-y-6">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6">{t('settings.security')}</h2>

              <div className="space-y-4">
                <Button variant="outline" className="w-full justify-between" onClick={() => navigate('/settings/change-password')}>
                  <span>{t('settings.changePassword')}</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>

                <Button variant="outline" className="w-full justify-between" onClick={() => navigate('/settings/change-email')}>
                  <span>{t('settings.changeEmail')}</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>

                <Button variant="outline" className="w-full justify-between" onClick={() => navigate('/settings/change-phone')}>
                  <span>{t('settings.changePhone')}</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>

                <Button variant="outline" className="w-full justify-between" onClick={() => navigate('/settings/active-sessions')}>
                  <span>{t('settings.activeSessions')}</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>

                <Button variant="outline" className="w-full justify-between" onClick={() => navigate('/settings/login-devices')}>
                  <span>{t('settings.loginDevices')}</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* Notification Settings */}
          <TabsContent value="notifications" className="space-y-6">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6">{t('settings.notifications')}</h2>

              <div className="space-y-4">
                {/* Push Notifications */}
                <div className="flex items-center justify-between pb-4 border-b">
                  <Label className="font-semibold">{t('settings.pushNotifications')}</Label>
                  <Switch
                    checked={notificationSettings.pushNotifications}
                    onCheckedChange={(value) => handleNotificationChange('pushNotifications', value)}
                  />
                </div>

                {/* Email Notifications */}
                <div className="flex items-center justify-between pb-4 border-b">
                  <Label className="font-semibold">{t('settings.emailNotifications')}</Label>
                  <Switch
                    checked={notificationSettings.emailNotifications}
                    onCheckedChange={(value) => handleNotificationChange('emailNotifications', value)}
                  />
                </div>

                {/* SMS Notifications */}
                <div className="flex items-center justify-between pb-4 border-b">
                  <Label className="font-semibold">{t('settings.smsNotifications')}</Label>
                  <Switch
                    checked={notificationSettings.smsNotifications}
                    onCheckedChange={(value) => handleNotificationChange('smsNotifications', value)}
                  />
                </div>

                {/* Marketplace Notifications */}
                <div className="flex items-center justify-between pb-4 border-b">
                  <Label className="font-semibold">{t('settings.marketplaceNotifications')}</Label>
                  <Switch
                    checked={notificationSettings.marketplaceNotifications}
                    onCheckedChange={(value) => handleNotificationChange('marketplaceNotifications', value)}
                  />
                </div>

                {/* Chat Notifications */}
                <div className="flex items-center justify-between pb-4 border-b">
                  <Label className="font-semibold">{t('settings.chatNotifications')}</Label>
                  <Switch
                    checked={notificationSettings.chatNotifications}
                    onCheckedChange={(value) => handleNotificationChange('chatNotifications', value)}
                  />
                </div>

                {/* Live Streaming Notifications */}
                <div className="flex items-center justify-between pb-4">
                  <Label className="font-semibold">{t('settings.liveStreamingNotifications')}</Label>
                  <Switch
                    checked={notificationSettings.liveStreamingNotifications}
                    onCheckedChange={(value) => handleNotificationChange('liveStreamingNotifications', value)}
                  />
                </div>
              </div>

              {/* Save Button */}
              <Button onClick={handleSaveNotificationSettings} disabled={isSaving} className="w-full mt-6">
                {isSaving ? t('common.saving') : t('settings.saveChanges')}
              </Button>
            </Card>
          </TabsContent>

          {/* Language & Region */}
          <TabsContent value="language" className="space-y-6">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6">{t('settings.languageRegion')}</h2>

              <div className="mb-6">
                <Label htmlFor="language" className="block mb-2 font-semibold">
                  {t('settings.selectLanguage')}
                </Label>
                <Select value={accountSettings.language} onValueChange={(value) => handleAccountChange('language', value)}>
                  <SelectTrigger id="language">
                    <SelectValue placeholder={t('settings.selectLanguage')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="my">မြန်မာ</SelectItem>
                    <SelectItem value="zh">简体中文</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="mb-6">
                <Label htmlFor="timeZone" className="block mb-2 font-semibold">
                  {t('settings.timeZone')}
                </Label>
                <Select               value={accountSettings.timeZone || 'UTC'} onValueChange={(value) => handleAccountChange('timeZone', value)}>
                  <SelectTrigger id="timeZone">
                    <SelectValue placeholder={t('settings.selectTimeZone')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="GMT+6:30">GMT+6:30 (Myanmar)</SelectItem>
                    <SelectItem value="GMT+8">GMT+8 (China)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleSaveAccountSettings} disabled={isSaving} className="w-full">
                {isSaving ? t('common.saving') : t('settings.saveChanges')}
              </Button>
            </Card>
          </TabsContent>

          {/* Appearance */}
          <TabsContent value="appearance" className="space-y-6">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6">{t('settings.appearance')}</h2>

              <div className="mb-6">
                <Label htmlFor="theme" className="block mb-2 font-semibold">
                  {t('settings.theme')}
                </Label>
                <Select value={appearanceSettings.theme} onValueChange={(value) => handleAppearanceChange('theme', value)}>
                  <SelectTrigger id="theme">
                    <SelectValue placeholder={t('settings.selectTheme')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">{t('settings.lightMode')}</SelectItem>
                    <SelectItem value="dark">{t('settings.darkMode')}</SelectItem>
                    <SelectItem value="system">{t('settings.systemTheme')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleSaveAppearanceSettings} disabled={isSaving} className="w-full">
                {isSaving ? t('common.saving') : t('settings.saveChanges')}
              </Button>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Logout Button */}
        <div className="mt-8">
          <Button
            variant="destructive"
            className="w-full gap-2"
            onClick={async () => {
              await logout();
              navigate('/auth');
            }}
          >
            <LogOut className="w-4 h-4" />
            {t('buttons.logout')}
          </Button>
        </div>
      </div>
    </SonesayeLayout>
  );
}
