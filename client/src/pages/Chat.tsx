import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { Avatar } from '@/components/Avatar';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { Send, Paperclip, Phone, Video, MoreVertical, Search, Plus, X } from 'lucide-react';
import { toast } from 'sonner';

interface ConversationItem {
  id: string;
  type: 'direct' | 'group';
  name: string | null;
  description: string | null;
  avatarUrl: string | null;
  createdBy: string;
  memberCount: number | null;
  messageCount: number | null;
  lastMessageAt: Date | null;
  updatedAt: Date;
}

interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  type: 'text' | 'image' | 'video' | 'voice' | 'file' | 'system';
  content: string | null;
  mediaUrl: string | null;
  mediaType: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export default function Chat() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch conversations - match actual router schema: { limit, offset, search }
  const { data: conversationsData, isLoading: conversationsLoading } = trpc.chat.getConversations.useQuery(
    { limit: 50, offset: 0, search: searchQuery || undefined },
    { enabled: !!user?.id, refetchInterval: 3000 }
  );

  // Fetch messages for selected conversation
  const { data: messagesData, isLoading: messagesLoading } = trpc.chat.getMessages.useQuery(
    { conversationId: selectedConversation || '', limit: 50, offset: 0 },
    { enabled: !!selectedConversation, refetchInterval: 2000 }
  );

  // Send message mutation
  const sendMessageMutation = trpc.chat.sendMessage.useMutation({
    onSuccess: () => {
      setMessageInput('');
      trpc.useUtils().chat.getMessages.invalidate();
      trpc.useUtils().chat.getConversations.invalidate();
    },
    onError: (error: { message?: string }) => {
      toast.error(error.message || t('chat.failedToSendMessage'));
    },
  });

  // Create new conversation mutation
  const createConversationMutation = trpc.chat.createConversation.useMutation({
    onSuccess: (data: { id: string }) => {
      setSelectedConversation(data.id);
      setShowNewChat(false);
      trpc.useUtils().chat.getConversations.invalidate();
    },
    onError: (error: { message?: string }) => {
      toast.error(error.message || t('chat.failedToCreateConversation'));
    },
  });

  // Extract items from response objects
  const conversations = conversationsData?.items || [];
  const messagesList = messagesData?.items || [];

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesList]);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedConversation) return;

    sendMessageMutation.mutate({
      conversationId: selectedConversation,
      content: messageInput,
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const selectedConv = conversations.find((c: ConversationItem) => c.id === selectedConversation);
  const filteredConversations = conversations.filter((c: ConversationItem) =>
    (c.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SonesayeLayout headerTitle={t('navigation.chat')}>
      <div className="h-[calc(100vh-120px)] flex gap-4 p-4 bg-background">
        {/* Conversation List */}
        <div className="w-full sm:w-80 bg-card border border-border rounded-lg flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-foreground">{t('chat.messages')}</h2>
              <button
                onClick={() => setShowNewChat(true)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <Plus size={20} className="text-primary" />
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder={t('chat.searchConversations')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-muted text-foreground placeholder-muted-foreground pl-9 pr-4 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary text-sm"
              />
            </div>
          </div>

          {/* Conversations */}
          <div className="flex-1 overflow-y-auto">
            {conversationsLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : filteredConversations.length > 0 ? (
              <div className="space-y-1 p-2">
                {filteredConversations.map((conv: ConversationItem) => (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
                      selectedConversation === conv.id
                        ? 'bg-primary/10 border border-primary'
                        : 'hover:bg-muted border border-transparent'
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      <Avatar name={conv.name || 'Chat'} src={conv.avatarUrl || undefined} size="md" />
                    </div>

                    <div className="flex-1 min-w-0 text-left">
                      <p className="font-semibold text-foreground truncate">{conv.name || t('chat.directMessage')}</p>
                      <p className="text-sm truncate text-muted-foreground">
                        {conv.messageCount ? `${conv.messageCount} ${t('chat.messages')}` : t('chat.noMessagesYet')}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className="text-xs text-muted-foreground">
                        {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-center p-4">
                <p className="text-muted-foreground">{t('chat.noConversationsYet')}</p>
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        {selectedConversation ? (
          <div className="hidden sm:flex flex-1 flex-col bg-card border border-border rounded-lg overflow-hidden">
            {/* Chat Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <Avatar name={selectedConv?.name || 'Chat'} src={selectedConv?.avatarUrl || undefined} size="md" />
                <div>
                  <p className="font-semibold text-foreground">{selectedConv?.name || t('chat.directMessage')}</p>
                  <p className="text-xs text-muted-foreground">
                    {selectedConv?.memberCount ? `${selectedConv.memberCount} ${t('chat.members')}` : t('chat.active')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                  <Phone size={18} className="text-muted-foreground" />
                </button>
                <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                  <Video size={18} className="text-muted-foreground" />
                </button>
                <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                  <MoreVertical size={18} className="text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messagesLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-3/4" />
                  ))}
                </div>
              ) : messagesList.length > 0 ? (
                <>
                  {messagesList.map((msg: MessageItem) => (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.senderId !== user?.id && (
                        <Avatar name="User" size="sm" />
                      )}

                      <div
                        className={`max-w-xs px-4 py-2 rounded-lg ${
                          msg.senderId === user?.id
                            ? 'bg-primary text-primary-foreground rounded-br-none'
                            : 'bg-muted text-foreground rounded-bl-none'
                        }`}
                      >
                        <p className="text-sm break-words">{msg.content}</p>
                        <p className={`text-xs mt-1 ${
                          msg.senderId === user?.id ? 'text-primary-foreground/70' : 'text-muted-foreground'
                        }`}>
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-muted-foreground">{t('chat.noMessagesStartConversation')}</p>
                </div>
              )}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-3">
                <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                  <Paperclip size={20} className="text-muted-foreground" />
                </button>

                <textarea
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={t('chat.typeMessage')}
                  rows={1}
                  className="flex-1 bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary resize-none"
                />

                <button
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() || sendMessageMutation.isPending}
                  className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="hidden sm:flex flex-1 bg-card border border-border rounded-lg items-center justify-center">
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground mb-2">{t('chat.selectConversation')}</p>
              <p className="text-muted-foreground">{t('chat.chooseChat')}</p>
            </div>
          </div>
        )}

        {/* New Chat Modal */}
        {showNewChat && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-foreground">{t('chat.newMessage')}</h3>
                <button
                  onClick={() => setShowNewChat(false)}
                  className="p-1 hover:bg-muted rounded-lg transition-colors"
                >
                  <X size={20} className="text-muted-foreground" />
                </button>
              </div>

              <input
                type="text"
                placeholder={t('chat.searchUsers')}
                className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-primary mb-4"
              />

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {/* User list would go here */}
                <p className="text-center text-sm text-muted-foreground py-4">Loading users...</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </SonesayeLayout>
  );
}
