import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useIntersectionObserver } from '../../hooks/useIntersectionObserver';
import { trpc } from '../../lib/trpc';
import { Spinner } from '../ui/spinner';
import { Card } from '../ui/card';
import FeedPostCard from './FeedPostCard';
import { toast } from 'sonner';

interface InfiniteFeedProps {
  feedType: 'following' | 'for_you' | 'trending';
  pageSize?: number;
}

export const InfiniteFeed: React.FC<InfiniteFeedProps> = ({
  feedType,
  pageSize = 20,
}) => {
  const [posts, setPosts] = useState<any[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const postsContainerRef = useRef<HTMLDivElement>(null);

  const followingFeedQuery = trpc.feed.getFollowingFeed.useQuery(
    { limit: pageSize, offset },
    { enabled: feedType === 'following' && !isLoading },
  );

  const forYouFeedQuery = trpc.feed.getForYouFeed.useQuery(
    { limit: pageSize, offset },
    { enabled: feedType === 'for_you' && !isLoading },
  );

  const trendingFeedQuery = trpc.feed.getTrendingFeed.useQuery(
    { limit: pageSize, offset, timeframe: 'day' },
    { enabled: feedType === 'trending' && !isLoading },
  );

  const currentQuery =
    feedType === 'following'
      ? followingFeedQuery
      : feedType === 'for_you'
        ? forYouFeedQuery
        : trendingFeedQuery;

  const trackViewMutation = trpc.feed.trackPostView.useMutation();

  const { isVisible } = useIntersectionObserver(loadMoreRef as React.RefObject<HTMLElement>, {
    threshold: 0.1,
  });

  useEffect(() => {
    if (isVisible && hasMore && !isLoading && currentQuery.data) {
      setIsLoading(true);
      setOffset((prev) => prev + pageSize);
    }
  }, [isVisible, hasMore, isLoading, pageSize, currentQuery.data]);

  useEffect(() => {
    if (currentQuery.data?.items) {
      if (offset === 0) {
        setPosts(currentQuery.data.items);
      } else {
        setPosts((prev) => [...prev, ...currentQuery.data.items]);
      }
      setHasMore(currentQuery.data.hasMore || false);
      setIsLoading(false);
    }
  }, [currentQuery.data, offset]);

  useEffect(() => {
    if (currentQuery.error) {
      toast.error('Failed to load feed');
      setIsLoading(false);
    }
  }, [currentQuery.error]);

  const refreshFeed = useCallback(async () => {
    setIsLoading(true);
    setPosts([]);
    setOffset(0);
    setHasMore(true);
    await currentQuery.refetch();
  }, [currentQuery]);

  const handlePostView = useCallback(
    (postId: string, timeSpent: number) => {
      trackViewMutation.mutate({
        postId,
        timeSpent,
      });
    },
    [trackViewMutation],
  );

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="sticky top-0 z-10 bg-background border-b border-border p-4 flex justify-between items-center">
        <h2 className="text-xl font-bold capitalize">{feedType} Feed</h2>
        <button
          onClick={refreshFeed}
          disabled={isLoading}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
        >
          {isLoading ? <Spinner className="w-4 h-4" /> : 'Refresh'}
        </button>
      </div>

      <div ref={postsContainerRef} className="space-y-4 p-4">
        {posts.length === 0 && !currentQuery.isLoading ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">No posts available</p>
          </Card>
        ) : (
          posts.map((post) => (
            <FeedPostCard
              key={post.id}
              post={post}
              onView={handlePostView}
            />
          ))
        )}

        {currentQuery.isLoading && (
          <div className="flex justify-center py-8">
            <Spinner className="w-8 h-8" />
          </div>
        )}

        {hasMore && (
          <div
            ref={loadMoreRef}
            className="py-8 text-center text-muted-foreground"
          >
            {isLoading ? (
              <Spinner className="w-6 h-6 mx-auto" />
            ) : (
              'Scroll to load more'
            )}
          </div>
        )}

        {!hasMore && posts.length > 0 && (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">You have reached the end</p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default InfiniteFeed;
