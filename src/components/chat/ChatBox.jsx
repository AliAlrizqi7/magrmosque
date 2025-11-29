import React, { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchChatMessages, sendChatMessage } from "@/services/messagingService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, MessageCircle } from "lucide-react";
import { format } from "date-fns";

export default function ChatBox({ roomId, user, language, title }) {
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const { data: messages = [] } = useQuery({
    queryKey: ['chatMessages', roomId],
    queryFn: async () => {
      if (!roomId) return [];
      return await fetchChatMessages(roomId, 100);
    },
    enabled: !!roomId,
    refetchInterval: 5000, // Poll every 5 seconds for new messages
  });

  const sendMessageMutation = useMutation({
    mutationFn: ({ roomId, payload }) => sendChatMessage(roomId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatMessages', roomId] });
      setMessage("");
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim() || !user) return;

    sendMessageMutation.mutate({
      roomId,
      payload: {
        sender_id: user.id,
        sender_name: user.full_name,
        sender_role: user.role,
        content: message.trim(),
        message_type: "text",
        message: message.trim(),
      }
    });
  };

  const getRoleBadgeColor = (role) => {
    switch(role) {
      case 'admin': return 'bg-red-100 text-red-700';
      case 'imam': return 'bg-purple-100 text-purple-700';
      case 'staff': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <Card className="flex flex-col h-full">
      <CardHeader className="border-b pb-4">
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          {title || t("محادثة مباشرة", "Live Chat")}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-4 space-y-4">
        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto space-y-3 min-h-0">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-400 text-sm">
              {t("لا توجد رسائل بعد", "No messages yet")}
            </div>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.sender_id === user?.id;
              const isAnnouncement = msg.message_type === 'announcement';
              
              if (isAnnouncement) {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 max-w-md text-center">
                      <p className="text-sm font-semibold text-blue-900">{msg.message || msg.content}</p>
                      <p className="text-xs text-blue-600 mt-1">
                        {format(new Date(msg.createdAt || msg.created_date), "h:mm a")}
                      </p>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-xs lg:max-w-md ${isOwn ? 'order-2' : 'order-1'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      {!isOwn && (
                        <>
                          <span className="text-xs font-semibold text-gray-700">
                            {msg.sender_name}
                          </span>
                          {msg.sender_role !== 'user' && (
                            <Badge className={`text-xs ${getRoleBadgeColor(msg.sender_role)}`}>
                              {msg.sender_role}
                            </Badge>
                          )}
                        </>
                      )}
                    </div>
                    <div
                      className={`rounded-2xl px-4 py-2 ${
                        isOwn
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <p className="text-sm break-words">{msg.message || msg.content}</p>
                    </div>
                    <p className={`text-xs text-gray-500 mt-1 ${isOwn ? 'text-right' : 'text-left'}`}>
                      {format(new Date(msg.createdAt || msg.created_date), "h:mm a")}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t("اكتب رسالة...", "Type a message...")}
            className="flex-1"
            dir={isRTL ? "rtl" : "ltr"}
          />
          <Button
            type="submit"
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
