import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, X, ListChecks } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CustomRSVPForm({ formData, setFormData, language }) {
  const t = (en, ar) => language === "en" ? en : ar;

  const addCustomQuestion = () => {
    const newQuestion = {
      question_en: "",
      question_ar: "",
      required: false,
      type: "text"
    };
    
    setFormData({
      ...formData,
      rsvp_custom_questions: [...(formData.rsvp_custom_questions || []), newQuestion]
    });
  };

  const removeCustomQuestion = (index) => {
    const questions = formData.rsvp_custom_questions || [];
    setFormData({
      ...formData,
      rsvp_custom_questions: questions.filter((_, i) => i !== index)
    });
  };

  const updateQuestion = (index, field, value) => {
    const questions = [...(formData.rsvp_custom_questions || [])];
    questions[index] = { ...questions[index], [field]: value };
    setFormData({
      ...formData,
      rsvp_custom_questions: questions
    });
  };

  return (
    <Card className="border-blue-200 bg-blue-50 dark:bg-blue-900/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-300 text-base">
          <ListChecks className="w-5 h-5" />
          {t("Custom RSVP Questions", "أسئلة تأكيد الحضور المخصصة")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              {t("Max guests per RSVP", "الحد الأقصى للضيوف لكل تأكيد")}
            </label>
            <Input
              type="number"
              min="0"
              max="10"
              placeholder={t("e.g., 5", "مثال: 5")}
              value={formData.rsvp_quantity_limit || ''}
              onChange={(e) => setFormData({
                ...formData,
                rsvp_quantity_limit: parseInt(e.target.value) || null
              })}
              className="dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              {t("Event capacity", "سعة الفعالية")}
            </label>
            <Input
              type="number"
              min="1"
              placeholder={t("e.g., 100", "مثال: 100")}
              value={formData.max_capacity || ''}
              onChange={(e) => setFormData({
                ...formData,
                max_capacity: parseInt(e.target.value) || null
              })}
              className="dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {t("Custom Questions", "أسئلة مخصصة")}
            </label>
            <Button
              type="button"
              size="sm"
              onClick={addCustomQuestion}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-1" />
              {t("Add Question", "إضافة سؤال")}
            </Button>
          </div>

          {formData.rsvp_custom_questions && formData.rsvp_custom_questions.length > 0 ? (
            <div className="space-y-3">
              {formData.rsvp_custom_questions.map((question, index) => (
                <Card key={index} className="bg-white dark:bg-gray-800">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <Badge className="bg-blue-600 text-white">
                        {t(`Question ${index + 1}`, `السؤال ${index + 1}`)}
                      </Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCustomQuestion(index)}
                        className="text-red-600 hover:text-red-700 h-6 w-6 p-0"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">
                          {t("Question (English)", "السؤال (إنجليزي)")}
                        </label>
                        <Input
                          placeholder={t("e.g., Dietary restrictions?", "مثال: قيود غذائية؟")}
                          value={question.question_en || ''}
                          onChange={(e) => updateQuestion(index, 'question_en', e.target.value)}
                          className="dark:bg-gray-700 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">
                          {t("Question (Arabic)", "السؤال (عربي)")}
                        </label>
                        <Input
                          placeholder={t("Arabic version", "النسخة العربية")}
                          value={question.question_ar || ''}
                          onChange={(e) => updateQuestion(index, 'question_ar', e.target.value)}
                          dir="rtl"
                          className="dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">
                          {t("Answer type", "نوع الإجابة")}
                        </label>
                        <Select
                          value={question.type || 'text'}
                          onValueChange={(value) => updateQuestion(index, 'type', value)}
                        >
                          <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">{t("Text", "نص")}</SelectItem>
                            <SelectItem value="number">{t("Number", "رقم")}</SelectItem>
                            <SelectItem value="yes_no">{t("Yes/No", "نعم/لا")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex items-end">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id={`required-${index}`}
                            checked={question.required || false}
                            onChange={(e) => updateQuestion(index, 'required', e.target.checked)}
                            className="w-4 h-4"
                          />
                          <label htmlFor={`required-${index}`} className="text-xs font-medium text-gray-700 dark:text-gray-300">
                            {t("Required", "مطلوب")}
                          </label>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500 dark:text-gray-400 text-sm">
              {t("No custom questions yet. Click 'Add Question' to create one.", "لا توجد أسئلة مخصصة بعد. انقر 'إضافة سؤال' لإنشاء واحد.")}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}