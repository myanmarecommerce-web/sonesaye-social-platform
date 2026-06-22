import { useState, useCallback } from 'react';
import { CommentCard } from './CommentCard';
import { Avatar } from '@/components/Avatar';
import { useAuth } from '@/contexts/AuthContext';

interface Comment {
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
  nestedComments?: Comment[];
}

interface CommentsSectionProps {
  postId: string;
  comments: Comment[];
  isLoading?: boolean;
  onAddComment?: (content: string) => void;
  onLikeComment?: (commentId: string) => void;
  onDeleteComment?: (commentId: string) => void;
  onEditComment?: (commentId: string, content: string) => void;
  isLoadingComment?: boolean;
}

export function CommentsSection({
  postId,
  comments,
  isLoading = false,
  onAddComment,
  onLikeComment,
  onDeleteComment,
  onEditComment,
  isLoadingComment = false,
}: CommentsSectionProps) {
  const { user } = useAuth();
  const [commentText, setCommentText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const handleAddComment = useCallback(() => {
    if (commentText.trim()) {
      onAddComment?.(commentText);
      setCommentText('');
    }
  }, [commentText, onAddComment]);

  const handleEditComment = useCallback((id: string, text: string) => {
    setEditingId(id);
    setEditingText(text);
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (editingText.trim() && editingId) {
      onEditComment?.(editingId, editingText);
      setEditingId(null);
      setEditingText('');
    }
  }, [editingId, editingText, onEditComment]);

  return (
    <div className="space-y-4">
      {/* Comment Input */}
      {user && (
        <div className="flex gap-3">
          <Avatar name={user.displayName || user.email || 'User'} src={user.avatar ?? undefined} size="sm" />
          <div className="flex-1">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Write a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAddComment();
                  }
                }}
                className="flex-1 bg-muted text-foreground placeholder-muted-foreground rounded-full px-4 py-2 outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
              />
              <button
                onClick={handleAddComment}
                disabled={!commentText.trim() || isLoadingComment}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-full hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm"
              >
                {isLoadingComment ? '...' : 'Post'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comments List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex gap-2 animate-pulse">
              <div className="w-8 h-8 bg-muted rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground">
          <p>No comments yet. Be the first to comment!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div key={comment.id}>
              {editingId === comment.id ? (
                <div className="flex gap-2">
                  <Avatar name={comment.author.name} src={comment.author.avatar} size="sm" />
                  <div className="flex-1">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="flex-1 bg-muted text-foreground rounded px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        onClick={handleSaveEdit}
                        className="px-3 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors text-sm"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3 py-2 bg-muted text-foreground rounded hover:bg-muted/80 transition-colors text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <CommentCard
                    {...comment}
                    onLike={() => onLikeComment?.(comment.id)}
                    onDelete={() => onDeleteComment?.(comment.id)}
                    onEdit={() => handleEditComment(comment.id, comment.content)}
                  />
                  {comment.nestedComments && comment.nestedComments.length > 0 && (
                    <div className="space-y-2 mt-2">
                      {comment.nestedComments.map((reply) => (
                        <CommentCard
                          key={reply.id}
                          {...reply}
                          nested
                          onLike={() => onLikeComment?.(reply.id)}
                          onDelete={() => onDeleteComment?.(reply.id)}
                          onEdit={() => handleEditComment(reply.id, reply.content)}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
