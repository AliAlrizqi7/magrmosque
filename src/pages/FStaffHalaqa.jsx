import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchAllHalaqaSessions,
  createHalaqaSession,
  updateHalaqaSession,
  deleteHalaqaSession,
  fetchLearningPaths,
} from "@/services/halaqaService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { BookMarked, Plus, Calendar, Clock, User, Star, Edit, Trash2, Users, TrendingUp, Globe, Lock, Save, Award } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SessionTemplateManager from "../components/halaqa/SessionTemplateManager";
import BulkSessionManager from "../components/halaqa/BulkSessionManager";
import QuranProgressMap from "../components/halaqa/QuranProgressMap";
import StudentProgressTracker from "../components/halaqa/StudentProgressTracker";
import CertificateGenerator from "../components/halaqa/CertificateGenerator";
import HomeworkManager from "../components/halaqa/HomeworkManager";

export default function FStaffHalaqa() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [showDialog, setShowDialog] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [viewMode, setViewMode] = useState("list");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showCertificateDialog, setShowCertificateDialog] = useState(false);
  const [certificateStudent, setCertificateStudent] = useState(null);
  
  const [formData, setFormData] = useState({
    session_mode: "one_on_one", visibility: "private", title_en: "", title_ar: "",
    description_en: "", description_ar: "", student_id: "", scheduled_date: "",
    duration_minutes: 30, session_type: "memorization", gender_restriction: "female",
    max_participants: 1, surah: "", verses_assigned: "", instructor_notes: "",
    meeting_link: "", location: "", waitlist_enabled: false
  });

  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: sessions = [] } = useQuery({
    queryKey: ['femaleSessions'],
    queryFn: () => fetchAllHalaqaSessions({ instructor_id: user?.id, gender: 'female' }),
    enabled: !!user,
  });

  const { data: students = [] } = useQuery({
    queryKey: ['femaleStudents'],
    queryFn: async () => {
      // TODO: load female students from Firestore users collection
      return [];
    },
    enabled: !!user,
  });

  const { data: studentProgress } = useQuery({
    queryKey: ['studentProgress', selectedStudent?.id],
    queryFn: async () => {
      if (!selectedStudent?.id) return null;
      const records = await fetchLearningPaths({ student_id: selectedStudent.id });
      return records[0] || null;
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

  const createMutation = useMutation({
    mutationFn: (data) => createHalaqaSession({
      ...data,
      instructor_id: user.id,
      instructor_name: user.full_name,
      status: 'scheduled',
      gender: 'female',
      current_participants: data.session_mode === 'group' ? 0 : 1
    }, user.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['femaleSessions'] });
      setShowDialog(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateHalaqaSession(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['femaleSessions'] });
      setShowDialog(false);
      setEditingSession(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteHalaqaSession(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['femaleSessions'] }),
  });

  const resetForm = () => {
    setFormData({
      session_mode: "one_on_one", visibility: "private", title_en: "", title_ar: "",
      description_en: "", description_ar: "", student_id: "", scheduled_date: "",
      duration_minutes: 30, session_type: "memorization", gender_restriction: "female",
      max_participants: 1, surah: "", verses_assigned: "", instructor_notes: "",
      meeting_link: "", location: "", waitlist_enabled: false
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const selectedStudent = students.find(s => s.id === formData.student_id);
    const sessionData = {
      ...formData, student_name: selectedStudent?.full_name || "",
      scheduled_date: formData.scheduled_date ? new Date(formData.scheduled_date).toISOString() : null
    };
    if (editingSession) {
      updateMutation.mutate({ id: editingSession.id, data: sessionData });
    } else {
      createMutation.mutate(sessionData);
    }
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
      scheduled_date: session.scheduled_date?.slice(0, 16) || "",
      duration_minutes: session.duration_minutes || 30,
      session_type: session.session_type || "memorization",
      gender_restriction: "female",
      max_participants: session.max_participants || 1,
      surah: session.surah || "",
      verses_assigned: session.verses_assigned || "",
      instructor_notes: session.instructor_notes || "",
      meeting_link: session.meeting_link || "",
      location: session.location || "",
      waitlist_enabled: session.waitlist_enabled || false
    });
    setShowDialog(true);
  };

  const applyTemplate = (template) => {
    setFormData({
      ...formData,
      session_mode: template.session_mode,
      session_type: template.session_type,
      duration_minutes: template.duration_minutes,
      max_participants: template.max_participants,
      title_en: template.title_en || "",
      title_ar: template.title_ar || "",
      description_en: template.description_en || "",
      description_ar: template.description_ar || ""
    });
    setShowDialog(true);
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const statusColors = {
    scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-200",
    in_progress: "bg-yellow-100 text-yellow-700 dark:bg-yellow-800 dark:text-yellow-200",
    completed: "bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200",
    cancelled: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
  };

  const uniqueStudents = Array.from(new Set(sessions.map(s => s.student_id).filter(Boolean)))
    .map(studentId => {
      const session = sessions.find(s => s.student_id === studentId);
      return session ? { id: studentId, full_name: session.student_name } : null;
    }).filter(Boolean);

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t("Sisters Halaqa", "حلقة الأخوات")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Manage Quran sessions for sisters", "إدارة جلسات القرآن للأخوات")}
            </p>
          </div>
          <Button onClick={() => { resetForm(); setShowDialog(true); }} className="bg-purple-600 hover:bg-purple-700">
            <Plus className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
            {t("New Session", "جلسة جديدة")}
          </Button>
        </div>

        <SessionTemplateManager user={user} language={language} onApplyTemplate={applyTemplate} />
        {sessions.length > 0 && <BulkSessionManager sessions={sessions} language={language} />}

        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex gap-2 flex-wrap">
              <Button variant={viewMode === "list" ? "default" : "outline"} onClick={() => setViewMode("list")}
                className={viewMode === "list" ? "bg-purple-600 hover:bg-purple-700" : "dark:border-gray-600 dark:text-gray-300"}>
                {t("List", "القائمة")}
              </Button>
              <Button variant={viewMode === "progress" ? "default" : "outline"} onClick={() => setViewMode("progress")}
                className={viewMode === "progress" ? "bg-purple-600 hover:bg-purple-700" : "dark:border-gray-600 dark:text-gray-300"}>
                {t("Progress", "التقدم")}
              </Button>
              <Button variant={viewMode === "homework" ? "default" : "outline"} onClick={() => setViewMode("homework")}
                className={viewMode === "homework" ? "bg-purple-600 hover:bg-purple-700" : "dark:border-gray-600 dark:text-gray-300"}>
                {t("Homework", "الواجبات")}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4 text-center">
              <BookMarked className="w-8 h-8 mx-auto text-purple-600 dark:text-purple-400 mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{sessions.length}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">{t("Total", "الإجمالي")}</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4 text-center">
              <Star className="w-8 h-8 mx-auto text-green-600 dark:text-green-400 mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{sessions.filter(s => s.status === 'completed').length}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">{t("Completed", "مكتملة")}</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4 text-center">
              <Users className="w-8 h-8 mx-auto text-pink-600 dark:text-pink-400 mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{uniqueStudents.length}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">{t("Students", "طالبات")}</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4 text-center">
              <Globe className="w-8 h-8 mx-auto text-blue-600 dark:text-blue-400 mb-2" />
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{sessions.filter(s => s.visibility === 'public').length}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">{t("Public", "عامة")}</p>
            </CardContent>
          </Card>
        </div>

        {viewMode === "progress" && (
          <div className="space-y-6">
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <label className="font-semibold text-gray-700 dark:text-gray-300">
                    {t("Select Student:", "اختر الطالبة:")}
                  </label>
                  <Select value={selectedStudent?.id || ""} onValueChange={(value) => {
                    const student = uniqueStudents.find(s => s.id === value);
                    setSelectedStudent(student);
                  }}>
                    <SelectTrigger className="w-64 dark:bg-gray-700 text-gray-900 dark:text-white dark:border-gray-600">
                      <SelectValue placeholder={t("Select", "اختر")}>
                        {selectedStudent?.full_name}
                      </SelectValue>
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
              </>
            )}
          </div>
        )}

        {viewMode === "homework" && (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="dark:text-white">{t("Homework", "الواجبات")}</CardTitle>
            </CardHeader>
            <CardContent>
              {sessions.filter(s => s.student_id).slice(0, 10).map(session => (
                <div key={session.id}>
                  <h4 className="font-bold text-gray-900 dark:text-white mb-2">{session.student_name}</h4>
                  <HomeworkManager sessionId={session.id} studentId={session.student_id}
                    user={user} language={language} userRole="instructor" />
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {viewMode === "list" && (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="dark:text-white">{t("Sessions", "الجلسات")}</CardTitle>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <div className="text-center py-12">
                  <BookMarked className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">{t("No sessions yet", "لا توجد جلسات بعد")}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sessions.map(session => (
                    <div key={session.id} className="p-4 border dark:border-gray-700 rounded-lg hover:shadow-md transition">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-800 rounded-lg flex items-center justify-center">
                              <User className="w-5 h-5 text-purple-600 dark:text-purple-300" />
                            </div>
                            <div>
                              <h3 className="font-bold text-gray-900 dark:text-white">
                                {session.session_mode === 'group' 
                                  ? (language === "en" ? session.title_en : session.title_ar || session.title_en)
                                  : session.student_name}
                              </h3>
                              <div className="flex gap-2">
                                <Badge variant="outline" className="text-xs dark:border-gray-600">
                                  {session.session_mode === 'group' ? t("Group", "مجموعة") : t("1-on-1", "فردي")}
                                </Badge>
                                {session.visibility === 'public' && (
                                  <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-200 text-xs">
                                    {t("Public", "عام")}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {session.surah && <p><strong>{t("Surah:", "السورة:")}</strong> {session.surah}</p>}
                            {session.scheduled_date && <p>📅 {format(new Date(session.scheduled_date), "MMM d, h:mm a")}</p>}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Badge className={statusColors[session.status]}>
                            {t(session.status === 'scheduled' ? 'Scheduled' : session.status === 'completed' ? 'Completed' : session.status,
                               session.status === 'scheduled' ? 'مجدولة' : session.status === 'completed' ? 'مكتملة' : session.status)}
                          </Badge>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEdit(session)} className="dark:border-gray-600">
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => {
                              if (confirm(t("Delete?", "حذف؟"))) deleteMutation.mutate(session.id);
                            }} className="text-red-600 dark:text-red-400">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {editingSession ? t("Edit", "تعديل") : t("New Session", "جلسة جديدة")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Session Mode", "نمط الجلسة")} *
                  </label>
                  <Select value={formData.session_mode} onValueChange={(value) => setFormData({...formData, session_mode: value, max_participants: value === 'group' ? 10 : 1})}>
                    <SelectTrigger className="dark:bg-gray-700 text-gray-900 dark:text-white dark:border-gray-600">
                      <SelectValue placeholder={t("Select mode", "اختر النمط")}>
                        {formData.session_mode === 'one_on_one' ? t("1-on-1", "فردي") : t("Group", "مجموعة")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one_on_one">{t("1-on-1", "فردي")}</SelectItem>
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
                        {formData.visibility === 'private' ? t("Private", "خاص") : t("Public", "عام")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="private">{t("Private", "خاص")}</SelectItem>
                      <SelectItem value="public">{t("Public", "عام")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {formData.session_mode === 'one_on_one' && (
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Student", "الطالبة")}
                  </label>
                  <Select value={formData.student_id} onValueChange={(value) => setFormData({...formData, student_id: value})}>
                    <SelectTrigger className="dark:bg-gray-700 text-gray-900 dark:text-white dark:border-gray-600">
                      <SelectValue placeholder={t("Select student", "اختر الطالبة")}>
                        {formData.student_id ? students.find(s => s.id === formData.student_id)?.full_name : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {students.map(s => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {formData.session_mode === 'group' && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Title (English)", "العنوان (إنجليزي)")}
                    </label>
                    <Input value={formData.title_en} onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                      placeholder={t("Group session title", "عنوان الجلسة الجماعية")} className="dark:bg-gray-700 dark:text-white" />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Title (Arabic)", "العنوان (عربي)")}
                    </label>
                    <Input value={formData.title_ar} onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
                      placeholder={t("Group session title", "عنوان الجلسة الجماعية")} dir="rtl" className="dark:bg-gray-700 dark:text-white" />
                  </div>
                </div>
              )}
              
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Scheduled Date & Time", "تاريخ ووقت الجلسة")} *
                </label>
                <Input type="datetime-local" value={formData.scheduled_date}
                  onChange={(e) => setFormData({...formData, scheduled_date: e.target.value})} required
                  className="dark:bg-gray-700 dark:text-white dark:[color-scheme:dark]" />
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
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowDialog(false)} className="dark:border-gray-600 dark:text-gray-300">
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
                  {editingSession ? t("Update", "تحديث") : t("Create", "إنشاء")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {showCertificateDialog && certificateStudent && user && (
          <CertificateGenerator student={certificateStudent} instructor={user} language={language}
            onClose={() => { setShowCertificateDialog(false); setCertificateStudent(null); }} />
        )}
      </div>
    </div>
  );
}
