import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Send, Search, Plus, Phone, Video } from "lucide-react";

interface Conversation {
  id: number;
  name: string;
  avatar: string;
  lastMessage: string;
  timestamp: string;
  unread: number;
}

interface Message {
  id: number;
  sender: string;
  content: string;
  timestamp: string;
  isSent: boolean;
}

/**
 * @deprecated Use SonesayeChat page instead
 */
export const MessengerPage = Messenger;

export default function Messenger() {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState<number | null>(null);
  const [messageInput, setMessageInput] = useState("");

  const conversations: Conversation[] = [
    {
      id: 1,
      name: "John Doe",
      avatar: "https://via.placeholder.com/40",
      lastMessage: "Hey, how are you?",
      timestamp: "2 min ago",
      unread: 2,
    },
    {
      id: 2,
      name: "Friends Group",
      avatar: "https://via.placeholder.com/40",
      lastMessage: "Let's meet up tomorrow!",
      timestamp: "1 hour ago",
      unread: 0,
    },
    {
      id: 3,
      name: "Jane Smith",
      avatar: "https://via.placeholder.com/40",
      lastMessage: "Thanks for the help!",
      timestamp: "3 hours ago",
      unread: 0,
    },
  ];

  const messages: Message[] = [
    {
      id: 1,
      sender: "John Doe",
      content: "Hey, how are you?",
      timestamp: "10:30 AM",
      isSent: false,
    },
    {
      id: 2,
      sender: "You",
      content: "I'm doing great! How about you?",
      timestamp: "10:32 AM",
      isSent: true,
    },
    {
      id: 3,
      sender: "John Doe",
      content: "Pretty good! Want to grab coffee?",
      timestamp: "10:35 AM",
      isSent: false,
    },
  ];

  const handleSendMessage = () => {
    if (messageInput.trim()) {
      // Send message logic
      setMessageInput("");
    }
  };

  return (
    <div className="min-h-screen bg-secondary">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Main Content */}
        <main className="flex-1 md:ml-64 pt-4 h-[calc(100vh-4rem)]">
          <div className="max-w-6xl mx-auto h-full flex gap-4 px-4 pb-4">
            {/* Conversations List */}
            <div className="w-full md:w-80 bg-white rounded-lg border border-border flex flex-col">
              {/* Header */}
              <div className="p-4 border-b border-border">
                <h2 className="text-xl font-bold text-primary mb-3">{t('navigation.chat')}</h2>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder={t('chat.searchConversations')}
                    className="pl-10 bg-secondary border-border"
                  />
                </div>
              </div>

              {/* Conversations */}
              <div className="flex-1 overflow-y-auto">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv.id)}
                    className={`p-3 border-b border-border cursor-pointer transition-colors ${
                      selectedConversation === conv.id ? "bg-secondary" : "hover:bg-secondary/50"
                    }`}
                  >
                    <div className="flex gap-3">
                      <img
                        src={conv.avatar}
                        alt={conv.name}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <h3 className="font-semibold text-foreground">{conv.name}</h3>
                          <span className="text-xs text-muted-foreground">{conv.timestamp}</span>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                      </div>
                      {conv.unread > 0 && (
                        <span className="bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                          {conv.unread}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* New Chat Button */}
              <div className="p-3 border-t border-border">
                <Button className="w-full bg-primary text-primary-foreground hover:opacity-90">
                  <Plus className="h-4 w-4 mr-2" />
                  {t('chat.newMessage')}
                </Button>
              </div>
            </div>

            {/* Chat Area */}
            {selectedConversation ? (
              <div className="hidden md:flex flex-1 bg-white rounded-lg border border-border flex-col">
                {/* Chat Header */}
                <div className="p-4 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={conversations.find((c) => c.id === selectedConversation)?.avatar}
                      alt="Chat"
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {conversations.find((c) => c.id === selectedConversation)?.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">{t('chat.activeNow')}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" className="text-primary hover:bg-secondary">
                      <Phone className="h-5 w-5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-primary hover:bg-secondary">
                      <Video className="h-5 w-5" />
                    </Button>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.isSent ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-xs px-4 py-2 rounded-lg ${
                          msg.isSent
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-foreground"
                        }`}
                      >
                        <p className="text-sm">{msg.content}</p>
                        <p className="text-xs opacity-70 mt-1">{msg.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Input */}
                <div className="p-4 border-t border-border flex gap-2">
                  <Textarea
                    placeholder={t('chat.typeMessage')}
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    className="bg-secondary border-border resize-none"
                    rows={1}
                  />
                  <Button
                    onClick={handleSendMessage}
                    className="bg-primary text-primary-foreground hover:opacity-90"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="hidden md:flex flex-1 bg-white rounded-lg border border-border items-center justify-center">
                <div className="text-center">
                  <p className="text-muted-foreground">{t('chat.selectConversation')}</p>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
