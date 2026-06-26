import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Heart, MessageCircle, Share2, MoreVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/Avatar';

interface PostCardProps {
  id: string;
  author: {
    id: string;
    name: string;
    avatar?: string;
  };
  content: string;
  image?: string;
  createdAt: Date;
  likes: number;
  comments: number;
  shares: number;
  isLiked?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
}

export function PostCard({
  id,
  author,
  content,
  image,
  createdAt,
  likes,
  comments,
  shares,
  isLiked = false,
  onLike,
  onComment,
  onShare,
}: PostCardProps) {
  const { t } = useTranslation();
  const [showActions, setShowActions] = useState(false);

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-card text-card-foreground rounded-lg border border-border shadow-sm p-4 mb-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <Avatar name={author.name} src={author.avatar} size="md" />
          <div>
            <p className="font-semibold text-foreground">{author.name}</p>
            <p className="text-xs text-muted-foreground">{formatDate(createdAt)}</p>
          </div>
        </div>
        <button
          onClick={() => setShowActions(!showActions)}
          className="p-2 hover:bg-muted rounded-full transition-colors"
          aria-label="More options"
        >
          <MoreVertical size={18} className="text-muted-foreground" />
        </button>
      </div>

      {/* Content */}
      <p className="text-foreground mb-3 break-words">{content}</p>

      {/* Image */}
      {image && (
        <img
          src={image}
          alt="Post content"
          className="w-full rounded-lg mb-3 object-cover max-h-96"
        />
      )}

      {/* Stats */}
      <div className="flex items-center justify-between text-sm text-muted-foreground mb-3 pb-3 border-b border-border">
        <span>{likes} {t('buttons.like')}</span>
        <div className="flex gap-4">
          <span>{comments} {t('buttons.comment')}</span>
          <span>{shares} {t('buttons.share')}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-around">
        <button
          onClick={onLike}
          className={cn(
            'flex items-center gap-2 px-3 py-2 rounded-lg transition-colors flex-1 justify-center',
            isLiked
              ? 'text-primary bg-primary/10'
              : 'text-muted-foreground hover:bg-muted'
          )}
        >
          <Heart
            size={20}
            className={isLiked ? 'fill-current' : ''}
          />
          <span className="text-sm font-medium">{t('buttons.like')}</span>
        </button>

        <button
          onClick={onComment}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors flex-1 justify-center"
        >
          <MessageCircle size={20} />
          <span className="text-sm font-medium">{t('buttons.comment')}</span>
        </button>

        <button
          onClick={onShare}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors flex-1 justify-center"
        >
          <Share2 size={20} />
          <span className="text-sm font-medium">{t('buttons.share')}</span>
        </button>
      </div>
    </div>
  );
}
