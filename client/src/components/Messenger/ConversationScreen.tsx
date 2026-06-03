import React, { useState, useEffect, useRef } from 'react';
import { Send, Paperclip, Smile, Phone, Video, Info } from 'lucide-react';
import { trpc } from '../../lib/trpc';
import { toast } from 'sonner';
import MessageBubble from './MessageBubble';
import { Spinner } from '../ui/spinner';

interface ConversationScreenProps {
  conversationId: string;
}

const ConversationScreen: React.FC<ConversationScreenProps> = ({ conversationId }) => {
  const [messageContent, setMessageContent] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch messages
  const messagesQuery = trpc.chat.getMessages.useQuery(
    {
      conversationId,
      limit: 50,
      offset: 0,
    },
    {
      refetchInterval: 3000, // Refetch every 3 seconds
    },
  );

  // Fetch conversation details
  const conversationQuery = trpc.chat.getConversation.useQuery({
    conversationId,
  });

  // Send message mutation
  const sendMessageMutation = trpc.chat.sendMessage.useMutation({
    onSuccess: () => {
      setMessageContent('');
      messagesQuery.refetch();
    },
    onError: () => {
      toast.error('Failed to send message');
    },
  });

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesQuery.data?.items]);

  // Handle send message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!messageContent.trim()) {
      return;
    }

    sendMessageMutation.mutate({
      conversationId,
      content: messageContent,
      type: 'text',
    });
  };

  // Handle typing indicator
  const handleTyping = () => {
    setIsTyping(true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 3000);
  };

  if (messagesQuery.isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner className="w-8 h-8 text-blue-500" />
      </div>
    );
  }

  const conversation = conversationQuery.data?.conversation;
  const members = conversationQuery.data?.members || [];

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold">
            {conversation?.avatarUrl ? (
              <img
                src={conversation.avatarUrl}
                alt={conversation.name || 'Conversation'}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              (conversation?.name || 'C')[0].toUpperCase()
            )}
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">
              {conversation?.name || 'Direct Message'}
            </h2>
            <p className="text-xs text-gray-500">
              {members.length} members
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <Phone className="w-5 h-5 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <Video className="w-5 h-5 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <Info className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messagesQuery.data?.items && messagesQuery.data.items.length > 0 ? (
          messagesQuery.data.items.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))
        ) : (
          <div className="flex items-center justify-center h-full text-center">
            <div>
              <p className="text-gray-500">No messages yet</p>
              <p className="text-sm text-gray-400 mt-1">Start the conversation!</p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-gray-200 bg-white">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          {/* Attachment button */}
          <button
            type="button"
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            title="Attach file"
          >
            <Paperclip className="w-5 h-5 text-gray-600" />
          </button>

          {/* Message input */}
          <input
            type="text"
            value={messageContent}
            onChange={(e) => {
              setMessageContent(e.target.value);
              handleTyping();
            }}
            placeholder="Aa"
            className="flex-1 px-4 py-2 bg-gray-100 rounded-full text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {/* Emoji button */}
          <button
            type="button"
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            title="Emoji"
          >
            <Smile className="w-5 h-5 text-gray-600" />
          </button>

          {/* Send button */}
          <button
            type="submit"
            disabled={!messageContent.trim() || sendMessageMutation.isPending}
            className="p-2 hover:bg-blue-100 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Send message"
          >
            <Send className="w-5 h-5 text-blue-600" />
          </button>
        </form>

        {/* Typing indicator */}
        {isTyping && (
          <p className="text-xs text-gray-500 mt-2">Typing...</p>
        )}
      </div>
    </div>
  );
};

export default ConversationScreen;
