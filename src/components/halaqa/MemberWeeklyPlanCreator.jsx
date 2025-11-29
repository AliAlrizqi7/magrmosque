import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Target, Plus, Trash2, Send, Calendar } from "lucide-react";
import { addWeeks, format } from "date-fns";
import { createLearningPath } from "@/services/halaqaService";

export default function MemberWeeklyPlanCreator({ user, language, onSubmit }) {
  const queryClient = useQueryClient();
  const [planData, setPlanData] = useState({
    path_duration_weeks: 4,
    start_date: format(new Date(), 'yyyy-MM-dd'),
    weekly_plan: [
      {
        week_number: 1,
        focus_area: "",
        surah_focus: "",
        verses_range: "",
        daily_exercises: [""],
        review_sessions: [""],
        goals: [""]
      }
    ],
    member_notes: ""
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const submitPlanMutation = useMutation({
    mutationFn: async (data) => {
      const endDate = addWeeks(new Date(data.start_date), data.path_duration_weeks);

      return await createLearningPath({
        student_id: user.id,
        student_name: user.full_name,
        created_by_id: user.id,
        created_by_type: "member",
        generated_by_ai: false,
        approval_status: "pending_approval",
        path_duration_weeks: data.path_duration_weeks,
        start_date: data.start_date,
        end_date: format(endDate, 'yyyy-MM-dd'),
        weekly_plan: data.weekly_plan,
        specific_exercises: [],
        recommended_review_schedule: [],
        status: "draft",
        progress_percentage: 0,
        member_notes: data.member_notes,
        adjustments_made: []
      });
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['myLearningPaths'] });
      // TODO: notify imams via Firebase notifications
      alert(t("Plan submitted for imam review!", "تم إرسال الخطة لمراجعة الإمام!"));
      if (onSubmit) onSubmit();
    },
  });

  const addWeekPlan = () => {
    setPlanData({
      ...planData,
      weekly_plan: [
        ...planData.weekly_plan,
        {
          week_number: planData.weekly_plan.length + 1,
          focus_area: "",
          surah_focus: "",
          verses_range: "",
          daily_exercises: [""],
          review_sessions: [""],
          goals: [""]
        }
      ]
    });
  };

  const removeWeekPlan = (index) => {
    setPlanData({
      ...planData,
      weekly_plan: planData.weekly_plan.filter((_, i) => i !== index)
    });
  };

  const updateWeekPlan = (weekIndex, field, value) => {
    const updated = planData.weekly_plan.map((week, i) => {
      if (i === weekIndex) {
        return { ...week, [field]: value };
      }
      return week;
    });
    setPlanData({ ...planData, weekly_plan: updated });
  };

  const addArrayItem = (weekIndex, arrayField) => {
    const updated = planData.weekly_plan.map((week, i) => {
      if (i === weekIndex) {
        return { ...week, [arrayField]: [...week[arrayField], ""] };
      }
      return week;
    });
    setPlanData({ ...planData, weekly_plan: updated });
  };

  const updateArrayItem = (weekIndex, arrayField, itemIndex, value) => {
    const updated = planData.weekly_plan.map((week, i) => {
      if (i === weekIndex) {
        const newArray = [...week[arrayField]];
        newArray[itemIndex] = value;
        return { ...week, [arrayField]: newArray };
      }
      return week;
    });
    setPlanData({ ...planData, weekly_plan: updated });
  };

  const removeArrayItem = (weekIndex, arrayField, itemIndex) => {
    const updated = planData.weekly_plan.map((week, i) => {
      if (i === weekIndex) {
        return { ...week, [arrayField]: week[arrayField].filter((_, idx) => idx !== itemIndex) };
      }
      return week;
    });
    setPlanData({ ...planData, weekly_plan: updated });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitPlanMutation.mutate(planData);
  };

  return (
    <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-indigo-900">
          <Target className="w-6 h-6" />
          {t("Create Your Weekly Memorization Plan", "أنشئ خطة الحفظ الأسبوعية الخاصة بك")}
        </CardTitle>
        <p className="text-sm text-indigo-700">
          {t(
            "Design your own learning plan and submit it to your imam for review and approval",
            "صمم خطة التعلم الخاصة بك وأرسلها لإمامك للمراجعة والموافقة"
          )}
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Plan Settings */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                {t("Duration (weeks)", "المدة (أسابيع)")}
              </label>
              <Input
                type="number"
                min="1"
                max="52"
                value={planData.path_duration_weeks}
                onChange={(e) => setPlanData({...planData, path_duration_weeks: parseInt(e.target.value)})}
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                {t("Start Date", "تاريخ البدء")}
              </label>
              <Input
                type="date"
                value={planData.start_date}
                onChange={(e) => setPlanData({...planData, start_date: e.target.value})}
                required
              />
            </div>
          </div>

          {/* Weekly Plans */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-gray-900">
                {t("Weekly Plan", "الخطة الأسبوعية")}
              </h4>
              <Button type="button" size="sm" onClick={addWeekPlan} variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                {t("Add Week", "إضافة أسبوع")}
              </Button>
            </div>

            {planData.weekly_plan.map((week, weekIdx) => (
              <Card key={weekIdx} className="border-purple-200">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {t("Week", "الأسبوع")} {week.week_number}
                    </CardTitle>
                    {planData.weekly_plan.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeWeekPlan(weekIdx)}
                        className="text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-gray-700 mb-1 block">
                        {t("Focus Area", "مجال التركيز")}
                      </label>
                      <Input
                        value={week.focus_area}
                        onChange={(e) => updateWeekPlan(weekIdx, 'focus_area', e.target.value)}
                        placeholder={t("e.g., Tajweed rules", "مثال: قواعد التجويد")}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-700 mb-1 block">
                        {t("Surah", "السورة")}
                      </label>
                      <Input
                        value={week.surah_focus}
                        onChange={(e) => updateWeekPlan(weekIdx, 'surah_focus', e.target.value)}
                        placeholder={t("e.g., Al-Mulk", "مثال: الملك")}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 mb-1 block">
                      {t("Verses Range", "نطاق الآيات")}
                    </label>
                    <Input
                      value={week.verses_range}
                      onChange={(e) => updateWeekPlan(weekIdx, 'verses_range', e.target.value)}
                      placeholder={t("e.g., 1-10", "مثال: 1-10")}
                    />
                  </div>

                  {/* Daily Exercises */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-gray-700">
                        {t("Daily Exercises", "التمارين اليومية")}
                      </label>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => addArrayItem(weekIdx, 'daily_exercises')}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        {t("Add", "إضافة")}
                      </Button>
                    </div>
                    {week.daily_exercises.map((exercise, exIdx) => (
                      <div key={exIdx} className="flex gap-2 mb-2">
                        <Input
                          value={exercise}
                          onChange={(e) => updateArrayItem(weekIdx, 'daily_exercises', exIdx, e.target.value)}
                          placeholder={t("Exercise description", "وصف التمرين")}
                          className="text-sm"
                        />
                        {week.daily_exercises.length > 1 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => removeArrayItem(weekIdx, 'daily_exercises', exIdx)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Goals */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-gray-700">
                        {t("Weekly Goals", "الأهداف الأسبوعية")}
                      </label>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => addArrayItem(weekIdx, 'goals')}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        {t("Add", "إضافة")}
                      </Button>
                    </div>
                    {week.goals.map((goal, gIdx) => (
                      <div key={gIdx} className="flex gap-2 mb-2">
                        <Input
                          value={goal}
                          onChange={(e) => updateArrayItem(weekIdx, 'goals', gIdx, e.target.value)}
                          placeholder={t("Goal description", "وصف الهدف")}
                          className="text-sm"
                        />
                        {week.goals.length > 1 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => removeArrayItem(weekIdx, 'goals', gIdx)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Member Notes */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              {t("Notes for Your Imam", "ملاحظات لإمامك")}
            </label>
            <Textarea
              value={planData.member_notes}
              onChange={(e) => setPlanData({...planData, member_notes: e.target.value})}
              placeholder={t(
                "Share any specific needs, challenges, or preferences...",
                "شارك أي احتياجات أو تحديات أو تفضيلات محددة..."
              )}
              className="h-24"
            />
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3">
            <Button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700"
              disabled={submitPlanMutation.isPending}
            >
              <Send className="w-4 h-4 mr-2" />
              {submitPlanMutation.isPending 
                ? t("Submitting...", "جاري الإرسال...") 
                : t("Submit for Approval", "إرسال للموافقة")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
