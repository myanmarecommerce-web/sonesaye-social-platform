import React, { useEffect, useRef, useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Heart, MessageCircle, Share2, Bookmark } from 'lucide-react';
import { toast } from 'sonner';

interface FeedPostCardProps {
  post: any;
  onView?: (postId: string, timeSpent: number) => void;
}

export const FeedPostCard: React.FC<FeedPostCardProps> = ({
  post,
  onView,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likeCount || 0);
  const [viewStartTime, setViewStartTime] = useState<number | null>(null);

  // Track when post becomes visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Post is visible
          setViewStartTime(Date.now());
        } else {
          // Post is no longer visible
          if (viewStartTime && onView) {
            const timeSpent = Date.now() - viewStartTime;
            onView(post.id, timeSpent);
          }
          setViewStartTime(null);
        }
      },
      { threshold: 0.5 },
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [post.id, viewStartTime, onView]);

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikeCount(isLiked ? likeCount - 1 : likeCount + 1);
    toast.success(isLiked ? 'Unliked' : 'Liked');
  };

  const handleSave = () => {
    setIsSaved(!isSaved);
    toast.success(isSaved ? 'Removed from saved' : 'Saved');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Check out this post',
        url: window.location.href,
      });
    } else {
      toast.success('Link copied to clipboard');
    }
  };

  const handleComment = () => {
    toast.info('Comments feature coming soon');
  };

  return (
    <Card
      ref={cardRef}
      className="overflow-hidden hover:shadow-lg transition-shadow duration-200"
    >
      {/* Post Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/50" />
          <div>
            <p className="font-semibold text-sm">User {post.userId?.slice(0, 8)}</p>
            <p className="text-xs text-muted-foreground">
              {new Date(post.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <button className="text-muted-foreground hover:text-foreground">
          ⋯
        </button>
      </div>

      {/* Post Content */}
      <div className="p-4">
        <p className="text-sm leading-relaxed mb-3">{post.content}</p>

        {/* Post Media */}
        {post.postType === 'image' || post.postType === 'video' ? (
          <div className="w-full h-64 bg-muted rounded-lg mb-3 flex items-center justify-center">
            <span className="text-muted-foreground">
              {post.postType === 'video' ? '🎬 Video' : '🖼️ Image'}
            </span>
          </div>
        ) : null}

        {/* Post Stats */}
        <div className="flex justify-between text-xs text-muted-foreground mb-3 px-2">
          <span>{likeCount} likes</span>
          <span>{post.commentCount || 0} comments</span>
          <span>{post.shareCount || 0} shares</span>
        </div>
      </div>

      {/* Post Actions */}
      <div className="p-4 border-t border-border flex justify-around">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLike}
          className={`flex-1 flex items-center justify-center gap-2 ${
            isLiked ? 'text-red-500' : 'text-muted-foreground'
          }`}
        >
          <Heart
            className="w-4 h-4"
            fill={isLiked ? 'currentColor' : 'none'}
          />
          <span className="text-xs">Like</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleComment}
          className="flex-1 flex items-center justify-center gap-2 text-muted-foreground"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="text-xs">Comment</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleShare}
          className="flex-1 flex items-center justify-center gap-2 text-muted-foreground"
        >
          <Share2 className="w-4 h-4" />
          <span className="text-xs">Share</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleSave}
          className={`flex-1 flex items-center justify-center gap-2 ${
            isSaved ? 'text-primary' : 'text-muted-foreground'
          }`}
        >
          <Bookmark
            className="w-4 h-4"
            fill={isSaved ? 'currentColor' : 'none'}
          />
          <span className="text-xs">Save</span>
        </Button>
      </div>

      {/* Engagement Score Badge */}
      <div className="px-4 py-2 bg-muted/50 text-xs text-muted-foreground flex justify-between">
        <span>Engagement: {(post.engagementScore || 0).toFixed(1)}</span>
        <span>Trending: {(post.trendingScore || 0).toFixed(1)}</span>
      </div>
    </Card>
  );
};

export default FeedPostCard;
