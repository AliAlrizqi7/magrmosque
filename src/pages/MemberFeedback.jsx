import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { submitFeedback, fetchFeedback } from "@/services/feedbackService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  MessageSquare, 
  Send, 
  CheckCircle, 
  Clock, 
  Lightbulb,
  Calendar,
  Building2,
  Users,
  BookMarked,
  Heart,
  Clock as PrayerClock,
  AlertCircle,
  FileText
} from "lucide-react";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";

export default function MemberFeedback() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [showNewFeedbackDialog, setShowNewFeedbackDialog] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [formData, setFormData] = useState({
    category: "app_features",
    subject: "",
    feedback_text: "",
    priority: "medium",
    anonymous: false
  });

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

  const { data: myFeedback = [] } = useQuery({
    queryKey: ['myFeedback'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchFeedback({ user_id: user.id }, 50);
    },
    enabled: !!user,
  });

  const submitFeedbackMutation = useMutation({
    mutationFn: (data) => submitFeedback(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myFeedback'] });
      setShowNewFeedbackDialog(false);
      setFormData({
        category: "app_features",
        subject: "",
        feedback_text: "",
        priority: "medium",
        anonymous: false
      });
      toast({
        title: t("Feedback submitted successfully!", "تم إرسال الملاحظات بنجاح!"),
        duration: 3000,
      });
    },
    onError: (error) => {
      console.error("Submit feedback error", error);
      toast({
        title: t("Could not submit feedback", "تعذر إرسال الملاحظات"),
        variant: "destructive",
        duration: 3500,
      });
    }
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const categories = [
    { 
      value: "app_features", 
      label: t("App Features", "مميزات التطبيق"),
      icon: FileText,
      color: "bg-blue-100 text-blue-700"
    },
    { 
      value: "event_suggestion", 
      label: t("Event Suggestion", "اقتراح فعالية"),
      icon: Calendar,
      color: "bg-purple-100 text-purple-700"
    },
    { 
      value: "mosque_services", 
      label: t("Mosque Services", "خدمات المسجد"),
      icon: Building2,
      color: "bg-emerald-100 text-emerald-700"
    },
    { 
      value: "community", 
      label: t("Community", "المجتمع"),
      icon: Users,
      color: "bg-orange-100 text-orange-700"
    },
    { 
      value: "halaqa", 
      label: t("Halaqa Program", "برنامج الحلقة"),
      icon: BookMarked,
      color: "bg-teal-100 text-teal-700"
    },
    { 
      value: "volunteering", 
      label: t("Volunteering", "التطوع"),
      icon: Heart,
      color: "bg-rose-100 text-rose-700"
    },
    { 
      value: "prayer_times", 
      label: t("Prayer Times", "أوقات الصلاة"),
      icon: PrayerClock,
      color: "bg-indigo-100 text-indigo-700"
    },
    { 
      value: "technical_issue", 
      label: t("Technical Issue", "مشكلة تقنية"),
      icon: AlertCircle,
      color: "bg-red-100 text-red-700"
    },
    { 
      value: "other", 
      label: t("Other", "أخرى"),
      icon: MessageSquare,
      color: "bg-gray-100 text-gray-700"
    }
  ];

  const statusColors = {
    new: "bg-blue-100 text-blue-700",
    reviewing: "bg-yellow-100 text-yellow-700",
    in_progress: "bg-purple-100 text-purple-700",
    completed: "bg-green-100 text-green-700",
    archived: "bg-gray-100 text-gray-700"
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) return;

    submitFeedbackMutation.mutate({
      ...formData,
      user_id: formData.anonymous ? null : user.id,
      user_name: formData.anonymous ? "Anonymous" : user.full_name,
      user_email: user.email,
      status: "new",
    });
  };

  const getCategoryIcon = (category) => {
    const cat = categories.find(c => c.value === category);
    return cat ? cat.icon : MessageSquare;
  };

  const getCategoryColor = (category) => {
    const cat = categories.find(c => c.value === category);
    return cat ? cat.color : "bg-gray-100 text-gray-700";
  };

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 p-8 md:p-12 shadow-2xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full -ml-48 -mb-48" />
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <MessageSquare className="w-10 h-10 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  {t("Share Your Feedback", "شارك ملاحظاتك")}
                </h1>
                <p className="text-blue-50 text-lg">
                  {t("Help us improve our mosque and community", "ساعدنا في تحسين مسجدنا ومجتمعنا")}
                </p>
              </div>
            </div>
            <Button
              onClick={() => setShowNewFeedbackDialog(true)}
              className="bg-white text-blue-600 hover:bg-blue-50 mt-4"
              size="lg"
            >
              <Send className="w-5 h-5 mr-2" />
              {t("Submit New Feedback", "إرسال ملاحظات جديدة")}
            </Button>
          </div>
        </div>

        {/* Quick Categories */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          {categories.slice(0, 5).map(cat => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.value}
                onClick={() => {
                  setFormData({ ...formData, category: cat.value });
                  setShowNewFeedbackDialog(true);
                }}
                className="p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-blue-400 hover:shadow-md transition-all text-center"
              >
                <Icon className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                <p className="text-sm font-semibold text-gray-900">{cat.label}</p>
              </button>
            );
          })}
        </div>

        {/* Info Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
            <CardContent className="p-6 text-center">
              <Lightbulb className="w-12 h-12 mx-auto mb-3 text-blue-600" />
              <h3 className="font-bold text-gray-900 mb-2">
                {t("Suggestions Welcome", "الاقتراحات موضع ترحيب")}
              </h3>
              <p className="text-sm text-gray-600">
                {t("Share your ideas for events, programs, or improvements", "شارك أفكارك للفعاليات والبرامج أو التحسينات")}
              </p>
            </CardContent>
          </Card>

          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
            <CardContent className="p-6 text-center">
              <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-600" />
              <h3 className="font-bold text-gray-900 mb-2">
                {t("We Listen", "نحن نستمع")}
              </h3>
              <p className="text-sm text-gray-600">
                {t("Every feedback is reviewed by our team", "يتم مراجعة كل ملاحظة من قبل فريقنا")}
              </p>
            </CardContent>
          </Card>

          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50">
            <CardContent className="p-6 text-center">
              <Users className="w-12 h-12 mx-auto mb-3 text-purple-600" />
              <h3 className="font-bold text-gray-900 mb-2">
                {t("Anonymous Option", "خيار مجهول")}
              </h3>
              <p className="text-sm text-gray-600">
                {t("Submit feedback anonymously if you prefer", "أرسل ملاحظاتك بشكل مجهول إذا أردت")}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* My Feedback History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              {t("My Feedback History", "سجل ملاحظاتي")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {myFeedback.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">
                  {t("You haven't submitted any feedback yet", "لم ترسل أي ملاحظات بعد")}
                </p>
                <Button
                  onClick={() => setShowNewFeedbackDialog(true)}
                  className="mt-4 bg-blue-600 hover:bg-blue-700"
                >
                  {t("Submit Your First Feedback", "أرسل أول ملاحظة")}
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {myFeedback.map(feedback => {
                  const Icon = getCategoryIcon(feedback.category);
                  const categoryInfo = categories.find(c => c.value === feedback.category);
                  
                  return (
                    <div
                      key={feedback.id}
                      onClick={() => setSelectedFeedback(feedback)}
                      className="p-4 border-2 border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="flex items-start gap-3 flex-1">
                          <div className={`p-2 rounded-lg ${getCategoryColor(feedback.category)}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-gray-900 mb-1">
                              {feedback.subject}
                            </h3>
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {feedback.feedback_text}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              <Badge className={getCategoryColor(feedback.category)}>
                                {categoryInfo?.label || feedback.category}
                              </Badge>
                              <Badge className={statusColors[feedback.status]}>
                                {feedback.status.replace('_', ' ')}
                              </Badge>
                              <span className="text-xs text-gray-500">
                                {format(new Date(feedback.created_date), "MMM d, yyyy")}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {feedback.admin_response && (
                        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-start gap-2 mb-2">
                            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-green-900">
                                {t("Response from", "رد من")} {feedback.responded_by_name}
                              </p>
                              <p className="text-sm text-green-800 mt-1">
                                {feedback.admin_response}
                              </p>
                              {feedback.response_date && (
                                <p className="text-xs text-green-600 mt-1">
                                  {format(new Date(feedback.response_date), "MMM d, yyyy 'at' h:mm a")}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {feedback.status === 'new' && (
                        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2">
                          <Clock className="w-4 h-4 text-blue-600" />
                          <p className="text-sm text-blue-800">
                            {t("Awaiting review by our team", "في انتظار المراجعة من فريقنا")}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* New Feedback Dialog */}
        <Dialog open={showNewFeedbackDialog} onOpenChange={setShowNewFeedbackDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {t("Submit Feedback", "إرسال ملاحظات")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Category", "الفئة")} *
                </label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => {
                      const Icon = cat.icon;
                      return (
                        <SelectItem key={cat.value} value={cat.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="w-4 h-4" />
                            {cat.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Subject", "الموضوع")} *
                </label>
                <Input
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder={t("Brief summary of your feedback", "ملخص موجز لملاحظاتك")}
                  required
                  className="dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Detailed Feedback", "الملاحظات التفصيلية")} *
                </label>
                <Textarea
                  value={formData.feedback_text}
                  onChange={(e) => setFormData({ ...formData, feedback_text: e.target.value })}
                  placeholder={t("Please provide as much detail as possible...", "يرجى تقديم أكبر قدر ممكن من التفاصيل...")}
                  className="h-32 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Priority", "الأولوية")}
                </label>
                <Select
                  value={formData.priority}
                  onValueChange={(value) => setFormData({ ...formData, priority: value })}
                >
                  <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">{t("Low", "منخفضة")}</SelectItem>
                    <SelectItem value="medium">{t("Medium", "متوسطة")}</SelectItem>
                    <SelectItem value="high">{t("High", "عالية")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="anonymous"
                  checked={formData.anonymous}
                  onChange={(e) => setFormData({ ...formData, anonymous: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="anonymous" className="text-sm text-gray-700 dark:text-gray-300">
                  {t("Submit anonymously", "إرسال بشكل مجهول")}
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowNewFeedbackDialog(false)}
                  className="dark:border-gray-600 dark:text-gray-200"
                >
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={submitFeedbackMutation.isPending}
                >
                  <Send className="w-4 h-4 mr-2" />
                  {submitFeedbackMutation.isPending
                    ? t("Submitting...", "جاري الإرسال...")
                    : t("Submit Feedback", "إرسال الملاحظات")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Feedback Details Dialog */}
        {selectedFeedback && (
          <Dialog open={!!selectedFeedback} onOpenChange={() => setSelectedFeedback(null)}>
            <DialogContent className="max-w-2xl dark:bg-gray-800">
              <DialogHeader>
                <DialogTitle className="dark:text-white">
                  {t("Feedback Details", "تفاصيل الملاحظات")}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {t("Subject:", "الموضوع:")}
                  </label>
                  <p className="text-gray-900 dark:text-white mt-1">{selectedFeedback.subject}</p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {t("Category:", "الفئة:")}
                  </label>
                  <div className="mt-1">
                    <Badge className={getCategoryColor(selectedFeedback.category)}>
                      {categories.find(c => c.value === selectedFeedback.category)?.label || selectedFeedback.category}
                    </Badge>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {t("Feedback:", "الملاحظات:")}
                  </label>
                  <p className="text-gray-900 dark:text-white mt-1 whitespace-pre-wrap">
                    {selectedFeedback.feedback_text}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {t("Status:", "الحالة:")}
                  </label>
                  <div className="mt-1">
                    <Badge className={statusColors[selectedFeedback.status]}>
                      {selectedFeedback.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>

                {selectedFeedback.admin_response && (
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <label className="text-sm font-semibold text-green-900 dark:text-green-400 mb-2 block">
                      {t("Response:", "الرد:")}
                    </label>
                    <p className="text-green-800 dark:text-green-300 whitespace-pre-wrap">
                      {selectedFeedback.admin_response}
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-500 mt-2">
                      {t("From:", "من:")} {selectedFeedback.responded_by_name} • {" "}
                      {selectedFeedback.response_date && format(new Date(selectedFeedback.response_date), "MMM d, yyyy")}
                    </p>
                  </div>
                )}

                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {t("Submitted:", "تم الإرسال:")} {format(new Date(selectedFeedback.created_date), "MMM d, yyyy 'at' h:mm a")}
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
