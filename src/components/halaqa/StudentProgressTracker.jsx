import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  TrendingUp, 
  BookOpen, 
  Award, 
  AlertCircle, 
  Target,
  Calendar,
  CheckCircle,
  Star
} from "lucide-react";
import { format } from "date-fns";

export default function StudentProgressTracker({ progress, sessions, language }) {
  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  if (!progress) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">
            {t("No progress data available", "لا توجد بيانات تقدم متاحة")}
          </p>
        </CardContent>
      </Card>
    );
  }

  const recentSessions = sessions?.slice(0, 5) || [];
  const completedSessions = sessions?.filter(s => s.status === 'completed') || [];

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {progress.overall_memorization_percentage || 0}%
                </p>
                <p className="text-xs text-gray-600">{t("Memorized", "محفوظ")}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {progress.surahs_memorized?.length || 0}
                </p>
                <p className="text-xs text-gray-600">{t("Surahs", "سور")}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {progress.total_sessions || 0}
                </p>
                <p className="text-xs text-gray-600">{t("Sessions", "جلسات")}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <Award className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {progress.juz_completed?.length || 0}
                </p>
                <p className="text-xs text-gray-600">{t("Juz", "أجزاء")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Current Focus */}
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-900">
              <Target className="w-5 h-5" />
              {t("Current Focus", "التركيز الحالي")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {progress.current_focus ? (
              <div className="space-y-3">
                <div className="p-4 bg-white rounded-lg border border-emerald-200">
                  <h4 className="font-semibold text-gray-900 mb-2">
                    {progress.current_focus.surah}
                  </h4>
                  <p className="text-sm text-gray-600 mb-2">
                    {t("Verses:", "الآيات:")} {progress.current_focus.verses}
                  </p>
                  {progress.current_focus.started_date && (
                    <p className="text-xs text-gray-500">
                      {t("Started:", "بدأ:")} {format(new Date(progress.current_focus.started_date), "MMM d, yyyy")}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">
                {t("No current focus set", "لم يتم تعيين تركيز حالي")}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Areas Needing Focus */}
        <Card className="border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-900">
              <AlertCircle className="w-5 h-5" />
              {t("Areas Needing Focus", "المجالات التي تحتاج تركيز")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {progress.areas_needing_focus && progress.areas_needing_focus.length > 0 ? (
              <div className="space-y-2">
                {progress.areas_needing_focus.map((area, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-lg border border-orange-200">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-gray-900 capitalize">
                            {area.area.replace(/_/g, ' ')}
                          </h4>
                          <Badge className={
                            area.priority === 'high' ? "bg-red-100 text-red-700" :
                            area.priority === 'medium' ? "bg-yellow-100 text-yellow-700" :
                            "bg-blue-100 text-blue-700"
                          }>
                            {area.priority}
                          </Badge>
                        </div>
                        {area.description && (
                          <p className="text-sm text-gray-600">{area.description}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">
                {t("No specific areas identified", "لا توجد مجالات محددة")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Memorized Surahs */}
      {progress.surahs_memorized && progress.surahs_memorized.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              {t("Memorized Surahs", "السور المحفوظة")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-3">
              {progress.surahs_memorized.map((surah, idx) => (
                <div key={idx} className="p-3 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-gray-900">{surah.surah_name}</h4>
                      <p className="text-xs text-gray-600">
                        {surah.verses_count} {t("verses", "آية")}
                      </p>
                      {surah.completion_date && (
                        <p className="text-xs text-gray-500 mt-1">
                          {format(new Date(surah.completion_date), "MMM yyyy")}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {surah.mastery_level}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Goals */}
      {progress.goals && progress.goals.length > 0 && (
        <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <Target className="w-5 h-5" />
              {t("Memorization Goals", "أهداف الحفظ")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {progress.goals.map((goal, idx) => (
                <div key={idx} className="p-4 bg-white rounded-lg border border-blue-200">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">{goal.goal}</h4>
                      {goal.target_date && (
                        <p className="text-sm text-gray-600">
                          {t("Target:", "الهدف:")} {format(new Date(goal.target_date), "MMM d, yyyy")}
                        </p>
                      )}
                      {goal.notes && (
                        <p className="text-sm text-gray-600 mt-1">{goal.notes}</p>
                      )}
                    </div>
                    <Badge className={
                      goal.status === 'completed' ? "bg-green-100 text-green-700" :
                      goal.status === 'postponed' ? "bg-gray-100 text-gray-700" :
                      "bg-blue-100 text-blue-700"
                    }>
                      {goal.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Milestones */}
      {progress.milestones && progress.milestones.length > 0 && (
        <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-900">
              <Award className="w-5 h-5" />
              {t("Milestones Achieved", "الإنجازات المحققة")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {progress.milestones.map((milestone, idx) => (
                <div key={idx} className="p-4 bg-white rounded-lg border-2 border-amber-300">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Star className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-gray-900 mb-1">{milestone.title}</h4>
                      <p className="text-sm text-gray-600 mb-2">{milestone.description}</p>
                      <p className="text-xs text-amber-700">
                        {format(new Date(milestone.achieved_date), "MMMM d, yyyy")}
                      </p>
                      {milestone.celebration_notes && (
                        <p className="text-sm text-gray-700 mt-2 italic">"{milestone.celebration_notes}"</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Session Performance */}
      {recentSessions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-600" />
              {t("Recent Session Performance", "أداء الجلسات الأخيرة")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentSessions.map(session => (
                <div key={session.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {session.surah} - {session.verses_completed || session.verses_assigned}
                      </p>
                      <p className="text-xs text-gray-500">
                        {format(new Date(session.scheduled_date), "MMM d, yyyy")}
                      </p>
                    </div>
                    <Badge variant="outline">{session.session_type}</Badge>
                  </div>
                  {session.status === 'completed' && (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {session.recitation_quality && (
                        <div className="text-center p-2 bg-white rounded">
                          <p className="text-gray-600">{t("Recitation", "التلاوة")}</p>
                          <p className="font-semibold text-gray-900 capitalize">{session.recitation_quality}</p>
                        </div>
                      )}
                      {session.tajweed_accuracy && (
                        <div className="text-center p-2 bg-white rounded">
                          <p className="text-gray-600">{t("Tajweed", "التجويد")}</p>
                          <p className="font-semibold text-gray-900 capitalize">{session.tajweed_accuracy}</p>
                        </div>
                      )}
                      {session.memorization_strength && (
                        <div className="text-center p-2 bg-white rounded">
                          <p className="text-gray-600">{t("Memory", "الحفظ")}</p>
                          <p className="font-semibold text-gray-900 capitalize">{session.memorization_strength}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}