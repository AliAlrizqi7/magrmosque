import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"

import { fetchPublicAnnouncements } from "@/services/announcementsService"
import { fetchPublicEvents } from "@/services/eventsService";
import { fetchPublicLectures } from "@/services/lecturesService";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Megaphone,
  BookOpen,
  Clock,
  MapPin,
  ExternalLink,
  Users,
  Building2,
  Heart,
  Star,
  Sparkles,
  MessageCircle,
  Mail,
  Phone,
  TrendingUp,
  Award,
  BookMarked
} from "lucide-react";
import { format } from "date-fns";
import PrayerTimesCard from "@/components/prayer/PrayerTimesCard";
import QiblaCompass from "@/components/prayer/QiblaCompass";

export default function MainPage() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || "en");
      } catch (error) {
        const savedLang = localStorage.getItem('guest_language') || 'en';
        setLanguage(savedLang);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();

    const handleLanguageChange = () => {
      const newLang = localStorage.getItem('guest_language') || 'en';
      setLanguage(newLang);
    };
    window.addEventListener('languageChanged', handleLanguageChange);
    return () => window.removeEventListener('languageChanged', handleLanguageChange);
  }, []);

  const { data: events = [] } = useQuery({
    queryKey: ['publicEvents'],
    queryFn: () => fetchPublicEvents(6),
    enabled: !loading,
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ['publicAnnouncements'],
    queryFn: () => fetchPublicAnnouncements(3),
    enabled: !loading,
  });

  const { data: lectures = [] } = useQuery({
    queryKey: ['publicLectures'],
    queryFn: () => fetchPublicLectures(3),
    enabled: !loading,
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const getRoleBasedDashboard = () => {
    if (!user) return null;
    const role = user.role || "user";
    const gender = user.gender || "male";

    const dashboards = {
      admin: { url: createPageUrl("AdminDashboard"), label: t("Admin Dashboard", "لوحة تحكم المسؤول"), color: "bg-red-600" },
      imam: { url: createPageUrl("ImamDashboard"), label: t("Imam Dashboard", "لوحة تحكم الإمام"), color: "bg-purple-600" },
      staff: { url: createPageUrl("ImamDashboard"), label: t("Staff Dashboard", "لوحة تحكم الموظف"), color: "bg-indigo-600" },
      fstaff: { url: createPageUrl("FStaffDashboard"), label: t("Sisters Dashboard", "لوحة الأخوات"), color: "bg-pink-600" },
      user: {
        url: createPageUrl(gender === 'female' ? "FemaleMemberDashboard" : "MemberDashboard"),
        label: t("My Dashboard", "لوحتي"),
        color: gender === 'female' ? "bg-pink-600" : "bg-emerald-600"
      }
    };

    return dashboards[role];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-emerald-50/30 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 dark:border-emerald-400 mx-auto" />
          <p className="text-gray-600 dark:text-gray-400">{t("Loading...", "جاري التحميل...")}</p>
        </div>
      </div>
    );
  }

  const upcomingEvents = events.filter(e => new Date(e.start_date) > new Date()).slice(0, 5);

  const handleLoginClick = () => {
    navigate('/login');
  };

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
        {/* Enhanced Hero Banner with Animation */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 dark:from-emerald-700 dark:via-teal-700 dark:to-emerald-800 p-6 md:p-12 shadow-2xl">
          <div className="absolute top-0 right-0 w-48 md:w-64 h-48 md:h-64 bg-white/10 rounded-full -mr-24 md:-mr-32 -mt-24 md:-mt-32 blur-3xl animate-pulse" />
          <div className="absolute bottom-0 left-0 w-64 md:w-96 h-64 md:h-96 bg-white/5 rounded-full -ml-32 md:-ml-48 -mb-32 md:-mb-48 blur-3xl" />
          <div className="absolute top-10 left-10 w-16 md:w-20 h-16 md:h-20 bg-white/5 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }} />
          <div className="absolute bottom-10 right-20 w-24 md:w-32 h-24 md:h-32 bg-white/5 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />

          <div className="relative z-10">
            <div className={`flex flex-col md:flex-row items-center gap-4 md:gap-6 mb-4 md:mb-6 ${isRTL ? 'md:flex-row-reverse' : ''}`}>
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-xl">
                <img 
                  src="/magr-logo.svg" 
                  alt="MAGR Logo" 
                  className="w-full h-full object-cover rounded-2xl"
                  style={{
                    objectFit: 'cover',
                    objectPosition: 'center 20%',
                    transform: 'scale(1.2)'
                  }}
                />
              </div>
              <div className={`flex-1 text-center ${isRTL ? 'md:text-right' : 'md:text-left'}`}>
                <div className={`flex items-center justify-center gap-2 mb-2 ${isRTL ? 'md:justify-end' : 'md:justify-start'}`}>
                  <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold text-white">
                    {t("MAGR Masjid", "مسجد ماجر")}
                  </h1>
                  <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-yellow-300 animate-pulse" />
                </div>
                <p className="text-emerald-50 text-lg md:text-xl lg:text-2xl font-medium mb-2">
                  {t("Community Portal", "بوابة المجتمع")}
                </p>
                <p className={`text-white/90 text-sm md:text-base lg:text-lg max-w-3xl ${isRTL ? 'md:mr-0' : 'md:ml-0'} mx-auto md:mx-0`}>
                  {t(
                    "Welcome to our digital home. Stay connected with prayer times, events, lectures, and our vibrant community.",
                    "مرحباً بك في بيتنا الرقمي. ابق على اتصال بأوقات الصلاة والفعاليات والمحاضرات ومجتمعنا النابض بالحياة."
                  )}
                </p>
              </div>
            </div>

            <div className={`flex flex-wrap gap-2 md:gap-3 justify-center ${isRTL ? 'md:justify-end' : 'md:justify-start'}`}>
              {user && getRoleBasedDashboard() && (
                <Link to={getRoleBasedDashboard().url}>
                  <Button className={`${getRoleBasedDashboard().color} hover:opacity-90 text-white shadow-lg text-sm md:text-base`} size="lg">
                    <Users className={`w-4 h-4 md:w-5 md:h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                    {getRoleBasedDashboard().label}
                  </Button>
                </Link>
              )}
              {!user && (
                <Button
                  onClick={handleLoginClick}
                  className="bg-white text-emerald-700 hover:bg-emerald-50 shadow-lg text-sm md:text-base"
                  size="lg"
                >
                  <Users className={`w-4 h-4 md:w-5 md:h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t("Sign In", "تسجيل الدخول")}
                </Button>
              )}
              <a href="https://magr.org" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="border-2 border-white text-white hover:bg-white/10 shadow-lg text-sm md:text-base" size="lg">
                  <ExternalLink className={`w-4 h-4 md:w-5 md:h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t("Visit Website", "زيارة الموقع")}
                </Button>
              </a>
            </div>
          </div>
        </div>

        {/* Enhanced Quick Stats with Icons */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 hover:shadow-lg transition-all hover:scale-105">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-100 dark:bg-blue-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-5 h-5 md:w-6 md:h-6 text-blue-600 dark:text-blue-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{upcomingEvents.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("Events", "فعاليات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 hover:shadow-lg transition-all hover:scale-105">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-purple-100 dark:bg-purple-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5 md:w-6 md:h-6 text-purple-600 dark:text-purple-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{lectures.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("Lectures", "محاضرات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 hover:shadow-lg transition-all hover:scale-105">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-amber-100 dark:bg-amber-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Megaphone className="w-5 h-5 md:w-6 md:h-6 text-amber-600 dark:text-amber-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{announcements.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("News", "أخبار")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 hover:shadow-lg transition-all hover:scale-105">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-emerald-100 dark:bg-emerald-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Heart className="w-5 h-5 md:w-6 md:h-6 text-emerald-600 dark:text-emerald-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{t("Active", "نشط")}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("Volunteer", "تطوع")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Prayer Times and Qibla - Responsive Grid */}
        <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
          <div className="lg:col-span-2">
            <PrayerTimesCard language={language} />
          </div>
          <div>
            <QiblaCompass language={language} />
          </div>
        </div>

        {/* Urgent Announcements - Enhanced */}
        {announcements.filter(a => a.priority === 'urgent').length > 0 && (
          <Card className="border-red-200 bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 shadow-lg animate-pulse-slow">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-red-900 dark:text-red-300">
                <Megaphone className="w-5 h-5 md:w-6 md:h-6" />
                {t("🚨 Urgent Announcements", "🚨 إعلانات عاجلة")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {announcements.filter(a => a.priority === 'urgent').map((announcement) => (
                <div
                  key={announcement.id}
                  className="p-3 md:p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border-2 border-red-200 dark:border-red-800 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-sm md:text-base">
                        {language === "en" ? announcement.title_en : (announcement.title_ar || announcement.title_en)}
                      </h3>
                      <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400">
                        {language === "en" ? announcement.content_en : (announcement.content_ar || announcement.content_en)}
                      </p>
                    </div>
                    <Badge className="bg-red-600 text-white border-red-700 shadow-sm flex-shrink-0">
                      {t("Urgent", "عاجل")}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Events and Lectures Grid - Enhanced */}
        <div className="grid lg:grid-cols-2 gap-4 md:gap-6">
          {/* Upcoming Events */}
          <Card className="shadow-lg hover:shadow-xl transition-shadow dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="pb-4 border-b dark:border-gray-700">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 dark:text-white text-base md:text-lg">
                  <Calendar className="w-5 h-5 md:w-6 md:h-6 text-emerald-600 dark:text-emerald-400" />
                  {t("Upcoming Events", "الفعاليات القادمة")}
                </CardTitle>
                <Link to={createPageUrl("MemberEvents")}>
                  <Button variant="ghost" size="sm" className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 text-xs md:text-sm">
                    {t("View All", "عرض الكل")} →
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-4 space-y-3">
              {upcomingEvents.length === 0 ? (
                <div className="text-center py-8 md:py-12">
                  <Calendar className="w-12 h-12 md:w-16 md:h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400 text-sm md:text-base">
                    {t("No upcoming events", "لا توجد فعاليات قادمة")}
                  </p>
                </div>
              ) : (
                upcomingEvents.map((event) => (
                  <Link key={event.id} to={createPageUrl("MemberEvents")}>
                    <div className="p-3 md:p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-emerald-300 dark:hover:border-emerald-600 hover:shadow-md transition-all">
                      <div className="flex items-start gap-3 md:gap-4">
                        <div className="flex-shrink-0 w-14 h-14 md:w-16 md:h-16 bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-800 dark:to-teal-800 rounded-xl flex flex-col items-center justify-center shadow-sm">
                          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            {format(new Date(event.start_date), "MMM")}
                          </span>
                          <span className="text-lg md:text-xl font-bold text-emerald-900 dark:text-emerald-100">
                            {format(new Date(event.start_date), "d")}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 dark:text-white mb-1 line-clamp-2 text-sm md:text-base">
                            {language === "en" ? event.title_en : (event.title_ar || event.title_en)}
                          </h3>
                          {event.location && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mb-1">
                              <MapPin className="w-3 h-3" />
                              {event.location}
                            </p>
                          )}
                          <p className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {format(new Date(event.start_date), "h:mm a")}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          {/* Featured Lectures */}
          <Card className="shadow-lg hover:shadow-xl transition-shadow dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="pb-4 border-b dark:border-gray-700">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 dark:text-white text-base md:text-lg">
                  <BookOpen className="w-5 h-5 md:w-6 md:h-6 text-teal-600 dark:text-teal-400" />
                  {t("Featured Lectures", "المحاضرات المميزة")}
                </CardTitle>
                <Link to={createPageUrl("MemberLectures")}>
                  <Button variant="ghost" size="sm" className="text-teal-700 dark:text-teal-400 hover:text-teal-800 text-xs md:text-sm">
                    {t("View All", "عرض الكل")} →
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-4 space-y-3">
              {lectures.length === 0 ? (
                <div className="text-center py-8 md:py-12">
                  <BookOpen className="w-12 h-12 md:w-16 md:h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400 text-sm md:text-base">
                    {t("No featured lectures", "لا توجد محاضرات مميزة")}
                  </p>
                </div>
              ) : (
                lectures.map((lecture) => (
                  <Link key={lecture.id} to={createPageUrl("MemberLectures")}>
                    <div className="p-3 md:p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-teal-300 dark:hover:border-teal-600 hover:shadow-md transition-all">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-teal-100 to-cyan-100 dark:from-teal-800 dark:to-cyan-800 rounded-lg flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-5 h-5 md:w-6 md:h-6 text-teal-600 dark:text-teal-300" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 dark:text-white mb-1 line-clamp-1 text-sm md:text-base">
                            {language === "en" ? lecture.title_en : (lecture.title_ar || lecture.title_en)}
                          </h3>
                          <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 mb-2">{lecture.speaker}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <Badge variant="outline" className="text-xs dark:border-gray-600">
                              {lecture.category?.replace(/_/g, ' ')}
                            </Badge>
                            {lecture.scheduled_date && (
                              <span>{format(new Date(lecture.scheduled_date), "MMM d")}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Regular Announcements */}
        {announcements.filter(a => a.priority !== 'urgent').length > 0 && (
          <Card className="border-blue-100 dark:border-blue-800 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-300 text-base md:text-lg">
                <Megaphone className="w-5 h-5 md:w-6 md:h-6" />
                {t("Latest Announcements", "آخر الإعلانات")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {announcements.filter(a => a.priority !== 'urgent').map((announcement) => (
                <div
                  key={announcement.id}
                  className="p-3 md:p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-blue-100 dark:border-blue-800 hover:shadow-md transition-shadow"
                >
                  <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-sm md:text-base">
                    {language === "en" ? announcement.title_en : (announcement.title_ar || announcement.title_en)}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-2">
                    {language === "en" ? announcement.content_en : (announcement.content_ar || announcement.content_en)}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    {format(new Date(announcement.timestamp || announcement.createdAt), "MMM d, yyyy")}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Enhanced Contact and Community Info */}
        <div className="grid md:grid-cols-4 gap-4 md:gap-6">
          {/* IQRA School Card */}
          <Card className="border-indigo-100 dark:border-indigo-800 dark:bg-gray-800 hover:shadow-lg transition-all hover:scale-105 cursor-pointer" onClick={() => window.open('https://rockfordiqra.com', '_blank')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-indigo-900 dark:text-indigo-300 text-base md:text-lg">
                <BookOpen className="w-5 h-5" />
                {t("IQRA School", "مدرسة إقرأ")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-gray-600 dark:text-gray-400 text-sm md:text-base">
              <p>
                {t(
                  "Islamic education from Pre-K to 12th Grade. Excellence in character and academics.",
                  "التعليم الإسلامي من الروضة إلى الصف الثاني عشر. التميز في الأخلاق والأكاديميات."
                )}
              </p>
              <div className="inline-flex items-center gap-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 font-medium">
                {t("Visit School Website", "زيارة موقع المدرسة")}
                <ExternalLink className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>

          {/* About Us */}
          <Card className="border-emerald-100 dark:border-emerald-800 dark:bg-gray-800 hover:shadow-lg transition-all hover:scale-105">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 text-base md:text-lg">
                <Building2 className="w-5 h-5" />
                {t("About Us", "من نحن")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-gray-600 dark:text-gray-400 text-sm md:text-base">
              <p>
                {t(
                  "MAGR has been a central part of the Rockford community for over 30 years. We are proud of our facility located at 5921 Darlene Drive.",
                  "كان مسجد ماجر جزءًا أساسيًا من مجتمع روكفورد لأكثر من 30 عامًا. نحن فخورون بمرفقنا الواقع في 5921 دارلين درايف."
                )}
              </p>
              <a
                href="https://magr.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 font-medium"
              >
                {t("Learn More", "اعرف المزيد")}
                <ExternalLink className="w-4 h-4" />
              </a>
            </CardContent>
          </Card>

          {/* Get Involved */}
          <Card className="border-teal-100 dark:border-teal-800 dark:bg-gray-800 hover:shadow-lg transition-all hover:scale-105">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-teal-900 dark:text-teal-300 text-base md:text-lg">
                <MessageCircle className="w-5 h-5" />
                {t("Get Involved", "شارك معنا")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {user ? (
                  <>
                    <Link to={createPageUrl("MemberEvents")} className="block">
                      <div className="p-3 bg-teal-50 dark:bg-teal-900/30 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors text-center">
                        <Calendar className="w-5 h-5 mx-auto mb-1 text-teal-600 dark:text-teal-400" />
                        <p className="text-xs font-semibold text-gray-900 dark:text-white">
                          {t("Events", "الفعاليات")}
                        </p>
                      </div>
                    </Link>
                    <Link to={createPageUrl("MemberVolunteering")} className="block">
                      <div className="p-3 bg-teal-50 dark:bg-teal-900/30 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors text-center">
                        <Heart className="w-5 h-5 mx-auto mb-1 text-teal-600 dark:text-teal-400" />
                        <p className="text-xs font-semibold text-gray-900 dark:text-white">
                          {t("Volunteer", "تطوع")}
                        </p>
                      </div>
                    </Link>
                  </>
                ) : (
                  <div className="col-span-2 text-center p-4">
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                      {t("Sign in to access features", "سجل الدخول للوصول للميزات")}
                    </p>
                    <Button
                      size="sm"
                      onClick={handleLoginClick}
                      className="bg-teal-600 hover:bg-teal-700"
                    >
                      {t("Sign In", "تسجيل الدخول")}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Contact Us */}
          <Card className="border-blue-100 dark:border-blue-800 dark:bg-gray-800 hover:shadow-lg transition-all hover:scale-105">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-300 text-base md:text-lg">
                <Phone className="w-5 h-5" />
                {t("Contact Us", "اتصل بنا")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
              <div>
                <p className="font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {t("General Inquiries", "الاستفسارات العامة")}
                </p>
                <a
                  href="mailto:info@magr.org"
                  className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  info@magr.org
                </a>
                <a
                  href="tel:+18153973311"
                  className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors mt-1"
                >
                  <Phone className="w-4 h-4" />
                  (815) 397-3311
                </a>
              </div>
              <div>
                <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  {t("Imam Contact", "الإمام")}
                </p>
                <a
                  href="mailto:imam@magr.org"
                  className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-xs"
                >
                  <Mail className="w-3 h-3" />
                  imam@magr.org
                </a>
                <a
                  href="tel:+13612321485"
                  className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-xs mt-1"
                >
                  <Phone className="w-3 h-3" />
                  (361) 232-1485
                </a>
              </div>
              <a
                href="https://magr.org"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors pt-2 border-t dark:border-gray-700"
              >
                <ExternalLink className="w-4 h-4" />
                magr.org
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
