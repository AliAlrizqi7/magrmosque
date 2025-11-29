import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import { fetchAllLectures, createLecture, updateLecture, deleteLecture } from "@/services/lecturesService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Edit, Trash2, Search, Video, Headphones, FileText, Upload, Link as LinkIcon } from "lucide-react";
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

export default function ImamLectures() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLecture, setEditingLecture] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();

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
    resources: [],
    status: "scheduled",
    featured: false
  });

  const [newResource, setNewResource] = useState({ title: "", url: "", type: "pdf" });
  const [uploadingResource, setUploadingResource] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
      setFormData(prev => ({ ...prev, speaker: currentUser.full_name }));
    };
    fetchUser();
  }, []);

  const { data: allLectures = [], isLoading } = useQuery({
    queryKey: ['imamLectures'],
    queryFn: async () => {
      const lectures = await fetchAllLectures(100);
      return lectures.filter(l => l.speaker === user?.full_name);
    },
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (!user?.id) throw new Error("User required");
      return createLecture(data, user.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamLectures'] });
      setIsDialogOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateLecture(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamLectures'] });
      setIsDialogOpen(false);
      setEditingLecture(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteLecture(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamLectures'] });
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
      speaker: user?.full_name || "",
      category: "general",
      scheduled_date: "",
      duration_minutes: 60,
      location: "",
      flyer_url: "",
      video_url: "",
      audio_url: "",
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
      console.error("Error uploading resource file:", error);
      // Optionally display an error message to the user
    } finally {
      setUploadingResource(false);
      e.target.value = null; // Clear the input so same file can be selected again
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

  const filteredLectures = allLectures.filter(lecture =>
    searchQuery === "" ||
    lecture.title_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lecture.title_ar?.toLowerCase().includes(searchQuery.toLowerCase())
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {t("My Lectures", "محاضراتي")}
            </h1>
            <p className="text-gray-600">
              {t("Manage your lectures and classes", "إدارة محاضراتك ودروسك")}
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
              <Button className="bg-teal-600 hover:bg-teal-700">
                <Plus className="w-5 h-5 mr-2" />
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
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Duration (min)", "المدة (دقيقة)")}
                    </label>
                    <Input
                      type="number"
                      value={formData.duration_minutes}
                      onChange={(e) => setFormData({...formData, duration_minutes: parseInt(e.target.value)})}
                      min="15"
                      step="15"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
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
                      {t("Video URL", "رابط الفيديو")}
                    </label>
                    <Input
                      value={formData.video_url}
                      onChange={(e) => setFormData({...formData, video_url: e.target.value})}
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("Audio URL", "رابط الصوت")}
                    </label>
                    <Input
                      value={formData.audio_url}
                      onChange={(e) => setFormData({...formData, audio_url: e.target.value})}
                      placeholder="https://..."
                    />
                  </div>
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
                      <Input
                        placeholder={t("Resource title", "عنوان المورد")}
                        value={newResource.title}
                        onChange={(e) => setNewResource({...newResource, title: e.target.value})}
                      />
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
                      <Button type="button" variant="outline" onClick={addResource} disabled={!newResource.title || !newResource.url}>
                        <Plus className="w-4 h-4 mr-2" />
                        {t("Add", "إضافة")}
                      </Button>
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm text-gray-600 mb-2 block">
                          {t("Enter URL", "أدخل الرابط")}
                        </label>
                        <Input
                          placeholder="https://example.com/document.pdf"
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
                                <Upload className="w-4 h-4 mr-2" />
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
              <p className="text-gray-500 mb-4">
                {t("No lectures found", "لم يتم العثور على محاضرات")}
              </p>
              <Button className="bg-teal-600 hover:bg-teal-700" onClick={() => setIsDialogOpen(true)}>
                <Plus className="w-5 h-5 mr-2" />
                {t("Create Your First Lecture", "أنشئ محاضرتك الأولى")}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredLectures.map(lecture => (
              <Card key={lecture.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-gray-900 mb-2">
                            {language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en}
                          </h3>
                          <p className="text-gray-600 mb-2">
                            {language === "en" ? lecture.description_en : lecture.description_ar || lecture.description_en}
                          </p>
                        </div>
                        <Badge className={statusColors[lecture.status]}>
                          {lecture.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-3">
                        <Badge variant="outline">{lecture.category}</Badge>
                        {lecture.scheduled_date && (
                          <span>📅 {format(new Date(lecture.scheduled_date), "MMM d, yyyy h:mm a")}</span>
                        )}
                        {lecture.duration_minutes && (
                          <span>⏱️ {lecture.duration_minutes} {t("min", "دقيقة")}</span>
                        )}
                        {lecture.location && <span>📍 {lecture.location}</span>}
                      </div>
                      
                      {/* Resources */}
                      {lecture.resources && lecture.resources.length > 0 && (
                        <div className="mb-3">
                          <p className="text-sm font-semibold text-gray-700 mb-2">{t("Resources:", "الموارد:")}</p>
                          <div className="flex flex-wrap gap-2">
                            {lecture.resources.map((resource, idx) => (
                              <Button key={idx} variant="outline" size="sm" asChild>
                                <a href={resource.url} target="_blank" rel="noopener noreferrer">
                                  <FileText className="w-4 h-4 mr-2" />
                                  {resource.title}
                                </a>
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        {lecture.video_url && (
                          <Button variant="outline" size="sm" asChild>
                            <a href={lecture.video_url} target="_blank" rel="noopener noreferrer">
                              <Video className="w-4 h-4 mr-2" />
                              {t("Video", "فيديو")}
                            </a>
                          </Button>
                        )}
                        {lecture.audio_url && (
                          <Button variant="outline" size="sm" asChild>
                            <a href={lecture.audio_url} target="_blank" rel="noopener noreferrer">
                              <Headphones className="w-4 h-4 mr-2" />
                              {t("Audio", "صوت")}
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(lecture)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-red-600 hover:text-red-700"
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
