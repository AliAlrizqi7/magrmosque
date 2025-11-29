import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Save, Trash2, Copy, Edit, BookOpen } from "lucide-react";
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
import { fetchSessionTemplates, createSessionTemplate, updateSessionTemplate } from "@/services/halaqaService";

export default function SessionTemplateManager({ user, language, onApplyTemplate }) {
  const [showDialog, setShowDialog] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const queryClient = useQueryClient();
  const t = (en, ar) => language === "en" ? en : ar;
  const isRTL = language === "ar";

  const [formData, setFormData] = useState({
    template_name: "",
    session_mode: "one_on_one",
    session_type: "memorization",
    duration_minutes: 30,
    gender_restriction: "mixed",
    max_participants: 1,
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    default_surah: "",
    meeting_link: "",
    location: ""
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['sessionTemplates', user?.id],
    queryFn: async () => {
      if (!user) return [];
      return await fetchSessionTemplates({ instructor_id: user.id, is_active: true });
    },
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: (data) => createSessionTemplate({
      ...data,
      instructor_id: user.id,
      is_active: true
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessionTemplates'] });
      setShowDialog(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateSessionTemplate(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessionTemplates'] });
      setShowDialog(false);
      setEditingTemplate(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => updateSessionTemplate(id, { is_active: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessionTemplates'] });
    },
  });

  const resetForm = () => {
    setFormData({
      template_name: "",
      session_mode: "one_on_one",
      session_type: "memorization",
      duration_minutes: 30,
      gender_restriction: "mixed",
      max_participants: 1,
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      default_surah: "",
      meeting_link: "",
      location: ""
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingTemplate) {
      updateMutation.mutate({ id: editingTemplate.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (template) => {
    setEditingTemplate(template);
    setFormData({
      template_name: template.template_name,
      session_mode: template.session_mode,
      session_type: template.session_type,
      duration_minutes: template.duration_minutes,
      gender_restriction: template.gender_restriction,
      max_participants: template.max_participants,
      title_en: template.title_en || "",
      title_ar: template.title_ar || "",
      description_en: template.description_en || "",
      description_ar: template.description_ar || "",
      default_surah: template.default_surah || "",
      meeting_link: template.meeting_link || "",
      location: template.location || ""
    });
    setShowDialog(true);
  };

  return (
    <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 dark:border-indigo-800">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-indigo-900 dark:text-indigo-300">
            <BookOpen className="w-5 h-5" />
            {t("Session Templates", "قوالب الجلسات")}
          </CardTitle>
          <Button
            onClick={() => {
              setEditingTemplate(null);
              resetForm();
              setShowDialog(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-700"
            size="sm"
          >
            <Save className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
            {t("New Template", "قالب جديد")}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {templates.length === 0 ? (
          <p className="text-center text-gray-500 dark:text-gray-400 py-6">
            {t("No templates yet. Create one to save time!", "لا توجد قوالب بعد. أنشئ واحدًا لتوفير الوقت!")}
          </p>
        ) : (
          <div className="space-y-3">
            {templates.map(template => (
              <div key={template.id} className="p-4 bg-white dark:bg-gray-700 rounded-lg border-2 border-indigo-200 dark:border-indigo-700">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">{template.template_name}</h4>
                    <div className="flex flex-wrap gap-2 mb-2">
                      <Badge variant="outline" className="text-xs dark:border-gray-600">
                        {template.session_mode === 'group' ? t("Group", "مجموعة") : t("1-on-1", "فردي")}
                      </Badge>
                      <Badge variant="outline" className="text-xs dark:border-gray-600">{template.session_type}</Badge>
                      <Badge variant="outline" className="text-xs dark:border-gray-600">
                        {template.duration_minutes} {t("min", "دقيقة")}
                      </Badge>
                    </div>
                    {template.description_en && (
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {language === "en" ? template.description_en : template.description_ar || template.description_en}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onApplyTemplate(template)}
                      className="dark:border-gray-600"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleEdit(template)} className="dark:border-gray-600">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (confirm(t("Delete this template?", "حذف هذا القالب؟"))) {
                          deleteMutation.mutate(template.id);
                        }
                      }}
                      className="text-red-600 dark:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create/Edit Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {editingTemplate ? t("Edit Template", "تعديل القالب") : t("Create Template", "إنشاء قالب")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Template Name", "اسم القالب")} *
                </label>
                <Input
                  value={formData.template_name}
                  onChange={(e) => setFormData({...formData, template_name: e.target.value})}
                  placeholder={t("e.g., Weekly Memorization Session", "مثال: جلسة حفظ أسبوعية")}
                  required
                  className="dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Session Mode", "نمط الجلسة")}
                  </label>
                  <Select
                    value={formData.session_mode}
                    onValueChange={(value) => {
                      setFormData({
                        ...formData,
                        session_mode: value,
                        max_participants: value === 'group' ? 10 : 1
                      });
                    }}
                  >
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one_on_one">{t("One-on-One", "فردي")}</SelectItem>
                      <SelectItem value="group">{t("Group Session", "جلسة جماعية")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Gender", "الجنس")}
                  </label>
                  <Select
                    value={formData.gender_restriction}
                    onValueChange={(value) => setFormData({...formData, gender_restriction: value})}
                  >
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">{t("Mixed", "مختلط")}</SelectItem>
                      <SelectItem value="male">{t("Male Only", "رجال فقط")}</SelectItem>
                      <SelectItem value="female">{t("Female Only", "نساء فقط")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {formData.session_mode === 'group' && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Title (English)", "العنوان (إنجليزي)")}
                    </label>
                    <Input
                      value={formData.title_en}
                      onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                      className="dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Title (Arabic)", "العنوان (عربي)")}
                    </label>
                    <Input
                      value={formData.title_ar}
                      onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
                      dir="rtl"
                      className="dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowDialog(false)} className="dark:border-gray-600 dark:text-gray-300">
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">
                  {editingTemplate ? t("Update", "تحديث") : t("Create", "إنشاء")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
