import { useEffect, useRef, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { CreatePostCard } from '@/components/Feed/CreatePostCard';
import { PostCard } from '@/components/Feed/PostCard';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

const POSTS_PER_PAGE = 10;

export default function Feed() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = useRef<HTMLDivElement>(null);

  // Fetch posts
  const { data: postsData, isLoading, isFetching } = trpc.posts.getFeed.useQuery(
    { limit: POSTS_PER_PAGE, offset },
    { enabled: true }
  );

  // Create post mutation
  const createPostMutation = trpc.posts.create.useMutation({
    onSuccess: () => {
      toast.success(t('feed.postCreated'));
      trpc.useUtils().posts.getFeed.invalidate();
      setPosts([]);
      setOffset(0);
    },
    onError: (error) => {
      toast.error(error.message || t('feed.failedToCreatePost'));
    },
  });

  // Like post mutation
  const likePostMutation = trpc.posts.like.useMutation({
    onSuccess: (_, variables) => {
      setPosts(posts.map(post =>
        post.id === variables.postId
          ? { ...post, isLiked: true, likes: post.likes + 1 }
          : post
      ));
    },
    onError: () => {
      toast.error(t('feed.failedToLikePost'));
    },
  });

  // Unlike post mutation
  const unlikePostMutation = trpc.posts.unlike.useMutation({
    onSuccess: (_, variables) => {
      setPosts(posts.map(post =>
        post.id === variables.postId
          ? { ...post, isLiked: false, likes: Math.max(0, post.likes - 1) }
          : post
      ));
    },
    onError: () => {
      toast.error(t('feed.failedToUnlikePost'));
    },
  });

  // Update posts when data arrives
  useEffect(() => {
    if (postsData?.posts) {
      if (offset === 0) {
        setPosts(postsData.posts);
      } else {
        setPosts(prev => [...prev, ...postsData.posts]);
      }
      setHasMore(postsData.hasMore);
    }
  }, [postsData, offset]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !isFetching && !isLoading) {
          setOffset(prev => prev + POSTS_PER_PAGE);
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMore, isFetching, isLoading]);

  const handleCreatePost = useCallback(
    (content: string, image?: File) => {
      createPostMutation.mutate({ content, images: image ? [URL.createObjectURL(image)] : undefined });
    },
    [createPostMutation]
  );

  const handleLike = useCallback(
    (postId: string, isLiked: boolean) => {
      if (isLiked) {
        unlikePostMutation.mutate({ postId });
      } else {
        likePostMutation.mutate({ postId });
      }
    },
    [likePostMutation, unlikePostMutation]
  );

  return (
    <SonesayeLayout headerTitle={t('feed.newsFeed')}>
      <div className="container mx-auto max-w-2xl px-4 py-4">
        {/* Create Post Card */}
        {user && (
          <CreatePostCard
            userName={user.displayName || 'User'}
            userAvatar={user.avatar || undefined}
            onSubmit={handleCreatePost}
            isLoading={createPostMutation.isPending}
          />
        )}

        {/* Posts Feed */}
        {isLoading ? (
          // Loading Skeletons
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-card rounded-lg border border-border shadow-sm p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Skeleton className="w-10 h-10 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="w-32 h-4 mb-2" />
                    <Skeleton className="w-20 h-3" />
                  </div>
                </div>
                <Skeleton className="w-full h-20 mb-3" />
                <Skeleton className="w-full h-10" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          // Empty State
          <div className="bg-card rounded-lg border border-border shadow-sm p-12 text-center">
            <div className="text-5xl mb-4">📝</div>
            <h3 className="text-xl font-semibold text-foreground mb-2">{t('feed.noPostsYet')}</h3>
            <p className="text-muted-foreground">
              {t('feed.beFirstToShare')}
            </p>
          </div>
        ) : (
          // Posts List
          <div className="space-y-4">
            {posts.map(post => (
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
                onLike={() => handleLike(post.id, post.isLiked)}
                onComment={() => {
                  toast.info(t('feed.commentFeatureComingSoon'));
                }}
                onShare={() => {
                  toast.info(t('feed.shareFeatureComingSoon'));
                }}
              />
            ))}
          </div>
        )}

        {/* Infinite Scroll Trigger */}
        <div ref={observerTarget} className="py-8 text-center">
          {isFetching && hasMore && (
            <div className="inline-flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <span className="text-muted-foreground">{t('feed.loadingMore')}</span>
            </div>
          )}
          {!hasMore && posts.length > 0 && (
            <p className="text-muted-foreground">{t('feed.noMorePostsToLoad')}</p>
          )}
        </div>
      </div>
    </SonesayeLayout>
  );
}
