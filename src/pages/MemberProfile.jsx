import React, { useState, useEffect } from "react";
import { getCurrentUser ,updateCurrentUserProfile, resendVerificationEmail } from "@/services/authService"
import { fetchPublicEvents } from "@/services/eventsService";
import { fetchVolunteerApplications } from "@/services/volunteeringService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { User, Save, Upload, Bell, Trophy, Heart, Award, MessageSquare, Calendar, BookMarked, Shield, Globe, TrendingUp, Zap, MailCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import PointsDisplay from "../components/engagement/PointsDisplay";
import BadgeShowcase from "../components/engagement/BadgeShowcase";
import NotificationPreferences from "../components/notifications/NotificationPreferences";
import { useToast } from "@/components/ui/use-toast";

export default function MemberProfile() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    preferred_language: "en",
    profile_image: "",
    bio_en: "",
    bio_ar: "",
    interests: [],
    expertise: [],
    occupation: "",
    location: "",
    // notification_preferences removed from formData, handled by NotificationPreferences component
  });

  const [newInterest, setNewInterest] = useState("");
  const [newExpertise, setNewExpertise] = useState("");
  const { toast } = useToast();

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
        interests: currentUser.interests || [],
        expertise: currentUser.expertise || [],
        occupation: currentUser.occupation || "",
        location: currentUser.location || "",
        // notification_preferences removed from setFormData, handled by NotificationPreferences component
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

  const { data: myRSVPs = [] } = useQuery({
    queryKey: ['myRSVPs', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const allEvents = await fetchPublicEvents(100);
      return allEvents.filter(event =>
        event.rsvp_list?.some(rsvp => rsvp.user_id === user.id)
      );
    },
    enabled: !!user,
  });

  const { data: forumMembership } = useQuery({
    queryKey: ['myForumMembership', user?.id],
    queryFn: async () => {
      if (!user) return null;
      // TODO: load forum membership/approval status from Firestore
      return null;
    },
    enabled: !!user,
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateCurrentUserProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      toast({ title: t("Profile updated successfully!", "تم تحديث الملف الشخصي بنجاح!"), duration: 3000 });
    },
  });

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      // TODO: upload profile images to Firebase Storage and save URL
      console.warn("Profile image upload not implemented yet");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  const addInterest = () => {
    if (newInterest.trim()) {
      setFormData({
        ...formData,
        interests: [...formData.interests, newInterest.trim()]
      });
      setNewInterest("");
    }
  };

  const removeInterest = (index) => {
    setFormData({
      ...formData,
      interests: formData.interests.filter((_, i) => i !== index)
    });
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
  const isVerified = user?.emailVerified || false;

  const getForumStatusBadge = () => {
    if (!forumMembership) {
      return <Badge className="bg-gray-100 text-gray-700">{t("Not Requested", "لم يتم الطلب")}</Badge>;
    }
    switch (forumMembership.status) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-700">{t("Approved", "موافق عليه")}</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-700">{t("Pending", "قيد الانتظار")}</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-700">{t("Rejected", "مرفوض")}</Badge>;
      case 'suspended':
        return <Badge className="bg-orange-100 text-orange-700">{t("Suspended", "معلق")}</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-700">{t("Unknown", "غير معروف")}</Badge>;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center">
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              {t("My Profile & Settings", "ملفي الشخصي والإعدادات")}
            </h1>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">
              {t("Manage your information and preferences", "إدارة معلوماتك وتفضيلاتك")}
            </p>
          </div>
        </div>

        {/* NEW: Points & Badges Section */}
        {user && (
          <PointsDisplay userId={user.id} language={language} />
        )}

        {/* Account Status */}
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Shield className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="font-bold text-blue-900">{t("Member Account", "حساب عضو")}</p>
                  <p className="text-sm text-blue-700">
                    {isVerified
                      ? t("Verified Account", "حساب موثق")
                      : t("Account Pending Verification", "الحساب في انتظار التحقق")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={isVerified ? "bg-green-600 text-white" : "bg-yellow-600 text-white"}>
                  {isVerified ? t("VERIFIED", "موثق") : t("PENDING", "معلق")}
                </Badge>
                {!isVerified && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        await resendVerificationEmail();
                        toast({ title: t("Verification email sent", "تم إرسال بريد التحقق"), duration: 3000 });
                      } catch (error) {
                        toast({
                          variant: "destructive",
                          title: t("Failed to send", "فشل الإرسال"),
                          description: error.message || t("Please try again.", "يرجى المحاولة مرة أخرى."),
                          duration: 3500,
                        });
                      }
                    }}
                  >
                    <MailCheck className="w-4 h-4 mr-2" />
                    {t("Resend", "إعادة الإرسال")}
                  </Button>
                )}
              </div>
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
                <div className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center overflow-hidden">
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

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>{t("Basic Information", "المعلومات الأساسية")}</CardTitle>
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
                  placeholder="+1 (xxx) xxx-xxxx"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Occupation", "المهنة")}
                </label>
                <Input
                  value={formData.occupation}
                  onChange={(e) => setFormData({...formData, occupation: e.target.value})}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Location", "الموقع")}
                </label>
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  placeholder={t("City, State", "المدينة، الولاية")}
                />
              </div>
            </CardContent>
          </Card>

          {/* Bio & Interests */}
          <Card>
            <CardHeader>
              <CardTitle>{t("About Me", "نبذة عني")}</CardTitle>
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
                  placeholder={t("Tell us about yourself...", "أخبرنا عن نفسك...")}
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
                  placeholder={t("Tell us about yourself...", "أخبرنا عن نفسك...")}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Interests", "الاهتمامات")}
                </label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newInterest}
                    onChange={(e) => setNewInterest(e.target.value)}
                    placeholder={t("Add an interest...", "أضف اهتمام...")}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addInterest())}
                  />
                  <Button type="button" onClick={addInterest}>
                    {t("Add", "إضافة")}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.interests.map((interest, idx) => (
                    <Badge key={idx} className="bg-blue-100 text-blue-700">
                      {interest}
                      <button
                        type="button"
                        onClick={() => removeInterest(idx)}
                        className="ml-2 hover:text-blue-900"
                      >
                        &times;
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Expertise", "الخبرات")}
                </label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newExpertise}
                    onChange={(e) => setNewExpertise(e.target.value)}
                    placeholder={t("Add expertise...", "أضف خبرة...")}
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
                        &times;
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
                <p className="text-xs text-gray-500 mt-2">
                  {t("This will change the language throughout the app", "سيؤدي هذا إلى تغيير اللغة في جميع أنحاء التطبيق")}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Forum Membership Status */}
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <MessageSquare className="w-5 h-5" />
                {t("Forum Membership Status", "حالة عضوية المنتدى")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">
                  {t("Access Status:", "حالة الوصول:")}
                </span>
                {getForumStatusBadge()}
              </div>
              {forumMembership?.approved_date && (
                <div className="text-sm text-gray-600">
                  {t("Approved on:", "تمت الموافقة في:")} {format(new Date(forumMembership.approved_date), "MMM d, yyyy")}
                </div>
              )}
              {forumMembership?.rejection_reason && (
                <div className="bg-red-50 p-3 rounded-lg">
                  <p className="text-sm font-semibold text-red-900 mb-1">
                    {t("Rejection Reason:", "سبب الرفض:")}
                  </p>
                  <p className="text-sm text-red-700">{forumMembership.rejection_reason}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Privacy Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                <Shield className="w-5 h-5" />
                {t("Privacy & Visibility", "الخصوصية والظهور")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm text-gray-600">
                <p>
                  {t(
                    "Your profile information is visible to other community members and mosque staff.",
                    "معلومات ملفك الشخصي مرئية لأعضاء المجتمع الآخرين وموظفي المسجد."
                  )}
                </p>
                <p>
                  {t(
                    "Contact information (email, phone) is only visible to administrators and imams.",
                    "معلومات الاتصال (البريد الإلكتروني، الهاتف) مرئية فقط للمسؤولين والأئمة."
                  )}
                </p>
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
              className="bg-emerald-600 hover:bg-emerald-700 w-full sm:w-auto"
              disabled={updateMutation.isPending}
            >
              <Save className="w-4 h-4 mr-2" />
              {updateMutation.isPending ? t("Saving...", "جاري الحفظ...") : t("Save Changes", "حفظ التغييرات")}
            </Button>
          </div>
        </form>

        {/* NEW: Badge Showcase */}
        {user && (
          <BadgeShowcase userId={user.id} language={language} />
        )}

        {/* Notification Preferences */}
        {user && (
          <NotificationPreferences
            user={user}
            language={language}
            onUpdate={(updated) => setUser({ ...user, ...updated })}
          />
        )}

        {/* Volunteer Stats */}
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
                      <p className="font-medium text-gray-900">{app.volunteer_name}</p>
                      <Badge className={
                        app.status === 'approved' ? "bg-green-100 text-green-700" :
                        app.status === 'pending' ? "bg-yellow-100 text-yellow-700" :
                        "bg-gray-100 text-gray-700"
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
              <div className="grid md:grid-cols-3 gap-4">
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
                      {t("Earned:", "تم الحصول عليها:")} {new Date(badge.earned_date).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* RSVP'd Events */}
        {myRSVPs.length > 0 && (
          <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-900">
                <Calendar className="w-5 h-5" />
                {t("RSVP'd Events", "الفعاليات المؤكدة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {myRSVPs.slice(0, 5).map(event => (
                  <div key={event.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-emerald-200">
                    <div>
                      <p className="font-medium text-gray-900">
                        {language === "en" ? event.title_en : event.title_ar || event.title_en}
                      </p>
                      <p className="text-sm text-gray-600">
                        {format(new Date(event.start_date), "MMM d, yyyy h:mm a")}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-emerald-700">
                      {event.category}
                    </Badge>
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
