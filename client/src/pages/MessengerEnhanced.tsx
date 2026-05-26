import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import SocialHeader from "@/components/SocialHeader";
import SocialSidebar from "@/components/SocialSidebar";
import Avatar from "@/components/Avatar";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Search, Phone, Video, MoreVertical, Paperclip, Smile } from "lucide-react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Conversation {
  id: number;
  participantId: number;
  participantName: string;
  lastMessage: string;
  lastMessageTime: Date;
  unread: number;
}

export default function MessengerEnhanced() {
  const { isAuthenticated, user } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState<number | null>(null);
  const [messageText, setMessageText] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 1,
      participantId: 2,
      participantName: "အမျိုးသမီး ၁",
      lastMessage: "ပြီးခဲ့ပါပြီ!",
      lastMessageTime: new Date(Date.now() - 3600000),
      unread: 2,
    },
    {
      id: 2,
      participantId: 3,
      participantName: "အမျိုးသား ၁",
      lastMessage: "ကျေးဇူးတင်ပါသည်",
      lastMessageTime: new Date(Date.now() - 7200000),
      unread: 0,
    },
    {
      id: 3,
      participantId: 4,
      participantName: "အမျိုးသမီး ၂",
      lastMessage: "အခုဘယ်အချိန်မှာ လုံးဝ?",
      lastMessageTime: new Date(Date.now() - 86400000),
      unread: 1,
    },
  ]);

  const [messages, setMessages] = useState<any[]>([
    { id: 1, senderId: 2, text: "ဟိုင်း! အခုဘယ်လို ရှိလဲ?", timestamp: new Date(Date.now() - 1800000) },
    { id: 2, senderId: user?.id, text: "ကောင်းပါပြီ! သင်ကတော့?", timestamp: new Date(Date.now() - 1500000) },
    { id: 3, senderId: 2, text: "ကျွန်တော်လည်း ကောင်းပါပြီ", timestamp: new Date(Date.now() - 1200000) },
    { id: 4, senderId: 2, text: "ပြီးခဲ့ပါပြီ!", timestamp: new Date(Date.now() - 900000) },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageText.trim() || !selectedConversation) {
      toast.error("စာသားထည့်သွင်းပါ");
      return;
    }

    const newMessage = {
      id: messages.length + 1,
      senderId: user?.id,
      text: messageText,
      timestamp: new Date(),
    };

    setMessages([...messages, newMessage]);
    setMessageText("");
    toast.success("စာတိုက်ပို့လိုက်ပါပြီ");
  };

  const currentConversation = conversations.find((c) => c.id === selectedConversation);

  return (
    <div className="min-h-screen bg-secondary">
      <SocialHeader />

      <div className="flex">
        <SocialSidebar />

        {/* Main Content */}
        <main className="flex-1 md:ml-64 pt-4 pb-20">
          <div className="max-w-6xl mx-auto px-4 h-[calc(100vh-8rem)]">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full">
              {/* Conversations List */}
              <Card className="border-border overflow-hidden flex flex-col">
                <div className="p-4 border-b border-border">
                  <h2 className="font-bold text-lg text-foreground mb-3">စာတိုက်များ</h2>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      placeholder="ရှာဖွေပါ..."
                      className="pl-10 bg-secondary border-border text-sm"
                    />
                  </div>
                </div>

                <ScrollArea className="flex-1">
                  <div className="space-y-1 p-2">
                    {conversations.map((conv) => (
                      <button
                        key={conv.id}
                        onClick={() => setSelectedConversation(conv.id)}
                        className={`w-full p-3 rounded-lg transition-colors text-left ${
                          selectedConversation === conv.id
                            ? "bg-primary/10 border-l-4 border-primary"
                            : "hover:bg-secondary"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative">
                            <Avatar name={conv.participantName} size="md" />
                            <div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white"></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start">
                              <h3 className="font-semibold text-sm text-foreground truncate">
                                {conv.participantName}
                              </h3>
                              {conv.unread > 0 && (
                                <span className="bg-accent text-white text-xs rounded-full h-5 w-5 flex items-center justify-center flex-shrink-0">
                                  {conv.unread}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {conv.lastMessageTime.toLocaleTimeString("my-MM", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </Card>

              {/* Chat Area */}
              {selectedConversation && currentConversation ? (
                <Card className="border-border col-span-1 md:col-span-2 overflow-hidden flex flex-col">
                  {/* Header */}
                  <div className="p-4 border-b border-border flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar name={currentConversation.participantName} size="md" />
                      <div>
                        <h3 className="font-semibold text-foreground">{currentConversation.participantName}</h3>
                        <p className="text-xs text-green-600">● အွန်လိုင်း</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="icon" className="text-primary hover:bg-secondary">
                        <Phone className="h-5 w-5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-primary hover:bg-secondary">
                        <Video className="h-5 w-5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-primary hover:bg-secondary">
                        <MoreVertical className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>

                  {/* Messages */}
                  <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex ${msg.senderId === user?.id ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-xs px-4 py-2 rounded-lg ${
                              msg.senderId === user?.id
                                ? "bg-primary text-primary-foreground rounded-br-none"
                                : "bg-secondary text-foreground rounded-bl-none"
                            }`}
                          >
                            <p className="text-sm">{msg.text}</p>
                            <p className="text-xs opacity-70 mt-1">
                              {msg.timestamp.toLocaleTimeString("my-MM", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  </ScrollArea>

                  {/* Input Area */}
                  <div className="p-4 border-t border-border">
                    <div className="flex gap-2">
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                        <Paperclip className="h-5 w-5" />
                      </Button>
                      <Input
                        placeholder="စာသားထည့်သွင်းပါ..."
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                        className="flex-1 bg-secondary border-border"
                      />
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                        <Smile className="h-5 w-5" />
                      </Button>
                      <Button
                        onClick={handleSendMessage}
                        className="bg-primary text-primary-foreground hover:opacity-90"
                        size="icon"
                      >
                        <Send className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ) : (
                <Card className="border-border col-span-1 md:col-span-2 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-muted-foreground mb-4">စာတိုက်ကိုရွေးချယ်ပါ</p>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
