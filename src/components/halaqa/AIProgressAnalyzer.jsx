import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Brain, 
  TrendingUp, 
  AlertCircle, 
  Lightbulb, 
  FileText,
  Loader2
} from "lucide-react";

export default function AIProgressAnalyzer({ studentId, sessions, progress, language }) {
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const analyzeProgress = async () => {
    setIsAnalyzing(true);
    
    try {
      // Prepare data for AI analysis
      const completedSessions = sessions.filter(s => s.status === 'completed');
      
      const analysisData = {
        total_sessions: completedSessions.length,
        overall_progress: progress?.overall_memorization_percentage || 0,
        surahs_memorized: progress?.surahs_memorized?.length || 0,
        juz_completed: progress?.juz_completed?.length || 0,
        
        // Performance metrics
        recitation_quality: completedSessions.map(s => s.recitation_quality).filter(Boolean),
        tajweed_accuracy: completedSessions.map(s => s.tajweed_accuracy).filter(Boolean),
        memorization_strength: completedSessions.map(s => s.memorization_strength).filter(Boolean),
        preparation_levels: completedSessions.map(s => s.student_preparation).filter(Boolean),
        
        // Known areas needing focus
        current_focus_areas: progress?.areas_needing_focus || [],
        strengths: progress?.strengths || [],
        weaknesses: progress?.weaknesses || [],
        
        // Recent session notes
        recent_notes: completedSessions.slice(-5).map(s => s.instructor_notes).filter(Boolean)
      };

      // Use AI to analyze
      const prompt = `You are an AI assistant analyzing a Quran student's progress data. Provide a comprehensive analysis in the following JSON format:

{
  "recurring_difficulties": [
    {
      "area": "string (e.g., 'tajweed', 'memorization', 'recitation')",
      "description": "detailed description",
      "frequency": "high/medium/low",
      "specific_issues": ["list of specific issues"]
    }
  ],
  "predictive_insights": [
    {
      "prediction": "what might happen or what student might excel at",
      "confidence": "high/medium/low",
      "reasoning": "why you predict this"
    }
  ],
  "personalized_recommendations": [
    {
      "focus_area": "string",
      "action_items": ["specific actionable items"],
      "expected_improvement": "description of expected results",
      "priority": "high/medium/low"
    }
  ],
  "study_plan": {
    "short_term": ["goals for next 2 weeks"],
    "medium_term": ["goals for next 2 months"],
    "long_term": ["goals for next 6 months"]
  },
  "strengths_to_leverage": ["list of student's strengths"],
  "key_trends": ["list of important trends in the data"],
  "imam_recommendations": ["specific recommendations for the imam"]
}

Student Data:
${JSON.stringify(analysisData, null, 2)}

Provide the analysis in ${language === 'en' ? 'English' : 'Arabic'}.`;

      // TODO: Replace with Firebase Function call: functions.httpsCallable("ai_progressAnalyzer")
      setAnalysis({
        recurring_difficulties: [],
        predictive_insights: [],
        personalized_recommendations: [],
        study_plan: {},
        strengths_to_leverage: [],
        key_trends: [],
        imam_recommendations: [],
        message: "AI feature to be implemented.",
      });
    } catch (error) {
      console.error("Error analyzing progress:", error);
      alert(t("فشل تحليل التقدم", "Failed to analyze progress"));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateReport = async () => {
    if (!analysis) return;
    
    try {
      const reportPrompt = `Generate a comprehensive progress report for a Quran student based on this analysis. Format it as a professional document suitable for the imam to review and share with the student/parents.

Analysis Data:
${JSON.stringify(analysis, null, 2)}

Create a well-formatted report in ${language === 'en' ? 'English' : 'Arabic'}.`;

      // TODO: Replace with Firebase Function call: functions.httpsCallable("ai_generateProgressReport")
      const report = "AI feature to be implemented.";

      // Create a downloadable report
      const blob = new Blob([report], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `progress-report-${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error generating report:", error);
      alert(t("فشل إنشاء التقرير", "Failed to generate report"));
    }
  };

  if (!analysis) {
    return (
      <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-indigo-50">
        <CardContent className="p-12 text-center">
          <Brain className="w-16 h-16 mx-auto text-purple-600 mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">
            {t("تحليل الذكاء الاصطناعي", "AI Progress Analysis")}
          </h3>
          <p className="text-gray-600 mb-6">
            {t(
              "استخدم الذكاء الاصطناعي لتحليل تقدم الطالب وتحديد المجالات التي تحتاج إلى تحسين والتنبؤ بالتحديات المستقبلية",
              "Use AI to analyze student progress, identify areas for improvement, and predict future challenges"
            )}
          </p>
          <Button
            onClick={analyzeProgress}
            disabled={isAnalyzing || sessions.length === 0}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t("جاري التحليل...", "Analyzing...")}
              </>
            ) : (
              <>
                <Brain className="w-4 h-4 mr-2" />
                {t("بدء التحليل", "Start Analysis")}
              </>
            )}
          </Button>
          {sessions.length === 0 && (
            <p className="text-sm text-gray-500 mt-3">
              {t("بحاجة إلى جلسات مكتملة للتحليل", "Need completed sessions to analyze")}
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Recurring Difficulties */}
      {analysis.recurring_difficulties && analysis.recurring_difficulties.length > 0 && (
        <Card className="border-red-200 bg-gradient-to-br from-red-50 to-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertCircle className="w-5 h-5" />
              {t("الصعوبات المتكررة", "Recurring Difficulties")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analysis.recurring_difficulties.map((diff, idx) => (
              <div key={idx} className="p-4 bg-white rounded-lg border-2 border-red-200">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-bold text-gray-900 capitalize">{diff.area}</h4>
                  <Badge className={
                    diff.frequency === 'high' ? "bg-red-100 text-red-700" :
                    diff.frequency === 'medium' ? "bg-yellow-100 text-yellow-700" :
                    "bg-blue-100 text-blue-700"
                  }>
                    {diff.frequency}
                  </Badge>
                </div>
                <p className="text-sm text-gray-700 mb-2">{diff.description}</p>
                {diff.specific_issues && diff.specific_issues.length > 0 && (
                  <ul className="text-sm text-gray-600 list-disc list-inside">
                    {diff.specific_issues.map((issue, i) => (
                      <li key={i}>{issue}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Predictive Insights */}
      {analysis.predictive_insights && analysis.predictive_insights.length > 0 && (
        <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <TrendingUp className="w-5 h-5" />
              {t("رؤى تنبؤية", "Predictive Insights")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analysis.predictive_insights.map((insight, idx) => (
              <div key={idx} className="p-4 bg-white rounded-lg border-2 border-blue-200">
                <div className="flex items-start justify-between mb-2">
                  <p className="font-semibold text-gray-900">{insight.prediction}</p>
                  <Badge className="bg-blue-100 text-blue-700">
                    {insight.confidence}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600">{insight.reasoning}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Personalized Recommendations */}
      {analysis.personalized_recommendations && analysis.personalized_recommendations.length > 0 && (
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-900">
              <Lightbulb className="w-5 h-5" />
              {t("توصيات شخصية", "Personalized Recommendations")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {analysis.personalized_recommendations.map((rec, idx) => (
              <div key={idx} className="p-4 bg-white rounded-lg border-2 border-emerald-200">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-bold text-gray-900">{rec.focus_area}</h4>
                  <Badge className={
                    rec.priority === 'high' ? "bg-red-100 text-red-700" :
                    rec.priority === 'medium' ? "bg-yellow-100 text-yellow-700" :
                    "bg-green-100 text-green-700"
                  }>
                    {rec.priority}
                  </Badge>
                </div>
                <ul className="text-sm text-gray-700 list-disc list-inside mb-2">
                  {rec.action_items.map((action, i) => (
                    <li key={i}>{action}</li>
                  ))}
                </ul>
                <p className="text-sm text-gray-600 italic">
                  {t("التحسين المتوقع:", "Expected improvement:")} {rec.expected_improvement}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Study Plan */}
      {analysis.study_plan && (
        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-900">
              <FileText className="w-5 h-5" />
              {t("خطة الدراسة المقترحة", "Suggested Study Plan")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {analysis.study_plan.short_term && analysis.study_plan.short_term.length > 0 && (
              <div>
                <h4 className="font-bold text-gray-900 mb-2">
                  {t("قصير المدى (أسبوعان)", "Short-term (2 weeks)")}
                </h4>
                <ul className="text-sm text-gray-700 list-disc list-inside space-y-1">
                  {analysis.study_plan.short_term.map((goal, i) => (
                    <li key={i}>{goal}</li>
                  ))}
                </ul>
              </div>
            )}
            {analysis.study_plan.medium_term && analysis.study_plan.medium_term.length > 0 && (
              <div>
                <h4 className="font-bold text-gray-900 mb-2">
                  {t("متوسط المدى (شهران)", "Medium-term (2 months)")}
                </h4>
                <ul className="text-sm text-gray-700 list-disc list-inside space-y-1">
                  {analysis.study_plan.medium_term.map((goal, i) => (
                    <li key={i}>{goal}</li>
                  ))}
                </ul>
              </div>
            )}
            {analysis.study_plan.long_term && analysis.study_plan.long_term.length > 0 && (
              <div>
                <h4 className="font-bold text-gray-900 mb-2">
                  {t("طويل المدى (6 أشهر)", "Long-term (6 months)")}
                </h4>
                <ul className="text-sm text-gray-700 list-disc list-inside space-y-1">
                  {analysis.study_plan.long_term.map((goal, i) => (
                    <li key={i}>{goal}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Key Trends & Imam Recommendations */}
      <div className="grid md:grid-cols-2 gap-6">
        {analysis.key_trends && analysis.key_trends.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t("الاتجاهات الرئيسية", "Key Trends")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-gray-700 space-y-2">
                {analysis.key_trends.map((trend, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-600">•</span>
                    <span>{trend}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {analysis.strengths_to_leverage && analysis.strengths_to_leverage.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t("نقاط القوة", "Strengths to Leverage")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-gray-700 space-y-2">
                {analysis.strengths_to_leverage.map((strength, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-blue-600">✓</span>
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Imam Recommendations */}
      {analysis.imam_recommendations && analysis.imam_recommendations.length > 0 && (
        <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-900">
              {t("توصيات للإمام", "Recommendations for Imam")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="text-sm text-gray-700 space-y-2">
              {analysis.imam_recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-amber-600">▶</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end gap-3">
        <Button
          variant="outline"
          onClick={() => setAnalysis(null)}
        >
          {t("تحليل جديد", "New Analysis")}
        </Button>
        <Button
          className="bg-purple-600 hover:bg-purple-700"
          onClick={generateReport}
        >
          <FileText className="w-4 h-4 mr-2" />
          {t("تنزيل التقرير", "Download Report")}
        </Button>
      </div>
    </div>
  );
}
