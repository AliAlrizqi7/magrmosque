
import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchForumTopics, createForumTopic, updateForumTopic } from "@/services/forumService";
import { uploadPublicFile } from "@/services/storageService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Plus, Eye, Lock, Unlock, Users, TrendingUp, Upload } from "lucide-react";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";

export default function FStaffForum() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    content_en: "",
    content_ar: "",
    category: "general",
    image_url: "",
  });

  const [uploadingImage, setUploadingImage] = useState(false);
  const { toast } = useToast();

  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: topics = [] } = useQuery({
    queryKey: ['femaleForumTopics'],
    queryFn: () => fetchForumTopics({ gender_restriction: 'female' }, 50),
  });

  const createMutation = useMutation({
    mutationFn: (data) => createForumTopic({
      ...data,
      author_id: user?.id || null,
      author_name: user?.full_name || "",
      gender_restriction: 'female',
      status: 'active',
    }, user?.id || null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['femaleForumTopics'] });
      setShowDialog(false);
      resetForm();
    },
  });

  const toggleLockMutation = useMutation({
    mutationFn: ({ id, locked }) => updateForumTopic(id, { locked }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['femaleForumTopics'] });
    },
  });

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      content_en: "",
      content_ar: "",
      category: "general",
      image_url: "",
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const url = await uploadPublicFile(file, `forum/${user?.id || "uploads"}`);
      setFormData({ ...formData, image_url: url });
      toast({ title: t("Image uploaded successfully!", "تم رفع الصورة بنجاح!"), duration: 2500 });
    } catch (error) {
      console.error("Error uploading image:", error);
      toast({ title: t("Failed to upload image. Please try again.", "فشل رفع الصورة. الرجاء المحاولة مرة أخرى."), variant: "destructive", duration: 3500 });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) return;
    createMutation.mutate(formData);
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t("Sisters Forum", "منتدى الأخوات")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Manage forum discussions for sisters", "إدارة نقاشات المنتدى للأخوات")}
            </p>
          </div>
          <Button onClick={() => setShowDialog(true)} className="bg-rose-600 hover:bg-rose-700">
            <Plus className="w-5 h-5 mr-2" />
            {t("New Topic", "موضوع جديد")}
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-rose-100 dark:bg-rose-800 rounded-xl flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-rose-600 dark:text-rose-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{topics.length}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Topics", "إجمالي المواضيع")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-800 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {topics.filter(t => t.status === 'active').length}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Active", "نشط")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-800 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-600 dark:text-purple-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {topics.reduce((sum, t) => sum + (t.reply_count || 0), 0)}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Replies", "إجمالي الردود")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Topics List */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-white">{t("Forum Topics", "مواضيع المنتدى")}</CardTitle>
          </CardHeader>
          <CardContent>
            {topics.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  {t("No forum topics yet", "لا توجد مواضيع بعد")}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {topics.map(topic => (
                  <div key={topic.id} className="p-4 border dark:border-gray-700 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-bold text-gray-900 dark:text-white">
                            {language === "en" ? topic.title_en : topic.title_ar || topic.title_en}
                          </h3>
                          {topic.pinned && (
                            <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-800 dark:text-amber-200">
                              {t("Pinned", "مثبت")}
                            </Badge>
                          )}
                          {topic.locked && (
                            <Badge className="bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                              <Lock className="w-3 h-3 mr-1" />
                              {t("Locked", "مغلق")}
                            </Badge>
                          )}
                        </div>

                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">
                          {language === "en" ? topic.content_en : topic.content_ar || topic.content_en}
                        </p>
                        {topic.image_url && (
                          <img src={topic.image_url} alt="Topic" className="w-full h-32 object-cover rounded-lg mb-2" />
                        )}

                        <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                          <span>{t("By", "بواسطة")} {topic.author_name}</span>
                          <span>{format(new Date(topic.createdAt || topic.created_date), "MMM d, yyyy")}</span>
                          <span>{topic.reply_count || 0} {t("replies", "ردود")}</span>
                          <span>{topic.views || 0} {t("views", "مشاهدة")}</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Link to={createPageUrl(`ForumTopic?id=${topic.id}`)}>
                          <Button variant="outline" size="sm" className="dark:border-gray-600">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleLockMutation.mutate({ id: topic.id, locked: !topic.locked })}
                          className="dark:border-gray-600"
                        >
                          {topic.locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-2xl dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">{t("Create New Topic", "إنشاء موضوع جديد")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Title (English)", "العنوان (إنجليزي)")}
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
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Content (English)", "المحتوى (إنجليزي)")}
                </label>
                <Textarea
                  value={formData.content_en}
                  onChange={(e) => setFormData({...formData, content_en: e.target.value})}
                  required
                  className="h-32 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Content (Arabic)", "المحتوى (عربي)")}
                </label>
                <Textarea
                  value={formData.content_ar}
                  onChange={(e) => setFormData({...formData, content_ar: e.target.value})}
                  className="h-32 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Image (Optional)", "صورة (اختياري)")}
                </label>
                <div className="flex gap-2">
                  <label htmlFor="image-upload" className="flex-1">
                    <Button type="button" variant="outline" disabled={uploadingImage} className="w-full" asChild>
                      <span>
                        <Upload className="w-4 h-4 mr-2" />
                        {uploadingImage ? t("Uploading...", "جاري الرفع...") : t("Upload Image", "رفع صورة")}
                      </span>
                    </Button>
                  </label>
                  <input
                    id="image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
                {formData.image_url && (
                  <div className="mt-2">
                    <img src={formData.image_url} alt="Preview" className="w-full h-40 object-cover rounded-lg" />
                    <Button type="button" variant="ghost" size="sm" onClick={() => setFormData({...formData, image_url: ""})}
                      className="mt-1 text-red-600">
                      {t("Remove", "إزالة")}
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowDialog(false)} className="dark:border-gray-600 dark:text-gray-300">
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-rose-600 hover:bg-rose-700">
                  {t("Create Topic", "إنشاء موضوع")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
