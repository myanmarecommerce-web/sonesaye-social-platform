import React, { useState, useEffect } from 'react';
import { Search, Plus, Settings, MoreVertical } from 'lucide-react';
import { trpc } from '../../lib/trpc';
import ConversationList from './ConversationList';
import ConversationScreen from './ConversationScreen';
import { toast } from 'sonner';

interface SonesayeChatLayoutProps {
  initialConversationId?: string;
}

/**
 * @deprecated Use SonesayeChatLayout instead
 */
export type MessengerLayoutProps = SonesayeChatLayoutProps;

const SonesayeChatLayout: React.FC<SonesayeChatLayoutProps> = ({ initialConversationId }) => {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(
    initialConversationId || null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);

  // Fetch conversations
  const conversationsQuery = trpc.chat.getConversations.useQuery(
    {
      limit: 50,
      offset: 0,
      search: searchQuery,
    },
    {
      refetchInterval: 5000, // Refetch every 5 seconds
    },
  );

  // Handle errors
  useEffect(() => {
    if (conversationsQuery.error) {
      toast.error('Failed to load conversations');
    }
  }, [conversationsQuery.error]);

  return (
    <div className="flex h-screen bg-white">
      {/* Left Sidebar - Conversation List */}
      <div className="w-full md:w-96 border-r border-gray-200 flex flex-col bg-white">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">Sonesaye Chat</h1>
            <div className="flex gap-2">
              <button
                onClick={() => setShowNewChat(true)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                title="New chat"
              >
                <Plus className="w-5 h-5 text-gray-600" />
              </button>
              <button
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                title="Settings"
              >
                <Settings className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-full text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Conversation List */}
        <ConversationList
          conversations={conversationsQuery.data?.items || []}
          selectedId={selectedConversationId}
          onSelect={setSelectedConversationId}
          isLoading={conversationsQuery.isLoading}
        />
      </div>

      {/* Right Side - Conversation Screen */}
      {selectedConversationId ? (
        <div className="hidden md:flex flex-1 flex-col bg-gray-50">
          <ConversationScreen conversationId={selectedConversationId} />
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Select a chat</h2>
            <p className="text-gray-500">Choose a conversation to start messaging</p>
          </div>
        </div>
      )}

      {/* Mobile - Show selected conversation */}
      {selectedConversationId && (
        <div className="md:hidden fixed inset-0 bg-white z-50">
          <button
            onClick={() => setSelectedConversationId(null)}
            className="absolute top-4 left-4 p-2 hover:bg-gray-100 rounded-full"
          >
            <span className="text-gray-600">← Back</span>
          </button>
          <ConversationScreen conversationId={selectedConversationId} />
        </div>
      )}
    </div>
  );
};

/**
 * @deprecated Use SonesayeChatLayout instead
 */
export const MessengerLayout = SonesayeChatLayout;

export default SonesayeChatLayout;
