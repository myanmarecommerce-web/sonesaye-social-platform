import { useEffect, useRef, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { CreatePostCard } from '@/components/Feed/CreatePostCard';
import { PostCard } from '@/components/Feed/PostCard';
import { CommentSection } from '@/components/Feed/CommentSection';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { sharePost } from '@/lib/share';

const POSTS_PER_PAGE = 10;

export default function Feed() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [posts, setPosts] = useState<any[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [openCommentPostId, setOpenCommentPostId] = useState<string | null>(null);
  const observerTarget = useRef<HTMLDivElement>(null);

  // Fetch posts
  const { data: postsData, isLoading, isFetching } = trpc.posts.getFeed.useQuery(
    { limit: POSTS_PER_PAGE, offset },
    { enabled: true }
  );

  // Create post mutation
  
  const updatePostMutation = trpc.posts.update.useMutation({
    onSuccess: () => {
      toast.success('Post updated successfully');
      utils.posts.getFeed.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update post');
    },
  });

  const deletePostMutation = trpc.posts.delete.useMutation({
    onSuccess: () => {
      toast.success('Post deleted successfully');
      utils.posts.getFeed.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to delete post');
    },
  });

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

  // Resolve post-specific Share hash targets after the async feed list renders.
  useEffect(() => {
    if (posts.length === 0 || !window.location.hash.startsWith('#post-')) return;
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    const target = document.getElementById(targetId);
    if (target) target.scrollIntoView({ block: 'start' });
  }, [posts.length]);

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

  const uploadMediaMutation = trpc.posts.uploadMedia.useMutation();

  const handleCreatePost = useCallback(
    async (content: string, image?: File) => {
      try {
        let mediaUrls: Array<{ url: string; type: 'image' }> | undefined;

        if (image) {
          const fileData = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => {
              const result = reader.result;
              if (typeof result !== 'string') {
                reject(new Error('Failed to read image'));
                return;
              }

              const base64 = result.includes(',')
                ? result.split(',')[1]
                : result;

              resolve(base64);
            };

            reader.onerror = () => reject(
              reader.error ?? new Error('Failed to read image')
            );

            reader.readAsDataURL(image);
          });

          const uploaded = await uploadMediaMutation.mutateAsync({
            fileName: image.name,
            mimeType: image.type,
            fileSize: image.size,
            fileData,
            mediaType: 'image',
          });

          mediaUrls = [{
            url: uploaded.url,
            type: 'image',
          }];
        }

        await createPostMutation.mutateAsync({
          content,
          mediaUrls,
        });
      } catch (error) {
        console.error('[CreatePost] Failed:', error);
        toast.error(
          error instanceof Error
            ? error.message
            : t('feed.failedToCreatePost')
        );
      }
    },
    [createPostMutation, uploadMediaMutation, t]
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

  const handleShare = useCallback(async (post: any) => {
    try {
      const result = await sharePost({
        postId: post.id,
        title: 'Sonesaye post',
        text: post.content,
      });
      if (result === 'shared') toast.success('Share sheet opened');
      if (result === 'copied') toast.success('Post link copied to clipboard');
    } catch (error) {
      console.error('[Share] Failed to share post:', error);
      toast.error('Unable to share this post');
    }
  }, []);

  return (
    <SonesayeLayout headerTitle={t('feed.newsFeed')}>
      <div className="w-full bg-gray-50 min-h-screen">
        <div className="container mx-auto max-w-2xl px-4 py-6">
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
                <div key={i} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                  <div className="flex items-center gap-3 mb-4">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="w-32 h-4 mb-2" />
                      <Skeleton className="w-20 h-3" />
                    </div>
                  </div>
                  <Skeleton className="w-full h-20 mb-4" />
                  <Skeleton className="w-full h-10" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            // Empty State
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
              <div className="text-6xl mb-4">📝</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('feed.noPostsYet')}</h3>
              <p className="text-gray-600">
                {t('feed.beFirstToShare')}
              </p>
            </div>
          ) : (
            // Posts List
            <div className="space-y-4">
              {posts.map(post => (
                <>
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
                    setOpenCommentPostId(current => current === post.id ? null : post.id);
                  }}
                  onShare={() => {
                    void handleShare(post);
                  }}
                  onEdit={async (newContent) => {
                    console.log('[DEBUG_MUTATION] Feed onEdit called for postId:', post.id, 'content:', newContent);
                    try {
                      const res = await updatePostMutation.mutateAsync({ postId: post.id, content: newContent });
                      console.log('[DEBUG_MUTATION] updatePostMutation success:', res);
                    } catch (err) {
                      console.error('[DEBUG_MUTATION] updatePostMutation error:', err);
                      throw err;
                    }
                  }}
                  onDelete={() => {
                    deletePostMutation.mutate({ postId: post.id });
                  }}
                  />
                  {openCommentPostId === post.id && <CommentSection postId={post.id} />}
                </>
              ))}
            </div>
          )}

          {/* Infinite Scroll Trigger */}
          <div ref={observerTarget} className="py-8 text-center">
            {isFetching && hasMore && (
              <div className="inline-flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-gray-600 text-sm font-medium">{t('feed.loadingMore')}</span>
              </div>
            )}
            {!hasMore && posts.length > 0 && (
              <p className="text-gray-500 text-sm">{t('feed.noMorePostsToLoad')}</p>
            )}
          </div>
        </div>
      </div>
    </SonesayeLayout>
  );
}
