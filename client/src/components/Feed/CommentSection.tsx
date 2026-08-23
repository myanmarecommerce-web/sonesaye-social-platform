import { FormEvent, useState } from 'react';
import { Send } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { Avatar } from '@/components/Avatar';
import { toast } from 'sonner';

interface CommentSectionProps {
  postId: string;
}

export function CommentSection({ postId }: CommentSectionProps) {
  const [content, setContent] = useState('');
  const [validationError, setValidationError] = useState('');
  const utils = trpc.useUtils();
  const commentsQuery = trpc.comments.getByPost.useQuery({
    postId,
    limit: 50,
    offset: 0,
  });
  const createComment = trpc.comments.create.useMutation({
    onSuccess: async () => {
      setContent('');
      setValidationError('');
      await Promise.all([
        utils.comments.getByPost.invalidate({ postId, limit: 50, offset: 0 }),
        utils.posts.getFeed.invalidate(),
      ]);
      toast.success('Comment posted');
    },
    onError: (error) => {
      toast.error(error.message || 'Unable to post comment');
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      setValidationError('Write a comment before sending.');
      return;
    }
    setValidationError('');
    createComment.mutate({ postId, content: trimmed });
  };

  return (
    <section className="border-t border-gray-100 bg-white px-4 py-4" aria-label="Comments">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Comments</h3>
        <span className="text-xs text-gray-500">
          {commentsQuery.data?.comments.length ?? 0}
        </span>
      </div>

      {commentsQuery.isLoading && (
        <p className="py-3 text-sm text-gray-500">Loading comments…</p>
      )}
      {commentsQuery.isError && (
        <p className="py-3 text-sm text-red-600">Unable to load comments.</p>
      )}
      {!commentsQuery.isLoading && !commentsQuery.isError && commentsQuery.data?.comments.length === 0 && (
        <p className="py-3 text-sm text-gray-500">No comments yet. Start the conversation.</p>
      )}
      <div className="space-y-3">
        {commentsQuery.data?.comments.map((comment: {
          id: string;
          authorName?: string | null;
          authorAvatar?: string | null;
          content: string;
        }) => (
          <div key={comment.id} className="flex gap-2">
            <Avatar
              name={comment.authorName || 'User'}
              src={comment.authorAvatar || undefined}
              size="sm"
            />
            <div className="min-w-0 rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-xs font-semibold text-gray-800">{comment.authorName || 'User'}</p>
              <p className="whitespace-pre-wrap break-words text-sm text-gray-900">{comment.content}</p>
            </div>
          </div>
        ))}
      </div>

      <form className="mt-4 flex items-start gap-2" onSubmit={handleSubmit}>
        <textarea
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            if (validationError) setValidationError('');
          }}
          maxLength={1000}
          rows={2}
          placeholder="Write a comment…"
          disabled={createComment.isPending}
          className="min-h-10 flex-1 resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
          aria-label="Comment text"
        />
        <button
          type="submit"
          disabled={createComment.isPending || !content.trim()}
          className="inline-flex h-10 items-center gap-1 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send comment"
        >
          <Send size={16} />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
      {validationError && <p className="mt-2 text-xs text-red-600">{validationError}</p>}
    </section>
  );
}
