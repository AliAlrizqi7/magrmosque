import React, { useMemo, useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import { fetchPublicEvents } from "@/services/eventsService";
import { fetchPublicAnnouncements } from "@/services/announcementsService";
import { fetchPublicLectures } from "@/services/lecturesService";
import { fetchActiveHalaqaSessions } from "@/services/halaqaService";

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
  ArrowRight, 
  MapPin,
  ExternalLink,
  Heart,
  BookMarked,
  MessageSquare,
  Shield,
  Sparkles
} from "lucide-react";
import { format } from "date-fns";
import PrayerTimesCard from "@/components/prayer/PrayerTimesCard";
import QiblaCompass from "@/components/prayer/QiblaCompass";

export default function FemaleMemberDashboard() {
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
        console.error("Error fetching user:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  // Fetch once; derive filters locally
  const { data: events = [] } = useQuery({
    queryKey: ['publicEventsForSisters'],
    queryFn: () => fetchPublicEvents(30),
    enabled: !loading,
  });

  // Sisters-only halaqa
  const { data: sistersHalaqa = [] } = useQuery({
    queryKey: ['sistersHalaqa'],
    queryFn: () => fetchActiveHalaqaSessions({ gender: 'female' }),
    enabled: !loading,
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ['announcements'],
    queryFn: () => fetchPublicAnnouncements(3),
    enabled: !loading,
  });

  const { data: lectures = [] } = useQuery({
    queryKey: ['lectures'],
    queryFn: () => fetchPublicLectures(3),
    enabled: !loading,
  });

  const filteredEvents = useMemo(() => {
    const toArray = (val) => (Array.isArray(val) ? val.map((v) => (v || "").toString().toLowerCase()) : []);
    const sistersOnly = events.filter((e) => {
      const targets = toArray(e.targetAudience);
      return (
        e.gender_restriction === "female" ||
        targets.includes("female") ||
        targets.includes("sisters")
      );
    });

    const general = events.filter((e) => {
      const targets = toArray(e.targetAudience);
      // Exclude explicit male-only events; include mixed/public and sisters.
      const maleOnly = e.gender_restriction === "male" || targets.includes("male") || targets.includes("brothers");
      return !maleOnly;
    });

    return { sistersOnly, general };
  }, [events]);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  useEffect(() => {
    if (!user) return;
    if (user.gender && user.gender !== "female") {
      navigate(createPageUrl("MemberDashboard"));
    }
  }, [user, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-emerald-50/30">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const firstName = user?.firstName || user?.full_name?.split(" ")[0] || user?.name || user?.email;

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-xl md:rounded-2xl bg-gradient-to-br from-pink-600 via-rose-600 to-pink-700 dark:from-pink-700 dark:via-rose-700 dark:to-pink-800 p-6 md:p-8 lg:p-12 shadow-2xl">
          <div className="absolute top-0 right-0 w-32 md:w-64 h-32 md:h-64 bg-white/10 rounded-full -mr-16 md:-mr-32 -mt-16 md:-mt-32 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 md:w-96 h-48 md:h-96 bg-white/5 rounded-full -ml-24 md:-ml-48 -mb-24 md:-mb-48 blur-3xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-8 h-8 text-white/80" />
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white">
                {t("Welcome to Sisters’ Community Dashboard", "مرحباً بكن في لوحة الأخوات")}
              </h1>
            </div>
            <p className="text-pink-50 text-base md:text-lg mb-4 md:mb-6">
              {t("Welcome to Sisters Community Portal", "مرحباً بك في بوابة مجتمع الأخوات")}
            </p>
            <p className="text-pink-50 text-sm md:text-base mb-4">
              {firstName ? t(`Welcome, ${firstName}`, `أهلاً ${firstName}`) : null}
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 md:gap-3">
              <Link to={createPageUrl("MemberEvents")}>
                <Button className="bg-white text-pink-700 hover:bg-pink-50 w-full sm:w-auto text-sm md:text-base">
                  <Calendar className="w-4 h-4 mr-2" />
                  {t("All Events", "جميع الفعاليات")}
                </Button>
              </Link>
              <a href="https://magr.org" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="border-white text-white hover:bg-white/10 w-full sm:w-auto text-sm md:text-base">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  {t("Visit Website", "زيارة الموقع")}
                </Button>
              </a>
            </div>
          </div>
        </div>

        {/* Sisters Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <Card className="border-pink-200 bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 hover:shadow-lg transition-all">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-pink-100 dark:bg-pink-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-5 h-5 md:w-6 md:h-6 text-pink-600 dark:text-pink-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{filteredEvents.sistersOnly.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("Sisters Events", "فعاليات الأخوات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 hover:shadow-lg transition-all">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-purple-100 dark:bg-purple-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <BookMarked className="w-5 h-5 md:w-6 md:h-6 text-purple-600 dark:text-purple-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{sistersHalaqa.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("Halaqa", "حلقات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 hover:shadow-lg transition-all">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-emerald-100 dark:bg-emerald-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-emerald-600 dark:text-emerald-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{filteredEvents.general.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("All Events", "كل الفعاليات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Prayer Times and Qibla */}
        <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
          <div className="lg:col-span-2">
            <PrayerTimesCard language={language} />
          </div>
          <div>
            <QiblaCompass language={language} />
          </div>
        </div>

        {/* Sisters-Only Sections */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Sisters Events */}
          <Card className="border-pink-200 bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-pink-900 dark:text-pink-300">
                  <Shield className="w-5 h-5" />
                  {t("Sisters Events", "فعاليات الأخوات")}
                </CardTitle>
                <Link to={createPageUrl("MemberEvents")}>
                  <Button variant="ghost" size="sm" className="text-pink-700 hover:text-pink-800 dark:text-pink-400">
                    {t("View All", "عرض الكل")}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'mr-1' : 'ml-1'}`} />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredEvents.sistersOnly.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No sisters events", "لا توجد فعاليات للأخوات")}
                </p>
              ) : (
                filteredEvents.sistersOnly.map((event) => (
                  <div 
                    key={event.id} 
                    className="p-4 bg-white dark:bg-gray-800 border border-pink-200 dark:border-pink-800 rounded-lg hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-14 h-14 bg-pink-100 dark:bg-pink-800 rounded-lg flex flex-col items-center justify-center">
                        <span className="text-xs font-semibold text-pink-700 dark:text-pink-300">
                          {format(new Date(event.start_date), "MMM")}
                        </span>
                        <span className="text-lg font-bold text-pink-900 dark:text-pink-100">
                          {format(new Date(event.start_date), "d")}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                          {language === "en" ? event.title_en : event.title_ar || event.title_en}
                        </h3>
                        {event.location && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {event.location}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Sisters Halaqa */}
          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-300">
                  <BookMarked className="w-5 h-5" />
                  {t("Sisters Halaqa", "حلقة الأخوات")}
                </CardTitle>
                <Link to={createPageUrl("MemberHalaqa")}>
                  <Button variant="ghost" size="sm" className="text-purple-700 hover:text-purple-800 dark:text-purple-400">
                    {t("View All", "عرض الكل")}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'mr-1' : 'ml-1'}`} />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {sistersHalaqa.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No halaqa sessions", "لا توجد جلسات حلقة")}
                </p>
              ) : (
                sistersHalaqa.map((session) => (
                  <div 
                    key={session.id} 
                    className="p-4 bg-white dark:bg-gray-800 border border-purple-200 dark:border-purple-800 rounded-lg hover:shadow-md transition-all"
                  >
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                      {session.session_type} - {session.surah || t("Quran Study", "دراسة القرآن")}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {t("Instructor:", "المعلمة:")} {session.instructor_name}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <Clock className="w-3 h-3" />
                      <span>{format(new Date(session.scheduled_date), "MMM d, h:mm a")}</span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Announcements */}
        {announcements.length > 0 && (
          <Card className="border-orange-100 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-orange-900 dark:text-orange-300">
                  <Megaphone className="w-5 h-5" />
                  {t("Latest Announcements", "آخر الإعلانات")}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {announcements.map((announcement) => (
                <div 
                  key={announcement.id} 
                  className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-orange-100 dark:border-orange-800 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                        {language === "en" ? announcement.title_en : announcement.title_ar || announcement.title_en}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {language === "en" ? announcement.content_en : announcement.content_ar || announcement.content_en}
                      </p>
                    </div>
                    {announcement.priority === 'urgent' && (
                      <Badge className="bg-red-100 text-red-700 border-red-200 dark:bg-red-800 dark:text-red-200">
                        {t("Urgent", "عاجل")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    {format(new Date(announcement.timestamp || announcement.createdAt), "MMM d, yyyy")}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* All Community Events and Lectures */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* All Events */}
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 dark:text-white">
                  <Calendar className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  {t("All Upcoming Events", "جميع الفعاليات القادمة")}
                </CardTitle>
                <Link to={createPageUrl("MemberEvents")}>
                  <Button variant="ghost" size="sm" className="text-emerald-700 hover:text-emerald-800 dark:text-emerald-400">
                    {t("View All", "عرض الكل")}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'mr-1' : 'ml-1'}`} />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredEvents.general.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No upcoming events", "لا توجد فعاليات قادمة")}
                </p>
              ) : (
                filteredEvents.general.slice(0, 5).map((event) => (
                  <div 
                    key={event.id} 
                    className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-emerald-300 dark:hover:border-emerald-600 hover:bg-emerald-50/30 dark:hover:bg-emerald-900/20 transition-all cursor-pointer"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-14 h-14 bg-emerald-100 dark:bg-emerald-800 rounded-lg flex flex-col items-center justify-center">
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          {format(new Date(event.start_date), "MMM")}
                        </span>
                        <span className="text-lg font-bold text-emerald-900 dark:text-emerald-100">
                          {format(new Date(event.start_date), "d")}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            {language === "en" ? event.title_en : event.title_ar || event.title_en}
                          </h3>
                          {event.gender_restriction === 'female' && (
                            <Badge className="bg-pink-100 text-pink-700 dark:bg-pink-800 dark:text-pink-200 text-xs">
                              {t("Sisters", "أخوات")}
                            </Badge>
                          )}
                        </div>
                        {event.location && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {event.location}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Lectures */}
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 dark:text-white">
                  <BookOpen className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  {t("Recent Lectures", "المحاضرات الحديثة")}
                </CardTitle>
                <Link to={createPageUrl("MemberLectures")}>
                  <Button variant="ghost" size="sm" className="text-teal-700 hover:text-teal-800 dark:text-teal-400">
                    {t("View All", "عرض الكل")}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'mr-1' : 'ml-1'}`} />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {lectures.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No recent lectures", "لا توجد محاضرات حديثة")}
                </p>
              ) : (
                lectures.map((lecture) => (
                  <div 
                    key={lecture.id} 
                    className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-teal-300 dark:hover:border-teal-600 hover:bg-teal-50/30 dark:hover:bg-teal-900/20 transition-all cursor-pointer"
                  >
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                      {language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{lecture.speaker}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <Badge variant="outline" className="text-xs dark:border-gray-600">
                        {lecture.category?.replace(/_/g, ' ')}
                      </Badge>
                      {lecture.scheduled_date && (
                        <span>{format(new Date(lecture.scheduled_date), "MMM d, h:mm a")}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="border-pink-100 bg-gradient-to-br from-white to-pink-50/30 dark:from-gray-800 dark:to-pink-900/10">
          <CardHeader>
            <CardTitle className="text-base md:text-lg dark:text-white">{t("Quick Actions", "إجراءات سريعة")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              <Link to={createPageUrl("MemberAppointments")} className="block">
                <div className="p-3 md:p-4 bg-white dark:bg-gray-700 rounded-lg border border-pink-100 dark:border-pink-800 hover:border-pink-300 dark:hover:border-pink-600 hover:shadow-md transition-all text-center cursor-pointer">
                  <Clock className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 text-pink-600 dark:text-pink-400" />
                  <p className="text-xs md:text-sm font-semibold text-gray-900 dark:text-white">
                    {t("Book Appointment", "حجز موعد")}
                  </p>
                </div>
              </Link>
              <Link to={createPageUrl("MemberInbox")} className="block">
                <div className="p-3 md:p-4 bg-white dark:bg-gray-700 rounded-lg border border-pink-100 dark:border-pink-800 hover:border-pink-300 dark:hover:border-pink-600 hover:shadow-md transition-all text-center cursor-pointer">
                  <Megaphone className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 text-pink-600 dark:text-pink-400" />
                  <p className="text-xs md:text-sm font-semibold text-gray-900 dark:text-white">
                    {t("Contact Imam", "التواصل مع الإمام")}
                  </p>
                </div>
              </Link>
              <Link to={createPageUrl("MemberVolunteering")} className="block">
                <div className="p-3 md:p-4 bg-white dark:bg-gray-700 rounded-lg border border-pink-100 dark:border-pink-800 hover:border-pink-300 dark:hover:border-pink-600 hover:shadow-md transition-all text-center cursor-pointer">
                  <Heart className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 text-pink-600 dark:text-pink-400" />
                  <p className="text-xs md:text-sm font-semibold text-gray-900 dark:text-white">
                    {t("Volunteer", "تطوع")}
                  </p>
                </div>
              </Link>
              <Link to={createPageUrl("MemberForum")} className="block">
                <div className="p-3 md:p-4 bg-white dark:bg-gray-700 rounded-lg border border-pink-100 dark:border-pink-800 hover:border-pink-300 dark:hover:border-pink-600 hover:shadow-md transition-all text-center cursor-pointer">
                  <MessageSquare className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 text-pink-600 dark:text-pink-400" />
                  <p className="text-xs md:text-sm font-semibold text-gray-900 dark:text-white">
                    {t("Forum", "المنتدى")}
                  </p>
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
