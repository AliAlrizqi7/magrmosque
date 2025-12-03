import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import { fetchPublicEvents } from "@/services/eventsService";
import { fetchPublicLectures } from "@/services/lecturesService";
import { fetchPublicAnnouncements } from "@/services/announcementsService";

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Megaphone, 
  BookOpen, 
  Clock, 
  Navigation, 
  ArrowRight, 
  MapPin,
  ExternalLink
} from "lucide-react";
import { format } from "date-fns";
import PrayerTimesCard from "@/components/prayer/PrayerTimesCard";
import QiblaCompass from "@/components/prayer/QiblaCompass";

export default function MemberDashboard() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(true);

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

  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: () => fetchPublicEvents(5),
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

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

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
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-emerald-50/30">
        <div className="text-center space-y-4">
          <p className="text-gray-600">Please sign in to view your dashboard.</p>
        </div>
      </div>
    );
  }

  const firstName = user?.firstName || user?.full_name?.split(" ")[0] || user?.name || user?.email;

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-xl md:rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 p-6 md:p-8 lg:p-12 shadow-2xl">
          <div className="absolute top-0 right-0 w-32 md:w-64 h-32 md:h-64 bg-white/10 rounded-full -mr-16 md:-mr-32 -mt-16 md:-mt-32" />
          <div className="absolute bottom-0 left-0 w-48 md:w-96 h-48 md:h-96 bg-white/5 rounded-full -ml-24 md:-ml-48 -mb-24 md:-mb-48" />
          <div className="relative z-10">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-2 md:mb-3">
              {t("Assalamu Alaikum", "السلام عليكم")} {firstName || ""}
            </h1>
            <p className="text-emerald-50 text-base md:text-lg mb-4 md:mb-6">
              {t("Welcome to MAGR Masjid Community Portal", "مرحباً بك في بوابة مجتمع مسجد ماجر")}
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 md:gap-3">
              <Link to={createPageUrl("MemberEvents")}>
                <Button className="bg-white text-emerald-700 hover:bg-emerald-50 w-full sm:w-auto text-sm md:text-base">
                  <Calendar className="w-4 h-4 mr-2" />
                  {t("View All Events", "عرض جميع الفعاليات")}
                </Button>
              </Link>
              <a href="https://magr.org" target="_blank" rel="noopener noreferrer">
                <Button
                  variant="outline"
                  className="border-white text-white hover:bg-white/20 w-full sm:w-auto text-sm md:text-base font-semibold"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  {t("Visit Website", "زيارة الموقع")}
                </Button>
              </a>
            </div>
          </div>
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

        {/* Announcements */}
        {announcements.length > 0 && (
          <Card className="border-orange-100 bg-gradient-to-br from-orange-50 to-amber-50">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-orange-900">
                  <Megaphone className="w-5 h-5" />
                  {t("Latest Announcements", "آخر الإعلانات")}
                </CardTitle>
                <Link to={createPageUrl("MemberEvents")}>
                  <Button variant="ghost" size="sm" className="text-orange-700 hover:text-orange-800">
                    {t("View All", "عرض الكل")}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'mr-1' : 'ml-1'}`} />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {announcements.map((announcement) => (
                <div 
                  key={announcement.id} 
                  className="p-4 bg-white rounded-lg shadow-sm border border-orange-100 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">
                        {language === "en" ? announcement.title_en : announcement.title_ar || announcement.title_en}
                      </h3>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {language === "en" ? announcement.content_en : announcement.content_ar || announcement.content_en}
                      </p>
                    </div>
                    {announcement.priority === 'urgent' && (
                      <Badge className="bg-red-100 text-red-700 border-red-200">
                        {t("Urgent", "عاجل")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {format(new Date(announcement.timestamp || announcement.createdAt), "MMM d, yyyy")}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Upcoming Events and Lectures */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Events */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-600" />
                  {t("Upcoming Events", "الفعاليات القادمة")}
                </CardTitle>
                <Link to={createPageUrl("MemberEvents")}>
                  <Button variant="ghost" size="sm" className="text-emerald-700 hover:text-emerald-800">
                    {t("View All", "عرض الكل")}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'mr-1' : 'ml-1'}`} />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {events.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  {t("No upcoming events", "لا توجد فعاليات قادمة")}
                </p>
              ) : (
                events.map((event) => (
                  <div 
                    key={event.id} 
                    className="p-4 border border-gray-200 rounded-lg hover:border-emerald-300 hover:bg-emerald-50/30 transition-all cursor-pointer"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-14 h-14 bg-emerald-100 rounded-lg flex flex-col items-center justify-center">
                        <span className="text-xs font-semibold text-emerald-700">
                          {format(new Date(event.start_date), "MMM")}
                        </span>
                        <span className="text-lg font-bold text-emerald-900">
                          {format(new Date(event.start_date), "d")}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 mb-1">
                          {language === "en" ? event.title_en : event.title_ar || event.title_en}
                        </h3>
                        {event.location && (
                          <p className="text-xs text-gray-500 flex items-center gap-1">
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
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-teal-600" />
                  {t("Recent Lectures", "المحاضرات الحديثة")}
                </CardTitle>
                <Link to={createPageUrl("MemberLectures")}>
                  <Button variant="ghost" size="sm" className="text-teal-700 hover:text-teal-800">
                    {t("View All", "عرض الكل")}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'mr-1' : 'ml-1'}`} />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {lectures.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  {t("No recent lectures", "لا توجد محاضرات حديثة")}
                </p>
              ) : (
                lectures.map((lecture) => (
                  <div 
                    key={lecture.id} 
                    className="p-4 border border-gray-200 rounded-lg hover:border-teal-300 hover:bg-teal-50/30 transition-all cursor-pointer"
                  >
                    <h3 className="font-semibold text-gray-900 mb-1">
                      {language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en}
                    </h3>
                    <p className="text-sm text-gray-600 mb-2">{lecture.speaker}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Badge variant="outline" className="text-xs">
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

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 hover:shadow-lg transition-all">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-emerald-100 dark:bg-emerald-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-5 h-5 md:w-6 md:h-6 text-emerald-600 dark:text-emerald-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{events.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("Events", "فعاليات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 hover:shadow-lg transition-all">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-orange-100 dark:bg-orange-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Megaphone className="w-5 h-5 md:w-6 md:h-6 text-orange-600 dark:text-orange-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{announcements.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("News", "أخبار")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 hover:shadow-lg transition-all">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-teal-100 dark:bg-teal-800 rounded-xl flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5 md:w-6 md:h-6 text-teal-600 dark:text-teal-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate">{lectures.length}</p>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 truncate">{t("Lectures", "محاضرات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="border-emerald-100 bg-gradient-to-br from-white to-emerald-50/30">
          <CardHeader>
            <CardTitle className="text-base md:text-lg">{t("Quick Actions", "إجراءات سريعة")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              <Link to={createPageUrl("MemberAppointments")} className="block">
                <div className="p-3 md:p-4 bg-white rounded-lg border border-emerald-100 hover:border-emerald-300 hover:shadow-md transition-all text-center cursor-pointer">
                  <Clock className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 text-emerald-600" />
                  <p className="text-xs md:text-sm font-semibold text-gray-900">
                    {t("Book Appointment", "حجز موعد")}
                  </p>
                </div>
              </Link>
              <Link to={createPageUrl("MemberInbox")} className="block">
                <div className="p-3 md:p-4 bg-white rounded-lg border border-emerald-100 hover:border-emerald-300 hover:shadow-md transition-all text-center cursor-pointer">
                  <Megaphone className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 text-emerald-600" />
                  <p className="text-xs md:text-sm font-semibold text-gray-900">
                    {t("Contact Imam", "التواصل مع الإمام")}
                  </p>
                </div>
              </Link>
              <Link to={createPageUrl("MemberPrayerTimes")} className="block">
                <div className="p-3 md:p-4 bg-white rounded-lg border border-emerald-100 hover:border-emerald-300 hover:shadow-md transition-all text-center cursor-pointer">
                  <Clock className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 text-emerald-600" />
                  <p className="text-xs md:text-sm font-semibold text-gray-900">
                    {t("Prayer Times", "أوقات الصلاة")}
                  </p>
                </div>
              </Link>
              <a href="https://magr.org/donate" target="_blank" rel="noopener noreferrer" className="block">
                <div className="p-3 md:p-4 bg-white rounded-lg border border-emerald-100 hover:border-emerald-300 hover:shadow-md transition-all text-center cursor-pointer">
                  <ExternalLink className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 text-emerald-600" />
                  <p className="text-xs md:text-sm font-semibold text-gray-900">
                    {t("Donate", "تبرع")}
                  </p>
                </div>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
