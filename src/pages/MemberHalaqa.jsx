
import React, { useState, useEffect, useMemo } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchActiveHalaqaSessions,
  fetchEnrollmentsByUser,
  fetchLearningPaths,
  enrollStudent,
  updateHalaqaSession,
} from "@/services/halaqaService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Users, Video, Calendar, Clock, CheckCircle, BookMarked, MessageCircle, Target, Download } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ChatBox from "../components/chat/ChatBox";
import MemberWeeklyPlanCreator from "../components/halaqa/MemberWeeklyPlanCreator";
import { useToast } from "@/components/ui/use-toast";


export default function MemberHalaqa() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const queryClient = useQueryClient();
  const [showChat, setShowChat] = useState(false);
  const [selectedSessionForChat, setSelectedSessionForChat] = useState(null);
  const [chatRoomId, setChatRoomId] = useState(null);
  const [showPlanCreator, setShowPlanCreator] = useState(false);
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
    queryKey: ['halaqaSessions'],
    queryFn: () => fetchActiveHalaqaSessions({ status: 'scheduled' }),
  });

  const { data: mySessions = [] } = useQuery({
    queryKey: ['myHalaqaSessions'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchEnrollmentsByUser(user.id);
    },
    enabled: !!user,
  });

  const { data: myLearningPaths = [] } = useQuery({
    queryKey: ['myLearningPaths', user?.id],
    queryFn: async () => {
      if (!user) return [];
      return await fetchLearningPaths({ student_id: user.id });
    },
    enabled: !!user,
  });

  const { data: sessionChatRoom } = useQuery({
    queryKey: ['sessionChatRoom', selectedSessionForChat?.id],
    queryFn: async () => {
      // TODO: load chat room for session from Firebase chat service
      return null;
    },
    enabled: !!selectedSessionForChat,
  });

  useEffect(() => {
    if (sessionChatRoom) {
      setChatRoomId(sessionChatRoom.id);
    } else {
        setChatRoomId(null);
    }
  }, [sessionChatRoom]);

  const joinMutation = useMutation({
    mutationFn: async (data) => {
      await enrollStudent(data.session_id, data.user_id, data);
      const session = sessions.find(s => s.id === data.session_id);
      if (session) {
        await updateHalaqaSession(session.id, {
          current_participants: (session.current_participants || 0) + 1
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myHalaqaSessions'] });
      queryClient.invalidateQueries({ queryKey: ['halaqaSessions'] });
      toast({ title: t("Joined halaqa", "تم الانضمام للحلقة"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Join halaqa error", error);
      const message = error?.message?.toLowerCase().includes("full")
        ? t("Sorry, session is full", "عذراً، الحلقة ممتلئة")
        : t("Could not join halaqa", "تعذر الانضمام للحلقة");
      toast({ title: message, variant: "destructive", duration: 3500 });
    }
  });

  // Derived state for upcoming joined sessions
  const upcomingJoinedSessions = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize to start of day
    return mySessions
        .map(participation => {
            const session = sessions.find(s => s.id === participation.session_id);
            return session ? { participation, session } : null;
        })
        .filter(Boolean) // Remove nulls
        .filter(item => new Date(item.session.scheduled_date) >= today)
        .sort((a, b) => new Date(a.session.scheduled_date) - new Date(b.session.scheduled_date))
        .map(item => item.session); // We only need the session object for the new card's details
  }, [mySessions, sessions]);

  const exportToCalendar = (session) => {
    const startDate = new Date(session.scheduled_date);
    const endDate = new Date(startDate.getTime() + (session.duration_minutes || 30) * 60 * 1000);

    const formatICSDate = (date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const title = language === "en" 
      ? `Halaqa Session with ${session.instructor_name}` 
      : `جلسة حلقة مع ${session.instructor_name}`;

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//MAGR Masjid//Community Portal//EN
BEGIN:VEVENT
UID:${session.id}@magr.org
DTSTAMP:${formatICSDate(new Date())}
DTSTART:${formatICSDate(startDate)}
DTEND:${formatICSDate(endDate)}
SUMMARY:${title}
DESCRIPTION:Session Type: ${session.session_type}${session.surah ? `\\nSurah: ${session.surah}` : ''}
LOCATION:${session.location || session.meeting_link || 'MAGR Masjid'}
STATUS:CONFIRMED
BEGIN:VALARM
TRIGGER:-PT30M
DESCRIPTION:Halaqa session in 30 minutes
ACTION:DISPLAY
END:VALARM
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.download = `halaqa_session_${session.id}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleJoin = (session) => {
    if (!user) return;

    if (session.current_participants >= session.max_participants) {
      toast({
        title: t("Sorry, session is full", "عذراً، الحلقة ممتلئة"),
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    joinMutation.mutate({
      session_id: session.id,
      user_id: user.id,
      user_name: user.full_name,
      joined_at: new Date().toISOString(),
      attendance_status: "registered"
    });
  };

  const hasJoined = (sessionId) => {
    return mySessions.some(p => p.session_id === sessionId);
  };

  const getMyParticipation = (sessionId) => {
    return mySessions.find(p => p.session_id === sessionId);
  };

  const statusColors = {
    scheduled: "bg-blue-100 text-blue-700",
    live: "bg-red-100 text-red-700",
    completed: "bg-green-100 text-green-700",
  };

  const attendanceColors = {
    registered: "bg-blue-100 text-blue-700",
    present: "bg-green-100 text-green-700",
    absent: "bg-red-100 text-red-700",
    late: "bg-yellow-100 text-yellow-700",
  };

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t("My Halaqa Sessions", "جلساتي في الحلقة")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {t("Track your Quran memorization journey", "تتبع رحلتك في حفظ القرآن")}
          </p>
        </div>

        {/* Create Weekly Plan Button */}
        <div className="flex justify-end">
          <Button
            onClick={() => setShowPlanCreator(!showPlanCreator)}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            <Target className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
            {t("Create Weekly Plan", "إنشاء خطة أسبوعية")}
          </Button>
        </div>

        {/* Plan Creator */}
        {showPlanCreator && user && (
          <MemberWeeklyPlanCreator
            user={user}
            language={language}
            onSubmit={() => {
              setShowPlanCreator(false);
              queryClient.invalidateQueries({ queryKey: ['myLearningPaths'] });
            }}
          />
        )}

        {/* My Learning Plans */}
        {myLearningPaths.length > 0 && (
          <Card className="border-purple-200 bg-purple-50 dark:bg-purple-900/20 dark:border-purple-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-300">
                <Calendar className="w-5 h-5" />
                {t("My Learning Plans", "خططي التعليمية")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {myLearningPaths.map(path => (
                <div key={path.id} className="p-4 bg-white dark:bg-gray-700 rounded-lg border-2 border-purple-200 dark:border-purple-700">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white">
                        {path.path_duration_weeks} {t("Week Plan", "أسبوع")}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {format(new Date(path.start_date), "MMM d")} - {format(new Date(path.end_date), "MMM d, yyyy")}
                      </p>
                      {path.created_by_type === 'member' && (
                        <Badge className="mt-2 bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-200 text-xs">
                          {t("Self-Created", "إنشاء ذاتي")}
                        </Badge>
                      )}
                    </div>
                    <Badge className={
                      path.approval_status === 'approved' ? "bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200" :
                      path.approval_status === 'pending_approval' ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-800 dark:text-yellow-200" :
                      path.approval_status === 'rejected' ? "bg-red-100 text-red-700 dark:bg-red-800 dark:text-red-200" :
                      path.approval_status === 'needs_revision' ? "bg-orange-100 text-orange-700 dark:bg-orange-800 dark:text-orange-200" :
                      "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                    }>
                      {path.approval_status === 'approved' ? t("Approved", "موافق عليه") :
                       path.approval_status === 'pending_approval' ? t("Pending", "قيد الانتظار") :
                       path.approval_status === 'rejected' ? t("Rejected", "مرفوض") :
                       path.approval_status === 'needs_revision' ? t("Needs Revision", "يحتاج مراجعة") :
                       t("Draft", "مسودة")}
                    </Badge>
                  </div>
                  
                  {path.review_feedback && (
                    <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <p className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-1">
                        {t("Imam's Feedback:", "ملاحظات الإمام:")}
                      </p>
                      <p className="text-sm text-blue-800 dark:text-blue-300">{path.review_feedback}</p>
                    </div>
                  )}

                  {path.weekly_plan && path.weekly_plan.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs text-gray-600 dark:text-gray-400 font-semibold mb-2">
                        {t("Plan Overview:", "نظرة عامة على الخطة:")}
                      </p>
                      <div className="space-y-1">
                        {path.weekly_plan.slice(0, 3).map((w, i) => (
                          <p key={i} className="text-xs text-gray-600 dark:text-gray-400">
                            • {t("Week", "الأسبوع")} {w.week_number}: {w.surah_focus} ({w.verses_range})
                          </p>
                        ))}
                        {path.weekly_plan.length > 3 && (
                          <p className="text-xs text-gray-500 dark:text-gray-500 italic">
                            {t(`+ ${path.weekly_plan.length - 3} more weeks`, `+ ${path.weekly_plan.length - 3} أسابيع أخرى`)}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Upcoming Sessions */}
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 dark:border-emerald-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300">
              <Calendar className="w-5 h-5" />
              {t("Upcoming Sessions", "الجلسات القادمة")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingJoinedSessions.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-6">
                  {t("No upcoming sessions scheduled", "لا توجد جلسات قادمة مجدولة")}
                </p>
              ) : (
                upcomingJoinedSessions.map(session => (
                  <div key={session.id} className="p-4 bg-white dark:bg-gray-700 rounded-lg border-2 border-emerald-200 dark:border-emerald-700">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-bold text-gray-900 dark:text-white">
                          {t("Session with", "جلسة مع")} {session.instructor_name}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {format(new Date(session.scheduled_date), "EEEE, MMM d, yyyy 'at' h:mm a")}
                        </p>
                        {session.surah && (
                          <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">
                            📖 {session.surah} {session.verses_assigned && `(${session.verses_assigned})`}
                          </p>
                        )}
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-800 dark:text-emerald-200">
                        {t(
                          session.session_type === 'memorization' ? 'Memorization' :
                          session.session_type === 'recitation' ? 'Recitation' :
                          session.session_type === 'review' ? 'Review' :
                          session.session_type === 'tajweed' ? 'Tajweed' : 'Assessment',
                          session.session_type === 'memorization' ? 'تحفيظ' :
                          session.session_type === 'recitation' ? 'تلاوة' :
                          session.session_type === 'review' ? 'مراجعة' :
                          session.session_type === 'tajweed' ? 'تجويد' : 'تقييم'
                        )}
                      </Badge>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => exportToCalendar(session)}
                        className="flex-1 dark:border-gray-600"
                      >
                        <Download className={`w-3 h-3 ${isRTL ? 'ml-1' : 'mr-1'}`} />
                        {t("Add to Calendar", "أضف للتقويم")}
                      </Button>
                      {session.meeting_link && (
                        <a href={session.meeting_link} target="_blank" rel="noopener noreferrer" className="flex-1">
                          <Button size="sm" variant="outline" className="w-full dark:border-gray-600">
                            {t("Join Online", "انضم عبر الإنترنت")}
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* My Sessions */}
        {mySessions.length > 0 && (
          <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 dark:border-emerald-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300">
                <BookMarked className="w-5 h-5" />
                {t("My Sessions", "حلقاتي")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {mySessions.map(participation => {
                const session = sessions.find(s => s.id === participation.session_id);
                if (!session) return null;

                return (
                  <Card key={participation.id} className="border-emerald-200 dark:bg-gray-700 dark:border-emerald-700">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900 dark:text-white mb-1">
                            {language === "en" ? session.title_en : session.title_ar || session.title_en}
                          </h3>
                          <div className="flex flex-wrap gap-2 text-sm text-gray-600 dark:text-gray-400 mb-2">
                            {session.surah && <span>📖 {session.surah}</span>}
                            {session.verses && <span>📝 {t("Verses", "الآيات")}: {session.verses}</span>}
                            {session.scheduled_date && (
                              <span>📅 {format(new Date(session.scheduled_date), "MMM d, h:mm a")}</span>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Badge className={attendanceColors[participation.attendance_status]}>
                              {t(
                                participation.attendance_status === 'registered' ? 'Registered' :
                                participation.attendance_status === 'present' ? 'Present' :
                                participation.attendance_status === 'absent' ? 'Absent' : 'Late',
                                participation.attendance_status === 'registered' ? 'مسجل' :
                                participation.attendance_status === 'present' ? 'حاضر' :
                                participation.attendance_status === 'absent' ? 'غائب' : 'متأخر'
                              )}
                            </Badge>
                            <Badge className={statusColors[session.status]}>
                              {t(
                                session.status === 'scheduled' ? 'Scheduled' :
                                session.status === 'live' ? 'Live' : 'Completed',
                                session.status === 'scheduled' ? 'مجدول' :
                                session.status === 'live' ? 'مباشر' : 'مكتمل'
                              )}
                            </Badge>
                          </div>
                          
                          {participation.progress_notes && (
                            <div className="mt-3 p-3 bg-white dark:bg-gray-600 rounded-lg border border-emerald-200 dark:border-emerald-700">
                              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                                {t("Progress Notes:", "ملاحظات التقدم:")}
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">{participation.progress_notes}</p>
                            </div>
                          )}
                          
                          {participation.instructor_feedback && (
                            <div className="mt-2 p-3 bg-white dark:bg-gray-600 rounded-lg border border-blue-200 dark:border-blue-700">
                              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">
                                {t("Instructor Feedback:", "ملاحظات المعلم:")}
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">{participation.instructor_feedback}</p>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          {session.meeting_link && session.status === 'live' && (
                            <Button asChild className="bg-red-600 hover:bg-red-700">
                              <a href={session.meeting_link} target="_blank" rel="noopener noreferrer">
                                <Video className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                                {t("Join Now", "انضم الآن")}
                              </a>
                            </Button>
                          )}
                          {session.status === 'live' && (
                            <Button 
                              variant="outline"
                              className="bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700"
                              onClick={() => {
                                setSelectedSessionForChat(session);
                                setShowChat(true);
                              }}
                            >
                              <MessageCircle className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                              {t("Chat", "المحادثة")}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Available Sessions */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {t("Available Sessions", "الحلقات المتاحة")}
          </h2>
          {isLoading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map(i => (
                <Card key={i} className="animate-pulse dark:bg-gray-800">
                  <CardContent className="p-6">
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-3 w-3/4" />
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-12 text-center">
                <BookOpen className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  {t("No sessions available currently", "لا توجد حلقات متاحة حالياً")}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {sessions.map(session => {
                const joined = hasJoined(session.id);
                const isFull = session.current_participants >= session.max_participants;

                return (
                  <Card key={session.id} className="hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <CardTitle className="text-xl dark:text-white mb-2">
                            {language === "en" ? session.title_en : session.title_ar || session.title_en}
                          </CardTitle>
                          <div className="flex gap-2">
                            <Badge variant="outline" className="dark:border-gray-600">
                              {t(
                                session.session_type === 'memorization' ? 'Memorization' :
                                session.session_type === 'recitation' ? 'Recitation' :
                                session.session_type === 'review' ? 'Review' :
                                session.session_type === 'tajweed' ? 'Tajweed' : 'Assessment',
                                session.session_type === 'memorization' ? 'تحفيظ' :
                                session.session_type === 'recitation' ? 'تلاوة' :
                                session.session_type === 'review' ? 'مراجعة' :
                                session.session_type === 'tajweed' ? 'تجويد' : 'تقييم'
                              )}
                            </Badge>
                            {session.is_recurring && (
                              <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-800 dark:text-purple-200">
                                {t("Recurring", "متكرر")}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Badge className={statusColors[session.status]}>
                          {t(
                            session.status === 'scheduled' ? 'Scheduled' :
                            session.status === 'live' ? 'Live' : 'Completed',
                            session.status === 'scheduled' ? 'مجدول' :
                            session.status === 'live' ? 'مباشر' : 'مكتمل'
                          )}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-gray-700 dark:text-gray-300">
                        {language === "en" ? session.description_en : session.description_ar || session.description_en}
                      </p>

                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        {session.surah && (
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4" />
                            <span>
                              <strong>{t("Surah:", "السورة:")}</strong> {session.surah}
                              {session.verses && ` (${t("Verses", "الآيات")}: ${session.verses})`}
                            </span>
                          </div>
                        )}
                        {session.scheduled_date && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>{format(new Date(session.scheduled_date), "EEEE, MMM d 'at' h:mm a")}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          <span>{session.duration_minutes} {t("minutes", "دقيقة")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          <span>
                            {session.current_participants || 0} / {session.max_participants} {t("participants", "مشارك")}
                          </span>
                        </div>
                        {session.instructor_name && (
                          <div className="flex items-center gap-2">
                            <span>
                              <strong>{t("Instructor:", "المعلم:")}</strong> {session.instructor_name}
                            </span>
                          </div>
                        )}
                        {session.location && (
                          <div className="flex items-center gap-2">
                            <span>
                              <strong>{t("Location:", "الموقع:")}</strong> {session.location}
                            </span>
                          </div>
                        )}
                      </div>

                      {joined ? (
                        <Button variant="outline" className="w-full dark:border-gray-600" disabled>
                          <CheckCircle className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                          {t("Registered", "مسجل")}
                        </Button>
                      ) : isFull ? (
                        <Button variant="outline" className="w-full dark:border-gray-600" disabled>
                          {t("Full", "ممتلئ")}
                        </Button>
                      ) : (
                        <Button 
                          className="w-full bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => handleJoin(session)}
                          disabled={joinMutation.isPending}
                        >
                          <BookOpen className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                          {t("Join Session", "انضم للحلقة")}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
      
      {/* Live Chat Dialog */}
      <Dialog open={showChat} onOpenChange={setShowChat}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col dark:bg-gray-800">
          <DialogHeader>
            <DialogTitle className="dark:text-white">
              {t("Live Session Chat", "محادثة الحلقة المباشرة")} - {selectedSessionForChat && (language === "en" ? selectedSessionForChat.title_en : selectedSessionForChat.title_ar || selectedSessionForChat.title_en)}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0">
            {chatRoomId && user ? (
              <ChatBox
                roomId={chatRoomId}
                user={user}
                language={language}
                title={t("Session Chat", "محادثة الحلقة")}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                {t("Loading chat...", "جاري تحميل المحادثة...")}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
