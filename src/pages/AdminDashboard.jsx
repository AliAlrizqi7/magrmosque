import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchAllEvents } from "@/services/eventsService";
import { fetchAllLectures } from "@/services/lecturesService";
import { fetchAllAnnouncements } from "@/services/announcementsService";
import { fetchAllHalaqaSessions } from "@/services/halaqaService";
import { fetchVolunteerApplications } from "@/services/volunteeringService";
import { fetchAppointments } from "@/services/appointmentsService";
import { db } from "@/firebase";
import { collection, getDocs } from "firebase/firestore";

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Users, 
  Megaphone, 
  BookOpen,
  TrendingUp,
  Clock,
  ArrowRight,
  Heart,
  MessageSquare,
  BookMarked,
  Star, // Added Star
  MessageCircle as Feedback // Added Feedback alias
} from "lucide-react";

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: events = [] } = useQuery({
    queryKey: ['allEvents'],
    queryFn: () => fetchAllEvents(100),
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ['allAnnouncements'],
    queryFn: () => fetchAllAnnouncements(100),
  });

  const { data: lectures = [] } = useQuery({
    queryKey: ['allLectures'],
    queryFn: () => fetchAllLectures(100),
  });

  const { data: users = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: async () => {
      const snap = await getDocs(collection(db, "users"));
      return snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
    },
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ['allAppointments'],
    queryFn: () => fetchAppointments({}, 100),
  });

  // New Queries
  const { data: volunteerApplications = [] } = useQuery({
    queryKey: ['allVolunteerApplications'],
    queryFn: () => fetchVolunteerApplications({}, 100),
  });

  const { data: halaqaSessions = [] } = useQuery({
    queryKey: ['allHalaqaSessions'],
    queryFn: () => fetchAllHalaqaSessions(),
  });

  const { data: forumRequests = [] } = useQuery({
    queryKey: ['pendingForumRequests'],
    queryFn: async () => {
      // TODO: load pending forum membership requests from Firestore
      return [];
    },
  });

  const { data: eventFeedback = [] } = useQuery({
    queryKey: ['allEventFeedback'],
    queryFn: async () => {
      // TODO: implement event feedback collection in Firestore
      return [];
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const stats = [
    {
      title: t("Total Events", "إجمالي الفعاليات"),
      value: events.length,
      published: events.filter(e => e.status === 'published').length,
      icon: Calendar,
      color: "bg-emerald-500",
      link: createPageUrl("AdminEvents")
    },
    {
      title: t("Total Users", "إجمالي المستخدمين"),
      value: users.length,
      verified: users.filter(u => u.verified).length,
      icon: Users,
      color: "bg-blue-500",
      link: createPageUrl("AdminUsers")
    },
    {
      title: t("Announcements", "الإعلانات"),
      value: announcements.length,
      published: announcements.filter(a => a.status === 'published').length,
      icon: Megaphone,
      color: "bg-orange-500",
      link: createPageUrl("AdminAnnouncements")
    },
    {
      title: t("Lectures", "المحاضرات"),
      value: lectures.length,
      scheduled: lectures.filter(l => l.status === 'scheduled').length,
      icon: BookOpen,
      color: "bg-teal-500",
      link: createPageUrl("AdminLectures")
    },
  ];

  const pendingAppointments = appointments.filter(a => a.status === 'pending');
  const recentEvents = events.filter(e => e.status === 'published').slice(0, 5);

  // New Community engagement stats
  const completedHalaqaSessions = halaqaSessions.filter(s => s.status === 'completed').length;
  const activeVolunteers = new Set(volunteerApplications.filter(a => a.status === 'approved').map(a => a.volunteer_id)).size;
  const totalVolunteerHours = volunteerApplications.reduce((sum, app) => sum + (app.hours_logged || 0), 0);
  const eventParticipation = events.reduce((sum, e) => sum + (e.rsvp_count || 0), 0);

  // Calculate feedback summary
  const feedbackSummary = {
    total: eventFeedback.length,
    avgRating: eventFeedback.length > 0
      ? (eventFeedback.reduce((sum, f) => sum + f.overall_rating, 0) / eventFeedback.length).toFixed(1)
      : '0.0', // Changed to string '0.0' for consistency with toFixed(1)
    recentFeedback: eventFeedback.slice(0, 5)
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t("Admin Dashboard", "لوحة تحكم المسؤول")}
          </h1>
          <p className="text-gray-600">
            {t("Manage and oversee all mosque operations", "إدارة والإشراف على جميع عمليات المسجد")}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Link key={index} to={stat.link}>
              <Card className="hover:shadow-lg transition-all cursor-pointer border-t-4" style={{ borderTopColor: stat.color.replace('bg-', '#') }}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                      <stat.icon className="w-6 h-6 text-white" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</h3>
                  <p className="text-sm text-gray-600 mb-2">{stat.title}</p>
                  {stat.published !== undefined && (
                    <p className="text-xs text-emerald-600">
                      {stat.published} {t("published", "منشور")}
                    </p>
                  )}
                  {stat.verified !== undefined && (
                    <p className="text-xs text-blue-600">
                      {stat.verified} {t("verified", "موثق")}
                    </p>
                  )}
                  {stat.scheduled !== undefined && (
                    <p className="text-xs text-teal-600">
                      {stat.scheduled} {t("scheduled", "مجدول")}
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Community Engagement Overview */}
        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-indigo-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-900">
              <TrendingUp className="w-5 h-5" />
              {t("Community Engagement Overview", "نظرة عامة على مشاركة المجتمع")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-4">
              <div className="p-4 bg-white rounded-lg border border-purple-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <BookMarked className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{completedHalaqaSessions}</p>
                    <p className="text-xs text-gray-600">{t("Halaqa Sessions", "جلسات حلقة مكتملة")}</p>
                  </div>
                </div>
              </div>
              
              <div className="p-4 bg-white rounded-lg border border-purple-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-rose-100 rounded-lg flex items-center justify-center">
                    <Heart className="w-5 h-5 text-rose-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{activeVolunteers}</p>
                    <p className="text-xs text-gray-600">{t("Active Volunteers", "متطوعون نشطون")}</p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white rounded-lg border border-purple-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{totalVolunteerHours}</p>
                    <p className="text-xs text-gray-600">{t("Volunteer Hours", "ساعات تطوع")}</p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white rounded-lg border border-purple-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{eventParticipation}</p>
                    <p className="text-xs text-gray-600">{t("Event RSVPs", "مشاركات الفعاليات")}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Event Feedback Overview */}
        {feedbackSummary.total > 0 && (
          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-900">
                <Star className="w-5 h-5" />
                {t("Event Feedback Overview", "نظرة عامة على تقييم الفعاليات")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4 mb-4">
                <div className="text-center p-4 bg-white rounded-lg border border-amber-200">
                  <p className="text-3xl font-bold text-amber-600">{feedbackSummary.total}</p>
                  <p className="text-sm text-gray-600">{t("Total Responses", "إجمالي الردود")}</p>
                </div>
                <div className="text-center p-4 bg-white rounded-lg border border-amber-200">
                  <div className="flex items-center justify-center gap-2">
                    <Star className="w-8 h-8 text-amber-400 fill-amber-400" />
                    <p className="text-3xl font-bold text-amber-600">{feedbackSummary.avgRating}</p>
                  </div>
                  <p className="text-sm text-gray-600">{t("Average Rating", "متوسط التقييم")}</p>
                </div>
                <div className="text-center p-4 bg-white rounded-lg border border-amber-200">
                  <p className="text-3xl font-bold text-green-600">
                    {feedbackSummary.total > 0 ? Math.round((eventFeedback.filter(f => f.would_attend_again).length / feedbackSummary.total) * 100) : 0}%
                  </p>
                  <p className="text-sm text-gray-600">{t("Would Attend Again", "سيحضر مجدداً")}</p>
                </div>
              </div>

              {feedbackSummary.recentFeedback.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-gray-900 mb-2">{t("Recent Feedback", "التقييمات الأخيرة")}</h4>
                  {feedbackSummary.recentFeedback.map(feedback => (
                    <div key={feedback.id} className="p-3 bg-white rounded-lg border border-amber-200">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium text-gray-900">{language === "en" ? feedback.event_title_en : feedback.event_title_ar || feedback.event_title_en}</p>
                          <p className="text-xs text-gray-500">{feedback.user_name}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                          <span className="font-bold text-amber-600">{feedback.overall_rating}/5</span>
                        </div>
                      </div>
                      {feedback.what_went_well && (
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {t("Positive:", "إيجابي:")} {feedback.what_went_well}
                        </p>
                      )}
                      {feedback.improvements && (
                        <p className="text-sm text-orange-600 line-clamp-2 mt-1">
                          {t("Suggestions:", "اقتراحات:")} {feedback.improvements}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Pending Actions */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Pending Forum Requests */}
          {forumRequests.length > 0 && (
            <Card className="border-blue-200 bg-blue-50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-blue-900">
                    <MessageSquare className="w-5 h-5" />
                    {t("Pending Forum Requests", "طلبات المنتدى المعلقة")}
                  </CardTitle>
                  <Badge className="bg-blue-600 text-white">
                    {forumRequests.length}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-blue-800 mb-4">
                  {t(
                    `${forumRequests.length} forum access request${forumRequests.length > 1 ? 's' : ''} awaiting review`,
                    `${forumRequests.length} طلب وصول للمنتدى في انتظار المراجعة`
                  )}
                </p>
                <Button variant="outline" className="border-blue-600 text-blue-700 hover:bg-blue-100" asChild>
                  <Link to={createPageUrl("AdminUsers")}>
                    {t("Review Requests", "مراجعة الطلبات")}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Pending Appointments */}
          {pendingAppointments.length > 0 && (
            <Card className="border-yellow-200 bg-yellow-50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-yellow-900">
                    <Clock className="w-5 h-5" />
                    {t("Pending Appointments", "المواعيد المعلقة")}
                  </CardTitle>
                  <Badge className="bg-yellow-600 text-white">
                    {pendingAppointments.length}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-yellow-800 mb-4">
                  {t(
                    `${pendingAppointments.length} appointment${pendingAppointments.length > 1 ? 's' : ''} awaiting review`,
                    `${pendingAppointments.length} موعد في انتظار المراجعة`
                  )}
                </p>
                <Button variant="outline" className="border-yellow-600 text-yellow-700 hover:bg-yellow-100" asChild>
                  <Link to={createPageUrl("AdminAppointments")}>
                    {t("Review Appointments", "مراجعة المواعيد")}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>{t("Quick Actions", "إجراءات سريعة")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <Link to={createPageUrl("AdminEvents")}>
                <Button className="w-full justify-start bg-emerald-600 hover:bg-emerald-700">
                  <Calendar className="w-5 h-5 mr-2" />
                  {t("Create Event", "إنشاء فعالية")}
                </Button>
              </Link>
              <Link to={createPageUrl("AdminAnnouncements")}>
                <Button className="w-full justify-start bg-orange-600 hover:bg-orange-700">
                  <Megaphone className="w-5 h-5 mr-2" />
                  {t("Post Announcement", "نشر إعلان")}
                </Button>
              </Link>
              <Link to={createPageUrl("AdminPrayerTimes")}>
                <Button className="w-full justify-start bg-teal-600 hover:bg-teal-700">
                  <Clock className="w-5 h-5 mr-2" />
                  {t("Update Prayer Times", "تحديث أوقات الصلاة")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Events */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                {t("Recent Events", "الفعاليات الحديثة")}
              </CardTitle>
              <Link to={createPageUrl("AdminEvents")}>
                <Button variant="ghost" size="sm">
                  {t("View All", "عرض الكل")}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentEvents.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  {t("No recent events", "لا توجد فعاليات حديثة")}
                </p>
              ) : (
                <div className="space-y-3">
                  {recentEvents.map(event => (
                    <div key={event.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">
                          {language === "en" ? event.title_en : event.title_ar || event.title_en}
                        </h4>
                        <p className="text-sm text-gray-600">{event.category}</p>
                      </div>
                      <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded">
                        {event.rsvp_count || 0} RSVP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* System Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                {t("System Statistics", "إحصائيات النظام")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">{t("Total Members", "إجمالي الأعضاء")}</span>
                <span className="font-bold text-gray-900">{users.filter(u => u.role === 'user').length}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">{t("Imams/Staff", "الأئمة/الموظفين")}</span>
                <span className="font-bold text-gray-900">
                  {users.filter(u => u.role === 'imam' || u.role === 'staff').length}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">{t("Upcoming Events", "الفعاليات القادمة")}</span>
                <span className="font-bold text-gray-900">
                  {events.filter(e => e.status === 'published' && new Date(e.start_date) > new Date()).length}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">{t("Active Announcements", "الإعلانات النشطة")}</span>
                <span className="font-bold text-gray-900">
                  {announcements.filter(a => a.status === 'published').length}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">{t("Verified Accounts", "حسابات موثقة")}</span>
                <span className="font-bold text-gray-900">
                  {users.filter(u => u.verified).length}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick User Management Link */}
        <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-indigo-900 mb-2">
                  {t("User Account Management", "إدارة حسابات المستخدمين")}
                </h3>
                <p className="text-sm text-indigo-700">
                  {t(
                    "Manage user accounts, verify profiles, and assign roles",
                    "إدارة حسابات المستخدمين، والتحقق من الحسابات، وتعيين الأدوار"
                  )}
                </p>
              </div>
              <Button className="bg-indigo-600 hover:bg-indigo-700" asChild>
                <Link to={createPageUrl("AdminUsers")}>
                  <Users className="w-5 h-5 mr-2" />
                  {t("Manage Users", "إدارة المستخدمين")}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
