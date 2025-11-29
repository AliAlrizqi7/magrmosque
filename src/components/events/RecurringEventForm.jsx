import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Repeat, Calendar } from "lucide-react";

export default function RecurringEventForm({ formData, setFormData, language }) {
  const t = (en, ar) => language === "en" ? en : ar;
  const isRTL = language === "ar";

  const daysOfWeek = [
    { value: 'monday', label: t('Monday', 'الإثنين') },
    { value: 'tuesday', label: t('Tuesday', 'الثلاثاء') },
    { value: 'wednesday', label: t('Wednesday', 'الأربعاء') },
    { value: 'thursday', label: t('Thursday', 'الخميس') },
    { value: 'friday', label: t('Friday', 'الجمعة') },
    { value: 'saturday', label: t('Saturday', 'السبت') },
    { value: 'sunday', label: t('Sunday', 'الأحد') }
  ];

  const toggleDayOfWeek = (day) => {
    const currentDays = formData.recurrence_pattern?.days_of_week || [];
    const newDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day];
    
    setFormData({
      ...formData,
      recurrence_pattern: {
        ...formData.recurrence_pattern,
        days_of_week: newDays
      }
    });
  };

  return (
    <Card className="border-purple-200 bg-purple-50 dark:bg-purple-900/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-300 text-base">
          <Repeat className="w-5 h-5" />
          {t("Recurring Event Settings", "إعدادات الفعالية المتكررة")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <input
            type="checkbox"
            id="is_recurring"
            checked={formData.is_recurring || false}
            onChange={(e) => setFormData({
              ...formData,
              is_recurring: e.target.checked,
              recurrence_pattern: e.target.checked ? {
                frequency: 'weekly',
                interval: 1,
                end_type: 'never',
                days_of_week: []
              } : null
            })}
            className="w-5 h-5"
          />
          <label htmlFor="is_recurring" className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {t("Make this a recurring event", "جعل هذه فعالية متكررة")}
          </label>
        </div>

        {formData.is_recurring && (
          <div className="space-y-4 pl-7">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Frequency", "التكرار")}
                </label>
                <Select
                  value={formData.recurrence_pattern?.frequency || 'weekly'}
                  onValueChange={(value) => setFormData({
                    ...formData,
                    recurrence_pattern: {
                      ...formData.recurrence_pattern,
                      frequency: value
                    }
                  })}
                >
                  <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">{t("Daily", "يومياً")}</SelectItem>
                    <SelectItem value="weekly">{t("Weekly", "أسبوعياً")}</SelectItem>
                    <SelectItem value="biweekly">{t("Biweekly", "كل أسبوعين")}</SelectItem>
                    <SelectItem value="monthly">{t("Monthly", "شهرياً")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Repeat every", "كرر كل")}
                </label>
                <Input
                  type="number"
                  min="1"
                  value={formData.recurrence_pattern?.interval || 1}
                  onChange={(e) => setFormData({
                    ...formData,
                    recurrence_pattern: {
                      ...formData.recurrence_pattern,
                      interval: parseInt(e.target.value) || 1
                    }
                  })}
                  className="dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            {/* Days of week for weekly recurrence */}
            {(formData.recurrence_pattern?.frequency === 'weekly' || formData.recurrence_pattern?.frequency === 'biweekly') && (
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Repeat on", "كرر في")}
                </label>
                <div className="flex flex-wrap gap-2">
                  {daysOfWeek.map(day => (
                    <Badge
                      key={day.value}
                      className={`cursor-pointer ${
                        formData.recurrence_pattern?.days_of_week?.includes(day.value)
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}
                      onClick={() => toggleDayOfWeek(day.value)}
                    >
                      {day.label}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                {t("Ends", "ينتهي")}
              </label>
              <Select
                value={formData.recurrence_pattern?.end_type || 'never'}
                onValueChange={(value) => setFormData({
                  ...formData,
                  recurrence_pattern: {
                    ...formData.recurrence_pattern,
                    end_type: value
                  }
                })}
              >
                <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="never">{t("Never", "أبداً")}</SelectItem>
                  <SelectItem value="after_occurrences">{t("After # occurrences", "بعد # مرات")}</SelectItem>
                  <SelectItem value="on_date">{t("On specific date", "في تاريخ محدد")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.recurrence_pattern?.end_type === 'after_occurrences' && (
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Number of occurrences", "عدد المرات")}
                </label>
                <Input
                  type="number"
                  min="1"
                  value={formData.recurrence_pattern?.end_after_occurrences || 10}
                  onChange={(e) => setFormData({
                    ...formData,
                    recurrence_pattern: {
                      ...formData.recurrence_pattern,
                      end_after_occurrences: parseInt(e.target.value) || 10
                    }
                  })}
                  className="dark:bg-gray-700 dark:text-white"
                />
              </div>
            )}

            {formData.recurrence_pattern?.end_type === 'on_date' && (
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("End date", "تاريخ الانتهاء")}
                </label>
                <Input
                  type="date"
                  value={formData.recurrence_pattern?.end_date || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    recurrence_pattern: {
                      ...formData.recurrence_pattern,
                      end_date: e.target.value
                    }
                  })}
                  className="dark:bg-gray-700 dark:text-white"
                />
              </div>
            )}

            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-xs text-blue-800 dark:text-blue-300">
                💡 {t(
                  "Recurring events will automatically generate future instances based on your pattern.",
                  "ستقوم الفعاليات المتكررة بتوليد الحالات المستقبلية تلقائياً بناءً على نمطك."
                )}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}