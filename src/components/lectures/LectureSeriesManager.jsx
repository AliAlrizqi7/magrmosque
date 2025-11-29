import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Edit, Trash2, CheckCircle } from "lucide-react";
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

export default function LectureSeriesManager({ language }) {
  const [showDialog, setShowDialog] = useState(false);
  const [editingSeries, setEditingSeries] = useState(null);
  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    speaker: "",
    category: "general",
    total_lectures: 0,
    status: "ongoing"
  });

  const queryClient = useQueryClient();
  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const { data: series = [] } = useQuery({
    queryKey: ['lectureSeries'],
    queryFn: async () => {
      // TODO: lecture series management via Firebase
      return [];
    },
  });

  const { data: allLectures = [] } = useQuery({
    queryKey: ['allLectures'],
    queryFn: async () => {
      // TODO: load lectures for series from Firebase
      return [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      // TODO: create lecture series in Firebase
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectureSeries'] });
      setShowDialog(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      // TODO: update lecture series in Firebase
      return { id, ...data };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectureSeries'] });
      setShowDialog(false);
      setEditingSeries(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      // TODO: delete lecture series in Firebase
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectureSeries'] });
    },
  });

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      speaker: "",
      category: "general",
      total_lectures: 0,
      status: "ongoing"
    });
  };

  const handleEdit = (seriesItem) => {
    setEditingSeries(seriesItem);
    setFormData({
      title_en: seriesItem.title_en || "",
      title_ar: seriesItem.title_ar || "",
      description_en: seriesItem.description_en || "",
      description_ar: seriesItem.description_ar || "",
      speaker: seriesItem.speaker || "",
      category: seriesItem.category || "general",
      total_lectures: seriesItem.total_lectures || 0,
      status: seriesItem.status || "ongoing"
    });
    setShowDialog(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingSeries) {
      updateMutation.mutate({ id: editingSeries.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const getSeriesLectures = (seriesId) => {
    return allLectures.filter(l => l.series_id === seriesId);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {t("Lecture Series", "سلاسل المحاضرات")}
        </h2>
        <Button onClick={() => setShowDialog(true)} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-5 h-5 mr-2" />
          {t("New Series", "سلسلة جديدة")}
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {series.map(seriesItem => {
          const lectures = getSeriesLectures(seriesItem.id);
          const progress = seriesItem.total_lectures > 0 
            ? Math.round((seriesItem.completed_lectures / seriesItem.total_lectures) * 100)
            : 0;

          return (
            <Card key={seriesItem.id} className="dark:bg-gray-800 dark:border-gray-700">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <CardTitle className="text-lg dark:text-white">
                      {language === "en" ? seriesItem.title_en : seriesItem.title_ar || seriesItem.title_en}
                    </CardTitle>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {seriesItem.speaker}
                    </p>
                  </div>
                  <Badge className={
                    seriesItem.status === 'completed' ? 'bg-green-100 text-green-700' :
                    seriesItem.status === 'ongoing' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-700'
                  }>
                    {seriesItem.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {language === "en" ? seriesItem.description_en : seriesItem.description_ar || seriesItem.description_en}
                </p>
                
                <div className="flex items-center gap-2 text-sm">
                  <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-emerald-600 h-2 rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="text-gray-700 dark:text-gray-300 font-medium">
                    {seriesItem.completed_lectures || 0}/{seriesItem.total_lectures || 0}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
                  <span>{lectures.length} {t("lectures added", "محاضرات مضافة")}</span>
                  <Badge variant="outline" className="dark:border-gray-600">{seriesItem.category}</Badge>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(seriesItem)} className="flex-1 dark:border-gray-600 dark:text-gray-200">
                    <Edit className="w-4 h-4 mr-1" />
                    {t("Edit", "تعديل")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-red-600 hover:text-red-700 dark:border-red-600"
                    onClick={() => {
                      if (confirm(t("Delete this series?", "حذف هذه السلسلة؟"))) {
                        deleteMutation.mutate(seriesItem.id);
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={(open) => {
        setShowDialog(open);
        if (!open) {
          setEditingSeries(null);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-2xl dark:bg-gray-800">
          <DialogHeader>
            <DialogTitle className="dark:text-white">
              {editingSeries ? t("Edit Series", "تعديل السلسلة") : t("Create New Series", "إنشاء سلسلة جديدة")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Title (English)", "العنوان (إنجليزي)")} *
                </label>
                <Input
                  value={formData.title_en}
                  onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                  required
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
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Description (English)", "الوصف (إنجليزي)")}
                </label>
                <Textarea
                  value={formData.description_en}
                  onChange={(e) => setFormData({...formData, description_en: e.target.value})}
                  className="h-24 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Description (Arabic)", "الوصف (عربي)")}
                </label>
                <Textarea
                  value={formData.description_ar}
                  onChange={(e) => setFormData({...formData, description_ar: e.target.value})}
                  className="h-24 dark:bg-gray-700 dark:text-white"
                  dir="rtl"
                />
              </div>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Speaker", "المحاضر")} *
                </label>
                <Input
                  value={formData.speaker}
                  onChange={(e) => setFormData({...formData, speaker: e.target.value})}
                  required
                  className="dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Category", "الفئة")}
                </label>
                <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                  <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tafseer">{t("Tafseer", "تفسير")}</SelectItem>
                    <SelectItem value="hadith">{t("Hadith", "حديث")}</SelectItem>
                    <SelectItem value="fiqh">{t("Fiqh", "فقه")}</SelectItem>
                    <SelectItem value="seerah">{t("Seerah", "سيرة")}</SelectItem>
                    <SelectItem value="general">{t("General", "عام")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Status", "الحالة")}
                </label>
                <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                  <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upcoming">{t("Upcoming", "قادم")}</SelectItem>
                    <SelectItem value="ongoing">{t("Ongoing", "جارٍ")}</SelectItem>
                    <SelectItem value="completed">{t("Completed", "مكتمل")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)} className="dark:border-gray-600 dark:text-gray-200">
                {t("Cancel", "إلغاء")}
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                {editingSeries ? t("Update Series", "تحديث السلسلة") : t("Create Series", "إنشاء سلسلة")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
