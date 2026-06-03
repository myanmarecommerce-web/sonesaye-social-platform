import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Spinner } from '../ui/spinner';

interface Conversation {
  id: string;
  type: 'direct' | 'group';
  name?: string | null;
  avatarUrl?: string | null;
  lastMessageContent?: string | null;
  lastMessageAt?: Date | null;
  memberCount?: number | null;
  messageCount?: number | null;
}

interface ConversationListProps {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  isLoading: boolean;
}

const ConversationList: React.FC<ConversationListProps> = ({
  conversations,
  selectedId,
  onSelect,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Spinner className="w-6 h-6 text-blue-500" />
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-center p-4">
        <div>
          <p className="text-gray-500">No conversations yet</p>
          <p className="text-sm text-gray-400 mt-1">Start a new chat to begin messaging</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {conversations.map((conversation) => (
        <button
          key={conversation.id}
          onClick={() => onSelect(conversation.id)}
          className={`w-full px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-colors text-left ${
            selectedId === conversation.id ? 'bg-blue-50' : ''
          }`}
        >
          <div className="flex gap-3">
            {/* Avatar */}
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex-shrink-0 flex items-center justify-center text-white font-semibold">
              {conversation.avatarUrl ? (
                <img
                  src={conversation.avatarUrl}
                  alt={conversation.name || 'Conversation'}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                (conversation.name || 'C')[0].toUpperCase()
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-semibold text-gray-900 truncate">
                  {conversation.name || 'Direct Message'}
                </h3>
                {conversation.lastMessageAt && (
                  <span className="text-xs text-gray-500 flex-shrink-0">
                    {formatDistanceToNow(new Date(conversation.lastMessageAt), {
                      addSuffix: false,
                    })}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 truncate mt-1">
                {conversation.lastMessageContent || 'No messages yet'}
              </p>
              {conversation.type === 'group' && conversation.memberCount && (
                <p className="text-xs text-gray-400 mt-1">
                  {conversation.memberCount} members
                </p>
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
};

export default ConversationList;
