import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import {
  fetchForumTopics,
  fetchForumReports,
  fetchModerationLogs,
  createForumTopic,
  updateForumTopic,
  deleteForumTopic,
  updateForumReport,
  updateModerationLog,
} from "@/services/forumService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  MessageSquare, 
  Plus, 
  Lock, 
  Unlock, 
  Pin, 
  Trash2, 
  Flag,
  Shield,
  CheckCircle,
  XCircle,
  AlertTriangle
} from "lucide-react";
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
import { createPageUrl } from "@/utils";

export default function AdminForum() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [showNewTopicDialog, setShowNewTopicDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    content_en: "",
    content_ar: "",
    category: "general",
    gender_restriction: "mixed"
  });

  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: topics = [] } = useQuery({
    queryKey: ['adminForumTopics'],
    queryFn: () => fetchForumTopics({}, 100),
  });

  const { data: reports = [] } = useQuery({
    queryKey: ['forumReports'],
    queryFn: () => fetchForumReports({ status: 'pending' }, 50),
  });

  const { data: moderationLogs = [] } = useQuery({
    queryKey: ['moderationLogs'],
    queryFn: () => fetchModerationLogs(20),
  });

  const createTopicMutation = useMutation({
    mutationFn: (data) => createForumTopic(data, user?.id || null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminForumTopics'] });
      setShowNewTopicDialog(false);
      setFormData({
        title_en: "",
        title_ar: "",
        content_en: "",
        content_ar: "",
        category: "general",
        gender_restriction: "mixed"
      });
    },
  });

  const updateTopicMutation = useMutation({
    mutationFn: ({ id, data }) => updateForumTopic(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminForumTopics'] });
    },
  });

  const deleteTopicMutation = useMutation({
    mutationFn: (id) => deleteForumTopic(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminForumTopics'] });
    },
  });

  const handleReportAction = async (reportId, action) => {
    await updateForumReport(reportId, {
      status: action === 'approve' ? 'resolved' : 'dismissed',
      reviewed_by_id: user?.id || null,
      reviewed_by_name: user?.full_name || "",
      reviewed_date: new Date().toISOString()
    });
    queryClient.invalidateQueries({ queryKey: ['forumReports'] });
  };

  const handleModerationAction = async (logId, action) => {
    await updateModerationLog(logId, {
      admin_action: action,
      reviewed_by_id: user?.id || null,
      reviewed_by_name: user?.full_name || "",
      reviewed_date: new Date().toISOString()
    });
    queryClient.invalidateQueries({ queryKey: ['moderationLogs'] });
  };

  const approveParticipationRequest = async (topicId, userId) => {
    const topic = topics.find(t => t.id === topicId);
    if (!topic) return;

    const updatedRequests = topic.participation_requests.map(req =>
      req.user_id === userId
        ? { 
            ...req, 
            status: 'approved',
            approved_by_id: user.id,
            approved_by_name: user.full_name,
            approved_date: new Date().toISOString()
          }
        : req
    );

    const approvedParticipants = topic.approved_participants || [];
    if (!approvedParticipants.includes(userId)) {
      approvedParticipants.push(userId);
    }

    await updateForumTopic(topicId, {
      participation_requests: updatedRequests,
      approved_participants: approvedParticipants
    });

    queryClient.invalidateQueries({ queryKey: ['adminForumTopics'] });
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleSubmit = (e) => {
    e.preventDefault();
    createTopicMutation.mutate({
      ...formData,
      author_id: user.id,
      author_name: user.full_name,
      status: "active"
    });
  };

  const pendingRequests = topics.flatMap(topic =>
    (topic.participation_requests || [])
      .filter(req => req.status === 'pending')
      .map(req => ({ ...req, topic }))
  );

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {t("Forum Administration", "إدارة المنتدى")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Manage topics, moderate content, and review reports", "إدارة المواضيع ومراقبة المحتوى ومراجعة البلاغات")}
            </p>
          </div>
          <Button onClick={() => setShowNewTopicDialog(true)} className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="w-5 h-5 mr-2" />
            {t("New Topic", "موضوع جديد")}
          </Button>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <MessageSquare className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{topics.length}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Topics", "إجمالي المواضيع")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Flag className="w-8 h-8 text-red-600 dark:text-red-400" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{reports.length}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Pending Reports", "بلاغات معلقة")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-8 h-8 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{moderationLogs.length}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("AI Flagged", "معلم بالذكاء الاصطناعي")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Shield className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{pendingRequests.length}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Access Requests", "طلبات الوصول")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Participation Requests */}
        {pendingRequests.length > 0 && (
          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800">
            <CardHeader>
              <CardTitle className="text-blue-900 dark:text-blue-300">
                {t("Pending Participation Requests", "طلبات المشاركة المعلقة")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingRequests.map((req, idx) => (
                <div key={idx} className="p-4 bg-white dark:bg-gray-800 rounded-lg flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{req.user_name}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {t("Topic:", "الموضوع:")} {language === "en" ? req.topic.title_en : req.topic.title_ar || req.topic.title_en}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      {format(new Date(req.request_date), "MMM d, yyyy 'at' h:mm a")}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => approveParticipationRequest(req.topic.id, req.user_id)}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      {t("Approve", "موافقة")}
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* AI Flagged Content */}
        {moderationLogs.length > 0 && (
          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-900 dark:text-amber-300">
                <AlertTriangle className="w-5 h-5" />
                {t("AI Flagged Content", "محتوى معلم بالذكاء الاصطناعي")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {moderationLogs.map(log => (
                <div key={log.id} className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <Badge className={
                        log.ai_analysis?.risk_level === 'critical' ? 'bg-red-600' :
                        log.ai_analysis?.risk_level === 'high' ? 'bg-orange-600' :
                        'bg-yellow-600'
                      }>
                        {log.ai_analysis?.risk_level} Risk
                      </Badge>
                      <p className="text-sm font-medium text-gray-900 dark:text-white mt-2">
                        {log.author_name} • {log.content_type}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {log.content_preview}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                        {log.ai_analysis?.reasoning}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleModerationAction(log.id, 'approved')}
                        className="border-green-600 text-green-600"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        {t("Approve", "موافقة")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleModerationAction(log.id, 'removed')}
                        className="border-red-600 text-red-600"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        {t("Remove", "إزالة")}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Reports */}
        {reports.length > 0 && (
          <Card className="border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
            <CardHeader>
              <CardTitle className="text-red-900 dark:text-red-300">
                {t("Content Reports", "بلاغات المحتوى")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {reports.map(report => (
                <div key={report.id} className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className="bg-red-600">{report.report_reason}</Badge>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {t("by", "بواسطة")} {report.reporter_name}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {report.content_preview}
                      </p>
                      {report.report_details && (
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                          {report.report_details}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleReportAction(report.id, 'approve')}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {t("Take Action", "اتخاذ إجراء")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReportAction(report.id, 'dismiss')}
                      >
                        {t("Dismiss", "رفض")}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Topics Management */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-white">{t("Forum Topics", "مواضيع المنتدى")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topics.map(topic => (
              <div key={topic.id} className="p-4 border dark:border-gray-700 rounded-lg">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-900 dark:text-white">
                      {language === "en" ? topic.title_en : topic.title_ar || topic.title_en}
                    </h3>
                    <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400 mt-2">
                      <span>{topic.author_name}</span>
                      <span>•</span>
                      <span>{topic.reply_count || 0} {t("replies", "ردود")}</span>
                      <span>•</span>
                      <span>{topic.views || 0} {t("views", "مشاهدات")}</span>
                      <Badge className={topic.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                        {topic.status}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateTopicMutation.mutate({
                        id: topic.id,
                        data: { pinned: !topic.pinned }
                      })}
                      className={topic.pinned ? "border-emerald-600 text-emerald-600" : ""}
                    >
                      <Pin className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateTopicMutation.mutate({
                        id: topic.id,
                        data: { locked: !topic.locked }
                      })}
                      className={topic.locked ? "border-red-600 text-red-600" : ""}
                    >
                      {topic.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700"
                      onClick={() => {
                        if (confirm(t("Delete this topic?", "حذف هذا الموضوع؟"))) {
                          deleteTopicMutation.mutate(topic.id);
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Create Topic Dialog */}
        <Dialog open={showNewTopicDialog} onOpenChange={setShowNewTopicDialog}>
          <DialogContent className="max-w-2xl dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">{t("Create New Topic", "إنشاء موضوع جديد")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Title (English)", "العنوان (إنجليزي)")} *
                  </label>
                  <Input
                    value={formData.title_en}
                    onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Title (Arabic)", "العنوان (عربي)")}
                  </label>
                  <Input
                    value={formData.title_ar}
                    onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
                    dir="rtl"
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Content (English)", "المحتوى (إنجليزي)")} *
                  </label>
                  <Textarea
                    value={formData.content_en}
                    onChange={(e) => setFormData({...formData, content_en: e.target.value})}
                    className="h-32 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Content (Arabic)", "المحتوى (عربي)")}
                  </label>
                  <Textarea
                    value={formData.content_ar}
                    onChange={(e) => setFormData({...formData, content_ar: e.target.value})}
                    className="h-32 dark:bg-gray-700 dark:text-white"
                    dir="rtl"
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Category", "الفئة")}
                  </label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">{t("General", "عام")}</SelectItem>
                      <SelectItem value="islamic_questions">{t("Islamic Questions", "أسئلة إسلامية")}</SelectItem>
                      <SelectItem value="community">{t("Community", "مجتمعي")}</SelectItem>
                      <SelectItem value="events">{t("Events", "فعاليات")}</SelectItem>
                      <SelectItem value="education">{t("Education", "تعليمي")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Gender Restriction", "تقييد الجنس")}
                  </label>
                  <Select value={formData.gender_restriction} onValueChange={(value) => setFormData({...formData, gender_restriction: value})}>
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">{t("Mixed", "مختلط")}</SelectItem>
                      <SelectItem value="male">{t("Male Only", "ذكور فقط")}</SelectItem>
                      <SelectItem value="female">{t("Female Only", "إناث فقط")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowNewTopicDialog(false)} className="dark:border-gray-600 dark:text-gray-200">
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={createTopicMutation.isPending}>
                  {t("Create Topic", "إنشاء موضوع")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
