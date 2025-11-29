import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Calendar, Users, DollarSign, Lightbulb, Copy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InvokeLLM } from "@/api/integrations";

export default function AIEventPlanner({ language, onEventUse }) {
  const [isOpen, setIsOpen] = useState(false);
  const [eventIdea, setEventIdea] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedEvent, setGeneratedEvent] = useState(null);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const generateEventPlan = async () => {
    setIsGenerating(true);
    
    try {
      const prompt = `You are an expert event planner for a mosque community. Help plan this event idea: "${eventIdea}"

Generate a comprehensive event plan in JSON format:
{
  "event_title_en": "string",
  "event_title_ar": "string",
  "description_en": "detailed description",
  "description_ar": "detailed description in Arabic",
  "category": "community|education|youth|ramadan|eid|fundraising|social|other",
  "suggested_dates": [
    {
      "date": "date suggestion",
      "reason": "why this date is suitable"
    }
  ],
  "estimated_duration_hours": number,
  "suggested_times": ["time suggestions"],
  "resource_requirements": {
    "volunteers_needed": number,
    "volunteer_roles": ["role 1", "role 2"],
    "estimated_budget": "budget range",
    "materials_needed": ["item 1", "item 2"],
    "space_requirements": "description"
  },
  "target_audience": "string",
  "expected_attendance": "estimate",
  "similar_events_tips": ["tip 1", "tip 2"],
  "potential_challenges": ["challenge 1", "challenge 2"],
  "success_metrics": ["metric 1", "metric 2"]
}

Consider:
1. Islamic calendar and community needs
2. Realistic resource estimates
3. Community engagement strategies
4. Cultural sensitivity
5. Accessibility requirements

Provide response in both English and Arabic where applicable.`;

      const aiResponse = await InvokeLLM({ prompt, add_context_from_internet: false });
      setGeneratedEvent(aiResponse?.json || aiResponse || null);
      if (!aiResponse) {
        alert(t("No response received from AI.", "لم يتم استلام رد من الذكاء الاصطناعي."));
      }
    } catch (error) {
      console.error("Error generating event plan:", error);
      alert(t("فشل إنشاء خطة الفعالية", "Failed to generate event plan"));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUseEvent = () => {
    if (generatedEvent && onEventUse) {
      onEventUse({
        title_en: generatedEvent.event_title_en,
        title_ar: generatedEvent.event_title_ar,
        description_en: generatedEvent.description_en,
        description_ar: generatedEvent.description_ar,
        category: generatedEvent.category,
        volunteers_needed: generatedEvent.resource_requirements?.volunteers_needed > 0,
        volunteer_roles: generatedEvent.resource_requirements?.volunteer_roles?.map(role => ({
          role_name: role,
          slots: 2,
          filled: 0,
          description: ""
        })) || []
      });
      setIsOpen(false);
      setGeneratedEvent(null);
      setEventIdea("");
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className="border-purple-600 text-purple-600 hover:bg-purple-50"
        onClick={() => setIsOpen(true)}
      >
        <Sparkles className="w-4 h-4 mr-2" />
        {t("مساعد الذكاء الاصطناعي", "AI Event Planner")}
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-300">
              <Sparkles className="w-5 h-5" />
              {t("مساعد تخطيط الفعاليات بالذكاء الاصطناعي", "AI Event Planning Assistant")}
            </DialogTitle>
          </DialogHeader>

          {!generatedEvent ? (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("صف فكرة الفعالية", "Describe your event idea")}
                </label>
                <Textarea
                  value={eventIdea}
                  onChange={(e) => setEventIdea(e.target.value)}
                  placeholder={t(
                    "مثال: حدث جمع تبرعات لدعم الأسر المحتاجة",
                    "e.g., A fundraising event to support families in need"
                  )}
                  className="h-32 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <Button
                onClick={generateEventPlan}
                disabled={!eventIdea.trim() || isGenerating}
                className="w-full bg-purple-600 hover:bg-purple-700"
              >
                {isGenerating ? (
                  <>
                    <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                    {t("جاري الإنشاء...", "Generating...")}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    {t("إنشاء خطة الفعالية", "Generate Event Plan")}
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Event Title */}
              <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 dark:border-purple-700">
                <CardContent className="p-6">
                  <h3 className="text-2xl font-bold text-purple-900 dark:text-purple-300 mb-2">
                    {language === "en" ? generatedEvent.event_title_en : generatedEvent.event_title_ar}
                  </h3>
                  <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300">
                    {generatedEvent.category}
                  </Badge>
                </CardContent>
              </Card>

              {/* Description */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  {t("الوصف:", "Description:")}
                </h4>
                <p className="text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  {language === "en" ? generatedEvent.description_en : generatedEvent.description_ar}
                </p>
              </div>

              {/* Suggested Dates */}
              {generatedEvent.suggested_dates && generatedEvent.suggested_dates.length > 0 && (
                <Card className="border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-700">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2 text-blue-900 dark:text-blue-300">
                      <Calendar className="w-5 h-5" />
                      {t("التواريخ المقترحة", "Suggested Dates")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {generatedEvent.suggested_dates.map((date, idx) => (
                      <div key={idx} className="p-3 bg-white dark:bg-gray-800 rounded border border-blue-200 dark:border-blue-700">
                        <p className="font-semibold text-gray-900 dark:text-white">{date.date}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{date.reason}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Resource Requirements */}
              {generatedEvent.resource_requirements && (
                <Card className="border-emerald-200 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-700">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2 text-emerald-900 dark:text-emerald-300">
                      <Users className="w-5 h-5" />
                      {t("متطلبات الموارد", "Resource Requirements")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid md:grid-cols-2 gap-3">
                      <div className="p-3 bg-white dark:bg-gray-800 rounded">
                        <p className="text-sm text-gray-600 dark:text-gray-400">{t("المتطوعون المطلوبون", "Volunteers Needed")}</p>
                        <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                          {generatedEvent.resource_requirements.volunteers_needed}
                        </p>
                      </div>
                      <div className="p-3 bg-white dark:bg-gray-800 rounded">
                        <p className="text-sm text-gray-600 dark:text-gray-400">{t("الميزانية المقدرة", "Estimated Budget")}</p>
                        <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                          {generatedEvent.resource_requirements.estimated_budget}
                        </p>
                      </div>
                    </div>

                    {generatedEvent.resource_requirements.volunteer_roles && (
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                          {t("أدوار المتطوعين:", "Volunteer Roles:")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {generatedEvent.resource_requirements.volunteer_roles.map((role, idx) => (
                            <Badge key={idx} variant="outline" className="dark:border-gray-600 dark:text-gray-300">{role}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {generatedEvent.resource_requirements.materials_needed && (
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                          {t("المواد المطلوبة:", "Materials Needed:")}
                        </p>
                        <ul className="space-y-1">
                          {generatedEvent.resource_requirements.materials_needed.map((item, idx) => (
                            <li key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                              <span className="text-emerald-600 dark:text-emerald-400">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Tips and Challenges */}
              <div className="grid md:grid-cols-2 gap-4">
                {generatedEvent.similar_events_tips && generatedEvent.similar_events_tips.length > 0 && (
                  <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-700">
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2 text-yellow-900 dark:text-yellow-300">
                        <Lightbulb className="w-4 h-4" />
                        {t("نصائح", "Tips")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {generatedEvent.similar_events_tips.map((tip, idx) => (
                          <li key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                            <span className="text-yellow-600 dark:text-yellow-400">✓</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {generatedEvent.potential_challenges && generatedEvent.potential_challenges.length > 0 && (
                  <Card className="border-orange-200 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-700">
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2 text-orange-900 dark:text-orange-300">
                        {t("التحديات المحتملة", "Potential Challenges")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {generatedEvent.potential_challenges.map((challenge, idx) => (
                          <li key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                            <span className="text-orange-600 dark:text-orange-400">!</span>
                            <span>{challenge}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setGeneratedEvent(null);
                    setEventIdea("");
                  }}
                  className="dark:border-gray-600 dark:text-gray-200"
                >
                  {t("إنشاء جديد", "Generate New")}
                </Button>
                <Button
                  className="bg-purple-600 hover:bg-purple-700"
                  onClick={handleUseEvent}
                >
                  <Copy className="w-4 h-4 mr-2" />
                  {t("استخدام هذه الخطة", "Use This Plan")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
