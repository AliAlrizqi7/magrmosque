import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/firebase";
import { collection, getDocs, updateDoc, doc } from "firebase/firestore";
import { createNotificationForUser } from "@/services/notificationsService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  MessageSquare, 
  TrendingUp,
  CheckCircle,
  Clock,
  Archive,
  Send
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
import { useToast } from "@/components/ui/use-toast";

export default function AdminFeedback() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [showResponseDialog, setShowResponseDialog] = useState(false);
  const [response, setResponse] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");

  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: allFeedback = [] } = useQuery({
    queryKey: ['allFeedback'],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, "feedback"));
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
    },
  });

  const updateFeedbackMutation = useMutation({
    mutationFn: ({ id, data }) => updateDoc(doc(db, "feedback", id), data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allFeedback'] });
      setShowResponseDialog(false);
      setResponse("");
      setSelectedFeedback(null);
      toast({ title: t("Feedback updated", "تم تحديث الملاحظة"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Update feedback error", error);
      toast({ title: t("Could not update feedback", "تعذر تحديث الملاحظة"), variant: "destructive", duration: 3500 });
    }
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const statusColors = {
    new: "bg-blue-100 text-blue-700",
    reviewing: "bg-yellow-100 text-yellow-700",
    in_progress: "bg-purple-100 text-purple-700",
    completed: "bg-green-100 text-green-700",
    archived: "bg-gray-100 text-gray-700"
  };

  const filteredFeedback = allFeedback.filter(feedback => {
    const statusMatch = filterStatus === "all" || feedback.status === filterStatus;
    const categoryMatch = filterCategory === "all" || feedback.category === filterCategory;
    return statusMatch && categoryMatch;
  });

  const stats = {
    total: allFeedback.length,
    new: allFeedback.filter(f => f.status === 'new').length,
    inProgress: allFeedback.filter(f => f.status === 'in_progress' || f.status === 'reviewing').length,
    completed: allFeedback.filter(f => f.status === 'completed').length,
  };

  const categoryStats = allFeedback.reduce((acc, feedback) => {
    acc[feedback.category] = (acc[feedback.category] || 0) + 1;
    return acc;
  }, {});

  const handleStatusChange = (feedbackId, newStatus) => {
    updateFeedbackMutation.mutate({
      id: feedbackId,
      data: { status: newStatus }
    });
  };

  const handleResponse = () => {
    if (!selectedFeedback || !response.trim() || !user) return;

    updateFeedbackMutation.mutate({
      id: selectedFeedback.id,
      data: {
        admin_response: response,
        responded_by_id: user.id,
        responded_by_name: user.full_name,
        response_date: new Date().toISOString(),
        status: 'completed'
      }
    });

    // Create notification for user
    if (selectedFeedback.user_id) {
      createNotificationForUser(selectedFeedback.user_id, {
        type: 'system',
        message: `Response to your feedback from ${user.full_name}`,
        linkTo: null,
      }).catch(err => console.error("Error creating notification:", err));
    }
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t("Community Feedback", "ملاحظات المجتمع")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {t("Review and respond to feedback from community members", "مراجعة والرد على ملاحظات أعضاء المجتمع")}
          </p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Feedback", "إجمالي الملاحظات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.new}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("New", "جديد")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.inProgress}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("In Progress", "قيد التنفيذ")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.completed}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Completed", "مكتمل")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="md:w-48 dark:bg-gray-700 dark:text-white">
                  <SelectValue placeholder={t("Filter by status", "فلتر حسب الحالة")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All Status", "جميع الحالات")}</SelectItem>
                  <SelectItem value="new">{t("New", "جديد")}</SelectItem>
                  <SelectItem value="reviewing">{t("Reviewing", "قيد المراجعة")}</SelectItem>
                  <SelectItem value="in_progress">{t("In Progress", "قيد التنفيذ")}</SelectItem>
                  <SelectItem value="completed">{t("Completed", "مكتمل")}</SelectItem>
                  <SelectItem value="archived">{t("Archived", "مؤرشف")}</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="md:w-48 dark:bg-gray-700 dark:text-white">
                  <SelectValue placeholder={t("Filter by category", "فلتر حسب الفئة")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All Categories", "جميع الفئات")}</SelectItem>
                  <SelectItem value="app_features">{t("App Features", "مميزات التطبيق")}</SelectItem>
                  <SelectItem value="event_suggestion">{t("Event Suggestion", "اقتراح فعالية")}</SelectItem>
                  <SelectItem value="mosque_services">{t("Mosque Services", "خدمات المسجد")}</SelectItem>
                  <SelectItem value="community">{t("Community", "المجتمع")}</SelectItem>
                  <SelectItem value="halaqa">{t("Halaqa", "الحلقة")}</SelectItem>
                  <SelectItem value="volunteering">{t("Volunteering", "التطوع")}</SelectItem>
                  <SelectItem value="prayer_times">{t("Prayer Times", "أوقات الصلاة")}</SelectItem>
                  <SelectItem value="technical_issue">{t("Technical Issue", "مشكلة تقنية")}</SelectItem>
                  <SelectItem value="other">{t("Other", "أخرى")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Feedback List */}
        <div className="space-y-3">
          {filteredFeedback.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <MessageSquare className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  {t("No feedback found", "لم يتم العثور على ملاحظات")}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredFeedback.map(feedback => (
              <Card key={feedback.id} className="hover:shadow-md transition-shadow dark:bg-gray-800">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-bold text-gray-900 dark:text-white text-lg">
                          {feedback.subject}
                        </h3>
                        {feedback.priority === 'high' && (
                          <Badge className="bg-red-100 text-red-700">
                            {t("High Priority", "أولوية عالية")}
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <Badge className={statusColors[feedback.status]}>
                          {feedback.status.replace('_', ' ')}
                        </Badge>
                        <Badge variant="outline" className="dark:border-gray-600 dark:text-gray-300">
                          {feedback.category.replace('_', ' ')}
                        </Badge>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {t("From:", "من:")} {feedback.user_name}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-500">
                          • {format(new Date(feedback.createdAt || feedback.created_date || new Date()), "MMM d, yyyy")}
                        </span>
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 mb-3">
                        {feedback.feedback_text}
                      </p>

                      {feedback.admin_response && (
                        <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg mb-3">
                          <p className="text-sm font-semibold text-green-900 dark:text-green-400 mb-1">
                            {t("Response:", "الرد:")}
                          </p>
                          <p className="text-sm text-green-800 dark:text-green-300">
                            {feedback.admin_response}
                          </p>
                          <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                            {feedback.responded_by_name} • {feedback.response_date && format(new Date(feedback.response_date), "MMM d")}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {feedback.status !== 'completed' && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedFeedback(feedback);
                              setShowResponseDialog(true);
                            }}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Send className="w-4 h-4 mr-2" />
                            {t("Respond", "رد")}
                          </Button>
                        )}
                        
                        {feedback.status === 'new' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusChange(feedback.id, 'reviewing')}
                            className="dark:border-gray-600 dark:text-gray-200"
                          >
                            {t("Mark as Reviewing", "وضع علامة قيد المراجعة")}
                          </Button>
                        )}
                        
                        {feedback.status === 'reviewing' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusChange(feedback.id, 'in_progress')}
                            className="dark:border-gray-600 dark:text-gray-200"
                          >
                            {t("Mark as In Progress", "وضع علامة قيد التنفيذ")}
                          </Button>
                        )}
                        
                        {(feedback.status === 'completed' || feedback.status === 'in_progress') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusChange(feedback.id, 'archived')}
                            className="dark:border-gray-600 dark:text-gray-200"
                          >
                            <Archive className="w-4 h-4 mr-2" />
                            {t("Archive", "أرشفة")}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Response Dialog */}
        <Dialog open={showResponseDialog} onOpenChange={setShowResponseDialog}>
          <DialogContent className="max-w-2xl dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {t("Respond to Feedback", "الرد على الملاحظات")}
              </DialogTitle>
            </DialogHeader>
            {selectedFeedback && (
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    {t("Original Feedback:", "الملاحظات الأصلية:")}
                  </p>
                  <p className="text-sm text-gray-900 dark:text-white font-bold mb-2">
                    {selectedFeedback.subject}
                  </p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {selectedFeedback.feedback_text}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Your Response", "ردك")}
                  </label>
                  <Textarea
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    placeholder={t("Write your response here...", "اكتب ردك هنا...")}
                    className="h-32 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowResponseDialog(false);
                      setResponse("");
                    }}
                    className="dark:border-gray-600 dark:text-gray-200"
                  >
                    {t("Cancel", "إلغاء")}
                  </Button>
                  <Button
                    onClick={handleResponse}
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={!response.trim() || updateFeedbackMutation.isPending}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {updateFeedbackMutation.isPending
                      ? t("Sending...", "جاري الإرسال...")
                      : t("Send Response", "إرسال الرد")}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
