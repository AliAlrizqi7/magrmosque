
import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import {
  fetchForumTopics,
  fetchForumReports,
  fetchModerationLogs,
  createForumTopic,
  updateForumTopic,
  updateForumReport,
  updateModerationLog,
} from "@/services/forumService";
import { db } from "@/firebase";
import { collection, getDocs, updateDoc, doc, serverTimestamp } from "firebase/firestore";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Users, Search, CheckCircle, XCircle, Shield, User as UserIcon, MessageSquare, Flag, Plus, AlertCircle } from "lucide-react";
import { analyzeForumContent } from "../components/forum/AIContentModerator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";

export default function AdminUsers() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [showReportsDialog, setShowReportsDialog] = useState(false);
  const [showCreateTopicDialog, setShowCreateTopicDialog] = useState(false);
  const [showTopicRequestsDialog, setShowTopicRequestsDialog] = useState(false);
  const [showModerationDialog, setShowModerationDialog] = useState(false);
  const queryClient = useQueryClient();

  const [topicForm, setTopicForm] = useState({
    title_en: "",
    title_ar: "",
    content_en: "",
    content_ar: "",
    category: "general",
    pinned: false
  });

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['allUsers'],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, "users"));
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
    },
  });

  const { data: forumRequests = [] } = useQuery({
    queryKey: ['forumRequests'],
    queryFn: async () => {
      // TODO: load pending forum membership requests from Firestore when schema is defined
      return [];
    },
  });

  const { data: forumReports = [] } = useQuery({
    queryKey: ['forumReports'],
    queryFn: () => fetchForumReports({ status: 'pending' }, 100),
  });

  const { data: forumTopics = [] } = useQuery({
    queryKey: ['forumTopicsWithRequests'],
    queryFn: () => fetchForumTopics({}, 100),
  });

  const { data: moderationLogs = [] } = useQuery({
    queryKey: ['moderationLogs'],
    queryFn: () => fetchModerationLogs(50),
  });

  // Get all pending participation requests across all topics
  const allTopicRequests = forumTopics.flatMap(topic =>
    (topic.participation_requests || [])
      .filter(r => r.status === 'pending')
      .map(r => ({ ...r, topic_id: topic.id, topic_title: topic.title_en, topic_title_ar: topic.title_ar }))
  );

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const ref = doc(db, "users", id);
      await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      alert(t("User updated successfully!", "تم تحديث المستخدم بنجاح!"));
    },
  });

  const updateForumMembershipMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      // TODO: persist forum membership decisions in Firestore once membership schema is set
      console.warn("Forum membership update not yet implemented in Firebase", { id, data });
    },
    onSuccess: async (result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['forumRequests'] });

      // Send notification to user
      if (variables.data.status === 'approved') {
        const membership = forumRequests.find(m => m.id === variables.id); // Use variables.id
        if (membership) {
          // TODO: send notification via Firebase/Cloud Functions
          console.warn("Forum access approval notification not implemented");
        }
      }
    },
  });

  const updateReportMutation = useMutation({
    mutationFn: ({ id, data }) => updateForumReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forumReports'] });
    },
  });

  const updateModerationLogMutation = useMutation({
    mutationFn: ({ id, data }) => updateModerationLog(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moderationLogs'] });
    },
  });

  const createTopicMutation = useMutation({
    mutationFn: async (data) => {
      // Create topic
      const newTopic = await createForumTopic(data, user?.id || null);

      // Run AI moderation
      const fullContent = `${data.title_en} ${data.content_en} ${data.title_ar || ''} ${data.content_ar || ''}`;
      analyzeForumContent('topic', newTopic.id, fullContent, data.author_id, data.author_name);

      return newTopic;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forumTopicsWithRequests'] });
      setShowCreateTopicDialog(false);
      setTopicForm({
        title_en: "",
        title_ar: "",
        content_en: "",
        content_ar: "",
        category: "general",
        pinned: false
      });
      alert(t("Forum topic created successfully", "تم إنشاء موضوع المنتدى بنجاح"));
    },
  });

  const approveTopicParticipationMutation = useMutation({
    mutationFn: async ({ topicId, userId, userName }) => {
      const topic = forumTopics.find(t => t.id === topicId);
      if (!topic) return;

      const updatedRequests = (topic.participation_requests || []).map(r => {
        if (r.user_id === userId) {
          return {
            ...r,
            status: 'approved',
            approved_by_id: user?.id,
            approved_by_name: user?.full_name,
            approved_date: new Date().toISOString()
          };
        }
        return r;
      });

      const approvedParticipants = [...(topic.approved_participants || []), userId];

      await updateForumTopic(topicId, {
        participation_requests: updatedRequests,
        approved_participants: approvedParticipants
      });

      // TODO: notify user via Firebase/Cloud Functions
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forumTopicsWithRequests'] });
    },
  });

  const rejectTopicParticipationMutation = useMutation({
    mutationFn: async ({ topicId, userId }) => {
      const topic = forumTopics.find(t => t.id === topicId);
      if (!topic) return;

      const updatedRequests = (topic.participation_requests || []).map(r => {
        if (r.user_id === userId) {
          return { ...r, status: 'rejected' };
        }
        return r;
      });

      await updateForumTopic(topicId, {
        participation_requests: updatedRequests
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forumTopicsWithRequests'] });
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleVerifyToggle = (userId, currentVerified) => {
    if (confirm(t(
      currentVerified ? "Unverify this user?" : "Verify this user?",
      currentVerified ? "إلغاء توثيق هذا المستخدم؟" : "توثيق هذا المستخدم؟"
    ))) {
      updateUserMutation.mutate({
        id: userId,
        data: { verified: !currentVerified }
      });
    }
  };

  const handleRoleChange = (targetUser, newRole) => {
    const isSelf = targetUser.id === user?.id;
    const isChangingToAdmin = newRole === 'admin';
    const isChangingFromAdmin = targetUser.role === 'admin';
    
    let confirmMessage = t(
      `Change ${targetUser.full_name}'s role to ${newRole}?`,
      `تغيير دور ${targetUser.full_name} إلى ${newRole}؟`
    );

    if (isSelf && isChangingFromAdmin && newRole !== 'admin') {
      confirmMessage = t(
        "⚠️ WARNING: You are removing your own admin privileges. You won't be able to undo this yourself. Continue?",
        "⚠️ تحذير: أنت تقوم بإزالة صلاحياتك الإدارية. لن تتمكن من التراجع عن هذا بنفسك. الاستمرار؟"
      );
    }

    if (!isSelf && isChangingToAdmin && !targetUser.verified) {
      alert(t(
        "Please verify this user first before making them an admin.",
        "يرجى التحقق من هذا المستخدم أولاً قبل جعله مسؤولاً."
      ));
      return;
    }

    if (confirm(confirmMessage)) {
      updateUserMutation.mutate({
        id: targetUser.id,
        data: { role: newRole }
      });
    }
  };

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    if (!user) {
      alert(t("User not authenticated.", "المستخدم غير مصادق."));
      return;
    }

    try {
      await createTopicMutation.mutateAsync({
        ...topicForm,
        author_id: user.id,
        author_name: user.full_name,
        status: "active"
      });
    } catch (error) {
      console.error("Failed to create forum topic:", error);
      alert(t("Failed to create forum topic. Please try again.", "فشل في إنشاء موضوع المنتدى. الرجاء المحاولة مرة أخرى."));
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = searchQuery === "" ||
      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = filterRole === "all" || u.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const roleColors = {
    admin: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
    imam: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
    staff: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    fstaff: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
    user: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  };

  const stats = {
    total: users.length,
    admins: users.filter(u => u.role === 'admin').length,
    imams: users.filter(u => u.role === 'imam').length,
    staff: users.filter(u => u.role === 'staff' || u.role === 'fstaff').length,
    members: users.filter(u => u.role === 'user').length,
    verified: users.filter(u => u.verified).length,
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t("Manage Users", "إدارة المستخدمين")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Manage roles, verify accounts, and control access", "إدارة الأدوار والتحقق من الحسابات والتحكم في الوصول")}
            </p>
          </div>
          <Dialog open={showCreateTopicDialog} onOpenChange={setShowCreateTopicDialog}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="w-4 h-4 mr-2" />
                {t("Create Forum Topic", "إنشاء موضوع منتدى")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl">
              <DialogHeader>
                <DialogTitle>{t("Create New Forum Topic", "إنشاء موضوع جديد في المنتدى")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateTopic} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Title (English)", "العنوان (إنجليزي)")}
                    </label>
                    <Input
                      value={topicForm.title_en}
                      onChange={(e) => setTopicForm({...topicForm, title_en: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Title (Arabic)", "العنوان (عربي)")}
                    </label>
                    <Input
                      value={topicForm.title_ar}
                      onChange={(e) => setTopicForm({...topicForm, title_ar: e.target.value})}
                      dir="rtl"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Category", "الفئة")}
                  </label>
                  <Select value={topicForm.category} onValueChange={(value) => setTopicForm({...topicForm, category: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("Select a category", "اختر فئة")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">{t("General", "عام")}</SelectItem>
                      <SelectItem value="islamic_questions">{t("Islamic Questions", "أسئلة إسلامية")}</SelectItem>
                      <SelectItem value="community">{t("Community", "مجتمعي")}</SelectItem>
                      <SelectItem value="events">{t("Events", "فعاليات")}</SelectItem>
                      <SelectItem value="education">{t("Education", "تعليمي")}</SelectItem>
                      <SelectItem value="youth">{t("Youth", "شبابي")}</SelectItem>
                      <SelectItem value="family">{t("Family", "عائلي")}</SelectItem>
                      <SelectItem value="other">{t("Other", "أخرى")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Content (English)", "المحتوى (إنجليزي)")}
                    </label>
                    <Textarea
                      value={topicForm.content_en}
                      onChange={(e) => setTopicForm({...topicForm, content_en: e.target.value})}
                      className="h-32"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Content (Arabic)", "المحتوى (عربي)")}
                    </label>
                    <Textarea
                      value={topicForm.content_ar}
                      onChange={(e) => setTopicForm({...topicForm, content_ar: e.target.value})}
                      className="h-32"
                      dir="rtl"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="pin-topic"
                    checked={topicForm.pinned}
                    onChange={(e) => setTopicForm({...topicForm, pinned: e.target.checked})}
                    className="w-4 h-4"
                  />
                  <label htmlFor="pin-topic" className="text-sm font-medium text-gray-700">
                    {t("Pin this topic", "تثبيت هذا الموضوع")}
                  </label>
                </div>

                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setShowCreateTopicDialog(false)} disabled={createTopicMutation.isPending}>
                    {t("Cancel", "إلغاء")}
                  </Button>
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={createTopicMutation.isPending}>
                    {createTopicMutation.isPending ? t("Creating...", "جاري الإنشاء...") : t("Create Topic", "إنشاء الموضوع")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total", "الإجمالي")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.admins}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Admins", "مسؤولين")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.imams}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Imams", "أئمة")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.staff}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Staff", "موظفين")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.members}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Members", "أعضاء")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.verified}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Verified", "موثقين")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AI Moderation Alerts */}
        {moderationLogs.length > 0 && (
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-orange-900">
                  <AlertCircle className="w-5 h-5" />
                  {t("AI Flagged Content", "محتوى تم تمييزه بواسطة الذكاء الاصطناعي")}
                </CardTitle>
                <Badge className="bg-orange-600 text-white">{moderationLogs.length}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                className="border-orange-600 text-orange-700"
                onClick={() => setShowModerationDialog(true)}
              >
                {t("Review AI Alerts", "مراجعة تنبيهات الذكاء الاصطناعي")}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Topic Participation Requests Alert */}
        {allTopicRequests.length > 0 && (
          <Card className="border-purple-200 bg-purple-50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-purple-900">
                  <MessageSquare className="w-5 h-5" />
                  {t("Pending Topic Participation Requests", "طلبات المشاركة في المواضيع المعلقة")}
                </CardTitle>
                <Badge className="bg-purple-600 text-white">{allTopicRequests.length}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                className="border-purple-600 text-purple-700"
                onClick={() => setShowTopicRequestsDialog(true)}
              >
                {t("Review Requests", "مراجعة الطلبات")}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Forum Reports Alert */}
        {forumReports.length > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-red-900">
                  <Flag className="w-5 h-5" />
                  {t("Pending Forum Reports", "بلاغات المنتدى المعلقة")}
                </CardTitle>
                <Badge className="bg-red-600 text-white">{forumReports.length}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                className="border-red-600 text-red-700"
                onClick={() => setShowReportsDialog(true)}
              >
                {t("Review Reports", "مراجعة البلاغات")}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Pending Forum Requests Alert */}
        {forumRequests.length > 0 && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <MessageSquare className="w-5 h-5" />
                {t("Pending Forum Access Requests", "طلبات الوصول للمنتدى المعلقة")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {forumRequests.map(request => (
                <div key={request.id} className="p-4 bg-white rounded-lg border border-blue-100">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">{request.user_name}</h4>
                      <p className="text-sm text-gray-600 mb-2">{request.user_email}</p>
                      {request.request_reason && (
                        <div className="bg-gray-50 p-3 rounded-lg mb-3">
                          <p className="text-sm text-gray-700">
                            <strong>{t("Reason:", "السبب:")}</strong> {request.request_reason}
                          </p>
                        </div>
                      )}
                      <p className="text-xs text-gray-500">
                        {t("Requested:", "تاريخ الطلب:")} {format(new Date(request.request_date || request.createdAt || request.created_date || new Date()), "MMM d, yyyy h:mm a")}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => updateForumMembershipMutation.mutate({
                          id: request.id,
                          data: {
                            status: 'approved',
                            approved_by_id: user?.id,
                            approved_by_name: user?.full_name,
                            approved_date: new Date().toISOString()
                          }
                        })}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        {t("Approve", "قبول")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const reason = prompt(t("Rejection reason (optional):", "سبب الرفض (اختياري):"));
                          updateForumMembershipMutation.mutate({
                            id: request.id,
                            data: {
                              status: 'rejected',
                              rejection_reason: reason || ""
                            }
                          });
                        }}
                        className="text-red-600 hover:text-red-700"
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        {t("Reject", "رفض")}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
                <Input
                  placeholder={t("Search by name or email...", "البحث بالاسم أو البريد...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`${isRTL ? 'pr-10' : 'pl-10'} dark:bg-gray-700 dark:text-white`}
                />
              </div>
              <Select value={filterRole} onValueChange={setFilterRole}>
                <SelectTrigger className="w-48 dark:bg-gray-700 dark:text-white">
                  <SelectValue placeholder={t("Filter by role", "تصفية حسب الدور")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All Roles", "جميع الأدوار")}</SelectItem>
                  <SelectItem value="admin">{t("Admin", "مسؤول")}</SelectItem>
                  <SelectItem value="imam">{t("Imam", "إمام")}</SelectItem>
                  <SelectItem value="staff">{t("Staff (Male)", "موظف")}</SelectItem>
                  <SelectItem value="fstaff">{t("Staff (Female)", "موظفة")}</SelectItem>
                  <SelectItem value="user">{t("Member", "عضو")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Users List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse dark:bg-gray-800">
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-3 w-3/4" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-12 text-center">
              <Users className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                {t("No users found", "لم يتم العثور على مستخدمين")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredUsers.map(u => {
              const isSelf = u.id === user?.id;
              
              return (
                <Card key={u.id} className={`hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700 ${isSelf ? 'border-2 border-emerald-400 dark:border-emerald-600' : ''}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white font-bold text-lg">
                            {u.full_name?.[0]?.toUpperCase() || "U"}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2 flex-wrap">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                              {u.full_name || "Unknown User"}
                            </h3>
                            <Badge className={roleColors[u.role] || roleColors.user}>
                              {u.role === 'fstaff' ? t("Female Staff", "موظفة") : 
                               u.role === 'staff' ? t("Staff", "موظف") :
                               u.role === 'imam' ? t("Imam", "إمام") :
                               u.role === 'admin' ? t("Admin", "مسؤول") :
                               t("Member", "عضو")}
                            </Badge>
                            {u.verified ? (
                              <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                {t("Verified", "موثق")}
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                                <XCircle className="w-3 h-3 mr-1" />
                                {t("Unverified", "غير موثق")}
                              </Badge>
                            )}
                            {isSelf && (
                              <Badge className="bg-emerald-600 text-white">
                                {t("You", "أنت")}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{u.email}</p>
                          {u.phone && (
                            <p className="text-sm text-gray-500 dark:text-gray-500">📱 {u.phone}</p>
                          )}
                          {u.gender && (
                            <p className="text-sm text-gray-500 dark:text-gray-500">
                              {u.gender === 'male' ? '👨 ' : '👩 '}{t(u.gender === 'male' ? 'Male' : 'Female', u.gender === 'male' ? 'ذكر' : 'أنثى')}
                            </p>
                          )}
                          <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-gray-500">
                            <span>{t("Joined:", "انضم:")} {format(new Date(u.createdAt || u.created_date || new Date()), "MMM d, yyyy")}</span>
                            <span>{t("Language:", "اللغة:")} {u.preferred_language === 'ar' ? 'العربية' : 'English'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-3">
                        <div>
                          <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">
                            {t("Change Role", "تغيير الدور")}
                          </label>
                          <Select
                            value={u.role}
                            onValueChange={(value) => handleRoleChange(u, value)}
                            disabled={updateUserMutation.isPending}
                          >
                            <SelectTrigger className="w-40 dark:bg-gray-700 dark:text-white dark:border-gray-600">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">{t("Member", "عضو")}</SelectItem>
                              <SelectItem value="staff">{t("Staff (Male)", "موظف")}</SelectItem>
                              <SelectItem value="fstaff">{t("Staff (Female)", "موظفة")}</SelectItem>
                              <SelectItem value="imam">{t("Imam", "إمام")}</SelectItem>
                              <SelectItem value="admin">{t("Admin", "مسؤول")}</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button
                          variant={u.verified ? "outline" : "default"}
                          size="sm"
                          onClick={() => handleVerifyToggle(u.id, u.verified)}
                          className={u.verified ? "dark:border-gray-600 dark:text-gray-200" : "bg-green-600 hover:bg-green-700"}
                          disabled={updateUserMutation.isPending}
                        >
                          {u.verified ? (
                            <>
                              <XCircle className="w-4 h-4 mr-2" />
                              {t("Unverify", "إلغاء التوثيق")}
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              {t("Verify User", "توثيق المستخدم")}
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* AI Moderation Dialog */}
        <Dialog open={showModerationDialog} onOpenChange={setShowModerationDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("AI Content Moderation Alerts", "تنبيهات فحص المحتوى بالذكاء الاصطناعي")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {moderationLogs.map(log => (
                <Card key={log.id} className={
                  log.ai_analysis?.risk_level === 'critical' ? 'border-red-500 bg-red-50' :
                  log.ai_analysis?.risk_level === 'high' ? 'border-orange-500 bg-orange-50' :
                  'border-yellow-500 bg-yellow-50'
                }>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-gray-700 text-white">
                              {log.content_type}
                            </Badge>
                            <Badge className={
                              log.ai_analysis?.risk_level === 'critical' ? "bg-red-600 text-white" :
                              log.ai_analysis?.risk_level === 'high' ? "bg-orange-600 text-white" :
                              log.ai_analysis?.risk_level === 'medium' ? "bg-yellow-600 text-white" :
                              "bg-green-600 text-white"
                            }>
                              {log.ai_analysis?.risk_level || t("Unknown", "غير معروف")} RISK
                            </Badge>
                            <Badge variant="outline">
                              Score: {log.ai_analysis?.risk_score ?? "N/A"}/100
                            </Badge>
                          </div>
                          <p className="text-sm font-medium text-gray-900">
                            {t("By:", "بواسطة:")} {log.author_name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {format(new Date(log.createdAt || log.created_date || new Date()), "MMM d, yyyy h:mm a")}
                          </p>
                        </div>
                      </div>

                      <div className="bg-white p-3 rounded-lg border border-gray-200">
                        <p className="text-sm text-gray-700 mb-2">
                          <strong>{t("Content:", "المحتوى:")}</strong>
                        </p>
                        <p className="text-sm text-gray-600">{log.content_preview}</p>
                      </div>

                      {log.ai_analysis?.detected_issues && log.ai_analysis.detected_issues.length > 0 && (
                        <div>
                          <p className="text-sm font-semibold text-gray-900 mb-2">
                            {t("Detected Issues:", "المشاكل المكتشفة:")}
                          </p>
                          {log.ai_analysis.detected_issues.map((issue, idx) => (
                            <div key={idx} className="flex items-start gap-2 mb-2 text-sm">
                              <Badge className="bg-red-100 text-red-700">
                                {issue.issue_type}
                              </Badge>
                              <div className="flex-1">
                                <p className="text-gray-700">{issue.explanation}</p>
                                <p className="text-xs text-gray-500">
                                  {t("Confidence:", "الثقة:")} {issue.confidence}%
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                        <p className="text-sm font-semibold text-blue-900 mb-1">
                          {t("AI Recommendation:", "توصية الذكاء الاصطناعي:")}
                        </p>
                        <p className="text-sm text-blue-800 mb-1">
                          <strong>{log.ai_analysis?.suggested_action || t("None", "لا يوجد")}</strong>
                        </p>
                        <p className="text-xs text-blue-700">{log.ai_analysis?.reasoning || ""}</p>
                      </div>

                      <div className="flex gap-2 flex-wrap">
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => updateModerationLogMutation.mutate({
                            id: log.id,
                            data: {
                              admin_action: 'approved',
                              reviewed_by_id: user?.id,
                              reviewed_by_name: user?.full_name,
                              review_notes: "Reviewed and approved by admin"
                            }
                          })}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          {t("Approve", "موافقة")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-yellow-600 text-yellow-700"
                          onClick={() => updateModerationLogMutation.mutate({
                            id: log.id,
                            data: {
                              admin_action: 'warning_issued',
                              reviewed_by_id: user?.id,
                              reviewed_by_name: user?.full_name,
                              review_notes: "Warning issued to user"
                            }
                          })}
                        >
                          {t("Issue Warning", "إصدار تحذير")}
                        </Button>
                        <Button
                          size="sm"
                          className="bg-red-600 hover:bg-red-700"
                          onClick={() => {
                            if (confirm(t("Remove this content?", "إزالة هذا المحتوى؟"))) {
                              updateModerationLogMutation.mutate({
                                id: log.id,
                                data: {
                                  admin_action: 'removed',
                                  reviewed_by_id: user?.id,
                                  reviewed_by_name: user?.full_name,
                                  review_notes: "Content removed"
                                }
                              });
                            }
                          }}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          {t("Remove", "إزالة")}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        {/* Topic Participation Requests Dialog */}
        <Dialog open={showTopicRequestsDialog} onOpenChange={setShowTopicRequestsDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("Forum Topic Participation Requests", "طلبات المشاركة في مواضيع المنتدى")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {allTopicRequests.map((request, idx) => (
                <Card key={`${request.topic_id}-${request.user_id}-${idx}`}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div>
                        <p className="font-semibold text-gray-900">{request.user_name}</p>
                        <p className="text-sm text-purple-700">
                          {t("wants to participate in:", "يريد المشاركة في:")}
                        </p>
                        <p className="text-sm font-medium text-gray-800">
                          {language === "en" ? request.topic_title : request.topic_title_ar || request.topic_title}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {format(new Date(request.request_date), "MMM d, yyyy h:mm a")}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => approveTopicParticipationMutation.mutate({
                            topicId: request.topic_id,
                            userId: request.user_id,
                            userName: request.user_name
                          })}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          {t("Approve", "قبول")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => rejectTopicParticipationMutation.mutate({
                            topicId: request.topic_id,
                            userId: request.user_id
                          })}
                          className="text-red-600 hover:text-red-700"
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          {t("Reject", "رفض")}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        {/* Reports Dialog */}
        <Dialog open={showReportsDialog} onOpenChange={setShowReportsDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("Forum Content Reports", "بلاغات محتوى المنتدى")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {forumReports.map(report => (
                <Card key={report.id}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge className="bg-red-100 text-red-700 mb-2">
                            {report.reported_content_type}
                          </Badge>
                          <p className="text-sm font-medium text-gray-900">
                            {t("Reported by:", "تم الإبلاغ بواسطة:")} {report.reporter_name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {format(new Date(report.createdAt || report.created_date || new Date()), "MMM d, yyyy h:mm a")}
                          </p>
                        </div>
                        <Badge className={
                          report.report_reason === 'spam' ? "bg-yellow-100 text-yellow-700" :
                          report.report_reason === 'inappropriate' ? "bg-red-100 text-red-700" :
                          report.report_reason === 'harassment' ? "bg-orange-100 text-orange-700" :
                          "bg-gray-100 text-gray-700"
                        }>
                          {report.report_reason}
                        </Badge>
                      </div>

                      <div className="bg-gray-50 p-3 rounded-lg">
                        <p className="text-sm text-gray-700">
                          <strong>{t("Content:", "المحتوى:")}</strong> {report.content_preview}
                        </p>
                      </div>

                      {report.report_details && (
                        <p className="text-sm text-gray-600">
                          <strong>{t("Details:", "التفاصيل:")}</strong> {report.report_details}
                        </p>
                      )}

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => updateReportMutation.mutate({
                            id: report.id,
                            data: {
                              status: 'action_taken',
                              reviewed_by_id: user?.id,
                              reviewed_by_name: user?.full_name,
                              action_taken: "Content removed"
                            }
                          })}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          {t("Take Action", "اتخاذ إجراء")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateReportMutation.mutate({
                            id: report.id,
                            data: {
                              status: 'dismissed',
                              reviewed_by_id: user?.id,
                              reviewed_by_name: user?.full_name
                            }
                          })}
                        >
                          {t("Dismiss", "رفض")}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
