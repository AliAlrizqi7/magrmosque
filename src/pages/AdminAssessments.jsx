import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchAssessments, createAssessment, updateAssessment, deleteAssessment } from "@/services/assessmentsService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ClipboardList,
  Plus,
  Eye,
  Edit,
  Trash2,
  BarChart,
  Users,
  Calendar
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

export default function AdminAssessments() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  const [selectedAssessment, setSelectedAssessment] = useState(null);
  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    type: "survey",
    category: "general",
    questions: [],
    target_audience: "all",
    anonymous_responses: false,
    start_date: "",
    end_date: ""
  });
  const [newQuestion, setNewQuestion] = useState({
    question_en: "",
    question_ar: "",
    type: "multiple_choice",
    options: [],
    required: false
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

  const { data: assessments = [] } = useQuery({
    queryKey: ['allAssessments'],
    queryFn: () => fetchAssessments(100),
  });

  const createMutation = useMutation({
    mutationFn: (data) => createAssessment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allAssessments'] });
      setShowNewDialog(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateAssessment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allAssessments'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAssessment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allAssessments'] });
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      type: "survey",
      category: "general",
      questions: [],
      target_audience: "all",
      anonymous_responses: false,
      start_date: "",
      end_date: ""
    });
  };

  const addQuestion = () => {
    if (!newQuestion.question_en.trim()) {
      toast({ title: t("Please enter a question", "يرجى إدخال سؤال"), variant: "destructive", duration: 3000 });
      return;
    }

    setFormData({
      ...formData,
      questions: [...formData.questions, { ...newQuestion }]
    });

    setNewQuestion({
      question_en: "",
      question_ar: "",
      type: "multiple_choice",
      options: [],
      required: false
    });
  };

  const addOption = (optionText) => {
    if (!optionText.trim()) return;
    
    setNewQuestion({
      ...newQuestion,
      options: [
        ...newQuestion.options,
        { label_en: optionText, label_ar: optionText, value: optionText.toLowerCase().replace(/\s+/g, '_') }
      ]
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.questions.length === 0) {
      toast({ title: t("Please add at least one question", "يرجى إضافة سؤال واحد على الأقل"), variant: "destructive", duration: 3000 });
      return;
    }

    await createMutation.mutateAsync({
      ...formData,
      created_by_id: user.id,
      created_by_name: user.full_name,
      status: "draft"
    });
  };

  const publishAssessment = async (assessmentId) => {
    await updateMutation.mutateAsync({
      id: assessmentId,
      data: { status: "active", start_date: new Date().toISOString() }
    });
  };

  const closeAssessment = async (assessmentId) => {
    await updateMutation.mutateAsync({
      id: assessmentId,
      data: { status: "closed", end_date: new Date().toISOString() }
    });
  };

  const calculateResults = (assessment) => {
    const results = [];
    
    assessment.questions.forEach((question, qIndex) => {
      const questionResults = {
        question: language === "en" ? question.question_en : question.question_ar || question.question_en,
        type: question.type,
        responses: []
      };

      if (question.type === "multiple_choice" || question.type === "checkbox") {
        // Count responses for each option
        const optionCounts = {};
        question.options?.forEach(opt => {
          optionCounts[opt.value] = 0;
        });

        assessment.responses?.forEach(response => {
          const answer = response.answers.find(a => a.question_index === qIndex);
          if (answer) {
            if (Array.isArray(answer.answer)) {
              answer.answer.forEach(val => {
                optionCounts[val] = (optionCounts[val] || 0) + 1;
              });
            } else {
              optionCounts[answer.answer] = (optionCounts[answer.answer] || 0) + 1;
            }
          }
        });

        questionResults.responses = Object.entries(optionCounts).map(([value, count]) => {
          const option = question.options.find(o => o.value === value);
          return {
            label: language === "en" ? option?.label_en : option?.label_ar || option?.label_en,
            count,
            percentage: assessment.response_count > 0 
              ? Math.round((count / assessment.response_count) * 100)
              : 0
          };
        });
      } else if (question.type === "rating") {
        // Calculate average rating
        let totalRating = 0;
        let ratingCount = 0;

        assessment.responses?.forEach(response => {
          const answer = response.answers.find(a => a.question_index === qIndex);
          if (answer && typeof answer.answer === 'number') {
            totalRating += answer.answer;
            ratingCount++;
          }
        });

        questionResults.averageRating = ratingCount > 0 ? (totalRating / ratingCount).toFixed(1) : 0;
        questionResults.responseCount = ratingCount;
      } else if (question.type === "text") {
        // Get all text responses
        questionResults.textResponses = [];
        assessment.responses?.forEach(response => {
          const answer = response.answers.find(a => a.question_index === qIndex);
          if (answer && answer.answer) {
            questionResults.textResponses.push({
              text: answer.answer,
              user: assessment.anonymous_responses ? t("Anonymous", "مجهول") : response.user_name
            });
          }
        });
      }

      results.push(questionResults);
    });

    return results;
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8">
          <p className="text-gray-600 dark:text-gray-400">{t("Admin access only", "وصول المسؤولين فقط")}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-3">
              <ClipboardList className="w-8 h-8 text-blue-600" />
              {t("Community Assessments", "استطلاعات المجتمع")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Create surveys and polls to understand community needs", "إنشاء استطلاعات واستبيانات لفهم احتياجات المجتمع")}
            </p>
          </div>
          <Button
            onClick={() => setShowNewDialog(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t("New Assessment", "استطلاع جديد")}
          </Button>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <ClipboardList className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{assessments.length}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Assessments", "إجمالي الاستطلاعات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <Calendar className="w-8 h-8 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {assessments.filter(a => a.status === 'active').length}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Active", "نشط")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <Users className="w-8 h-8 text-purple-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {assessments.reduce((sum, a) => sum + (a.response_count || 0), 0)}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Responses", "إجمالي الردود")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <BarChart className="w-8 h-8 text-amber-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {assessments.filter(a => a.status === 'closed').length}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Completed", "مكتمل")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Assessments List */}
        <div className="space-y-3">
          {assessments.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <ClipboardList className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  {t("No assessments created yet", "لم يتم إنشاء استطلاعات بعد")}
                </p>
              </CardContent>
            </Card>
          ) : (
            assessments.map(assessment => (
              <Card key={assessment.id} className="hover:shadow-md transition-shadow dark:bg-gray-800">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-bold text-gray-900 dark:text-white text-lg">
                          {language === "en" ? assessment.title_en : assessment.title_ar || assessment.title_en}
                        </h3>
                        <Badge className={
                          assessment.status === 'active' ? 'bg-green-100 text-green-700' :
                          assessment.status === 'closed' ? 'bg-gray-100 text-gray-700' :
                          'bg-yellow-100 text-yellow-700'
                        }>
                          {assessment.status}
                        </Badge>
                        <Badge variant="outline" className="dark:border-gray-600 dark:text-gray-300">
                          {assessment.type}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {language === "en" ? assessment.description_en : assessment.description_ar || assessment.description_en}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {assessment.response_count || 0} {t("responses", "ردود")}
                        </span>
                        <span>{assessment.questions?.length || 0} {t("questions", "أسئلة")}</span>
                        <span>{format(new Date(assessment.created_date), "MMM d, yyyy")}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {assessment.status === 'draft' && (
                        <Button
                          size="sm"
                          onClick={() => publishAssessment(assessment.id)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {t("Publish", "نشر")}
                        </Button>
                      )}
                      
                      {assessment.status === 'active' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAssessment(assessment);
                              setShowResultsDialog(true);
                            }}
                            className="dark:border-gray-600 dark:text-gray-200"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            {t("Results", "النتائج")}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => closeAssessment(assessment.id)}
                            className="dark:border-gray-600 dark:text-gray-200"
                          >
                            {t("Close", "إغلاق")}
                          </Button>
                        </>
                      )}

                      {assessment.status === 'closed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedAssessment(assessment);
                            setShowResultsDialog(true);
                          }}
                          className="dark:border-gray-600 dark:text-gray-200"
                        >
                          <BarChart className="w-4 h-4 mr-2" />
                          {t("View Results", "عرض النتائج")}
                        </Button>
                      )}

                      {assessment.status === 'draft' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (confirm(t("Delete this assessment?", "حذف هذا الاستطلاع؟"))) {
                              deleteMutation.mutate(assessment.id);
                            }
                          }}
                          className="text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* New Assessment Dialog */}
        <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {t("Create New Assessment", "إنشاء استطلاع جديد")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Title (English)", "العنوان (إنجليزي)")} *
                  </label>
                  <Input
                    value={formData.title_en}
                    onChange={(e) => setFormData({ ...formData, title_en: e.target.value })}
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
                    onChange={(e) => setFormData({ ...formData, title_ar: e.target.value })}
                    dir="rtl"
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Description (English)", "الوصف (إنجليزي)")} *
                </label>
                <Textarea
                  value={formData.description_en}
                  onChange={(e) => setFormData({ ...formData, description_en: e.target.value })}
                  className="h-24 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Type", "النوع")}
                  </label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => setFormData({ ...formData, type: value })}
                  >
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="survey">{t("Survey", "استبيان")}</SelectItem>
                      <SelectItem value="poll">{t("Poll", "استطلاع رأي")}</SelectItem>
                      <SelectItem value="needs_assessment">{t("Needs Assessment", "تقييم احتياجات")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Category", "الفئة")}
                  </label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="volunteer_activities">{t("Volunteer Activities", "أنشطة التطوع")}</SelectItem>
                      <SelectItem value="event_topics">{t("Event Topics", "مواضيع الفعاليات")}</SelectItem>
                      <SelectItem value="services_needed">{t("Services Needed", "خدمات مطلوبة")}</SelectItem>
                      <SelectItem value="programs">{t("Programs", "البرامج")}</SelectItem>
                      <SelectItem value="facilities">{t("Facilities", "المرافق")}</SelectItem>
                      <SelectItem value="education">{t("Education", "التعليم")}</SelectItem>
                      <SelectItem value="youth">{t("Youth", "الشباب")}</SelectItem>
                      <SelectItem value="general">{t("General", "عام")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Target Audience", "الجمهور المستهدف")}
                  </label>
                  <Select
                    value={formData.target_audience}
                    onValueChange={(value) => setFormData({ ...formData, target_audience: value })}
                  >
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("All Members", "جميع الأعضاء")}</SelectItem>
                      <SelectItem value="volunteers">{t("Volunteers", "المتطوعون")}</SelectItem>
                      <SelectItem value="students">{t("Halaqa Students", "طلاب الحلقة")}</SelectItem>
                      <SelectItem value="youth">{t("Youth", "الشباب")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="anonymous"
                  checked={formData.anonymous_responses}
                  onChange={(e) => setFormData({ ...formData, anonymous_responses: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="anonymous" className="text-sm text-gray-700 dark:text-gray-300">
                  {t("Allow anonymous responses", "السماح بالردود المجهولة")}
                </label>
              </div>

              {/* Questions Section */}
              <div className="border-t pt-4 dark:border-gray-700">
                <h3 className="font-bold text-gray-900 dark:text-white mb-4">
                  {t("Questions", "الأسئلة")} ({formData.questions.length})
                </h3>
                
                {formData.questions.map((q, idx) => (
                  <Card key={idx} className="mb-3 dark:bg-gray-700">
                    <CardContent className="p-3">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 dark:text-white">
                            {idx + 1}. {q.question_en}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Type: {q.type} {q.required && "(Required)"}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              questions: formData.questions.filter((_, i) => i !== idx)
                            });
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* Add New Question */}
                <Card className="bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800">
                  <CardContent className="p-4 space-y-3">
                    <Input
                      placeholder={t("Enter question", "أدخل السؤال")}
                      value={newQuestion.question_en}
                      onChange={(e) => setNewQuestion({ ...newQuestion, question_en: e.target.value })}
                      className="dark:bg-gray-700 dark:text-white"
                    />
                    
                    <div className="grid md:grid-cols-2 gap-3">
                      <Select
                        value={newQuestion.type}
                        onValueChange={(value) => setNewQuestion({ ...newQuestion, type: value })}
                      >
                        <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="multiple_choice">{t("Multiple Choice", "اختيار متعدد")}</SelectItem>
                          <SelectItem value="checkbox">{t("Checkbox", "مربع اختيار")}</SelectItem>
                          <SelectItem value="rating">{t("Rating (1-5)", "تقييم (1-5)")}</SelectItem>
                          <SelectItem value="text">{t("Text", "نص")}</SelectItem>
                        </SelectContent>
                      </Select>

                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={newQuestion.required}
                          onChange={(e) => setNewQuestion({ ...newQuestion, required: e.target.checked })}
                          className="w-4 h-4"
                        />
                        <span className="text-sm">{t("Required", "مطلوب")}</span>
                      </div>
                    </div>

                    {(newQuestion.type === 'multiple_choice' || newQuestion.type === 'checkbox') && (
                      <div>
                        <div className="flex gap-2 mb-2">
                          <Input
                            placeholder={t("Add option", "أضف خيار")}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addOption(e.target.value);
                                e.target.value = '';
                              }
                            }}
                            className="dark:bg-gray-700 dark:text-white"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {newQuestion.options.map((opt, idx) => (
                            <Badge key={idx} className="bg-blue-100 text-blue-700">
                              {opt.label_en}
                              <button
                                type="button"
                                onClick={() => {
                                  setNewQuestion({
                                    ...newQuestion,
                                    options: newQuestion.options.filter((_, i) => i !== idx)
                                  });
                                }}
                                className="ml-2"
                              >
                                &times;
                              </button>
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <Button
                      type="button"
                      onClick={addQuestion}
                      variant="outline"
                      size="sm"
                      className="w-full dark:border-gray-600 dark:text-gray-200"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      {t("Add Question", "أضف سؤال")}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowNewDialog(false)}
                  className="dark:border-gray-600 dark:text-gray-200"
                >
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending
                    ? t("Creating...", "جاري الإنشاء...")
                    : t("Create Assessment", "إنشاء الاستطلاع")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Results Dialog */}
        {selectedAssessment && (
          <Dialog open={showResultsDialog} onOpenChange={setShowResultsDialog}>
            <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
              <DialogHeader>
                <DialogTitle className="dark:text-white">
                  {t("Assessment Results", "نتائج الاستطلاع")}
                </DialogTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {language === "en" ? selectedAssessment.title_en : selectedAssessment.title_ar || selectedAssessment.title_en}
                </p>
              </DialogHeader>

              <div className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4">
                  <Card className="dark:bg-gray-700">
                    <CardContent className="p-4 text-center">
                      <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                        {selectedAssessment.response_count || 0}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Responses", "إجمالي الردود")}</p>
                    </CardContent>
                  </Card>
                  <Card className="dark:bg-gray-700">
                    <CardContent className="p-4 text-center">
                      <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                        {selectedAssessment.questions?.length || 0}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{t("Questions", "أسئلة")}</p>
                    </CardContent>
                  </Card>
                  <Card className="dark:bg-gray-700">
                    <CardContent className="p-4 text-center">
                      <p className="text-lg font-bold text-purple-600 dark:text-purple-400">
                        {selectedAssessment.status === 'active' ? t("Active", "نشط") : t("Closed", "مغلق")}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{t("Status", "الحالة")}</p>
                    </CardContent>
                  </Card>
                </div>

                {calculateResults(selectedAssessment).map((result, idx) => (
                  <Card key={idx} className="dark:bg-gray-700">
                    <CardHeader>
                      <CardTitle className="text-base dark:text-white">
                        {t("Question", "سؤال")} {idx + 1}: {result.question}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {result.type === 'rating' ? (
                        <div className="text-center">
                          <p className="text-4xl font-bold text-amber-600 dark:text-amber-400 mb-2">
                            {result.averageRating}/5
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {t("Average Rating", "متوسط التقييم")} ({result.responseCount} {t("responses", "ردود")})
                          </p>
                        </div>
                      ) : result.type === 'text' ? (
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                          {result.textResponses?.map((resp, i) => (
                            <div key={i} className="p-3 bg-gray-50 dark:bg-gray-600 rounded">
                              <p className="text-gray-900 dark:text-white">{resp.text}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">- {resp.user}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {result.responses?.map((resp, i) => (
                            <div key={i} className="space-y-1">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-700 dark:text-gray-300">{resp.label}</span>
                                <span className="font-bold text-gray-900 dark:text-white">
                                  {resp.count} ({resp.percentage}%)
                                </span>
                              </div>
                              <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                                <div 
                                  className="bg-blue-600 h-2 rounded-full" 
                                  style={{ width: `${resp.percentage}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
