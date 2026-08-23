'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';
import { useAuth } from '@/_core/hooks/useAuth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar } from '@/components/Avatar';
import { toast } from 'sonner';
import {
  Heart,
  MessageCircle,
  Share2,
  Phone,
  Mail,
  MapPin,
  Globe,
  Clock,
  Users,
  ShoppingBag,
  Star,
  Badge,
  MoreVertical,
} from 'lucide-react';

interface BusinessPageProps {
  businessId?: string;
}

export default function BusinessPage({ businessId }: BusinessPageProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState('about');
  const [isFollowing, setIsFollowing] = useState(false);

  // Mock business data - will be replaced with actual data from backend
  const businessData = {
    id: businessId || '1',
    name: 'Sample Business',
    category: 'Retail Store',
    description: 'Premium business offering quality products and services',
    logo: 'https://via.placeholder.com/150',
    coverPhoto: 'https://via.placeholder.com/1200x300',
    owner: {
      name: 'Business Owner',
      avatar: 'https://via.placeholder.com/50',
    },
    joinDate: '2024-01-15',
    followers: 1250,
    products: 45,
    reviews: 128,
    verified: true,
    contact: {
      phone: '+95-9-123456789',
      email: 'business@example.com',
      address: 'Yangon, Myanmar',
      website: 'www.example.com',
    },
    businessHours: {
      monday: '09:00 - 18:00',
      tuesday: '09:00 - 18:00',
      wednesday: '09:00 - 18:00',
      thursday: '09:00 - 18:00',
      friday: '09:00 - 18:00',
      saturday: '09:00 - 18:00',
      sunday: 'Closed',
    },
  };

  const handleFollow = () => {
    setIsFollowing(!isFollowing);
    toast.success(isFollowing ? t('common.unfollowed') : t('common.followed'));
  };

  const handleMessage = () => {
    toast.info('Opening messaging interface...');
  };

  const handleShare = () => {
    toast.info('Share functionality coming soon');
  };

  const handleContact = () => {
    toast.info('Contact functionality coming soon');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Cover Photo Section */}
      <div className="relative h-64 md:h-80 bg-gradient-to-r from-blue-900 to-blue-700 overflow-hidden">
        <img
          src={businessData.coverPhoto}
          alt="Business Cover"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/20"></div>
      </div>

      {/* Business Header */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative -mt-20 mb-8">
          <div className="flex flex-col md:flex-row md:items-end md:space-x-6">
            {/* Logo */}
            <div className="mb-4 md:mb-0">
              <div className="w-32 h-32 rounded-lg border-4 border-white shadow-lg overflow-hidden bg-white">
                <img
                  src={businessData.logo}
                  alt={businessData.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Business Info */}
            <div className="flex-1 pb-4">
              <div className="flex items-center space-x-2 mb-2">
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                  {businessData.name}
                </h1>
                {businessData.verified && (
                  <Badge className="bg-blue-600 hover:bg-blue-700 flex items-center space-x-1">
                    <Badge className="w-4 h-4" />
                    <span>{t('business.verified') || 'Verified'}</span>
                  </Badge>
                )}
              </div>
              <p className="text-lg text-gray-600 mb-2">{businessData.category}</p>
              <p className="text-gray-600 max-w-2xl">{businessData.description}</p>
            </div>
          </div>
        </div>

        {/* Business Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-4 text-center hover:shadow-lg transition-shadow">
            <div className="text-2xl font-bold text-blue-900">
              {businessData.followers.toLocaleString()}
            </div>
            <div className="text-sm text-gray-600">{t('business.followers') || 'Followers'}</div>
          </Card>
          <Card className="p-4 text-center hover:shadow-lg transition-shadow">
            <div className="text-2xl font-bold text-blue-900">
              {businessData.products}
            </div>
            <div className="text-sm text-gray-600">{t('business.products') || 'Products'}</div>
          </Card>
          <Card className="p-4 text-center hover:shadow-lg transition-shadow">
            <div className="text-2xl font-bold text-blue-900">
              {businessData.reviews}
            </div>
            <div className="text-sm text-gray-600">{t('business.reviews') || 'Reviews'}</div>
          </Card>
          <Card className="p-4 text-center hover:shadow-lg transition-shadow">
            <div className="text-2xl font-bold text-blue-900">
              {new Date(businessData.joinDate).getFullYear()}
            </div>
            <div className="text-sm text-gray-600">{t('business.joined') || 'Joined'}</div>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mb-8">
          <Button
            onClick={handleFollow}
            className={`flex-1 md:flex-none ${
              isFollowing
                ? 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                : 'bg-blue-900 text-white hover:bg-blue-800'
            }`}
          >
            <Users className="w-4 h-4 mr-2" />
            {isFollowing ? t('common.following') : t('common.follow')}
          </Button>
          <Button
            onClick={handleMessage}
            variant="outline"
            className="flex-1 md:flex-none"
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            {t('business.message') || 'Message'}
          </Button>
          <Button
            onClick={handleShare}
            variant="outline"
            className="flex-1 md:flex-none"
          >
            <Share2 className="w-4 h-4 mr-2" />
            {t('common.share') || 'Share'}
          </Button>
          <Button
            onClick={handleContact}
            variant="outline"
            className="flex-1 md:flex-none"
          >
            <Phone className="w-4 h-4 mr-2" />
            {t('business.contact') || 'Contact'}
          </Button>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Left Column - Tabs */}
          <div className="lg:col-span-2">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4 md:grid-cols-7">
                <TabsTrigger value="about">{t('business.about') || 'About'}</TabsTrigger>
                <TabsTrigger value="posts">{t('business.posts') || 'Posts'}</TabsTrigger>
                <TabsTrigger value="photos">{t('business.photos') || 'Photos'}</TabsTrigger>
                <TabsTrigger value="videos">{t('business.videos') || 'Videos'}</TabsTrigger>
                <TabsTrigger value="products" className="text-xs md:text-sm">
                  {t('business.products') || 'Products'}
                </TabsTrigger>
                <TabsTrigger value="reviews" className="text-xs md:text-sm">
                  {t('business.reviews') || 'Reviews'}
                </TabsTrigger>
                <TabsTrigger value="live" className="text-xs md:text-sm">
                  {t('business.live') || 'Live'}
                </TabsTrigger>
              </TabsList>

              {/* About Tab */}
              <TabsContent value="about" className="mt-6">
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4">
                    {t('business.businessInfo') || 'Business Information'}
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-5 h-5 text-blue-900 mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {t('business.address') || 'Address'}
                        </p>
                        <p className="text-gray-600">{businessData.contact.address}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Phone className="w-5 h-5 text-blue-900 mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {t('business.phone') || 'Phone'}
                        </p>
                        <p className="text-gray-600">{businessData.contact.phone}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Mail className="w-5 h-5 text-blue-900 mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {t('business.email') || 'Email'}
                        </p>
                        <p className="text-gray-600">{businessData.contact.email}</p>
                      </div>
                    </div>
                    {businessData.contact.website && (
                      <div className="flex items-start space-x-3">
                        <Globe className="w-5 h-5 text-blue-900 mt-1 flex-shrink-0" />
                        <div>
                          <p className="font-medium text-gray-900">
                            {t('business.website') || 'Website'}
                          </p>
                          <a
                            href={`https://${businessData.contact.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {businessData.contact.website}
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              </TabsContent>

              {/* Posts Tab */}
              <TabsContent value="posts" className="mt-6">
                <Card className="p-6 text-center">
                  <p className="text-gray-600">
                    {t('business.noPosts') || 'No posts yet'}
                  </p>
                </Card>
              </TabsContent>

              {/* Photos Tab */}
              <TabsContent value="photos" className="mt-6">
                <Card className="p-6 text-center">
                  <p className="text-gray-600">
                    {t('business.noPhotos') || 'No photos yet'}
                  </p>
                </Card>
              </TabsContent>

              {/* Videos Tab */}
              <TabsContent value="videos" className="mt-6">
                <Card className="p-6 text-center">
                  <p className="text-gray-600">
                    {t('business.noVideos') || 'No videos yet'}
                  </p>
                </Card>
              </TabsContent>

              {/* Products Tab (Placeholder) */}
              <TabsContent value="products" className="mt-6">
                <Card className="p-6 text-center">
                  <ShoppingBag className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-2">
                    {t('business.productsComingSoon') || 'Marketplace integration coming soon'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {t('business.productsPlaceholder') || 'Product catalog will be available here'}
                  </p>
                </Card>
              </TabsContent>

              {/* Reviews Tab (Placeholder) */}
              <TabsContent value="reviews" className="mt-6">
                <Card className="p-6 text-center">
                  <Star className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-2">
                    {t('business.reviewsComingSoon') || 'Reviews coming soon'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {t('business.reviewsPlaceholder') || 'Customer reviews will appear here'}
                  </p>
                </Card>
              </TabsContent>

              {/* Live Tab (Placeholder) */}
              <TabsContent value="live" className="mt-6">
                <Card className="p-6 text-center">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <div className="w-6 h-6 bg-red-600 rounded-full animate-pulse"></div>
                  </div>
                  <p className="text-gray-600 mb-2">
                    {t('business.liveComingSoon') || 'Live Shopping coming soon'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {t('business.livePlaceholder') || 'Live shopping events will be available here'}
                  </p>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Column - Business Hours & Info */}
          <div className="space-y-6">
            {/* Business Hours */}
            <Card className="p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Clock className="w-5 h-5 text-blue-900" />
                <h3 className="font-semibold text-gray-900">
                  {t('business.businessHours') || 'Business Hours'}
                </h3>
              </div>
              <div className="space-y-2 text-sm">
                {Object.entries(businessData.businessHours).map(([day, hours]) => (
                  <div key={day} className="flex justify-between">
                    <span className="text-gray-600 capitalize">{day}</span>
                    <span className="font-medium text-gray-900">{hours}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Owner Info */}
            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">
                {t('business.owner') || 'Business Owner'}
              </h3>
              <div className="flex items-center space-x-3">
                <Avatar
                  src={businessData.owner.avatar}
                  className="w-12 h-12"
                />
                <div>
                  <p className="font-medium text-gray-900">{businessData.owner.name}</p>
                  <p className="text-sm text-gray-600">
                    {t('business.joined') || 'Joined'} {new Date(businessData.joinDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
