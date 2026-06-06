import { useRealtimeReactions } from '@/hooks/useRealtimeReactions';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface Reaction {
  reactionType: string;
  count: number;
  userIds: string[];
  currentUserReacted: boolean;
}

interface ReactionDisplayProps {
  conversationId: string;
  messageId: string;
  reactions?: Reaction[];
  currentUserId: string;
  onReactionAdd?: (reactionType: string) => void;
  onReactionRemove?: (reactionType: string) => void;
}

const EMOJI_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

/**
 * Component that displays reactions on a message with realtime updates
 * Allows adding/removing reactions with emoji picker
 */
export function ReactionDisplay({
  conversationId,
  messageId,
  reactions = [],
  currentUserId,
  onReactionAdd,
  onReactionRemove,
}: ReactionDisplayProps) {
  const { addReaction, removeReaction } = useRealtimeReactions(conversationId);
  const [showPicker, setShowPicker] = useState(false);

  const handleReactionClick = (reactionType: string) => {
    const reaction = reactions.find((r) => r.reactionType === reactionType);
    if (reaction?.currentUserReacted) {
      removeReaction(messageId, reactionType);
      onReactionRemove?.(reactionType);
    } else {
      addReaction(messageId, reactionType);
      onReactionAdd?.(reactionType);
    }
  };

  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {reactions.map((reaction) => (
        <Button
          key={reaction.reactionType}
          variant={reaction.currentUserReacted ? 'default' : 'outline'}
          size="sm"
          className="h-6 px-2 text-xs"
          onClick={() => handleReactionClick(reaction.reactionType)}
          title={`${reaction.userIds.length} people reacted with ${reaction.reactionType}`}
        >
          <span className="mr-1">{reaction.reactionType}</span>
          <span className="text-xs">{reaction.count}</span>
        </Button>
      ))}

      <div className="relative">
        <Button
          variant="outline"
          size="sm"
          className="h-6 px-2 text-xs"
          onClick={() => setShowPicker(!showPicker)}
        >
          +
        </Button>

        {showPicker && (
          <div className="absolute bottom-full mb-2 left-0 bg-white border border-border rounded-lg p-2 shadow-lg z-50 flex gap-1">
            {EMOJI_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  handleReactionClick(emoji);
                  setShowPicker(false);
                }}
                className="text-lg hover:scale-125 transition-transform"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
