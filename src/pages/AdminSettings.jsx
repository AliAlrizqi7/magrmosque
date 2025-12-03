
import React, { useState, useEffect } from "react";
import { getCurrentUser ,updateCurrentUserProfile } from "@/services/authService";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query"; // Added useQuery
import { db } from "@/firebase";
import { collection, getDocs, updateDoc, doc, setDoc } from "firebase/firestore";
import { uploadPublicFile } from "@/services/storageService";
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
  Shield, 
  Globe,
  Mail,
  AlertCircle,
  Settings,
  Users,
  Calendar,
  Megaphone,
  Briefcase,
  Trophy, // New import
  Zap // New import
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useToast } from "@/components/ui/use-toast";

export default function AdminSettings() {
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
    notification_preferences: {
      events: true,
      announcements: true,
      lectures: true,
      messages: true
    }
  });

  const [appSettings, setAppSettings] = useState({
    gamification_enabled: true
  });

  const { data: settingsData } = useQuery({
    queryKey: ['appSettings'],
    queryFn: async () => {
      const snap = await getDocs(collection(db, "appSettings"));
      const record = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).find(s => s.setting_key === "gamification");
      return record || null;
    },
  });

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

  useEffect(() => {
    if (settingsData) {
      setAppSettings({
        gamification_enabled: settingsData.setting_value?.enabled !== false
      });
    }
  }, [settingsData]);

  const updateMutation = useMutation({
    mutationFn: (data) => updateCurrentUserProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      toast({ title: t("Settings updated successfully!", "تم تحديث الإعدادات بنجاح!"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Update settings error", error);
      toast({ title: t("Could not update settings", "تعذر تحديث الإعدادات"), variant: "destructive", duration: 3500 });
    }
  });

  const updateAppSettingsMutation = useMutation({
    mutationFn: async (enabled) => {
      if (!user) {
        throw new Error("User not loaded yet.");
      }

      const settingData = {
        setting_key: 'gamification',
        setting_value: { enabled },
        updated_by_id: user.id,
        updated_by_name: user.full_name
      };

      const existing = settingsData;
      if (existing?.id) {
        return await updateDoc(doc(db, "appSettings", existing.id), settingData);
      }
      return await setDoc(doc(collection(db, "appSettings")), settingData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appSettings'] });
      toast({ title: t("Gamification settings updated!", "تم تحديث إعدادات التلعيب!"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Update gamification setting error", error);
      toast({ title: t("Could not update gamification", "تعذر تحديث التلعيب"), variant: "destructive", duration: 3500 });
    }
  });

  const toggleGamification = () => {
    const newValue = !appSettings.gamification_enabled;
    setAppSettings({ gamification_enabled: newValue });
    updateAppSettingsMutation.mutate(newValue);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadPublicFile(file, "profile-images");
      setFormData({ ...formData, profile_image: url });
      await updateCurrentUserProfile({ profile_image: url });
    } catch (error) {
      console.error("Settings image upload failed:", error);
      toast({ title: t("Failed to upload image", "فشل رفع الصورة"), variant: "destructive", duration: 3500 });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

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
          <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-rose-600 rounded-xl flex items-center justify-center">
            <Settings className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              {t("Admin Settings", "إعدادات المسؤول")}
            </h1>
            <p className="text-sm md:text-base text-gray-600">
              {t("Manage your account and preferences", "إدارة حسابك وتفضيلاتك")}
            </p>
          </div>
        </div>

        {/* Admin Badge */}
        <Card className="border-red-200 bg-gradient-to-br from-red-50 to-rose-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-red-600" />
              <div>
                <p className="font-bold text-red-900">{t("Administrator Account", "حساب المسؤول")}</p>
                <p className="text-sm text-red-700">
                  {t("You have full system access and permissions", "لديك وصول كامل للنظام والصلاحيات")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* NEW: Gamification Settings */}
        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-300 text-base md:text-lg">
              <Trophy className="w-5 h-5" />
              {t("Gamification System", "نظام التلعيب")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start justify-between gap-4 p-4 bg-white dark:bg-gray-800 rounded-lg">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {t("Enable Points & Badges", "تفعيل النقاط والشارات")}
                  </h4>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  {t(
                    "Allow members to earn points and badges for participation. This encourages engagement through forum posts, event attendance, volunteering, and more.",
                    "السماح للأعضاء بكسب النقاط والشارات للمشاركة. هذا يشجع التفاعل من خلال منشورات المنتدى وحضور الفعاليات والتطوع والمزيد."
                  )}
                </p>
                <div className="flex items-center gap-4 text-sm">
                  <Badge className={appSettings.gamification_enabled ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>
                    {appSettings.gamification_enabled ? t("Active", "نشط") : t("Disabled", "معطل")}
                  </Badge>
                  {appSettings.gamification_enabled && (
                    <span className="text-gray-600 dark:text-gray-400">
                      {t("Members can see points in sidebar", "يمكن للأعضاء رؤية النقاط في الشريط الجانبي")}
                    </span>
                  )}
                </div>
              </div>
              <Button
                onClick={toggleGamification}
                className={appSettings.gamification_enabled ? "bg-gray-600 hover:bg-gray-700" : "bg-purple-600 hover:bg-purple-700"}
                disabled={updateAppSettingsMutation.isPending}
              >
                {appSettings.gamification_enabled ? t("Disable", "تعطيل") : t("Enable", "تفعيل")}
              </Button>
            </div>

            {!appSettings.gamification_enabled && ( // Show message when disabled
              <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
                <p className="text-sm text-purple-800 dark:text-purple-300">
                  💡 {t(
                    "When disabled, members won't earn points or badges for activities, and existing points will be hidden.",
                    "عند التعطيل، لن يكسب الأعضاء نقاطاً أو شارات للأنشطة، وسيتم إخفاء النقاط الموجودة."
                  )}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Profile Picture */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <User className="w-5 h-5" />
                {t("Profile Picture", "صورة الملف الشخصي")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 md:w-24 md:h-24 bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center overflow-hidden">
                  {formData.profile_image ? (
                    <img src={formData.profile_image} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white font-bold text-2xl md:text-3xl">
                      {user.full_name?.[0]?.toUpperCase() || "A"}
                    </span>
                  )}
                </div>
                <div>
                  <label htmlFor="profile-upload">
                    <Button type="button" variant="outline" disabled={uploading} asChild>
                      <span className="text-sm md:text-base">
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
                  <p className="text-xs md:text-sm text-gray-500 mt-2">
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
                  placeholder="(815) 397-3311"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Job Title", "المسمى الوظيفي")}
                </label>
                <Input
                  value={formData.occupation}
                  onChange={(e) => setFormData({...formData, occupation: e.target.value})}
                  placeholder={t("e.g., Mosque Administrator", "مثال: مسؤول المسجد")}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Location", "الموقع")}
                </label>
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  placeholder="Rockford, IL"
                />
              </div>
            </CardContent>
          </Card>

          {/* Bio */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base md:text-lg">{t("About", "نبذة")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Bio (English)", "النبذة (إنجليزي)")}
                </label>
                <Textarea
                  value={formData.bio_en}
                  onChange={(e) => setFormData({...formData, bio_en: e.target.value})}
                  className="h-24"
                  placeholder={t("Your role and responsibilities...", "دورك ومسؤولياتك...")}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Bio (Arabic)", "النبذة (عربي)")}
                </label>
                <Textarea
                  value={formData.bio_ar}
                  onChange={(e) => setFormData({...formData, bio_ar: e.target.value})}
                  className="h-24"
                  dir="rtl"
                  placeholder={t("Your role and responsibilities...", "دورك ومسؤولياتك...")}
                />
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
                <p className="text-xs text-gray-500 mt-2">
                  {t("This will change the language throughout the app", "سيؤدي هذا إلى تغيير اللغة في جميع أنحاء التطبيق")}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Notification Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <Bell className="w-5 h-5" />
                {t("Notification Preferences", "تفضيلات الإشعارات")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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

          {/* Admin Contact Info */}
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900 text-base md:text-lg">
                <Mail className="w-5 h-5" />
                {t("Contact Information", "معلومات الاتصال")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-blue-800 mb-2">
                    {t(
                      "As an administrator, your contact information is important for community members to reach you.",
                      "بصفتك مسؤولاً، معلومات الاتصال الخاصة بك مهمة لأفراد المجتمع للتواصل معك."
                    )}
                  </p>
                  <div className="space-y-2 text-sm">
                    <p className="text-gray-700">
                      <strong>{t("Email:", "البريد الإلكتروني:")}</strong> {user.email}
                    </p>
                    {formData.phone && (
                      <p className="text-gray-700">
                        <strong>{t("Phone:", "الهاتف:")}</strong> {formData.phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security */}
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-900 text-base md:text-lg">
                <Shield className="w-5 h-5" />
                {t("Security & Access", "الأمان والوصول")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{t("Account Role", "دور الحساب")}</p>
                    <p className="text-xs text-gray-600">{t("Your permission level", "مستوى صلاحياتك")}</p>
                  </div>
                  <Badge className="bg-red-600 text-white">
                    {(user?.role || "user").toUpperCase()}
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{t("Account Verified", "الحساب موثق")}</p>
                    <p className="text-xs text-gray-600">{t("Your account status", "حالة حسابك")}</p>
                  </div>
                  <Badge className={user?.emailVerified ? "bg-green-600 text-white" : "bg-gray-400 text-white"}>
                    {user?.emailVerified ? t("VERIFIED", "موثق") : t("UNVERIFIED", "غير موثق")}
                  </Badge>
                </div>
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
              className="bg-red-600 hover:bg-red-700 w-full sm:w-auto" 
              disabled={updateMutation.isPending}
            >
              <Save className="w-4 h-4 mr-2" />
              {updateMutation.isPending ? t("Saving...", "جاري الحفظ...") : t("Save Changes", "حفظ التغييرات")}
            </Button>
          </div>
        </form>

        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base md:text-lg">{t("Quick Links", "روابط سريعة")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 gap-3">
              <Button
                variant="outline"
                className="justify-start"
                onClick={() => navigate(createPageUrl("AdminUsers"))}
              >
                <Users className="w-4 h-4 mr-2" />
                {t("Manage Users", "إدارة المستخدمين")}
              </Button>
              <Button
                variant="outline"
                className="justify-start"
                onClick={() => navigate(createPageUrl("AdminEvents"))}
              >
                <Calendar className="w-4 h-4 mr-2" />
                {t("Manage Events", "إدارة الفعاليات")}
              </Button>
              <Button
                variant="outline"
                className="justify-start"
                onClick={() => navigate(createPageUrl("AdminAnnouncements"))}
              >
                <Megaphone className="w-4 h-4 mr-2" />
                {t("Manage Announcements", "إدارة الإعلانات")}
              </Button>
              <Button
                variant="outline"
                className="justify-start"
                onClick={() => navigate(createPageUrl("AdminVolunteerDashboard"))}
              >
                <Briefcase className="w-4 h-4 mr-2" />
                {t("Volunteer Dashboard", "لوحة المتطوعين")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
