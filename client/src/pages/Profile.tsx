import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRoute, useLocation } from 'wouter';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { PostCard } from '@/components/Feed/PostCard';
import { Avatar } from '@/components/Avatar';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MapPin, Link as LinkIcon, Calendar, MessageCircle, Share2, Edit3, Verified, Store, Settings } from 'lucide-react';
import { toast } from 'sonner';

export default function Profile() {
  const { t } = useTranslation();
  const [, params] = useRoute('/profile/:id');
  const [, navigate] = useLocation();
  const { user: currentUser, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'posts' | 'about'>('posts');

  // /profile and /profile/me both mean the currently authenticated user.
  // /profile/:id displays another user's profile.
  const isSelfProfile = !params?.id || params.id === 'me';

  const userId =
    isSelfProfile
      ? currentUser?.id
      : params.id;

  // Fetch profile data
  const {
    data: profileData,
    isLoading: profileLoading,
    error: profileError,
  } = trpc.user.getProfile.useQuery(
    { userId: isSelfProfile ? undefined : userId },
    {
      enabled:
        !authLoading &&
        !!currentUser &&
        (isSelfProfile || !!userId),
      retry: 1,
    }
  );
  // Normalize the API user shape for the Profile UI.
  // Canonical user fields are displayName + accountPurpose.
  const rawProfile = profileData as any;
  const profile = rawProfile
    ? {
        ...rawProfile,
        name:
          rawProfile.displayName ||
          rawProfile.name ||
          rawProfile.username ||
          '',
        accountType:
          rawProfile.accountPurpose ||
          rawProfile.accountType ||
          'personal',
      }
    : null;

  // Fetch user posts
  const { data: postsData, isLoading: postsLoading } = trpc.posts.getFeed.useQuery(
    { limit: 10, offset: 0 },
    { enabled: !!userId }
  );

  // Follow/Unfollow mutation
  const utils = trpc.useUtils();
  const followMutation = trpc.user.follow.useMutation({
    onSuccess: () => {
      toast.success(t('buttons.following'));
      utils.user.getProfile.invalidate();
    },
    onError: () => {
      toast.error(t('profile.failedToFollow'));
    },
  });

  const unfollowMutation = trpc.user.unfollow.useMutation({
    onSuccess: () => {
      toast.success(t('profile.unfollowSuccess'));
      utils.user.getProfile.invalidate();
    },
    onError: () => {
      toast.error(t('profile.failedToUnfollow'));
    },
  });

  const isOwnProfile = isSelfProfile || currentUser?.id === userId;
  const isBusinessProfile = profile?.accountType === 'business';

  const handleFollow = () => {
    if (profile?.isFollowing) {
      unfollowMutation.mutate({ userId: userId || '' });
    } else {
      followMutation.mutate({ userId: userId || '' });
    }
  };

  const handleMessage = () => {
    navigate(`/chat/${userId}`);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: profile?.name,
        text: `Check out ${profile?.name}'s profile on Sonesaye`,
        url: window.location.href,
      }).catch(() => {
        toast.error(t('common.shareFailed') || 'Failed to share');
      });
    } else {
      toast.success(t('common.linkCopied') || 'Link copied to clipboard');
    }
  };

  // Authenticated profile routes must never render "Not found"
  // merely because the authentication session is unavailable.
  if (!authLoading && !currentUser) {
    navigate('/auth');
    return null;
  }

  if (authLoading || profileLoading) {
    return (
      <SonesayeLayout>
        <div className="w-full">
          <Skeleton className="w-full h-56 md:h-64 rounded-none" />
          <div className="container mx-auto max-w-5xl px-4 md:px-6">
            <div className="relative -mt-20 md:-mt-24 mb-8">
              <div className="flex items-end gap-4">
                <Skeleton className="w-32 h-32 md:w-40 md:h-40 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="w-48 h-8 mb-3 rounded-lg" />
                  <Skeleton className="w-32 h-5 mb-3 rounded-lg" />
                  <Skeleton className="w-full h-4 rounded-lg" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </SonesayeLayout>
    );
  }

  if (profileError) {
    console.error('Profile query failed:', profileError);

    return (
      <SonesayeLayout>
        <div className="container mx-auto max-w-4xl px-4 py-12 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-semibold text-foreground mb-2">
            Unable to load profile
          </h2>
          <p className="text-muted-foreground mb-4">
            Please try again.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Retry
          </button>
        </div>
      </SonesayeLayout>
    );
  }

  if (!profile) {
    return (
      <SonesayeLayout>
        <div className="container mx-auto max-w-4xl px-4 py-12 text-center">
          <div className="text-5xl mb-4">👤</div>
          <h2 className="text-2xl font-semibold text-foreground mb-2">{t('errors.notFound')}</h2>
          <p className="text-muted-foreground mb-4">{t('profile.userNotFound')}</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            {t('common.back')}
          </button>
        </div>
      </SonesayeLayout>
    );
  }

  return (
    <SonesayeLayout>
      <div className="w-full">
        {/* Premium Cover Photo */}
        <div className="relative h-56 md:h-64 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 overflow-hidden">
          {profile.coverPhoto && (
            <img
              src={profile.coverPhoto}
              alt="Cover"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-black/10" />
        </div>

        {/* Profile Info Container */}
        <div className="container mx-auto max-w-5xl px-4 md:px-6">
          {/* Avatar and Header Section */}
          <div className="relative -mt-20 md:-mt-24 mb-8">
            <div className="flex flex-col md:flex-row md:items-end md:gap-6 gap-4">
              {/* Avatar */}
              <div className="flex-shrink-0">
                <Avatar
                  name={profile.name}
                  src={profile.avatar}
                  size="lg"
                  className="border-4 md:border-6 border-card shadow-lg w-32 h-32 md:w-40 md:h-40"
                />
              </div>

              {/* Header Info */}
              <div className="flex-1 pb-2">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <h1 className="text-2xl md:text-4xl font-bold text-foreground">{profile.name}</h1>
                  {profile.isVerified && (
                    <Verified className="w-6 h-6 text-blue-500" />
                  )}
                  {isBusinessProfile && (
                    <div className="flex items-center gap-1 px-3 py-1 bg-primary/10 rounded-full">
                      <Store className="w-4 h-4 text-primary" />
                      <span className="text-xs font-semibold text-primary">{t('onboarding.businessAccount')}</span>
                    </div>
                  )}
                </div>
                <p className="text-muted-foreground text-sm md:text-base mb-2">@{profile.username}</p>
                {profile.bio && (
                  <p className="text-foreground text-sm md:text-base line-clamp-2 mb-3">{profile.bio}</p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto md:flex-col">
                {!isOwnProfile && (
                  <>
                    <Button
                      onClick={handleFollow}
                      disabled={followMutation.isPending || unfollowMutation.isPending}
                      variant={profile.isFollowing ? 'outline' : 'default'}
                      className="flex-1 md:flex-none"
                    >
                      {profile.isFollowing ? t('buttons.following') : t('buttons.follow')}
                    </Button>
                    <Button
                      onClick={handleMessage}
                      variant="outline"
                      size="icon"
                      className="flex-1 md:flex-none"
                      title={t('common.message') || 'Message'}
                    >
                      <MessageCircle className="w-4 h-4" />
                    </Button>
                    <Button
                      onClick={handleShare}
                      variant="outline"
                      size="icon"
                      className="flex-1 md:flex-none"
                      title={t('common.share') || 'Share'}
                    >
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </>
                )}
          {isOwnProfile && (
            <div className="flex flex-1 gap-2 md:flex-none">
              <Button
                onClick={() => navigate('/profile/edit')}
                className="flex-1 md:flex-none gap-2"
              >
                <Edit3 className="w-4 h-4" />
                {t('profile.editProfile')}
              </Button>
              <Button
                onClick={() => navigate('/settings')}
                variant="outline"
                className="flex-1 md:flex-none gap-2"
                title={t('common.settings')}
              >
                <Settings className="w-4 h-4" />
                {t('common.settings')}
              </Button>
            </div>
          )}
              </div>
            </div>
          </div>

          {/* Profile Details Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            {/* Posts Count */}
            <Card className="p-4 text-center hover:shadow-md transition-shadow cursor-pointer">
              <div className="text-2xl font-bold text-primary">{profile.postsCount}</div>
              <div className="text-xs md:text-sm text-muted-foreground">{t('profile.posts')}</div>
            </Card>

            {/* Followers Count */}
            <Card 
              className="p-4 text-center hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/profile/${userId}/followers`)}
            >
              <div className="text-2xl font-bold text-primary">{profile.followersCount}</div>
              <div className="text-xs md:text-sm text-muted-foreground">{t('profile.followers')}</div>
            </Card>

            {/* Following Count */}
            <Card 
              className="p-4 text-center hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/profile/${userId}/following`)}
            >
              <div className="text-2xl font-bold text-primary">{profile.followingCount}</div>
              <div className="text-xs md:text-sm text-muted-foreground">{t('profile.following')}</div>
            </Card>

            {/* Join Date */}
            {profile.joinedDate && (
              <Card className="p-4 text-center">
                <div className="text-xs md:text-sm font-semibold text-foreground">{new Date(profile.joinedDate).toLocaleDateString()}</div>
                <div className="text-xs text-muted-foreground">{t('profile.joinDate')}</div>
              </Card>
            )}
          </div>

          {/* Profile Details */}
          <div className="flex flex-wrap gap-4 mb-8 text-muted-foreground text-sm">
            {profile.location && (
              <div className="flex items-center gap-2">
                <MapPin size={18} className="text-primary" />
                <span>{profile.location}</span>
              </div>
            )}
            {profile.website && (
              <div className="flex items-center gap-2">
                <LinkIcon size={18} className="text-primary" />
                <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {profile.website}
                </a>
              </div>
            )}
          </div>

          {/* Business Profile Section */}
          {isBusinessProfile && profile.businessCategory && (
            <Card className="p-6 mb-8 bg-gradient-to-br from-primary/5 to-secondary/5 border-primary/20">
              <div className="flex items-start gap-4">
                <Store className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h3 className="font-semibold text-lg text-foreground mb-2">{t('onboarding.businessAccount')}</h3>
                  <p className="text-muted-foreground mb-3">{profile.businessCategory}</p>
                  {profile.businessDescription && (
                    <p className="text-foreground text-sm">{profile.businessDescription}</p>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Tabs */}
          <div className="flex gap-6 mb-8 border-b border-border">
            <button
              onClick={() => setActiveTab('posts')}
              className={`pb-4 font-semibold transition-colors relative ${
                activeTab === 'posts'
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('profile.posts')}
              {activeTab === 'posts' && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`pb-4 font-semibold transition-colors relative ${
                activeTab === 'about'
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('profile.about')}
              {activeTab === 'about' && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t" />
              )}
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'posts' ? (
            postsLoading ? (
              <div className="space-y-4 pb-8">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="w-full h-40 rounded-lg" />
                ))}
              </div>
            ) : postsData?.posts && postsData.posts.length > 0 ? (
              <div className="space-y-4 pb-8">
                {postsData.posts.map((post: any) => (
                  <PostCard
                    key={post.id}
                    id={post.id}
                    author={{
                      id: post.authorId,
                      name: post.authorName,
                      avatar: post.authorAvatar,
                    }}
                    content={post.content}
                    image={post.image}
                    createdAt={new Date(post.createdAt)}
                    likes={post.likes}
                    comments={post.comments}
                    shares={post.shares}
                    isLiked={post.isLiked}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 pb-8">
                <div className="text-4xl mb-4">📭</div>
                <p className="text-muted-foreground text-lg">{t('feed.noPostsYet')}</p>
              </div>
            )
          ) : (
            <div className="space-y-6 pb-8">
              {/* About Section */}
              <Card className="p-6">
                <h3 className="font-semibold text-lg text-foreground mb-3">{t('profile.bio')}</h3>
                <p className="text-muted-foreground leading-relaxed">{profile.bio || t('profile.noBioAdded')}</p>
              </Card>

              {/* Location Section */}
              {profile.location && (
                <Card className="p-6">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">{t('profile.location')}</h3>
                      <p className="text-muted-foreground">{profile.location}</p>
                    </div>
                  </div>
                </Card>
              )}

              {/* Website Section */}
              {profile.website && (
                <Card className="p-6">
                  <div className="flex items-start gap-3">
                    <LinkIcon className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-foreground mb-1">{t('profile.website')}</h3>
                      <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">
                        {profile.website}
                      </a>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </SonesayeLayout>
  );
}
