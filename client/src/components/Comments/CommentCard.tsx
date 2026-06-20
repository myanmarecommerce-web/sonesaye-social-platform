import { useState } from 'react';
import { Heart, MessageCircle, MoreVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/Avatar';

interface CommentCardProps {
  id: string;
  author: {
    id: string;
    name: string;
    avatar?: string;
  };
  content: string;
  createdAt: Date;
  likes: number;
  replies: number;
  isLiked?: boolean;
  isOwner?: boolean;
  onLike?: () => void;
  onReply?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  nested?: boolean;
}

export function CommentCard({
  id,
  author,
  content,
  createdAt,
  likes,
  replies,
  isLiked = false,
  isOwner = false,
  onLike,
  onReply,
  onEdit,
  onDelete,
  nested = false,
}: CommentCardProps) {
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
    <div className={cn('flex gap-2', nested && 'ml-8 mt-2')}>
      <Avatar name={author.name} src={author.avatar} size="sm" />
      
      <div className="flex-1">
        {/* Comment Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="bg-muted rounded-lg px-3 py-2 flex-1">
            <p className="font-semibold text-sm text-foreground">{author.name}</p>
            <p className="text-sm text-foreground break-words">{content}</p>
          </div>
          {isOwner && (
            <button
              onClick={() => setShowActions(!showActions)}
              className="p-1 hover:bg-muted rounded transition-colors"
              aria-label="More options"
            >
              <MoreVertical size={16} className="text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Comment Actions */}
        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
          <span>{formatDate(createdAt)}</span>
          <button
            onClick={onLike}
            className={cn(
              'hover:text-foreground transition-colors',
              isLiked && 'text-primary font-semibold'
            )}
          >
            {isLiked ? `${likes} Like` : 'Like'}
          </button>
          {replies > 0 && (
            <button
              onClick={onReply}
              className="hover:text-foreground transition-colors"
            >
              {replies} {replies === 1 ? 'Reply' : 'Replies'}
            </button>
          )}
          <button
            onClick={onReply}
            className="hover:text-foreground transition-colors"
          >
            Reply
          </button>
        </div>

        {/* More Options Dropdown */}
        {showActions && isOwner && (
          <div className="mt-2 bg-card border border-border rounded-lg shadow-lg z-10">
            <button
              onClick={() => {
                onEdit?.();
                setShowActions(false);
              }}
              className="w-full text-left px-4 py-2 hover:bg-muted transition-colors text-sm"
            >
              Edit
            </button>
            <button
              onClick={() => {
                onDelete?.();
                setShowActions(false);
              }}
              className="w-full text-left px-4 py-2 hover:bg-muted transition-colors text-sm text-destructive"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
