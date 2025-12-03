import React, { useState, useEffect } from "react";
import { getCurrentUser ,updateCurrentUserProfile } from "@/services/authService"
import { uploadPublicFile } from "@/services/storageService";
import { fetchAllHalaqaSessions } from "@/services/halaqaService";
import { fetchVolunteerApplications } from "@/services/volunteeringService";

import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  User,
  Save,
  Upload,
  Bell,
  Trophy,
  Heart,
  Shield,
  Globe,
  BookMarked,
  Clock
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function ImamProfile() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    preferred_language: "en",
    profile_image: "",
    bio_en: "",
    bio_ar: "",
    occupation: "",
    location: "",
    expertise: [],
    notification_preferences: {
      events: true,
      announcements: true,
      lectures: true,
      messages: true
    }
  });

  const [newExpertise, setNewExpertise] = useState("");

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
      setFormData({
        full_name: currentUser.full_name || "",
        phone: currentUser.phone || "",
        preferred_language: currentUser.preferred_language || "en",
        profile_image: currentUser.profile_image || "",
        bio_en: currentUser.bio_en || "",
        bio_ar: currentUser.bio_ar || "",
        occupation: currentUser.occupation || "",
        location: currentUser.location || "",
        expertise: currentUser.expertise || [],
        notification_preferences: currentUser.notification_preferences || {
          events: true,
          announcements: true,
          lectures: true,
          messages: true
        }
      });
    };
    fetchUser();
  }, []);

  const { data: myApplications = [] } = useQuery({
    queryKey: ['myVolunteerApplications', user?.id],
    queryFn: async () => {
      if (!user) return [];
      return await fetchVolunteerApplications({ volunteer_id: user.id }, 50);
    },
    enabled: !!user,
  });

  const { data: myBadges = [] } = useQuery({
    queryKey: ['myVolunteerBadges', user?.id],
    queryFn: async () => {
      if (!user) return [];
      // TODO: load volunteer badges from Firebase
      return [];
    },
    enabled: !!user,
  });

  const { data: upcomingSessions = [] } = useQuery({
    queryKey: ['imamUpcomingSessions', user?.id],
    queryFn: async () => {
      if (!user) return [];
      return await fetchAllHalaqaSessions({ instructor_id: user.id, status: 'scheduled' });
    },
    enabled: !!user,
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateCurrentUserProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      toast({ title: t("Profile updated successfully!", "تم تحديث الملف الشخصي بنجاح!"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Update imam profile error", error);
      toast({ title: t("Could not update profile", "تعذر تحديث الملف الشخصي"), variant: "destructive", duration: 3500 });
    }
  });

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileUrl = await uploadPublicFile(file, "profile-images");
      setFormData({ ...formData, profile_image: fileUrl });
      await updateCurrentUserProfile({ profile_image: fileUrl });
    } catch (error) {
      console.error("Profile image upload failed:", error);
      toast({ title: t("Failed to upload profile image. Please try again.", "فشل رفع صورة الملف الشخصي. يرجى المحاولة مرة أخرى."), variant: "destructive", duration: 3500 });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  const addExpertise = () => {
    if (newExpertise.trim()) {
      setFormData({
        ...formData,
        expertise: [...formData.expertise, newExpertise.trim()]
      });
      setNewExpertise("");
    }
  };

  const removeExpertise = (index) => {
    setFormData({
      ...formData,
      expertise: formData.expertise.filter((_, i) => i !== index)
    });
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const totalHours = myApplications.reduce((sum, app) => sum + (app.hours_logged || 0), 0);
  const approvedApplications = myApplications.filter(app => app.status === 'approved').length;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              {t("Imam Profile & Settings", "ملف الإمام والإعدادات")}
            </h1>
            <p className="text-sm md:text-base text-gray-600">
              {t("Manage your profile and account settings", "إدارة ملفك الشخصي وإعدادات الحساب")}
            </p>
          </div>
        </div>

        {/* Role Badge */}
        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-indigo-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-purple-600" />
              <div>
                <p className="font-bold text-purple-900">{t("Imam Account", "حساب الإمام")}</p>
                <p className="text-sm text-purple-700">
                  {t("You have access to lectures, halaqa, and appointments", "لديك وصول للمحاضرات والحلقات والمواعيد")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-900 text-base md:text-lg">
              <Bell className="w-5 h-5" />
              {t("Contact Information", "معلومات الاتصال")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm space-y-2">
              <p className="text-gray-700">
                <strong>{t("Email:", "البريد الإلكتروني:")}</strong> {user.email}
              </p>
              {formData.phone && (
                <p className="text-gray-700">
                  <strong>{t("Phone:", "الهاتف:")}</strong> {formData.phone}
                </p>
              )}
              <p className="text-xs text-blue-600 mt-2">
                {t(
                  "💡 Tip: Community members can reach you through the appointment system and inbox",
                  "💡 نصيحة: يمكن لأفراد المجتمع التواصل معك من خلال نظام المواعيد والرسائل"
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Profile Picture */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                {t("Profile Picture", "صورة الملف الشخصي")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center overflow-hidden">
                  {formData.profile_image ? (
                    <img src={formData.profile_image} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white font-bold text-3xl">
                      {user.full_name?.[0]?.toUpperCase() || "U"}
                    </span>
                  )}
                </div>
                <div>
                  <label htmlFor="profile-upload">
                    <Button type="button" variant="outline" disabled={uploading} asChild>
                      <span>
                        <Upload className="w-4 h-4 mr-2" />
                        {uploading ? t("Uploading...", "جاري الرفع...") : t("Upload Photo", "رفع صورة")}
                      </span>
                    </Button>
                  </label>
                  <input
                    id="profile-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <p className="text-sm text-gray-500 mt-2">
                    {t("JPG, PNG or GIF. Max 5MB.", "JPG أو PNG أو GIF. الحد الأقصى 5 ميجابايت.")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base md:text-lg">{t("Personal Information", "المعلومات الشخصية")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Full Name", "الاسم الكامل")}
                </label>
                <Input
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Email", "البريد الإلكتروني")}
                </label>
                <Input
                  value={user.email}
                  disabled
                  className="bg-gray-100"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {t("Email cannot be changed", "لا يمكن تغيير البريد الإلكتروني")}
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Phone Number", "رقم الهاتف")}
                </label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  placeholder="(361) 232-1485"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Title/Position", "اللقب/المنصب")}
                </label>
                <Input
                  value={formData.occupation}
                  onChange={(e) => setFormData({...formData, occupation: e.target.value})}
                  placeholder={t("e.g., Imam, Scholar", "مثال: إمام، عالم")}
                />
              </div>
            </CardContent>
          </Card>

          {/* Bio */}
          <Card>
            <CardHeader>
              <CardTitle>{t("Bio", "السيرة الذاتية")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Bio (English)", "السيرة الذاتية (إنجليزي)")}
                </label>
                <Textarea
                  value={formData.bio_en}
                  onChange={(e) => setFormData({...formData, bio_en: e.target.value})}
                  className="h-24"
                  placeholder={t("Tell us about yourself...", "أخبرنا عن نفسك...")}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Bio (Arabic)", "السيرة الذاتية (عربي)")}
                </label>
                <Textarea
                  value={formData.bio_ar}
                  onChange={(e) => setFormData({...formData, bio_ar: e.target.value})}
                  className="h-24"
                  dir="rtl"
                  placeholder={t("Tell us about yourself...", "أخبرنا عن نفسك...")}
                />
              </div>
            </CardContent>
          </Card>

          {/* Areas of Expertise */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base md:text-lg">{t("Areas of Expertise", "مجالات الخبرة")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Expertise & Specializations", "الخبرات والتخصصات")}
                </label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newExpertise}
                    onChange={(e) => setNewExpertise(e.target.value)}
                    placeholder={t("e.g., Tafseer, Fiqh, Hadith", "مثال: التفسير، الفقه، الحديث")}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addExpertise())}
                  />
                  <Button type="button" onClick={addExpertise}>
                    {t("Add", "إضافة")}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.expertise.map((exp, idx) => (
                    <Badge key={idx} className="bg-purple-100 text-purple-700">
                      {exp}
                      <button
                        type="button"
                        onClick={() => removeExpertise(idx)}
                        className="ml-2 hover:text-purple-900"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Language Preference */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <Globe className="w-5 h-5" />
                {t("Language & Display", "اللغة والعرض")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Preferred Language", "اللغة المفضلة")}
                </label>
                <select
                  value={formData.preferred_language}
                  onChange={(e) => setFormData({...formData, preferred_language: e.target.value})}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="en">English</option>
                  <option value="ar">العربية (Arabic)</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Notification Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                {t("Notification Preferences", "تفضيلات الإشعارات")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  {t("Event Notifications", "إشعارات الفعاليات")}
                </label>
                <input
                  type="checkbox"
                  checked={formData.notification_preferences.events}
                  onChange={(e) => setFormData({
                    ...formData,
                    notification_preferences: {
                      ...formData.notification_preferences,
                      events: e.target.checked
                    }
                  })}
                  className="w-5 h-5"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  {t("Announcement Notifications", "إشعارات الإعلانات")}
                </label>
                <input
                  type="checkbox"
                  checked={formData.notification_preferences.announcements}
                  onChange={(e) => setFormData({
                    ...formData,
                    notification_preferences: {
                      ...formData.notification_preferences,
                      announcements: e.target.checked
                    }
                  })}
                  className="w-5 h-5"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  {t("Lecture Notifications", "إشعارات المحاضرات")}
                </label>
                <input
                  type="checkbox"
                  checked={formData.notification_preferences.lectures}
                  onChange={(e) => setFormData({
                    ...formData,
                    notification_preferences: {
                      ...formData.notification_preferences,
                      lectures: e.target.checked
                    }
                  })}
                  className="w-5 h-5"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                  {t("Message Notifications", "إشعارات الرسائل")}
                </label>
                <input
                  type="checkbox"
                  checked={formData.notification_preferences.messages}
                  onChange={(e) => setFormData({
                    ...formData,
                    notification_preferences: {
                      ...formData.notification_preferences,
                      messages: e.target.checked
                    }
                  })}
                  className="w-5 h-5"
                />
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => navigate(-1)} className="w-full sm:w-auto">
              {t("Cancel", "إلغاء")}
            </Button>
            <Button
              type="submit"
              className="bg-purple-600 hover:bg-purple-700 w-full sm:w-auto"
              disabled={updateMutation.isPending}
            >
              <Save className="w-4 h-4 mr-2" />
              {updateMutation.isPending ? t("Saving...", "جاري الحفظ...") : t("Save Changes", "حفظ التغييرات")}
            </Button>
          </div>
        </form>

        {/* Upcoming Sessions */}
        {upcomingSessions.length > 0 && (
          <Card className="border-emerald-200 bg-emerald-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-900 text-base md:text-lg">
                <BookMarked className="w-5 h-5" />
                {t("Upcoming Halaqa Sessions", "جلسات الحلقة القادمة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {upcomingSessions.slice(0, 5).map(session => (
                  <div key={session.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-emerald-200">
                    <div>
                      <p className="font-medium text-gray-900">{session.student_name}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-600">
                        <Clock className="w-3 h-3" />
                        <span>{format(new Date(session.scheduled_date), "MMM d, h:mm a")}</span>
                      </div>
                    </div>
                    <Badge className="bg-emerald-100 text-emerald-700">
                      {session.session_type}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Volunteer Stats */}
        {myApplications.length > 0 && (
          <Card className="border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-rose-900">
                <Heart className="w-5 h-5" />
                {t("Volunteer Contributions", "مساهمات التطوع")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4 mb-4">
                <div className="text-center p-4 bg-white rounded-lg border border-rose-200">
                  <p className="text-3xl font-bold text-rose-600">{totalHours}</p>
                  <p className="text-sm text-gray-600">{t("Hours Volunteered", "ساعات التطوع")}</p>
                </div>
                <div className="text-center p-4 bg-white rounded-lg border border-rose-200">
                  <p className="text-3xl font-bold text-blue-600">{approvedApplications}</p>
                  <p className="text-sm text-gray-600">{t("Active Projects", "المشاريع النشطة")}</p>
                </div>
                <div className="text-center p-4 bg-white rounded-lg border border-rose-200">
                  <p className="text-3xl font-bold text-amber-600">{myBadges.length}</p>
                  <p className="text-sm text-gray-600">{t("Badges Earned", "الأوسمة المكتسبة")}</p>
                </div>
              </div>

              {myApplications.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-gray-900 mb-2">{t("Recent Activities", "الأنشطة الأخيرة")}</h4>
                  {myApplications.slice(0, 3).map(app => (
                    <div key={app.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-rose-200">
                      <div>
                        <p className="font-medium text-gray-900">{app.project_name || t("Volunteer Activity", "نشاط تطوعي")}</p>
                        <Badge className={
                          app.status === 'approved' ? "bg-green-100 text-green-700 hover:bg-green-100" :
                          app.status === 'pending' ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-100" :
                          "bg-gray-100 text-gray-700 hover:bg-gray-100"
                        }>
                          {app.status}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-emerald-600">{app.hours_logged || 0} {t("hours", "ساعات")}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Badges */}
        {myBadges.length > 0 && (
          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-900">
                <Trophy className="w-5 h-5" />
                {t("My Badges", "أوسمتي")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                {myBadges.map(badge => (
                  <div key={badge.id} className="p-4 bg-white rounded-lg border-2 border-amber-300 text-center">
                    <div className="text-4xl mb-2">{badge.icon || "🏆"}</div>
                    <h4 className="font-bold text-gray-900 mb-1">
                      {language === "en" ? badge.badge_name_en : badge.badge_name_ar || badge.badge_name_en}
                    </h4>
                    <p className="text-xs text-gray-600 mb-2">
                      {language === "en" ? badge.description_en : badge.description_ar || badge.description_en}
                    </p>
                    <p className="text-xs text-amber-700 font-semibold">
                      {t("Earned:", "تم الحصول عليها:")} {format(new Date(badge.earned_date), "MMM d, yyyy")}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
