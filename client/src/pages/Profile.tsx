import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRoute, useLocation } from 'wouter';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { PostCard } from '@/components/Feed/PostCard';
import { Avatar } from '@/components/Avatar';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { MapPin, Link as LinkIcon, Calendar } from 'lucide-react';
import { toast } from 'sonner';

export default function Profile() {
  const { t } = useTranslation();
  const [, params] = useRoute('/profile/:id');
  const [, navigate] = useLocation();
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'posts' | 'about'>('posts');

  const userId = params?.id === 'me' ? currentUser?.id : params?.id;

  // Fetch profile data
  const { data: profileData, isLoading: profileLoading } = trpc.user.getProfile.useQuery(
    { userId: userId || '' },
    { enabled: !!userId }
  );
  const profile = profileData as any;

  // Fetch user posts
  const { data: postsData, isLoading: postsLoading } = trpc.posts.getFeed.useQuery(
    { limit: 10, offset: 0 },
    { enabled: !!userId }
  );

  // Follow/Unfollow mutation
  const utils = trpc.useUtils();
  const followMutation = trpc.marketplace.followSeller.useMutation({
    onSuccess: () => {
      toast.success(t('buttons.following'));
      utils.user.getProfile.invalidate();
    },
    onError: () => {
      toast.error(t('profile.failedToFollow'));
    },
  });

  const unfollowMutation = trpc.marketplace.unfollowSeller.useMutation({
    onSuccess: () => {
      toast.success(t('profile.unfollowSuccess'));
      utils.user.getProfile.invalidate();
    },
    onError: () => {
      toast.error(t('profile.failedToUnfollow'));
    },
  });

  const isOwnProfile = currentUser?.id === userId;

  const handleFollow = () => {
    if (profile?.isFollowing) {
      unfollowMutation.mutate({ sellerId: userId || '' });
    } else {
      followMutation.mutate({ sellerId: userId || '' });
    }
  };

  if (profileLoading) {
    return (
      <SonesayeLayout>
        <div className="container mx-auto max-w-4xl">
          <Skeleton className="w-full h-48 rounded-none" />
          <div className="px-4 py-6">
            <div className="flex items-end gap-4 mb-4">
              <Skeleton className="w-24 h-24 rounded-full -mt-12" />
              <div className="flex-1">
                <Skeleton className="w-32 h-6 mb-2" />
                <Skeleton className="w-48 h-4" />
              </div>
            </div>
          </div>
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
      <div className="container mx-auto max-w-4xl">
        {/* Cover Photo */}
        <div className="relative h-48 bg-gradient-to-r from-primary to-secondary rounded-b-lg overflow-hidden">
          {profile.coverPhoto && (
            <img
              src={profile.coverPhoto}
              alt="Cover"
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* Profile Info */}
        <div className="px-4 pb-6">
          {/* Avatar and Header */}
          <div className="flex items-end gap-4 mb-6 -mt-12">
            <Avatar
              name={profile.name}
              src={profile.avatar}
              size="lg"
              className="border-4 border-card"
            />
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-foreground">{profile.name}</h1>
              <p className="text-muted-foreground">@{profile.username}</p>
            </div>
            {!isOwnProfile && (
              <button
                onClick={handleFollow}
                disabled={followMutation.isPending || unfollowMutation.isPending}
                className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                  profile.isFollowing
                    ? 'bg-muted text-foreground hover:bg-muted/80'
                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
                }`}
              >
                {profile.isFollowing ? t('buttons.following') : t('buttons.follow')}
              </button>
            )}
            {isOwnProfile && (
              <button
                onClick={() => navigate('/profile/edit')}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
              >
                {t('profile.editProfile')}
              </button>
            )}
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className="text-foreground mb-4">{profile.bio}</p>
          )}

          {/* Profile Details */}
          <div className="flex flex-wrap gap-4 mb-6 text-muted-foreground text-sm">
            {profile.location && (
              <div className="flex items-center gap-1">
                <MapPin size={16} />
                <span>{profile.location}</span>
              </div>
            )}
            {profile.website && (
              <div className="flex items-center gap-1">
                <LinkIcon size={16} />
                <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {profile.website}
                </a>
              </div>
            )}
            {profile.joinedDate && (
              <div className="flex items-center gap-1">
                <Calendar size={16} />
                <span>{t('profile.joinDate')} {new Date(profile.joinedDate).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="flex gap-6 mb-6 pb-6 border-b border-border">
            <button className="hover:text-primary transition-colors">
              <span className="font-bold text-foreground">{profile.postsCount}</span>
              <span className="text-muted-foreground ml-1">{t('common.posts')}</span>
            </button>
            <button onClick={() => navigate(`/profile/${userId}/followers`)} className="hover:text-primary transition-colors">
              <span className="font-bold text-foreground">{profile.followersCount}</span>
              <span className="text-muted-foreground ml-1">{t('common.followers')}</span>
            </button>
            <button onClick={() => navigate(`/profile/${userId}/following`)} className="hover:text-primary transition-colors">
              <span className="font-bold text-foreground">{profile.followingCount}</span>
              <span className="text-muted-foreground ml-1">{t('common.following')}</span>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-6 mb-6 border-b border-border">
            <button
              onClick={() => setActiveTab('posts')}
              className={`pb-3 font-medium transition-colors ${
                activeTab === 'posts'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`              }
            >
              {t('common.posts')}
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`pb-3 font-medium transition-colors ${
                activeTab === 'about'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`              }
            >
              {t('profile.about')}
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'posts' ? (
            postsLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="w-full h-32 rounded-lg" />
                ))}
              </div>
            ) : postsData?.posts && postsData.posts.length > 0 ? (
              <div className="space-y-4">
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
              <div className="text-center py-12">
                <p className="text-muted-foreground">{t('feed.noPostsYet')}</p>
              </div>
            )
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-foreground mb-2">{t('profile.bio')}</h3>
                <p className="text-muted-foreground">{profile.bio || t('profile.noBioAdded')}</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-2">{t('profile.location')}</h3>
                <p className="text-muted-foreground">{profile.location || t('profile.notSpecified')}</p>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-2">{t('profile.website')}</h3>
                {profile.website ? (
                  <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    {profile.website}
                  </a>
                ) : (
                  <p className="text-muted-foreground">{t('profile.notSpecified')}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </SonesayeLayout>
  );
}
