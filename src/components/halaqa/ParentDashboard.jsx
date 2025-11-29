import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, TrendingUp, Clock, Star, BookOpen, Award } from "lucide-react";
import { format } from "date-fns";
import { fetchAllHalaqaSessions, fetchCertificatesByUser } from "@/services/halaqaService";

export default function ParentDashboard({ parentEmail, language }) {
  const t = (en, ar) => language === "en" ? en : ar;

  // Find children linked to parent email
  const { data: children = [] } = useQuery({
    queryKey: ['parentChildren', parentEmail],
    queryFn: async () => {
      // TODO: load student progress linked to parent email from Firestore
      return [];
    },
    enabled: !!parentEmail,
  });

  const { data: allSessions = [] } = useQuery({
    queryKey: ['childrenSessions', children.map(c => c.student_id)],
    queryFn: async () => {
      if (children.length === 0) return [];
      const sessions = await fetchAllHalaqaSessions();
      return sessions.filter(s => children.some(c => c.student_id === s.student_id));
    },
    enabled: children.length > 0,
  });

  const { data: certificates = [] } = useQuery({
    queryKey: ['childrenCertificates', children.map(c => c.student_id)],
    queryFn: async () => {
      if (children.length === 0) return [];
      const certs = await fetchCertificatesByUser(children[0]?.student_id || "");
      return certs.filter(cert => children.some(c => c.student_id === cert.student_id));
    },
    enabled: children.length > 0,
  });

  if (children.length === 0) {
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardContent className="p-8 text-center">
          <Users className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">
            {t("No children found with this email", "لم يتم العثور على أطفال بهذا البريد الإلكتروني")}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {children.map(child => {
        const childSessions = allSessions.filter(s => s.student_id === child.student_id);
        const upcomingSessions = childSessions.filter(s => 
          s.status === 'scheduled' && new Date(s.scheduled_date) > new Date()
        );
        const childCertificates = certificates.filter(c => c.student_id === child.student_id);

        return (
          <Card key={child.id} className="border-emerald-200 dark:bg-gray-800 dark:border-emerald-700">
            <CardHeader>
              <CardTitle className="text-emerald-900 dark:text-emerald-300">
                {child.student_name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Progress Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{child.total_sessions || 0}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{t("Sessions", "جلسات")}</p>
                </div>
                <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {child.overall_memorization_percentage || 0}%
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{t("Memorized", "محفوظ")}</p>
                </div>
                <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {child.juz_completed?.length || 0}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{t("Juz Done", "أجزاء مكتملة")}</p>
                </div>
                <div className="text-center p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                    {child.attendance_rate || 100}%
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{t("Attendance", "الحضور")}</p>
                </div>
              </div>

              {/* Upcoming Sessions */}
              {upcomingSessions.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    {t("Upcoming Sessions", "الجلسات القادمة")}
                  </h4>
                  <div className="space-y-2">
                    {upcomingSessions.slice(0, 3).map(session => (
                      <div key={session.id} className="p-3 bg-white dark:bg-gray-700 rounded border dark:border-gray-600 text-sm">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {session.surah || t("Quran Session", "جلسة قرآن")}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {format(new Date(session.scheduled_date), "EEEE, MMM d 'at' h:mm a")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Parent Notes from Latest Session */}
              {childSessions.length > 0 && childSessions[0].parent_notes && (
                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
                  <p className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-1">
                    {t("Latest Teacher Notes:", "آخر ملاحظات المعلم:")}
                  </p>
                  <p className="text-sm text-blue-800 dark:text-blue-300">{childSessions[0].parent_notes}</p>
                </div>
              )}

              {/* Certificates */}
              {childCertificates.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    {t("Achievements", "الإنجازات")}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {childCertificates.map(cert => (
                      <Badge key={cert.id} className="bg-amber-100 text-amber-700 dark:bg-amber-800 dark:text-amber-200">
                        {cert.achievement}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
