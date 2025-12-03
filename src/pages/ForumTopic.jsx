import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import {
  fetchForumTopicById,
  fetchForumPosts,
  createForumPost,
  updateForumTopic,
  reportForumItem,
} from "@/services/forumService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Send, User, Clock, ArrowLeft, Edit2, Flag, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { analyzeForumContent } from "@/components/forum/AIContentModerator";
import { sendReplyNotification } from "@/components/forum/ForumNotificationService";
import { useToast } from "@/components/ui/use-toast";

export default function ForumTopic() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [replyContent, setReplyContent] = useState({ en: "", ar: "" });
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportingContent, setReportingContent] = useState(null);
  const [reportData, setReportData] = useState({ reason: "spam", details: "" });
  const [forumMembership, setForumMembership] = useState(null);
  const [hasRequestedAccess, setHasRequestedAccess] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();

  const urlParams = new URLSearchParams(window.location.search);
  const topicId = urlParams.get('id');

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: membership } = useQuery({
    queryKey: ['forumMembership', user?.id],
    queryFn: async () => {
      if (!user) return null;
      // TODO: load forum membership/roles from Firestore once schema is defined
      return null;
    },
    enabled: !!user,
    onSuccess: (data) => {
      setForumMembership(data);
    }
  });

  const { data: topic } = useQuery({
    queryKey: ['forumTopic', topicId],
    queryFn: async () => {
      const currentTopic = await fetchForumTopicById(topicId);
      if (currentTopic) {
        await updateForumTopic(topicId, {
          views: (currentTopic.views || 0) + 1
        });
        return currentTopic;
      }
      return null;
    },
    enabled: !!topicId,
  });

  const { data: posts = [] } = useQuery({
    queryKey: ['forumPosts', topicId],
    queryFn: () => fetchForumPosts(topicId),
    enabled: !!topicId,
  });

  useEffect(() => {
    if (topic && user) {
      const isStaff = user.role === 'admin' || user.role === 'imam' || user.role === 'staff';
      if (isStaff) {
        setHasRequestedAccess(true);
        return;
      }

      const request = topic.participation_requests?.find(r => r.user_id === user.id);
      setHasRequestedAccess(!!request);
    }
  }, [topic, user]);

  const createPostMutation = useMutation({
    mutationFn: async (data) => {
      const newPost = await createForumPost(topicId, {
        ...data,
        topic_id: topicId,
        content: data.content_en || data.content_ar || "",
      });

      const fullContent = `${data.content_en} ${data.content_ar || ''}`;
      analyzeForumContent('post', newPost.id, fullContent, data.author_id, data.author_name);
      
      const topicTitle = language === "en" ? topic.title_en : topic.title_ar || topic.title_en;
      sendReplyNotification(newPost, topicId, topicTitle);
      
      return newPost;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['forumPosts', topicId] });

      if (topic) {
        await updateForumTopic(topicId, {
          reply_count: (topic.reply_count || 0) + 1,
          last_reply_date: new Date().toISOString(),
          last_reply_author: user?.full_name
        });
        queryClient.invalidateQueries({ queryKey: ['forumTopic', topicId] });
      }

      setReplyContent({ en: "", ar: "" });
    },
  });

  const reportMutation = useMutation({
    mutationFn: (data) => reportForumItem(data),
    onSuccess: () => {
      setShowReportDialog(false);
      setReportingContent(null);
      setReportData({ reason: "spam", details: "" });
      toast({ title: t("Report submitted. Admins will review it shortly.", "تم تقديم البلاغ. سيقوم المسؤولون بمراجعته قريباً."), duration: 3000 });
    },
    onError: (error) => {
      console.error("Report submission error", error);
      toast({ title: t("Could not submit report", "تعذر إرسال البلاغ"), variant: "destructive", duration: 3500 });
    }
  });

  const requestTopicAccessMutation = useMutation({
    mutationFn: async () => {
      if (!topic || !user) return;

      const currentRequests = topic.participation_requests || [];
      const newRequest = {
        user_id: user.id,
        user_name: user.full_name,
        request_date: new Date().toISOString(),
        status: "pending"
      };

      await updateForumTopic(topicId, {
        participation_requests: [...currentRequests, newRequest]
      });

      // TODO: notify admins/imams about participation request via Firebase/Cloud Functions
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forumTopic', topicId] });
      toast({ title: t("Request submitted. You'll be notified when approved.", "تم إرسال الطلب. سيتم إعلامك عند الموافقة."), duration: 3000 });
    },
    onError: (error) => {
      console.error("Request topic access error", error);
      toast({ title: t("Could not submit request", "تعذر إرسال الطلب"), variant: "destructive", duration: 3500 });
    }
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const canParticipateInTopic = () => {
    if (!user) return false;
    if (user.role === 'admin' || user.role === 'imam' || user.role === 'staff') return true;
    const request = topic?.participation_requests?.find(r => r.user_id === user.id);
    return request?.status === 'approved';
  };

  const getParticipationStatus = () => {
    if (!user || !topic) return null;
    if (user.role === 'admin' || user.role === 'imam' || user.role === 'staff') return 'staff';

    const request = topic.participation_requests?.find(r => r.user_id === user.id);
    if (!request) return 'no_request';
    return request.status;
  };

  const handleSubmitReply = (e) => {
    e.preventDefault();
    if (!user || !topic || !canParticipateInTopic()) {
      if (!user) {
        toast({ title: t("You must be logged in to reply.", "يجب تسجيل الدخول للرد."), variant: "destructive", duration: 3000 });
      }
      return;
    }

    createPostMutation.mutate({
      topic_id: topicId,
      content_en: replyContent.en,
      content_ar: replyContent.ar,
      author_id: user.id,
      author_name: user.full_name
    });
  };

  const handleReport = (contentType, contentId, preview) => {
    if (!user) {
      alert(t("You must be logged in to report content.", "يجب عليك تسجيل الدخول للإبلاغ عن المحتوى."));
      return;
    }
    setReportingContent({ type: contentType, id: contentId, preview });
    setShowReportDialog(true);
  };

  const submitReport = (e) => {
    e.preventDefault();
    if (!user || !reportingContent) return;

    reportMutation.mutate({
      reported_content_type: reportingContent.type,
      content_id: reportingContent.id,
      content_preview: reportingContent.preview,
      reporter_id: user.id,
      reporter_name: user.full_name,
      report_reason: reportData.reason,
      report_details: reportData.details,
      status: "pending"
    });
  };

  if (!topic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-5xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => navigate(createPageUrl("MemberForum"))}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t("Back to Forum", "العودة للمنتدى")}
        </Button>

        <Card className="border-t-4 border-emerald-500 dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  {language === "en" ? topic.title_en : topic.title_ar || topic.title_en}
                </h1>
                <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                  <div className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    <span>{topic.author_name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{format(new Date(topic.createdAt || topic.created_date), "MMM d, yyyy 'at' h:mm a")}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <MessageSquare className="w-4 h-4" />
                    <span>{topic.reply_count || 0} {t("replies", "ردود")}</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                  {topic.category}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleReport(
                    'topic',
                    topic.id,
                    (language === "en" ? topic.title_en : topic.title_ar || topic.title_en).substring(0, 100)
                  )}
                  className="dark:border-gray-600 dark:text-gray-200"
                >
                  <Flag className="w-3 h-3 mr-1" />
                  {t("Report", "بلاغ")}
                </Button>
              </div>
            </div>
            <div className="prose max-w-none">
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {language === "en" ? topic.content_en : topic.content_ar || topic.content_en}
              </p>
            </div>
          </CardContent>
        </Card>

        {!canParticipateInTopic() && user && user.role === 'user' && (
          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800">
            <CardContent className="p-6 text-center">
              <AlertCircle className="w-12 h-12 mx-auto text-blue-600 dark:text-blue-400 mb-3" />
              {getParticipationStatus() === 'no_request' && (
                <>
                  <p className="text-blue-800 dark:text-blue-300 font-medium mb-2">
                    {t("Request Permission to Participate", "طلب الإذن للمشاركة")}
                  </p>
                  <p className="text-sm text-blue-700 dark:text-blue-400 mb-4">
                    {t(
                      "You need approval to participate in this discussion. Click below to request access.",
                      "تحتاج إلى موافقة للمشاركة في هذه المناقشة. انقر أدناه لطلب الوصول."
                    )}
                  </p>
                  <Button
                    onClick={() => requestTopicAccessMutation.mutate()}
                    disabled={requestTopicAccessMutation.isPending}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {t("Request Access", "طلب الوصول")}
                  </Button>
                </>
              )}
              {getParticipationStatus() === 'pending' && (
                <>
                  <p className="text-blue-800 dark:text-blue-300 font-medium mb-2">
                    {t("Access Request Pending", "طلب الوصول قيد الانتظار")}
                  </p>
                  <p className="text-sm text-blue-700 dark:text-blue-400">
                    {t(
                      "Your request to participate is pending review by an imam or administrator.",
                      "طلبك للمشاركة قيد المراجعة من قبل إمام أو مسؤول."
                    )}
                  </p>
                </>
              )}
              {getParticipationStatus() === 'rejected' && (
                <>
                  <p className="text-red-800 dark:text-red-300 font-medium mb-2">
                    {t("Access Request Rejected", "تم رفض طلب الوصول")}
                  </p>
                  <p className="text-sm text-red-700 dark:text-red-400">
                    {t(
                      "Your request to participate was not approved.",
                      "لم تتم الموافقة على طلبك للمشاركة."
                    )}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {t("Replies", "الردود")} ({posts.length})
          </h2>
          {posts.map(post => (
            <Card key={post.id} className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-sm">
                      {post.author_name?.[0]?.toUpperCase() || "U"}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3 text-sm">
                        <span className="font-semibold text-gray-900 dark:text-white">{post.author_name}</span>
                        <span className="text-gray-500 dark:text-gray-500">
                          {format(new Date(post.createdAt || post.created_date), "MMM d, yyyy 'at' h:mm a")}
                        </span>
                        {post.edited && (
                          <Badge variant="outline" className="text-xs dark:border-gray-600">
                            <Edit2 className="w-3 h-3 mr-1" />
                            {t("Edited", "معدل")}
                          </Badge>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleReport(
                          'post',
                          post.id,
                          (language === "en" ? post.content_en : post.content_ar || post.content_en).substring(0, 100)
                        )}
                        className="dark:text-gray-400"
                      >
                        <Flag className="w-3 h-3 mr-1" />
                        {t("Report", "بلاغ")}
                      </Button>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {language === "en" ? post.content_en : post.content_ar || post.content_en}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {!topic.locked && canParticipateInTopic() ? (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t("Post a Reply", "نشر رد")}
              </h3>
              <form onSubmit={handleSubmitReply} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Reply (English)", "الرد (إنجليزي)")}
                    </label>
                    <Textarea
                      value={replyContent.en}
                      onChange={(e) => setReplyContent({...replyContent, en: e.target.value})}
                      className="h-32 dark:bg-gray-700 dark:text-white"
                      placeholder={t("Write your reply...", "اكتب ردك...")}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Reply (Arabic)", "الرد (عربي)")}
                    </label>
                    <Textarea
                      value={replyContent.ar}
                      onChange={(e) => setReplyContent({...replyContent, ar: e.target.value})}
                      className="h-32 dark:bg-gray-700 dark:text-white"
                      dir="rtl"
                      placeholder={t("Write your reply...", "اكتب ردك...")}
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={createPostMutation.isPending}>
                    <Send className="w-4 h-4 mr-2" />
                    {t("Post Reply", "نشر الرد")}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : topic.locked ? (
          <Card className="border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
            <CardContent className="p-6 text-center">
              <p className="text-red-700 dark:text-red-300 font-medium">
                {t("This topic is locked. No new replies can be added.", "هذا الموضوع مقفل. لا يمكن إضافة ردود جديدة.")}
              </p>
            </CardContent>
          </Card>
        ) : null}

        <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
          <DialogContent className="dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">{t("Report Content", "الإبلاغ عن المحتوى")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={submitReport} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Reason for Report", "سبب البلاغ")}
                </label>
                <Select
                  value={reportData.reason}
                  onValueChange={(value) => setReportData({...reportData, reason: value})}
                >
                  <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                    <SelectValue placeholder={t("Select a reason", "اختر سببًا")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="spam">{t("Spam", "رسائل مزعجة")}</SelectItem>
                    <SelectItem value="inappropriate">{t("Inappropriate Content", "محتوى غير لائق")}</SelectItem>
                    <SelectItem value="harassment">{t("Harassment", "تحرش")}</SelectItem>
                    <SelectItem value="misinformation">{t("Misinformation", "معلومات خاطئة")}</SelectItem>
                    <SelectItem value="other">{t("Other", "أخرى")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Additional Details", "تفاصيل إضافية")}
                </label>
                <Textarea
                  value={reportData.details}
                  onChange={(e) => setReportData({...reportData, details: e.target.value})}
                  className="h-24 dark:bg-gray-700 dark:text-white"
                  placeholder={t("Please provide more details...", "يرجى تقديم مزيد من التفاصيل...")}
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowReportDialog(false)} className="dark:border-gray-600 dark:text-gray-200">
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-red-600 hover:bg-red-700" disabled={reportMutation.isPending}>
                  <Flag className="w-4 h-4 mr-2" />
                  {t("Submit Report", "إرسال البلاغ")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
