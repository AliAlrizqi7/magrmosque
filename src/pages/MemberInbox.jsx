import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchReceivedMessages, fetchSentMessages, sendMessage, markMessageRead } from "@/services/messagingService";
import { db } from "@/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Inbox, Send, Plus, User, Clock } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";

export default function MemberInbox() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    recipient_id: "",
    subject: "",
    content: ""
  });

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: receivedMessages = [], isLoading: loadingReceived } = useQuery({
    queryKey: ['receivedMessages', user?.id],
    queryFn: async () => {
      if (!user) return [];
      return await fetchReceivedMessages(user.id, 50);
    },
    enabled: !!user,
  });

  const { data: sentMessages = [], isLoading: loadingSent } = useQuery({
    queryKey: ['sentMessages', user?.id],
    queryFn: async () => {
      if (!user) return [];
      return await fetchSentMessages(user.id, 50);
    },
    enabled: !!user,
  });

  const { data: imams = [] } = useQuery({
    queryKey: ['imams'],
    queryFn: async () => {
      const snapshot = await getDocs(query(collection(db, "users"), where("role", "in", ["imam", "staff", "admin"])));
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
    },
  });

  const sendMutation = useMutation({
    mutationFn: (data) => sendMessage(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sentMessages'] });
      setIsDialogOpen(false);
      setFormData({ recipient_id: "", subject: "", content: "" });
      toast({
        title: t("Message sent", "تم إرسال الرسالة"),
        description: t("Your message has been delivered to the imam/staff.", "تم إرسال رسالتك إلى الإمام/الموظفين."),
        duration: 3000,
      });
    },
    onError: (error) => {
      console.error("Send message error", error);
      toast({
        title: t("Could not send message", "تعذر إرسال الرسالة"),
        description: t("Please try again or contact support.", "يرجى المحاولة مرة أخرى أو التواصل مع الدعم."),
        variant: "destructive",
        duration: 4000,
      });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => markMessageRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receivedMessages'] });
    },
  });

  const [activeTab, setActiveTab] = useState("received");

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) return;
    if (!formData.recipient_id) {
      toast({
        title: t("Choose a recipient", "اختر مستلماً"),
        variant: "destructive",
        duration: 2500,
      });
      return;
    }

    const selectedRecipient = imams.find(i => i.id === formData.recipient_id);
    
    sendMutation.mutate({
      ...formData,
      sender_id: user.id,
      sender_name: user.full_name,
      recipient_name: selectedRecipient?.full_name || "",
      status: "sent"
    });
  };

  const handleMessageClick = (message) => {
    setSelectedMessage(message);
    if (!message.read && message.recipient_id === user?.id) {
      markReadMutation.mutate(message.id);
    }
  };

  const messages = activeTab === "received" ? receivedMessages : sentMessages;
  const isLoading = activeTab === "received" ? loadingReceived : loadingSent;

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {t("Messages", "الرسائل")}
            </h1>
            <p className="text-gray-600">
              {t("Communicate with imams and mosque staff", "تواصل مع الأئمة وموظفي المسجد")}
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="w-5 h-5 mr-2" />
                {t("New Message", "رسالة جديدة")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{t("Send New Message", "إرسال رسالة جديدة")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("To", "إلى")}
                  </label>
                  <Select value={formData.recipient_id} onValueChange={(value) => setFormData({...formData, recipient_id: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("Select recipient", "اختر المستلم")} />
                    </SelectTrigger>
                    <SelectContent>
                      {imams.map(imam => (
                        <SelectItem key={imam.id} value={imam.id}>
                          {imam.full_name} ({imam.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Subject", "الموضوع")}
                  </label>
                  <Input
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                    placeholder={t("Message subject", "موضوع الرسالة")}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Message", "الرسالة")}
                  </label>
                  <Textarea
                    value={formData.content}
                    onChange={(e) => setFormData({...formData, content: e.target.value})}
                    placeholder={t("Type your message here...", "اكتب رسالتك هنا...")}
                    className="h-32"
                    required
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    {t("Cancel", "إلغاء")}
                  </Button>
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={sendMutation.isPending}>
                    <Send className="w-4 h-4 mr-2" />
                    {t("Send Message", "إرسال")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200">
          <Button
            variant="ghost"
            className={`${activeTab === "received" ? "border-b-2 border-emerald-600 text-emerald-600" : "text-gray-600"} rounded-none`}
            onClick={() => setActiveTab("received")}
          >
            <Inbox className="w-4 h-4 mr-2" />
            {t("Received", "الواردة")}
            {receivedMessages.filter(m => !m.read).length > 0 && (
              <Badge className="ml-2 bg-red-500">{receivedMessages.filter(m => !m.read).length}</Badge>
            )}
          </Button>
          <Button
            variant="ghost"
            className={`${activeTab === "sent" ? "border-b-2 border-emerald-600 text-emerald-600" : "text-gray-600"} rounded-none`}
            onClick={() => setActiveTab("sent")}
          >
            <Send className="w-4 h-4 mr-2" />
            {t("Sent", "المرسلة")}
          </Button>
        </div>

        {/* Messages List */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Messages List */}
          <div className="lg:col-span-1 space-y-2">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-4">
                      <div className="h-4 bg-gray-200 rounded mb-2" />
                      <div className="h-3 bg-gray-200 rounded w-2/3" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : messages.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Inbox className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">
                    {t("No messages", "لا توجد رسائل")}
                  </p>
                </CardContent>
              </Card>
            ) : (
              messages.map(message => (
                <Card 
                  key={message.id} 
                  className={`cursor-pointer hover:shadow-md transition-shadow ${
                    selectedMessage?.id === message.id ? "border-emerald-500 border-2" : ""
                  } ${!message.read && message.recipient_id === user?.id ? "bg-blue-50" : ""}`}
                  onClick={() => handleMessageClick(message)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="font-semibold text-sm">
                          {activeTab === "received" ? message.sender_name : message.recipient_name}
                        </span>
                      </div>
                      {!message.read && message.recipient_id === user?.id && (
                        <Badge className="bg-blue-500 text-white text-xs">
                          {t("New", "جديد")}
                        </Badge>
                      )}
                    </div>
                    <h4 className="font-medium text-gray-900 line-clamp-1 mb-1">
                      {message.subject}
                    </h4>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                      {message.content}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      {format(new Date(message.createdAt || message.created_date), "MMM d, h:mm a")}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Message Detail */}
          <div className="lg:col-span-2">
            {selectedMessage ? (
              <Card>
                <CardHeader className="border-b">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-xl mb-2">{selectedMessage.subject}</CardTitle>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4" />
                          <span>
                            {t("From:", "من:")} <strong>{selectedMessage.sender_name}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          {format(new Date(selectedMessage.createdAt || selectedMessage.created_date), "MMM d, yyyy 'at' h:mm a")}
                        </div>
                      </div>
                    </div>
                    <Badge className={selectedMessage.status === 'read' ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}>
                      {selectedMessage.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="prose max-w-none">
                    <p className="text-gray-700 whitespace-pre-wrap">{selectedMessage.content}</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <Inbox className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">
                    {t("Select a message to view", "اختر رسالة للعرض")}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
