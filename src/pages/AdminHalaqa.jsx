
import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchAllHalaqaSessions,
  fetchSessionStudents,
  updateHalaqaSession,
} from "@/services/halaqaService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Users, Video, Eye, Ban } from "lucide-react";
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

export default function AdminHalaqa() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [selectedSession, setSelectedSession] = useState(null);
  const [showParticipants, setShowParticipants] = useState(false);
  const queryClient = useQueryClient();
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
    queryKey: ['allHalaqaSessions'],
    queryFn: () => fetchAllHalaqaSessions(),
  });

  const { data: participants = [] } = useQuery({
    queryKey: ['sessionParticipants', selectedSession?.id],
    queryFn: async () => {
      if (!selectedSession) return [];
      return await fetchSessionStudents(selectedSession.id);
    },
    enabled: !!selectedSession,
  });

  const updateSessionMutation = useMutation({
    mutationFn: ({ id, data }) => updateHalaqaSession(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allHalaqaSessions'] });
      toast({ title: t("Session updated", "تم تحديث الحلقة"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Update halaqa session error", error);
      toast({ title: t("Could not update session", "تعذر تحديث الحلقة"), variant: "destructive", duration: 3500 });
    }
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleStatusChange = (sessionId, newStatus) => {
    updateSessionMutation.mutate({
      id: sessionId,
      data: { status: newStatus }
    });
  };

  const statusColors = {
    scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    live: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
    completed: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    cancelled: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  };

  const stats = {
    total: sessions.length,
    scheduled: sessions.filter(s => s.status === 'scheduled').length,
    live: sessions.filter(s => s.status === 'live').length,
    completed: sessions.filter(s => s.status === 'completed').length,
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
            {t("Halaqa Management", "إدارة حلقات التحفيظ")}
          </h1>
          <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1">
            {t("Oversee all Quran memorization circles", "الإشراف على جميع حلقات تحفيظ القرآن الكريم")}
          </p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Sessions", "إجمالي الحلقات")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.scheduled}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Scheduled", "مجدول")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.live}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Live", "مباشر")}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.completed}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t("Completed", "مكتمل")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sessions List */}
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
        ) : sessions.length === 0 ? (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-12 text-center">
              <BookOpen className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                {t("No sessions found", "لا توجد حلقات")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {sessions.map(session => (
              <Card key={session.id} className="hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-4 md:p-6">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white mb-2 break-words">
                            {session.student_name}
                          </h3>
                          <div className="flex flex-wrap gap-2 md:gap-3 text-xs md:text-sm text-gray-600 dark:text-gray-400">
                            <span>👨‍🏫 {session.instructor_name}</span>
                            <Badge variant="outline" className="dark:border-gray-600">{session.session_type}</Badge>
                            {session.surah && <span>📖 {session.surah}</span>}
                            {session.verses_assigned && <span className="break-all">📝 {session.verses_assigned}</span>}
                            {session.scheduled_date && (
                              <span>📅 {format(new Date(session.scheduled_date), "MMM d, h:mm a")}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 flex-shrink-0">
                          <Badge className={statusColors[session.status]}>
                            {t(
                              session.status === 'scheduled' ? 'Scheduled' :
                              session.status === 'live' ? 'Live' :
                              session.status === 'completed' ? 'Completed' : 'Cancelled',
                              session.status === 'scheduled' ? 'مجدول' :
                              session.status === 'live' ? 'مباشر' :
                              session.status === 'completed' ? 'مكتمل' : 'ملغي'
                            )}
                          </Badge>
                          {session.is_recurring && (
                            <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                              {t("Recurring", "متكرر")}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        {session.meeting_link && (
                          <Button variant="outline" size="sm" asChild className="dark:border-gray-600 dark:text-gray-300 w-full sm:w-auto">
                            <a href={session.meeting_link} target="_blank" rel="noopener noreferrer">
                              <Video className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                              {t("Meeting Link", "رابط الاجتماع")}
                            </a>
                          </Button>
                        )}
                        <Select 
                          value={session.status} 
                          onValueChange={(value) => handleStatusChange(session.id, value)}
                        >
                          <SelectTrigger className="w-full sm:w-32 dark:bg-gray-700 dark:text-white dark:border-gray-600">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="scheduled">{t("Scheduled", "مجدول")}</SelectItem>
                            <SelectItem value="live">{t("Live", "مباشر")}</SelectItem>
                            <SelectItem value="completed">{t("Completed", "مكتمل")}</SelectItem>
                            <SelectItem value="cancelled">{t("Cancelled", "ملغي")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Participants Dialog */}
        <Dialog open={showParticipants} onOpenChange={setShowParticipants}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {t("Session Participants", "المشاركون في الحلقة")}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {participants.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No participants yet", "لا يوجد مشاركون بعد")}
                </p>
              ) : (
                participants.map(participant => (
                  <Card key={participant.id} className="dark:bg-gray-700 dark:border-gray-600">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-800 rounded-full flex items-center justify-center">
                          <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                            {participant.user_name?.[0]?.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-semibold text-gray-900 dark:text-white">{participant.user_name}</h4>
                            <Badge className={
                              participant.attendance_status === 'present' ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" :
                              participant.attendance_status === 'absent' ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" :
                              participant.attendance_status === 'late' ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300" :
                              "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                            }>
                              {t(
                                participant.attendance_status === 'present' ? 'Present' :
                                participant.attendance_status === 'absent' ? 'Absent' :
                                participant.attendance_status === 'late' ? 'Late' : 'Registered',
                                participant.attendance_status === 'present' ? 'حاضر' :
                                participant.attendance_status === 'absent' ? 'غائب' :
                                participant.attendance_status === 'late' ? 'متأخر' : 'مسجل'
                              )}
                            </Badge>
                          </div>

                          {participant.progress_notes && (
                            <div className="bg-emerald-50 dark:bg-emerald-900/20 p-3 rounded-lg mb-2 border border-emerald-200 dark:border-emerald-800">
                              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                                {t("Progress Notes:", "ملاحظات التقدم:")}
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">{participant.progress_notes}</p>
                            </div>
                          )}

                          {participant.instructor_feedback && (
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
                              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">
                                {t("Instructor Feedback:", "ملاحظات المعلم:")}
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300">{participant.instructor_feedback}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
