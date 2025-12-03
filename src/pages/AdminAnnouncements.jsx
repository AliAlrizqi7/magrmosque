
import React, { useState, useEffect } from "react";
import { listenToCurrentUser } from "@/services/usersService"
import { fetchAllAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement } from "@/services/announcementsService"
import { uploadPublicFile } from "@/services/storageService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Megaphone, Plus, Edit, Trash2, Search, Pin } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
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

export default function AdminAnnouncements() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    content_en: "",
    content_ar: "",
    priority: "normal",
    pinned: false,
    publish_date: "",
    expiry_date: "",
    status: "published",
    category: "general",
    send_notifications: true,
    imageUrl: ""
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const unsubscribe = listenToCurrentUser((currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || "en");
      } else {
        setUser(null);
        setLanguage("en");
      }
    });
    return () => unsubscribe();
  }, []);

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ['adminAnnouncements'],
    queryFn: () => fetchAllAnnouncements(100),
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (!user?.id) throw new Error("No user")
      const payload = {
        ...data,
        title: data.title_en || data.title_ar || data.title || "",
        body: data.content_en || data.content_ar || data.body || "",
        imageUrl: data.imageUrl || null,
        isPublic: data.status !== "draft",
      }
      const id = await createAnnouncement(payload, user.id)
      // TODO: sendAnnouncementNotifications(payload)
      return { id, ...payload }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAnnouncements'] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: t("Announcement saved", "تم حفظ الإعلان"),
        description: t("Your announcement is now live for members.", "إعلانك أصبح متاحاً للأعضاء."),
        duration: 3500,
        id: "announcement-success",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data, oldAnnouncement }) => {
      const payload = {
        ...data,
        title: data.title_en || data.title_ar || data.title || "",
        body: data.content_en || data.content_ar || data.body || "",
        imageUrl: data.imageUrl || null,
        isPublic: data.status !== "draft",
      }
      await updateAnnouncement(id, payload)
      // TODO: sendAnnouncementNotifications(payload)
      return { id, ...payload }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAnnouncements'] });
      setIsDialogOpen(false);
      setEditingAnnouncement(null);
      resetForm();
      toast({
        title: t("Announcement updated", "تم تحديث الإعلان"),
        duration: 3000,
        id: "announcement-success",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAnnouncement(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAnnouncements'] });
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      content_en: "",
      content_ar: "",
      priority: "normal",
      pinned: false,
      publish_date: "",
      expiry_date: "",
      status: "published",
      category: "general",
      send_notifications: true,
      imageUrl: ""
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadPublicFile(file, `announcements/${user?.id || "admin"}`);
      setFormData(prev => ({ ...prev, imageUrl: url }));
    } catch (error) {
      console.error("Image upload error:", error);
      toast({
        variant: "destructive",
        title: t("Upload failed", "فشل الرفع"),
        description: t("Image upload failed. Announcement was saved; you can edit and re-upload later.", "فشل رفع الصورة. تم حفظ الإعلان؛ يمكنك التعديل وإعادة الرفع لاحقاً."),
        duration: 4000,
        id: "announcement-upload-error",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleEdit = (announcement) => {
    setEditingAnnouncement(announcement);
    setFormData({
      title_en: announcement.title_en || "",
      title_ar: announcement.title_ar || "",
      content_en: announcement.content_en || "",
      content_ar: announcement.content_ar || "",
      priority: announcement.priority || "normal",
      pinned: announcement.pinned || false,
      publish_date: announcement.publish_date ? announcement.publish_date.slice(0, 16) : "",
      expiry_date: announcement.expiry_date ? announcement.expiry_date.slice(0, 16) : "",
      status: announcement.status || "published",
      category: announcement.category || "general",
      send_notifications: announcement.send_notifications !== false,
      imageUrl: announcement.imageUrl || ""
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const dataToSubmit = {
      ...formData,
      publish_date: formData.publish_date ? new Date(formData.publish_date).toISOString() : new Date().toISOString(),
      expiry_date: formData.expiry_date ? new Date(formData.expiry_date).toISOString() : null,
    };

    if (editingAnnouncement) {
      updateMutation.mutate({ id: editingAnnouncement.id, data: dataToSubmit, oldAnnouncement: editingAnnouncement });
    } else {
      createMutation.mutate(dataToSubmit);
    }
  };

  const filteredAnnouncements = announcements.filter(announcement =>
    searchQuery === "" ||
    announcement.title_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    announcement.title_ar?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const priorityColors = {
    normal: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
    high: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-200",
    urgent: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200",
  };

  const statusColors = {
    draft: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
    published: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200",
    archived: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200",
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              {t("Manage Announcements", "إدارة الإعلانات")}
            </h1>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1">
              {t("Create and manage mosque announcements", "إنشاء وإدارة إعلانات المسجد")}
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setEditingAnnouncement(null);
              resetForm();
            }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700 w-full md:w-auto">
                <Plus className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                {t("New Announcement", "إعلان جديد")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto dark:bg-gray-900 dark:text-gray-100">
              <DialogHeader>
                <DialogTitle className="dark:text-white">
                  {editingAnnouncement ? t("Edit Announcement", "تعديل الإعلان") : t("Create New Announcement", "إنشاء إعلان جديد")}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Title (English)", "العنوان (إنجليزي)")}
                    </label>
                    <Input
                      value={formData.title_en}
                      onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                      required
                      className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Title (Arabic)", "العنوان (عربي)")}
                    </label>
                    <Input
                      value={formData.title_ar}
                      onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
                      dir="rtl"
                      className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                  {t("Image (optional)", "صورة (اختياري)")}
                </label>
                <div className="flex items-center gap-3">
                  <Input
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder={t("Image URL", "رابط الصورة")}
                    className="flex-1 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
                  />
                  <label className="cursor-pointer">
                    <Button type="button" variant="outline" disabled={uploadingImage}>
                      {uploadingImage ? t("Uploading...", "جاري الرفع...") : t("Upload", "رفع")}
                    </Button>
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
                {formData.imageUrl && (
                  <img src={formData.imageUrl} alt="Announcement" className="w-full h-40 object-cover rounded" />
                )}
              </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Content (English)", "المحتوى (إنجليزي)")}
                    </label>
                    <Textarea
                      value={formData.content_en}
                      onChange={(e) => setFormData({...formData, content_en: e.target.value})}
                      className="h-32 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Content (Arabic)", "المحتوى (عربي)")}
                    </label>
                    <Textarea
                      value={formData.content_ar}
                      onChange={(e) => setFormData({...formData, content_ar: e.target.value})}
                      className="h-32 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
                      dir="rtl"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Priority", "الأولوية")}
                    </label>
                    <Select value={formData.priority} onValueChange={(value) => setFormData({...formData, priority: value})}>
                      <SelectTrigger className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700">
                        <SelectItem value="normal">{t("Normal", "عادي")}</SelectItem>
                        <SelectItem value="high">{t("High", "عالي")}</SelectItem>
                        <SelectItem value="urgent">{t("Urgent", "عاجل")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Category", "الفئة")}
                    </label>
                    <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                      <SelectTrigger className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700">
                        <SelectItem value="general">{t("General", "عام")}</SelectItem>
                        <SelectItem value="prayer_times">{t("Prayer Times", "أوقات الصلاة")}</SelectItem>
                        <SelectItem value="events">{t("Events", "فعاليات")}</SelectItem>
                        <SelectItem value="urgent">{t("Urgent", "عاجل")}</SelectItem>
                        <SelectItem value="ramadan">{t("Ramadan", "رمضان")}</SelectItem>
                        <SelectItem value="community">{t("Community", "مجتمعي")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Status", "الحالة")}
                    </label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                      <SelectTrigger className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700">
                        <SelectItem value="draft">{t("Draft", "مسودة")}</SelectItem>
                        <SelectItem value="published">{t("Published", "منشور")}</SelectItem>
                        <SelectItem value="archived">{t("Archived", "مؤرشف")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="pinned"
                        checked={formData.pinned}
                        onChange={(e) => setFormData({...formData, pinned: e.target.checked})}
                        className="w-4 h-4 dark:bg-gray-700 dark:border-gray-600 dark:checked:bg-orange-600 dark:checked:border-orange-600"
                      />
                      <label htmlFor="pinned" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t("Pin to top", "تثبيت في الأعلى")}
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <input
                    type="checkbox"
                    id="send_notifications"
                    checked={formData.send_notifications}
                    onChange={(e) => setFormData({...formData, send_notifications: e.target.checked})}
                    className="w-4 h-4 accent-orange-600"
                  />
                  <label htmlFor="send_notifications" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t("Send notifications to all users", "إرسال إشعارات لجميع المستخدمين")}
                  </label>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Publish Date", "تاريخ النشر")}
                    </label>
                    <Input
                      type="datetime-local"
                      value={formData.publish_date}
                      onChange={(e) => setFormData({...formData, publish_date: e.target.value})}
                      className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Expiry Date", "تاريخ الانتهاء")}
                    </label>
                    <Input
                      type="datetime-local"
                      value={formData.expiry_date}
                      onChange={(e) => setFormData({...formData, expiry_date: e.target.value})}
                      className="dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700">
                    {t("Cancel", "إلغاء")}
                  </Button>
                  <Button type="submit" className="bg-orange-600 hover:bg-orange-700">
                    {editingAnnouncement ? t("Update", "تحديث") : t("Create", "إنشاء")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="relative">
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5`} />
              <Input
                placeholder={t("Search announcements...", "البحث عن الإعلانات...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${isRTL ? 'pr-10' : 'pl-10'} dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600`}
              />
            </div>
          </CardContent>
        </Card>

        {/* Announcements List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 rounded mb-3 w-3/4 dark:bg-gray-700" />
                  <div className="h-4 bg-gray-200 rounded w-1/2 dark:bg-gray-600" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-12 text-center">
              <Megaphone className="w-16 h-16 mx-auto text-gray-300 mb-4 dark:text-gray-600" />
              <p className="text-gray-500 dark:text-gray-400">
                {t("No announcements found", "لم يتم العثور على إعلانات")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredAnnouncements.map(announcement => (
              <Card key={announcement.id} className="hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-4 md:p-6">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white break-words">
                              {language === "en" ? announcement.title_en : announcement.title_ar || announcement.title_en}
                            </h3>
                            {announcement.pinned && (
                              <Pin className="w-4 h-4 text-orange-600 flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 break-words">
                            {language === "en" ? announcement.content_en : announcement.content_ar || announcement.content_en}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 flex-shrink-0">
                          <Badge className={priorityColors[announcement.priority]}>
                            {announcement.priority}
                          </Badge>
                          <Badge className={statusColors[announcement.status]}>
                            {announcement.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3 md:gap-4 text-xs md:text-sm text-gray-600 dark:text-gray-400">
                        <span>📂 {announcement.category}</span>
                        <span>📅 {format(new Date(announcement.timestamp || announcement.createdAt || announcement.publish_date), "MMM d, yyyy")}</span>
                        {announcement.expiry_date && (
                          <span>⏰ {t("Expires:", "ينتهي:")} {format(new Date(announcement.expiry_date), "MMM d, yyyy")}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end pt-2 border-t dark:border-gray-700">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(announcement)} className="dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-red-600 hover:text-red-700 dark:border-red-600 dark:text-red-400 dark:hover:bg-red-900 dark:hover:text-red-200"
                        onClick={() => {
                          if (confirm(t("Delete this announcement?", "حذف هذا الإعلان؟"))) {
                            deleteMutation.mutate(announcement.id);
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
