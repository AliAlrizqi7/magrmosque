import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Target, 
  Calendar as CalendarIcon, 
  CheckCircle, 
  BookOpen,
  TrendingUp,
  Edit,
  Play,
  Pause
} from "lucide-react";
import { format, addWeeks } from "date-fns";
import { createLearningPath } from "@/services/halaqaService";

export default function PersonalizedLearningPath({ studentId, progress, sessions, language, onGenerate }) {
  const [generatedPath, setGeneratedPath] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [imamNotes, setImamNotes] = useState("");
  const queryClient = useQueryClient();

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const saveLearningPathMutation = useMutation({
    mutationFn: (data) => createLearningPath(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learningPaths'] });
      alert(t("تم حفظ مسار التعلم بنجاح", "Learning path saved successfully"));
      setGeneratedPath(null);
    },
  });

  const generateLearningPath = async () => {
    setIsGenerating(true);
    
    try {
      // Prepare student data
      const completedSessions = sessions.filter(s => s.status === 'completed');
      const analysisData = {
        student_name: progress?.student_name || "Student",
        total_sessions: completedSessions.length,
        overall_progress: progress?.overall_memorization_percentage || 0,
        surahs_memorized: progress?.surahs_memorized?.length || 0,
        juz_completed: progress?.juz_completed?.length || 0,
        areas_needing_focus: progress?.areas_needing_focus || [],
        strengths: progress?.strengths || [],
        weaknesses: progress?.weaknesses || [],
        current_focus: progress?.current_focus || {},
        recitation_quality: completedSessions.map(s => s.recitation_quality).filter(Boolean),
        tajweed_accuracy: completedSessions.map(s => s.tajweed_accuracy).filter(Boolean),
        memorization_strength: completedSessions.map(s => s.memorization_strength).filter(Boolean)
      };

      const prompt = `You are an expert Quran teacher. Create a personalized 8-week learning path for this student.

Student Data:
${JSON.stringify(analysisData, null, 2)}

Generate a structured learning path in JSON format:
{
  "path_duration_weeks": 8,
  "weekly_plan": [
    {
      "week_number": 1,
      "focus_area": "string (e.g., 'Tajweed fundamentals')",
      "surah_focus": "string (Surah name)",
      "verses_range": "string (e.g., '1-10')",
      "daily_exercises": ["exercise 1", "exercise 2", "exercise 3"],
      "review_sessions": ["what to review"],
      "goals": ["specific measurable goals for this week"]
    }
  ],
  "specific_exercises": [
    {
      "exercise_type": "tajweed_drill|memorization_technique|recitation_practice|review_method",
      "title": "Exercise title",
      "description": "Detailed description",
      "frequency": "daily|3x weekly|weekly",
      "duration_minutes": 15
    }
  ],
  "recommended_review_schedule": [
    {
      "surah": "Surah name",
      "verses": "verses range",
      "review_frequency": "daily|weekly|bi-weekly",
      "priority": "high|medium|low"
    }
  ]
}

Focus on:
1. Addressing identified weaknesses
2. Building on strengths
3. Gradual difficulty progression
4. Regular review sessions
5. Specific, actionable daily exercises
6. Realistic goals for an 8-week period

Provide response in ${language === 'en' ? 'English' : 'Arabic'}.`;

      // TODO: Replace with Firebase Function call: functions.httpsCallable("ai_learningPath")
      setGeneratedPath({
        path_duration_weeks: 8,
        weekly_plan: [],
        specific_exercises: [],
        recommended_review_schedule: [],
        message: "AI feature to be implemented.",
      });
    } catch (error) {
      console.error("Error generating learning path:", error);
      alert(t("فشل إنشاء مسار التعلم", "Failed to generate learning path"));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSavePath = () => {
    if (!generatedPath || !studentId) return;

    const today = new Date();
    const endDate = addWeeks(today, generatedPath.path_duration_weeks);

    saveLearningPathMutation.mutate({
      student_id: studentId,
      student_name: progress?.student_name || "Student",
      created_by_id: "current_imam", // TODO: populate with actual imam ID
      generated_by_ai: true,
      path_duration_weeks: generatedPath.path_duration_weeks,
      start_date: format(today, 'yyyy-MM-dd'),
      end_date: format(endDate, 'yyyy-MM-dd'),
      weekly_plan: generatedPath.weekly_plan || [],
      specific_exercises: generatedPath.specific_exercises || [],
      recommended_review_schedule: generatedPath.recommended_review_schedule || [],
      status: "active",
      progress_percentage: 0,
      imam_notes: imamNotes,
      adjustments_made: []
    });
  };

  if (!generatedPath) {
    return (
      <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50">
        <CardContent className="p-12 text-center">
          <Target className="w-16 h-16 mx-auto text-indigo-600 mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">
            {t("مسار تعلم شخصي", "Personalized Learning Path")}
          </h3>
          <p className="text-gray-600 mb-6">
            {t(
              "أنشئ خطة تعلم مخصصة لمدة 8 أسابيع بناءً على نقاط القوة والضعف لدى الطالب",
              "Generate a custom 8-week learning plan based on student's strengths and weaknesses"
            )}
          </p>
          <Button
            onClick={generateLearningPath}
            disabled={isGenerating || sessions.length === 0}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            {isGenerating ? (
              <>
                <TrendingUp className="w-4 h-4 mr-2 animate-spin" />
                {t("جاري الإنشاء...", "Generating...")}
              </>
            ) : (
              <>
                <Target className="w-4 h-4 mr-2" />
                {t("إنشاء مسار التعلم", "Generate Learning Path")}
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-bold text-indigo-900 mb-2">
                {t("مسار التعلم الشخصي", "Personalized Learning Path")}
              </h3>
              <p className="text-indigo-700">
                {generatedPath.path_duration_weeks} {t("أسابيع", "weeks")} • {t("تم إنشاؤه بواسطة الذكاء الاصطناعي", "AI Generated")}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setGeneratedPath(null)}>
                <Edit className="w-4 h-4 mr-2" />
                {t("إعادة إنشاء", "Regenerate")}
              </Button>
              <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={handleSavePath}>
                <Play className="w-4 h-4 mr-2" />
                {t("تفعيل المسار", "Activate Path")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Weekly Plan */}
      <div className="space-y-4">
        <h4 className="text-lg font-bold text-gray-900">
          {t("الخطة الأسبوعية", "Weekly Plan")}
        </h4>
        {generatedPath.weekly_plan?.map((week, idx) => (
          <Card key={idx} className="border-l-4 border-l-indigo-500">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">
                    {t("الأسبوع", "Week")} {week.week_number}: {week.focus_area}
                  </CardTitle>
                  <div className="flex gap-2 mt-2">
                    <Badge className="bg-purple-100 text-purple-700">
                      {week.surah_focus}
                    </Badge>
                    <Badge variant="outline">
                      {t("الآيات", "Verses")} {week.verses_range}
                    </Badge>
                  </div>
                </div>
                {week.completed && (
                  <CheckCircle className="w-6 h-6 text-green-500" />
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Daily Exercises */}
              {week.daily_exercises && week.daily_exercises.length > 0 && (
                <div>
                  <h5 className="font-semibold text-gray-900 mb-2">
                    {t("التمارين اليومية:", "Daily Exercises:")}
                  </h5>
                  <ul className="space-y-1">
                    {week.daily_exercises.map((exercise, i) => (
                      <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                        <span className="text-indigo-600">•</span>
                        <span>{exercise}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Review Sessions */}
              {week.review_sessions && week.review_sessions.length > 0 && (
                <div>
                  <h5 className="font-semibold text-gray-900 mb-2">
                    {t("جلسات المراجعة:", "Review Sessions:")}
                  </h5>
                  <ul className="space-y-1">
                    {week.review_sessions.map((review, i) => (
                      <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                        <span className="text-purple-600">↻</span>
                        <span>{review}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Goals */}
              {week.goals && week.goals.length > 0 && (
                <div>
                  <h5 className="font-semibold text-gray-900 mb-2">
                    {t("الأهداف:", "Goals:")}
                  </h5>
                  <ul className="space-y-1">
                    {week.goals.map((goal, i) => (
                      <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                        <Target className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <span>{goal}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Specific Exercises */}
      {generatedPath.specific_exercises && generatedPath.specific_exercises.length > 0 && (
        <Card className="border-emerald-200 bg-emerald-50">
          <CardHeader>
            <CardTitle className="text-emerald-900">
              {t("تمارين محددة", "Specific Exercises")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {generatedPath.specific_exercises.map((exercise, idx) => (
              <div key={idx} className="p-4 bg-white rounded-lg border border-emerald-200">
                <div className="flex items-start justify-between mb-2">
                  <h5 className="font-bold text-gray-900">{exercise.title}</h5>
                  <Badge className="bg-emerald-100 text-emerald-700">
                    {exercise.frequency}
                  </Badge>
                </div>
                <p className="text-sm text-gray-700 mb-2">{exercise.description}</p>
                <p className="text-xs text-gray-500">
                  {t("المدة:", "Duration:")} {exercise.duration_minutes} {t("دقيقة", "minutes")}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Review Schedule */}
      {generatedPath.recommended_review_schedule && generatedPath.recommended_review_schedule.length > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900">
              {t("جدول المراجعة الموصى به", "Recommended Review Schedule")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {generatedPath.recommended_review_schedule.map((review, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-200">
                <div>
                  <p className="font-semibold text-gray-900">{review.surah}</p>
                  <p className="text-sm text-gray-600">
                    {t("الآيات:", "Verses:")} {review.verses} • {review.review_frequency}
                  </p>
                </div>
                <Badge className={
                  review.priority === 'high' ? "bg-red-100 text-red-700" :
                  review.priority === 'medium' ? "bg-yellow-100 text-yellow-700" :
                  "bg-green-100 text-green-700"
                }>
                  {review.priority}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Imam Notes */}
      <Card>
        <CardHeader>
          <CardTitle>{t("ملاحظات الإمام", "Imam's Notes")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={imamNotes}
            onChange={(e) => setImamNotes(e.target.value)}
            placeholder={t("أضف ملاحظاتك أو تعديلاتك على المسار...", "Add your notes or adjustments to the path...")}
            className="h-24"
          />
        </CardContent>
      </Card>
    </div>
  );
}
