import { useLocation } from 'wouter';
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
  onEdit?: (newContent: string) => Promise<void> | void;
  onDelete?: () => void;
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
  onEdit,
  onDelete,
}: PostCardProps) {
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const [showActions, setShowActions] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(content);
  const [isSaving, setIsSaving] = useState(false);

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
    <div id={`post-${id}`} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden mb-4">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-3 flex-1">
          <button type="button" onClick={() => navigate(`/profile/${author.id}`)} className="flex-shrink-0">
              <Avatar name={author.name} src={author.avatar} size="md" />
            </button>
          <div className="flex-1 min-w-0">
            <button type="button" onClick={() => navigate(`/profile/${author.id}`)}
              className="font-semibold text-gray-900 text-sm hover:underline text-left">
              {author.name}
            </button>
            <p className="text-xs text-gray-500">{formatDate(createdAt)}</p>
          </div>
        </div>
        <button
          onClick={() => setShowActions(!showActions)}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0"
          aria-label="More options"
        >
          <MoreVertical size={18} className="text-gray-500" />
        </button>
        {showActions && (
          <div className="absolute right-4 mt-12 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
            <button
              onClick={() => {
                setShowActions(false);
                setEditText(content);
                setIsEditing(true);
              }}
              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
            >
              <span>Edit Post</span>
            </button>
            <button
              onClick={() => {
                setShowActions(false);
                if (onDelete && confirm('Are you sure you want to delete this post?')) {
                  onDelete();
                }
              }}
              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
            >
              <span>Delete Post</span>
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="px-4 py-3">
        {isEditing ? (
          <div className="space-y-3 my-2">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              rows={3}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                disabled={isSaving}
                onClick={async (e) => {
                  e.stopPropagation();
                  console.log('[DEBUG_SAVE] Save button clicked, id:', id, 'editText:', editText);
                  if (onEdit && editText.trim()) {
                    try {
                      setIsSaving(true);
                      console.log('[DEBUG_SAVE] calling onEdit...');
                      await onEdit(editText.trim());
                      console.log('[DEBUG_SAVE] onEdit completed successfully, setting setIsEditing(false)');
                      setIsEditing(false);
                    } catch (err) {
                      console.error('[DEBUG_SAVE] Failed to save post:', err);
                    } finally {
                      setIsSaving(false);
                    }
                  } else {
                    console.log('[DEBUG_SAVE] onEdit missing or empty editText');
                  }
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer disabled:opacity-50 flex items-center gap-1"
              >
                {isSaving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-gray-900 text-sm leading-relaxed break-words whitespace-pre-wrap">{content}</p>
        )}
      </div>

      {/* Image */}
      {image && (
        <div className="relative w-full bg-gray-100 overflow-hidden">
          <img
            src={image}
            alt="Post content"
            className="w-full object-cover max-h-96"
            style={{ aspectRatio: 'auto' }}
          />
        </div>
      )}

      {/* Stats */}
      {(likes > 0 || comments > 0 || shares > 0) && (
        <div className="flex items-center justify-between text-xs text-gray-500 px-4 py-3 border-t border-gray-100">
          <div className="flex gap-4">
            {likes > 0 && <span className="hover:text-blue-600 cursor-pointer">{likes} {t('buttons.like')}</span>}
            {comments > 0 && <span className="hover:text-blue-600 cursor-pointer">{comments} {t('buttons.comment')}</span>}
            {shares > 0 && <span className="hover:text-blue-600 cursor-pointer">{shares} {t('buttons.share')}</span>}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-around border-t border-gray-100 bg-gray-50">
        <button
          onClick={onLike}
          className={cn(
            'flex items-center justify-center gap-2 px-3 py-3 flex-1 transition-colors text-sm font-medium',
            isLiked
              ? 'text-blue-600 hover:bg-blue-50'
              : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          <Heart
            size={18}
            className={isLiked ? 'fill-current' : ''}
          />
          <span className="hidden sm:inline">{t('buttons.like')}</span>
        </button>

        <button
          onClick={onComment}
          className="flex items-center justify-center gap-2 px-3 py-3 flex-1 text-gray-600 hover:bg-gray-100 transition-colors text-sm font-medium border-l border-r border-gray-100"
        >
          <MessageCircle size={18} />
          <span className="hidden sm:inline">{t('buttons.comment')}</span>
        </button>

        <button
          onClick={onShare}
          className="flex items-center justify-center gap-2 px-3 py-3 flex-1 text-gray-600 hover:bg-gray-100 transition-colors text-sm font-medium"
        >
          <Share2 size={18} />
          <span className="hidden sm:inline">{t('buttons.share')}</span>
        </button>
      </div>
    </div>
  );
}
