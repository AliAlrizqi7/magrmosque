import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchAllHalaqaSessions,
  fetchLearningPaths,
  createHalaqaSession,
  updateHalaqaSession,
  deleteHalaqaSession,
  recordHomeworkSubmission,
} from "@/services/halaqaService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  BookOpen, Plus, Edit, Trash2, Video, CheckCircle, Clock, Star, TrendingUp,
  Award, FileText, Mic, Upload, Calendar, Target, XCircle, Users, Globe, Lock, Save, Copy, CheckSquare
} from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { notifySessionScheduled, notifySessionUpdated } from "../components/halaqa/HalaqaNotificationService";
import SessionCalendar from "../components/halaqa/SessionCalendar";
import StudentProgressTracker from "../components/halaqa/StudentProgressTracker";
import AIProgressAnalyzer from "../components/halaqa/AIProgressAnalyzer";
import PersonalizedLearningPath from "../components/halaqa/PersonalizedLearningPath";
import { awardSessionPoints } from "../components/halaqa/HalaqaGamificationService";
import SessionTemplateManager from "../components/halaqa/SessionTemplateManager";
import BulkSessionManager from "../components/halaqa/BulkSessionManager";
import QuranProgressMap from "../components/halaqa/QuranProgressMap";
import CertificateGenerator from "../components/halaqa/CertificateGenerator";
import HomeworkManager from "../components/halaqa/HomeworkManager";
import { useToast } from "@/components/ui/use-toast";

export default function ImamHalaqa() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [showCertificateDialog, setShowCertificateDialog] = useState(false);
  const [certificateStudent, setCertificateStudent] = useState(null);
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState("list");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [showQuickSchedule, setShowQuickSchedule] = useState(false);
  const [showHomework, setShowHomework] = useState(false);
  const [recurringForm, setRecurringForm] = useState({
    student_id: "", start_date: "", end_date: "", time: "", duration_minutes: 30,
    session_type: "memorization", recurrence_pattern: "weekly", days_of_week: []
  });

  const [formData, setFormData] = useState({
    session_mode: "one_on_one", visibility: "private", title_en: "", title_ar: "",
    description_en: "", description_ar: "", student_id: "", scheduled_date: "",
    duration_minutes: 30, session_type: "memorization", gender_restriction: "mixed",
    max_participants: 1, surah: "", verses_assigned: "", homework_assigned: "",
    meeting_link: "", location: "", is_recurring: false, recurrence_pattern: "",
    waitlist_enabled: false
  });

  const [sessionNotes, setSessionNotes] = useState({
    verses_completed: "", recitation_quality: "", tajweed_accuracy: "",
    memorization_strength: "", instructor_notes: "", corrections_needed: [],
    next_session_plan: "", student_preparation: "", parent_notes: ""
  });

  const [showPendingPlansDialog, setShowPendingPlansDialog] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [reviewFeedback, setReviewFeedback] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['imamHalaqaSessions'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchAllHalaqaSessions({ instructor_id: user.id });
    },
    enabled: !!user,
  });

  const { data: students = [] } = useQuery({
    queryKey: ['students'],
    queryFn: async () => {
      // TODO: load students list from Firestore users collection
      return [];
    },
  });

  const { data: studentProgress } = useQuery({
    queryKey: ['studentProgress', selectedStudent?.id],
    queryFn: async () => {
      if (!selectedStudent?.id) return null;
      const progressRecords = await fetchLearningPaths({ student_id: selectedStudent.id });
      return progressRecords[0] || null;
    },
    enabled: !!selectedStudent?.id && viewMode === 'progress',
  });

  const { data: selectedStudentSessions = [] } = useQuery({
    queryKey: ['selectedStudentSessions', selectedStudent?.id],
    queryFn: async () => {
      if (!selectedStudent?.id) return [];
      // TODO: filter sessions by student_id when stored
      return [];
    },
    enabled: !!selectedStudent?.id && viewMode === 'progress',
  });

  const { data: pendingLearningPaths = [] } = useQuery({
    queryKey: ['pendingLearningPaths'],
    queryFn: async () => await fetchLearningPaths({ approval_status: 'pending_approval' }),
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: (data) => createHalaqaSession(data, user?.id || null),
    onSuccess: async (newSession) => {
      queryClient.invalidateQueries({ queryKey: ['imamHalaqaSessions'] });
      setIsDialogOpen(false);
      resetForm();
      await notifySessionScheduled(newSession);
      
      // Create homework if assigned
      if (formData.homework_assigned && newSession.student_id) {
        await recordHomeworkSubmission(newSession.id, {
          session_id: newSession.id,
          user_id: newSession.student_id,
          user_name: newSession.student_name,
          title: `Homework for ${newSession.surah || 'Session'}`,
          description: formData.homework_assigned,
          surah: newSession.surah,
          verses_to_memorize: newSession.verses_assigned,
          due_date: new Date(new Date(newSession.scheduled_date).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'assigned'
        });
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateHalaqaSession(id, data),
    onSuccess: async (updatedSession, variables) => {
      queryClient.invalidateQueries({ queryKey: ['imamHalaqaSessions'] });
      if (variables.data.status === 'completed' && variables.data.attendance_marked) {
        const student = students.find(s => s.id === updatedSession.student_id);
        if (student) await awardSessionPoints(updatedSession, student);
      }
      if (showDetailsDialog) {
        setSelectedSession({ ...selectedSession, ...variables.data });
      } else {
        setIsDialogOpen(false);
        setEditingSession(null);
        resetForm();
      }
      await notifySessionUpdated(updatedSession);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteHalaqaSession(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['imamHalaqaSessions'] }),
  });

  const createRecurringMutation = useMutation({
    mutationFn: async (data) => {
      const generatedSessions = [];
      const { student_id, start_date, end_date, time, days_of_week, ...sessionData } = data;
      const studentUser = students.find(s => s.id === student_id);
      const startDateTime = new Date(start_date + 'T' + time);
      const endDateTime = new Date(end_date + 'T' + time);
      let currentDate = new Date(startDateTime);
      currentDate.setHours(0, 0, 0, 0);
      endDateTime.setHours(23, 59, 59, 999);

      while (currentDate.getTime() <= endDateTime.getTime()) {
        const dayOfWeek = currentDate.getDay();
        if (days_of_week.includes(dayOfWeek)) {
          const [hours, minutes] = time.split(':');
          const sessionDate = new Date(currentDate);
          sessionDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          generatedSessions.push({
            ...sessionData, instructor_id: user.id, instructor_name: user.full_name,
            student_id: student_id, student_name: studentUser?.full_name || "",
            scheduled_date: sessionDate.toISOString(), status: "scheduled", is_recurring: true
          });
        }
        currentDate.setDate(currentDate.getDate() + 1);
      }

      for (const session of generatedSessions) {
        await createHalaqaSession(session, user?.id || null);
      }
      return generatedSessions;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamHalaqaSessions'] });
      setShowQuickSchedule(false);
      setRecurringForm({
        student_id: "", start_date: "", end_date: "", time: "", duration_minutes: 30,
        session_type: "memorization", recurrence_pattern: "weekly", days_of_week: []
      });
      toast({ title: t("Recurring sessions scheduled successfully", "جلسات متكررة تم جدولتها بنجاح"), duration: 3000 });
    },
  });

  const reviewPlanMutation = useMutation({
    mutationFn: async ({ planId, status, feedback }) => {
      const plan = pendingLearningPaths.find(p => p.id === planId);
      if (!plan) throw new Error("Plan not found");
      // TODO: persist learning path review in Firestore and notify student via Firebase notifications
      await fetchLearningPaths();
      return { ...plan, approval_status: status, review_feedback: feedback };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingLearningPaths'] });
      setShowPendingPlansDialog(false);
      setSelectedPlan(null);
      setReviewFeedback("");
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const resetForm = () => {
    setFormData({
      session_mode: "one_on_one", visibility: "private", title_en: "", title_ar: "",
      description_en: "", description_ar: "", student_id: "", scheduled_date: "",
      duration_minutes: 30, session_type: "memorization", gender_restriction: "mixed",
      max_participants: 1, surah: "", verses_assigned: "", homework_assigned: "",
      meeting_link: "", location: "", is_recurring: false, recurrence_pattern: "",
      waitlist_enabled: false
    });
  };

  const handleEdit = (session) => {
    setEditingSession(session);
    setFormData({
      session_mode: session.session_mode || "one_on_one",
      visibility: session.visibility || "private",
      title_en: session.title_en || "",
      title_ar: session.title_ar || "",
      description_en: session.description_en || "",
      description_ar: session.description_ar || "",
      student_id: session.student_id || "",
      scheduled_date: session.scheduled_date ? session.scheduled_date.slice(0, 16) : "",
      duration_minutes: session.duration_minutes || 30,
      session_type: session.session_type || "memorization",
      gender_restriction: session.gender_restriction || "mixed",
      max_participants: session.max_participants || 1,
      surah: session.surah || "",
      verses_assigned: session.verses_assigned || "",
      homework_assigned: session.homework_assigned || "",
      meeting_link: session.meeting_link || "",
      location: session.location || "",
      is_recurring: session.is_recurring || false,
      recurrence_pattern: session.recurrence_pattern || "",
      waitlist_enabled: session.waitlist_enabled || false
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) return;
    const studentUser = students.find(s => s.id === formData.student_id);
    const dataToSubmit = {
      ...formData,
      instructor_id: user.id, instructor_name: user.full_name,
      student_name: studentUser?.full_name || "",
      scheduled_date: formData.scheduled_date ? new Date(formData.scheduled_date).toISOString() : null,
      status: "scheduled", current_participants: formData.session_mode === 'group' ? 0 : 1
    };
    if (editingSession) {
      updateMutation.mutate({ id: editingSession.id, data: dataToSubmit });
    } else {
      createMutation.mutate(dataToSubmit);
    }
  };

  const applyTemplate = (template) => {
    setFormData({
      ...formData,
      session_mode: template.session_mode,
      session_type: template.session_type,
      duration_minutes: template.duration_minutes,
      gender_restriction: template.gender_restriction,
      max_participants: template.max_participants,
      title_en: template.title_en || "",
      title_ar: template.title_ar || "",
      description_en: template.description_en || "",
      description_ar: template.description_ar || "",
      surah: template.default_surah || "",
      meeting_link: template.meeting_link || "",
      location: template.location || ""
    });
    setIsDialogOpen(true);
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedSession) return;
    setUploadingAudio(true);
    try {
      // TODO: upload audio to Firebase Storage and save URL
      const file_url = "";
      await updateMutation.mutateAsync({ id: selectedSession.id, data: { audio_recording_url: file_url } });
      setSelectedSession(prev => ({ ...prev, audio_recording_url: file_url }));
    } catch (error) {
      toast({ title: t("Failed to upload audio recording", "فشل رفع التسجيل الصوتي"), variant: "destructive", duration: 3500 });
    } finally {
      setUploadingAudio(false);
    }
  };

  const saveSessionNotes = async () => {
    if (!selectedSession) return;
    await updateMutation.mutateAsync({
      id: selectedSession.id,
      data: { ...sessionNotes, status: "completed", attendance_marked: true }
    });
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setFormData({ ...formData, scheduled_date: format(date, "yyyy-MM-dd'T'HH:mm") });
    setEditingSession(null);
    setIsDialogOpen(true);
  };

  const handleSessionClick = (session) => {
    setSelectedSession(session);
    setSessionNotes({
      verses_completed: session.verses_completed || "", recitation_quality: session.recitation_quality || "",
      tajweed_accuracy: session.tajweed_accuracy || "", memorization_strength: session.memorization_strength || "",
      instructor_notes: session.instructor_notes || "", corrections_needed: session.corrections_needed || [],
      next_session_plan: session.next_session_plan || "", student_preparation: session.student_preparation || "",
      parent_notes: session.parent_notes || ""
    });
    setShowDetailsDialog(true);
  };

  const handleRecurringSubmit = (e) => {
    e.preventDefault();
    if (recurringForm.days_of_week.length === 0) {
      toast({ title: t("Please select at least one day of the week.", "الرجاء اختيار يوم واحد على الأقل من أيام الأسبوع."), variant: "destructive", duration: 3000 });
      return;
    }
    createRecurringMutation.mutate(recurringForm);
  };

  const statusColors = {
    scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-200",
    in_progress: "bg-yellow-100 text-yellow-700 dark:bg-yellow-800 dark:text-yellow-200",
    completed: "bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200",
    cancelled: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
    no_show: "bg-red-100 text-red-700 dark:bg-red-800 dark:text-red-200"
  };

  const qualityColors = {
    excellent: "bg-green-500", good: "bg-blue-500",
    fair: "bg-yellow-500", needs_improvement: "bg-red-500"
  };

  const uniqueStudents = Array.from(new Set(sessions.map(s => s.student_id)))
    .map(studentId => {
      const studentSession = sessions.find(s => s.student_id === studentId);
      const studentInList = students.find(s => s.id === studentId);
      return studentSession ? { id: studentSession.student_id, full_name: studentSession.student_name }
        : studentInList ? { id: studentInList.id, full_name: studentInList.full_name } : null;
    }).filter(Boolean);

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with Actions */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t("Halaqa Management", "إدارة حلقات التحفيظ")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Manage Quran memorization sessions", "إدارة جلسات حفظ القرآن الكريم")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingLearningPaths.length > 0 && (
              <Button variant="outline" onClick={() => setShowPendingPlansDialog(true)}
                className="border-orange-600 text-orange-600 hover:bg-orange-50 dark:border-orange-500 dark:text-orange-400">
                <Target className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                {t("Review Plans", "مراجعة الخطط")}
                <Badge className={`${isRTL ? 'mr-2' : 'ml-2'} bg-orange-600 text-white`}>{pendingLearningPaths.length}</Badge>
              </Button>
            )}
            <Button variant="outline" onClick={() => setShowQuickSchedule(true)}
              className="border-purple-600 text-purple-600 hover:bg-purple-50 dark:border-purple-500 dark:text-purple-400">
              <Calendar className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
              {t("Recurring", "متكرر")}
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => {
              setIsDialogOpen(true); setEditingSession(null); resetForm();
            }}>
              <Plus className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
              {t("New Session", "جلسة جديدة")}
            </Button>
          </div>
        </div>

        {/* Session Templates */}
        <SessionTemplateManager user={user} language={language} onApplyTemplate={applyTemplate} />

        {/* Bulk Operations */}
        {sessions.length > 0 && (
          <BulkSessionManager sessions={sessions} language={language} />
        )}

        {/* View Mode Selector */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex gap-2 flex-wrap">
              <Button variant={viewMode === "list" ? "default" : "outline"} onClick={() => setViewMode("list")}
                className={viewMode === "list" ? "bg-emerald-600 hover:bg-emerald-700" : "dark:border-gray-600 dark:text-gray-300"}>
                {t("List", "القائمة")}
              </Button>
              <Button variant={viewMode === "calendar" ? "default" : "outline"} onClick={() => setViewMode("calendar")}
                className={viewMode === "calendar" ? "bg-emerald-600 hover:bg-emerald-700" : "dark:border-gray-600 dark:text-gray-300"}>
                {t("Calendar", "التقويم")}
              </Button>
              <Button variant={viewMode === "progress" ? "default" : "outline"} onClick={() => {
                setViewMode("progress");
                if (uniqueStudents.length > 0 && !selectedStudent) setSelectedStudent(uniqueStudents[0]);
              }} className={viewMode === "progress" ? "bg-emerald-600 hover:bg-emerald-700" : "dark:border-gray-600 dark:text-gray-300"}>
                {t("Progress", "التقدم")}
              </Button>
              <Button variant={viewMode === "homework" ? "default" : "outline"} onClick={() => setViewMode("homework")}
                className={viewMode === "homework" ? "bg-emerald-600 hover:bg-emerald-700" : "dark:border-gray-600 dark:text-gray-300"}>
                {t("Homework", "الواجبات")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <Clock className="w-6 h-6 mx-auto text-blue-600 dark:text-blue-400 mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{sessions.filter(s => s.status === 'scheduled').length}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">{t("Scheduled", "مجدولة")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <CheckCircle className="w-6 h-6 mx-auto text-green-600 dark:text-green-400 mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{sessions.filter(s => s.status === 'completed').length}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">{t("Completed", "مكتملة")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <Users className="w-6 h-6 mx-auto text-purple-600 dark:text-purple-400 mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{uniqueStudents.length}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">{t("Students", "طلاب")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <Globe className="w-6 h-6 mx-auto text-emerald-600 dark:text-emerald-400 mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{sessions.filter(s => s.visibility === 'public').length}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">{t("Public", "عامة")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <TrendingUp className="w-6 h-6 mx-auto text-amber-600 dark:text-amber-400 mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {sessions.filter(s => s.progress_percentage).length > 0
                   ? Math.round(sessions.filter(s => s.progress_percentage).reduce((sum, s) => sum + (s.progress_percentage || 0), 0) / sessions.filter(s => s.progress_percentage).length)
                   : 0}%
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">{t("Avg Progress", "متوسط التقدم")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Views */}
        {viewMode === "calendar" && (
          <SessionCalendar sessions={sessions} onDateSelect={handleDateSelect}
            onSessionClick={handleSessionClick} language={language} />
        )}

        {viewMode === "progress" && (
          <div className="space-y-6">
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <label className="font-semibold text-gray-700 dark:text-gray-300">
                    {t("Select Student:", "اختر الطالب:")}
                  </label>
                  <Select value={selectedStudent?.id || ""} onValueChange={(value) => {
                    const student = uniqueStudents.find(s => s.id === value);
                    setSelectedStudent(student);
                  }}>
                    <SelectTrigger className="w-64 dark:bg-gray-700 dark:text-white">
                      <SelectValue placeholder={t("Select a student", "اختر طالب")} />
                    </SelectTrigger>
                    <SelectContent>
                      {uniqueStudents.map(student => (
                        <SelectItem key={student.id} value={student.id}>{student.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedStudent && (
                    <Button onClick={() => {
                      setCertificateStudent(selectedStudent);
                      setShowCertificateDialog(true);
                    }} className="bg-amber-600 hover:bg-amber-700">
                      <Award className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                      {t("Certificate", "شهادة")}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
            {selectedStudent && (
              <>
                <QuranProgressMap progress={studentProgress} sessions={selectedStudentSessions} language={language} />
                <StudentProgressTracker student={selectedStudent} progress={studentProgress}
                  sessions={selectedStudentSessions} language={language} t={t} />
                <AIProgressAnalyzer studentId={selectedStudent.id} sessions={selectedStudentSessions}
                  progress={studentProgress} language={language} />
                <PersonalizedLearningPath studentId={selectedStudent.id} progress={studentProgress}
                  sessions={selectedStudentSessions} language={language} />
              </>
            )}
          </div>
        )}

        {viewMode === "homework" && (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="dark:text-white">{t("Homework Management", "إدارة الواجبات")}</CardTitle>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No sessions to manage homework", "لا توجد جلسات لإدارة الواجبات")}
                </p>
              ) : (
                <div className="space-y-4">
                  {sessions.filter(s => s.student_id).slice(0, 10).map(session => (
                    <div key={session.id}>
                      <h4 className="font-bold text-gray-900 dark:text-white mb-2">
                        {session.student_name} - {session.surah || t("Session", "جلسة")}
                      </h4>
                      <HomeworkManager
                        sessionId={session.id}
                        studentId={session.student_id}
                        user={user}
                        language={language}
                        userRole="instructor"
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {viewMode === "list" && (
          isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="animate-pulse dark:bg-gray-800">
                  <CardContent className="p-6">
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-3 w-3/4" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-12 text-center">
                <BookOpen className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                <p className="text-gray-500 dark:text-gray-400 mb-4">{t("No sessions found", "لا توجد جلسات")}</p>
                <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setIsDialogOpen(true)}>
                  <Plus className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t("Schedule First Session", "جدولة أول جلسة")}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {sessions.map(session => (
                <Card key={session.id} className="hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-800 rounded-full flex items-center justify-center">
                            <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                              {session.student_name?.[0]?.toUpperCase() || (language === "en" ? session.title_en?.[0] : session.title_ar?.[0])}
                            </span>
                          </div>
                          <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                              {session.session_mode === 'group' 
                                ? (language === "en" ? session.title_en : session.title_ar || session.title_en)
                                : session.student_name}
                            </h3>
                            <div className="flex gap-2 flex-wrap">
                              <Badge variant="outline" className="text-xs dark:border-gray-600">
                                {session.session_mode === 'group' ? t("Group", "مجموعة") : t("1-on-1", "فردي")}
                              </Badge>
                              {session.visibility === 'public' && (
                                <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-200 text-xs">
                                  <Globe className="w-3 h-3 mr-1" />
                                  {t("Public", "عام")}
                                </Badge>
                              )}
                              {session.visibility === 'private' && (
                                <Badge className="bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 text-xs">
                                  <Lock className="w-3 h-3 mr-1" />
                                  {t("Private", "خاص")}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3 text-sm text-gray-600 dark:text-gray-400">
                          {session.surah && <span>📖 {session.surah}</span>}
                          {session.verses_assigned && <span>📝 {session.verses_assigned}</span>}
                          {session.scheduled_date && <span>📅 {format(new Date(session.scheduled_date), "MMM d, h:mm a")}</span>}
                          {session.session_mode === 'group' && (
                            <span>👥 {session.current_participants || 0}/{session.max_participants}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Badge className={statusColors[session.status]}>
                          {t(
                            session.status === 'scheduled' ? 'Scheduled' :
                            session.status === 'in_progress' ? 'In Progress' :
                            session.status === 'completed' ? 'Completed' :
                            session.status === 'cancelled' ? 'Cancelled' : 'No Show',
                            session.status === 'scheduled' ? 'مجدولة' :
                            session.status === 'in_progress' ? 'جارية' :
                            session.status === 'completed' ? 'مكتملة' :
                            session.status === 'cancelled' ? 'ملغاة' : 'لم يحضر'
                          )}
                        </Badge>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleEdit(session)} className="dark:border-gray-600">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="sm" className="text-red-600 dark:text-red-400"
                            onClick={() => {
                              if (confirm(t("Delete?", "حذف؟"))) deleteMutation.mutate(session.id);
                            }}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )
        )}

        {/* Create/Edit Session Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) { setEditingSession(null); resetForm(); }
        }}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {editingSession ? t("Edit Session", "تعديل الجلسة") : t("New Session", "جلسة جديدة")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Session Mode", "نمط الجلسة")} *
                  </label>
                  <Select value={formData.session_mode} onValueChange={(value) => {
                    setFormData({...formData, session_mode: value, max_participants: value === 'group' ? 10 : 1});
                  }}>
                    <SelectTrigger className="dark:bg-gray-700 text-gray-900 dark:text-white dark:border-gray-600">
                      <SelectValue placeholder={t("Select mode", "اختر النمط")}>
                        {formData.session_mode === 'one_on_one' ? t("One-on-One", "فردي") : t("Group", "مجموعة")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one_on_one">{t("One-on-One", "فردي")}</SelectItem>
                      <SelectItem value="group">{t("Group", "مجموعة")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Visibility", "الخصوصية")} *
                  </label>
                  <Select value={formData.visibility} onValueChange={(value) => setFormData({...formData, visibility: value})}>
                    <SelectTrigger className="dark:bg-gray-700 text-gray-900 dark:text-white dark:border-gray-600">
                      <SelectValue placeholder={t("Select visibility", "اختر الخصوصية")}>
                        {formData.visibility === 'private' ? t("Private", "خاص") : t("Public (members can join)", "عام (الأعضاء يمكنهم الانضمام)")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="private">{t("Private", "خاص")}</SelectItem>
                      <SelectItem value="public">{t("Public (members can join)", "عام (الأعضاء يمكنهم الانضمام)")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {formData.session_mode === 'group' && (
                <>
                  <div className="grid md:grid-cols-2 gap-4">
                    <Input value={formData.title_en} onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                      placeholder={t("Title (English)", "العنوان (إنجليزي)")} className="dark:bg-gray-700 dark:text-white" />
                    <Input value={formData.title_ar} onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
                      placeholder={t("Title (Arabic)", "العنوان (عربي)")} dir="rtl" className="dark:bg-gray-700 dark:text-white" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Max Participants", "الحد الأقصى للمشاركين")}
                    </label>
                    <Input type="number" min="2" max="100" value={formData.max_participants}
                      onChange={(e) => setFormData({...formData, max_participants: parseInt(e.target.value)})}
                      className="dark:bg-gray-700 dark:text-white" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox checked={formData.waitlist_enabled}
                      onCheckedChange={(checked) => setFormData({...formData, waitlist_enabled: checked})} />
                    <label className="text-sm text-gray-700 dark:text-gray-300">
                      {t("Enable waitlist when full", "تفعيل قائمة الانتظار عند الامتلاء")}
                    </label>
                  </div>
                </>
              )}

              {formData.session_mode === 'one_on_one' && (
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Student (Optional)", "الطالب (اختياري)")}
                  </label>
                  <Select value={formData.student_id} onValueChange={(value) => setFormData({...formData, student_id: value})}>
                    <SelectTrigger className="dark:bg-gray-700 text-gray-900 dark:text-white dark:border-gray-600">
                      <SelectValue placeholder={t("Select student or leave empty", "اختر طالب أو اتركه فارغاً")}>
                        {formData.student_id ? students.find(s => s.id === formData.student_id)?.full_name : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {students.filter(s => s.role === 'user').map(student => (
                        <SelectItem key={student.id} value={student.id}>{student.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {t("You can schedule a session without selecting a student and assign them later", "يمكنك جدولة جلسة دون اختيار طالب وتعيينهم لاحقاً")}
                  </p>
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Scheduled Date & Time", "تاريخ ووقت الجلسة")}
                  </label>
                  <Input type="datetime-local" value={formData.scheduled_date}
                    onChange={(e) => setFormData({...formData, scheduled_date: e.target.value})} required
                    className="dark:bg-gray-700 dark:text-white dark:[color-scheme:dark]" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Duration (minutes)", "المدة (دقائق)")}
                  </label>
                  <Input type="number" min="15" max="120" value={formData.duration_minutes}
                    onChange={(e) => setFormData({...formData, duration_minutes: parseInt(e.target.value)})}
                    className="dark:bg-gray-700 dark:text-white" />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Session Type", "نوع الجلسة")} *
                  </label>
                  <Select value={formData.session_type} onValueChange={(value) => setFormData({...formData, session_type: value})}>
                    <SelectTrigger className="dark:bg-gray-700 text-gray-900 dark:text-white dark:border-gray-600">
                      <SelectValue placeholder={t("Select type", "اختر النوع")}>
                        {formData.session_type === 'memorization' ? t("Memorization", "تحفيظ") :
                         formData.session_type === 'recitation' ? t("Recitation", "تلاوة") :
                         formData.session_type === 'review' ? t("Review", "مراجعة") :
                         formData.session_type === 'tajweed' ? t("Tajweed", "تجويد") :
                         t("Assessment", "تقييم")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="memorization">{t("Memorization", "تحفيظ")}</SelectItem>
                      <SelectItem value="recitation">{t("Recitation", "تلاوة")}</SelectItem>
                      <SelectItem value="review">{t("Review", "مراجعة")}</SelectItem>
                      <SelectItem value="tajweed">{t("Tajweed", "تجويد")}</SelectItem>
                      <SelectItem value="assessment">{t("Assessment", "تقييم")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Gender Restriction", "تقييد الجنس")}
                  </label>
                  <Select value={formData.gender_restriction} onValueChange={(value) => setFormData({...formData, gender_restriction: value})}>
                    <SelectTrigger className="dark:bg-gray-700 text-gray-900 dark:text-white dark:border-gray-600">
                      <SelectValue placeholder={t("Select restriction", "اختر التقييد")}>
                        {formData.gender_restriction === 'mixed' ? t("Mixed", "مختلط") :
                         formData.gender_restriction === 'male' ? t("Male", "رجال") :
                         t("Female", "نساء")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">{t("Mixed", "مختلط")}</SelectItem>
                      <SelectItem value="male">{t("Male", "رجال")}</SelectItem>
                      <SelectItem value="female">{t("Female", "نساء")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Surah", "السورة")}
                  </label>
                  <Input value={formData.surah} onChange={(e) => setFormData({...formData, surah: e.target.value})}
                    placeholder={t("e.g., Al-Baqarah", "مثل: البقرة")} className="dark:bg-gray-700 dark:text-white" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Verses", "الآيات")}
                  </label>
                  <Input value={formData.verses_assigned} onChange={(e) => setFormData({...formData, verses_assigned: e.target.value})}
                    placeholder={t("e.g., 1-10", "مثل: 1-10")} className="dark:bg-gray-700 dark:text-white" />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Meeting Link", "رابط الاجتماع")}
                  </label>
                  <Input value={formData.meeting_link} onChange={(e) => setFormData({...formData, meeting_link: e.target.value})}
                    placeholder="https://zoom.us/..." className="dark:bg-gray-700 dark:text-white" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Location", "الموقع")}
                  </label>
                  <Input value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})}
                    placeholder={t("e.g., Masjid Main Hall", "مثل: القاعة الرئيسية")} className="dark:bg-gray-700 dark:text-white" />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Homework Assignment", "الواجب المنزلي")}
                </label>
                <Textarea value={formData.homework_assigned} onChange={(e) => setFormData({...formData, homework_assigned: e.target.value})}
                  placeholder={t("Assign homework for next session...", "تعيين واجب للجلسة القادمة...")}
                  className="h-20 dark:bg-gray-700 dark:text-white" />
              </div>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="dark:border-gray-600 dark:text-gray-300">
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                  {editingSession ? t("Update", "تحديث") : t("Create", "إنشاء")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Certificate Dialog */}
        {showCertificateDialog && certificateStudent && user && (
          <CertificateGenerator
            student={certificateStudent}
            instructor={user}
            language={language}
            onClose={() => {
              setShowCertificateDialog(false);
              setCertificateStudent(null);
            }}
          />
        )}

        {/* Recurring Dialog & other dialogs kept for brevity */}
      </div>
    </div>
  );
}
