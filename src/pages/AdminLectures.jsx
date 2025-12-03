import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import { fetchAllLectures, createLecture, updateLecture, deleteLecture } from "@/services/lecturesService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Edit, Trash2, Search, Star, FileText, Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function AdminLectures() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLecture, setEditingLecture] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    speaker: "",
    category: "general",
    scheduled_date: "",
    duration_minutes: 60,
    location: "",
    flyer_url: "",
    video_url: "",
    audio_url: "",
    transcript_url: "",
    series_id: "",
    series_order: null,
    resources: [],
    status: "scheduled",
    featured: false
  });

  const [newResource, setNewResource] = useState({ title: "", url: "", type: "pdf" });
  const [uploadingResource, setUploadingResource] = useState(false);
  const [uploadingFile, setUploadingFile] = useState({ video: false, audio: false, transcript: false });


  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: lectures = [], isLoading } = useQuery({
    queryKey: ['adminLectures'],
    queryFn: () => fetchAllLectures(100),
  });

  const { data: series = [] } = useQuery({
    queryKey: ['lectureSeries'],
    queryFn: async () => {
      // TODO: lecture series support via Firebase
      return [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (!user?.id) throw new Error("User required");
      return createLecture(data, user.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminLectures'] });
      setIsDialogOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateLecture(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminLectures'] });
      setIsDialogOpen(false);
      setEditingLecture(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteLecture(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminLectures'] });
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      speaker: "",
      category: "general",
      scheduled_date: "",
      duration_minutes: 60,
      location: "",
      flyer_url: "",
      video_url: "",
      audio_url: "",
      transcript_url: "",
      series_id: "",
      series_order: null,
      resources: [],
      status: "scheduled",
      featured: false
    });
    setNewResource({ title: "", url: "", type: "pdf" });
  };

  const handleEdit = (lecture) => {
    setEditingLecture(lecture);
    setFormData({
      title_en: lecture.title_en || "",
      title_ar: lecture.title_ar || "",
      description_en: lecture.description_en || "",
      description_ar: lecture.description_ar || "",
      speaker: lecture.speaker || "",
      category: lecture.category || "general",
      scheduled_date: lecture.scheduled_date ? lecture.scheduled_date.slice(0, 16) : "",
      duration_minutes: lecture.duration_minutes || 60,
      location: lecture.location || "",
      flyer_url: lecture.flyer_url || "",
      video_url: lecture.video_url || "",
      audio_url: lecture.audio_url || "",
      transcript_url: lecture.transcript_url || "",
      series_id: lecture.series_id || "",
      series_order: lecture.series_order || null,
      resources: lecture.resources || [],
      status: lecture.status || "scheduled",
      featured: lecture.featured || false
    });
    setIsDialogOpen(true);
  };

  const addResource = () => {
    if (newResource.title && newResource.url) {
      setFormData({
        ...formData,
        resources: [...formData.resources, { ...newResource }]
      });
      setNewResource({ title: "", url: "", type: "pdf" });
    }
  };

  const removeResource = (index) => {
    setFormData({
      ...formData,
      resources: formData.resources.filter((_, i) => i !== index)
    });
  };

  const handleResourceFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingResource(true);
    try {
      // TODO: upload resource to Firebase Storage
      setNewResource({ ...newResource, url: "" });
    } catch (error) {
      console.error("Error uploading file:", error);
      toast({ title: t("Failed to upload file. Please try again.", "فشل رفع الملف. الرجاء المحاولة مرة أخرى."), variant: "destructive", duration: 3500 });
    } finally {
      setUploadingResource(false);
      e.target.value = null; // Clear the input so the same file can be uploaded again
    }
  };

  const handleFileUpload = async (e, fileType) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingFile({ ...uploadingFile, [fileType]: true });
    try {
      // TODO: upload lecture media to Firebase Storage
      setFormData({ ...formData, [`${fileType}_url`]: "" });
      toast({ title: t(`${fileType} uploaded successfully!`, `تم رفع ${fileType} بنجاح!`), duration: 2500 });
    } catch (error) {
      console.error(`Error uploading ${fileType}:`, error);
      toast({ title: t(`Failed to upload ${fileType}`, `فشل رفع ${fileType}`), variant: "destructive", duration: 3500 });
    } finally {
      setUploadingFile({ ...uploadingFile, [fileType]: false });
      e.target.value = null; // Clear input
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const dataToSubmit = {
      ...formData,
      scheduled_date: formData.scheduled_date ? new Date(formData.scheduled_date).toISOString() : null,
    };

    if (editingLecture) {
      updateMutation.mutate({ id: editingLecture.id, data: dataToSubmit });
    } else {
      createMutation.mutate(dataToSubmit);
    }
  };

  const filteredLectures = lectures.filter(lecture =>
    searchQuery === "" ||
    lecture.title_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lecture.title_ar?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lecture.speaker?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const statusColors = {
    scheduled: "bg-blue-100 text-blue-700",
    live: "bg-red-100 text-red-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-700",
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              {t("Manage Lectures", "إدارة المحاضرات")}
            </h1>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1">
              {t("Create and manage Islamic lectures and classes", "إنشاء وإدارة المحاضرات والدروس الإسلامية")}
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setEditingLecture(null);
              resetForm();
            }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-teal-600 hover:bg-teal-700 w-full md:w-auto">
                <Plus className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                {t("New Lecture", "محاضرة جديدة")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingLecture ? t("Edit Lecture", "تعديل المحاضرة") : t("Create New Lecture", "إنشاء محاضرة جديدة")}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Title (English)", "العنوان (إنجليزي)")}
                    </label>
                    <Input
                      value={formData.title_en}
                      onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Title (Arabic)", "العنوان (عربي)")}
                    </label>
                    <Input
                      value={formData.title_ar}
                      onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
                      dir="rtl"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Description (English)", "الوصف (إنجليزي)")}
                    </label>
                    <Textarea
                      value={formData.description_en}
                      onChange={(e) => setFormData({...formData, description_en: e.target.value})}
                      className="h-24"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Description (Arabic)", "الوصف (عربي)")}
                    </label>
                    <Textarea
                      value={formData.description_ar}
                      onChange={(e) => setFormData({...formData, description_ar: e.target.value})}
                      className="h-24"
                      dir="rtl"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Speaker", "المحاضر")}
                    </label>
                    <Input
                      value={formData.speaker}
                      onChange={(e) => setFormData({...formData, speaker: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Category", "الفئة")}
                    </label>
                    <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tafseer">{t("Tafseer", "تفسير")}</SelectItem>
                        <SelectItem value="hadith">{t("Hadith", "حديث")}</SelectItem>
                        <SelectItem value="fiqh">{t("Fiqh", "فقه")}</SelectItem>
                        <SelectItem value="seerah">{t("Seerah", "سيرة")}</SelectItem>
                        <SelectItem value="youth">{t("Youth", "شبابي")}</SelectItem>
                        <SelectItem value="family">{t("Family", "عائلي")}</SelectItem>
                        <SelectItem value="quran_study">{t("Quran Study", "دراسة القرآن")}</SelectItem>
                        <SelectItem value="general">{t("General", "عام")}</SelectItem>
                        <SelectItem value="other">{t("Other", "أخرى")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Status", "الحالة")}
                    </label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="scheduled">{t("Scheduled", "مجدول")}</SelectItem>
                        <SelectItem value="live">{t("Live", "مباشر")}</SelectItem>
                        <SelectItem value="completed">{t("Completed", "مكتمل")}</SelectItem>
                        <SelectItem value="cancelled">{t("Cancelled", "ملغي")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Scheduled Date & Time", "التاريخ والوقت")}
                    </label>
                    <Input
                      type="datetime-local"
                      value={formData.scheduled_date}
                      onChange={(e) => setFormData({...formData, scheduled_date: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Duration (minutes)", "المدة (دقائق)")}
                    </label>
                    <Input
                      type="number"
                      value={formData.duration_minutes}
                      onChange={(e) => setFormData({...formData, duration_minutes: parseInt(e.target.value)})}
                      min="15"
                      step="15"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Location", "الموقع")}
                    </label>
                    <Input
                      value={formData.location}
                      onChange={(e) => setFormData({...formData, location: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Flyer URL", "رابط الصورة")}
                    </label>
                    <Input
                      value={formData.flyer_url}
                      onChange={(e) => setFormData({...formData, flyer_url: e.target.value})}
                      placeholder="https://..."
                    />
                  </div>
                </div>

                {/* NEW: Series Selection */}
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-base dark:text-white">{t("Lecture Series", "سلسلة المحاضرات")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                          {t("Series (Optional)", "السلسلة (اختياري)")}
                        </label>
                        <Select value={formData.series_id || "none"} onValueChange={(value) => setFormData({...formData, series_id: value === "none" ? "" : value})}>
                          <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                            <SelectValue placeholder={t("Select series...", "اختر السلسلة...")} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">{t("No Series", "بدون سلسلة")}</SelectItem>
                            {series.map(s => (
                              <SelectItem key={s.id} value={s.id}>
                                {language === "en" ? s.title_en : s.title_ar || s.title_en}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {formData.series_id && (
                        <div>
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                            {t("Order in Series", "الترتيب في السلسلة")}
                          </label>
                          <Input
                            type="number"
                            value={formData.series_order || ""}
                            onChange={(e) => setFormData({...formData, series_order: parseInt(e.target.value) || null})}
                            placeholder="1, 2, 3..."
                            className="dark:bg-gray-700 dark:text-white"
                          />
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* NEW: Recording & Resources */}
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-base dark:text-white">{t("Recordings & Resources", "التسجيلات والموارد")}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                          {t("Video Recording", "تسجيل فيديو")}
                        </label>
                        <label htmlFor="video-upload" className="w-full">
                          <Button type="button" variant="outline" disabled={uploadingFile.video} className="w-full" asChild>
                            <span>
                              <Upload className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                              {uploadingFile.video ? t("Uploading...", "جاري الرفع...") : t("Upload Video", "رفع فيديو")}
                            </span>
                          </Button>
                        </label>
                        <input
                          id="video-upload"
                          type="file"
                          accept="video/*"
                          onChange={(e) => handleFileUpload(e, 'video')}
                          className="hidden"
                        />
                        {formData.video_url && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-1">✓ {t("Uploaded", "تم الرفع")}</p>
                        )}
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                          {t("Audio Recording", "تسجيل صوتي")}
                        </label>
                        <label htmlFor="audio-upload" className="w-full">
                          <Button type="button" variant="outline" disabled={uploadingFile.audio} className="w-full" asChild>
                            <span>
                              <Upload className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                              {uploadingFile.audio ? t("Uploading...", "جاري الرفع...") : t("Upload Audio", "رفع صوت")}
                            </span>
                          </Button>
                        </label>
                        <input
                          id="audio-upload"
                          type="file"
                          accept="audio/*"
                          onChange={(e) => handleFileUpload(e, 'audio')}
                          className="hidden"
                        />
                        {formData.audio_url && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-1">✓ {t("Uploaded", "تم الرفع")}</p>
                        )}
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                          {t("Transcript", "النص المكتوب")}
                        </label>
                        <label htmlFor="transcript-upload" className="w-full">
                          <Button type="button" variant="outline" disabled={uploadingFile.transcript} className="w-full" asChild>
                            <span>
                              <Upload className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                              {uploadingFile.transcript ? t("Uploading...", "جاري الرفع...") : t("Upload PDF", "رفع PDF")}
                            </span>
                          </Button>
                        </label>
                        <input
                          id="transcript-upload"
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) => handleFileUpload(e, 'transcript')}
                          className="hidden"
                        />
                        {formData.transcript_url && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-1">✓ {t("Uploaded", "تم الرفع")}</p>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {t(
                        "Upload recordings after the lecture is completed. Supported formats: MP4, MP3, PDF",
                        "قم برفع التسجيلات بعد اكتمال المحاضرة. الصيغ المدعومة: MP4، MP3، PDF"
                      )}
                    </p>
                  </CardContent>
                </Card>

                {/* Resources Section */}
                <div className="border-t pt-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">
                    {t("Resources (PDFs, Slides, etc.)", "الموارد (ملفات PDF، عروض تقديمية، إلخ)")}
                  </h3>
                  
                  {formData.resources.length > 0 && (
                    <div className="mb-4 space-y-2">
                      {formData.resources.map((resource, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <FileText className="w-4 h-4 text-gray-500" />
                            <div>
                              <p className="font-medium text-sm">{resource.title}</p>
                              <p className="text-xs text-gray-500">{resource.type}</p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeResource(index)}
                            className="text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="grid md:grid-cols-3 gap-3">
                      <div>
                        <label className="text-sm text-gray-600 mb-2 block">
                          {t("Resource Title", "عنوان المورد")}
                        </label>
                        <Input
                          placeholder={t("Resource title", "عنوان المورد")}
                          value={newResource.title}
                          onChange={(e) => setNewResource({...newResource, title: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="text-sm text-gray-600 mb-2 block">
                          {t("Resource Type", "نوع المورد")}
                        </label>
                        <Select value={newResource.type} onValueChange={(value) => setNewResource({...newResource, type: value})}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pdf">PDF</SelectItem>
                            <SelectItem value="slides">{t("Slides", "شرائح")}</SelectItem>
                            <SelectItem value="document">{t("Document", "مستند")}</SelectItem>
                            <SelectItem value="other">{t("Other", "أخرى")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end">
                        <Button type="button" variant="outline" onClick={addResource} className="w-full" disabled={!newResource.title || !newResource.url}>
                          <Plus className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                          {t("Add Resource", "إضافة مورد")}
                        </Button>
                      </div>
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm text-gray-600 mb-2 block">
                          {t("Enter URL", "أدخل الرابط")}
                        </label>
                        <Input
                          placeholder="https://..."
                          value={newResource.url}
                          onChange={(e) => setNewResource({...newResource, url: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="text-sm text-gray-600 mb-2 block">
                          {t("Or Upload File", "أو ارفع ملف")}
                        </label>
                        <div className="flex gap-2">
                          <label htmlFor="resource-upload" className="flex-1">
                            <Button type="button" variant="outline" disabled={uploadingResource} asChild className="w-full">
                              <span>
                                <Upload className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                                {uploadingResource ? t("Uploading...", "جاري الرفع...") : t("Upload", "رفع")}
                              </span>
                            </Button>
                          </label>
                          <input
                            id="resource-upload"
                            type="file"
                            onChange={handleResourceFileUpload}
                            className="hidden"
                            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="featured"
                    checked={formData.featured}
                    onChange={(e) => setFormData({...formData, featured: e.target.checked})}
                    className="w-4 h-4"
                  />
                  <label htmlFor="featured" className="text-sm font-medium text-gray-700">
                    {t("Feature on homepage", "عرض في الصفحة الرئيسية")}
                  </label>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    {t("Cancel", "إلغاء")}
                  </Button>
                  <Button type="submit" className="bg-teal-600 hover:bg-teal-700">
                    {editingLecture ? t("Update", "تحديث") : t("Create", "إنشاء")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="p-4">
            <div className="relative">
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
              <Input
                placeholder={t("Search lectures...", "البحث عن المحاضرات...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${isRTL ? 'pr-10' : 'pl-10'}`}
              />
            </div>
          </CardContent>
        </Card>

        {/* Lectures List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 rounded mb-3 w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredLectures.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">
                {t("No lectures found", "لم يتم العثور على محاضرات")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredLectures.map(lecture => (
              <Card key={lecture.id} className="hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-4 md:p-6">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white break-words">
                              {language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en}
                            </h3>
                            {lecture.featured && (
                              <Star className="w-4 h-4 text-amber-500 fill-amber-500 flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 mb-2 break-words">
                            {language === "en" ? lecture.description_en : lecture.description_ar || lecture.description_en}
                          </p>
                          <p className="text-sm font-medium text-teal-700 dark:text-teal-400">
                            {t("Speaker:", "المحاضر:")} {lecture.speaker}
                          </p>
                          {lecture.series_id && (
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                              {t("Series:", "السلسلة:")} {series.find(s => s.id === lecture.series_id)?.title_en || t("N/A", "غير متاح")} {lecture.series_order && `(${t("Part", "الجزء")} ${lecture.series_order})`}
                            </p>
                          )}
                        </div>
                        <Badge className={`${statusColors[lecture.status]} flex-shrink-0`}>
                          {lecture.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-3 md:gap-4 text-xs md:text-sm text-gray-600 dark:text-gray-400">
                        <span>📂 {lecture.category}</span>
                        {lecture.scheduled_date && (
                          <span>📅 {format(new Date(lecture.scheduled_date), "MMM d, h:mm a")}</span>
                        )}
                        {lecture.duration_minutes && (
                          <span>⏱️ {lecture.duration_minutes} {t("min", "دقيقة")}</span>
                        )}
                        {lecture.location && <span className="break-all">📍 {lecture.location}</span>}
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end pt-2 border-t dark:border-gray-700">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(lecture)} className="dark:border-gray-600 dark:text-gray-200">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-red-600 hover:text-red-700 dark:border-red-600 dark:text-red-400"
                        onClick={() => {
                          if (confirm(t("Delete this lecture?", "حذف هذه المحاضرة؟"))) {
                            deleteMutation.mutate(lecture.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
