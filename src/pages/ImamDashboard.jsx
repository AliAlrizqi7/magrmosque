import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchAllLectures } from "@/services/lecturesService";
import { fetchReceivedMessages } from "@/services/messagingService";
import { fetchAppointments } from "@/services/appointmentsService";

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Inbox, 
  BookOpen,
  Clock,
  ArrowRight,
  CheckCircle,
  User,
  MessageSquare
} from "lucide-react";
import { format } from "date-fns";

export default function ImamDashboard() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: myAppointments = [] } = useQuery({
    queryKey: ['imamAppointments'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchAppointments({ imam_id: user.id }, 50);
    },
    enabled: !!user,
  });

  const { data: myMessages = [] } = useQuery({
    queryKey: ['imamMessages'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchReceivedMessages(user.id, 50);
    },
    enabled: !!user,
  });

  const { data: myLectures = [] } = useQuery({
    queryKey: ['imamLectures'],
    queryFn: async () => {
      if (!user) return [];
      const allLectures = await fetchAllLectures(100);
      return allLectures.filter(l => l.speaker === user.full_name);
    },
    enabled: !!user,
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const pendingAppointments = myAppointments.filter(a => a.status === 'pending');
  const todayAppointments = myAppointments.filter(a => {
    const apptDate = format(new Date(a.requested_date), 'yyyy-MM-dd');
    const today = format(new Date(), 'yyyy-MM-dd');
    return apptDate === today && a.status === 'approved';
  });
  const unreadMessages = myMessages.filter(m => !m.read);
  const upcomingLectures = myLectures.filter(l => l.status === 'scheduled').slice(0, 5);
  const firstName = user?.firstName || user?.full_name?.split(" ")[0] || user?.name || user?.email;

  const stats = [
    {
      title: t("Pending Appointments", "المواعيد المعلقة"),
      value: pendingAppointments.length,
      icon: Clock,
      color: "bg-yellow-500",
      link: createPageUrl("ImamAppointments")
    },
    {
      title: t("Today's Appointments", "مواعيد اليوم"),
      value: todayAppointments.length,
      icon: Calendar,
      color: "bg-emerald-500",
      link: createPageUrl("ImamAppointments")
    },
    {
      title: t("Unread Messages", "الرسائل غير المقروءة"),
      value: unreadMessages.length,
      icon: Inbox,
      color: "bg-blue-500",
      link: createPageUrl("ImamInbox")
    },
    {
      title: t("Upcoming Lectures", "المحاضرات القادمة"),
      value: upcomingLectures.length,
      icon: BookOpen,
      color: "bg-teal-500",
      link: createPageUrl("ImamLectures")
    },
  ];

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-purple-700 p-8 md:p-12 shadow-2xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full -ml-48 -mb-48" />
          <div className="relative z-10">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
              {t("Assalamu Alaikum", "السلام عليكم")} {firstName || ""}
            </h1>
            <p className="text-purple-50 text-lg">
              {t("Welcome to your Imam Dashboard", "مرحباً بك في لوحة تحكم الإمام")}
            </p>
          </div>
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
                  <p className="text-sm text-gray-600">{stat.title}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>{t("Quick Actions", "إجراءات سريعة")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <Link to={createPageUrl("ImamAppointments")}>
                <Button className="w-full justify-start bg-emerald-600 hover:bg-emerald-700">
                  <CheckCircle className="w-5 h-5 mr-2" />
                  {t("Review Appointments", "مراجعة المواعيد")}
                </Button>
              </Link>
              <Link to={createPageUrl("ImamInbox")}>
                <Button className="w-full justify-start bg-blue-600 hover:bg-blue-700">
                  <MessageSquare className="w-5 h-5 mr-2" />
                  {t("Check Messages", "التحقق من الرسائل")}
                </Button>
              </Link>
              <Link to={createPageUrl("ImamLectures")}>
                <Button className="w-full justify-start bg-teal-600 hover:bg-teal-700">
                  <BookOpen className="w-5 h-5 mr-2" />
                  {t("Manage Lectures", "إدارة المحاضرات")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Alerts */}
        {pendingAppointments.length > 0 && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-yellow-900">
                <Clock className="w-5 h-5" />
                {t("Pending Appointment Requests", "طلبات المواعيد المعلقة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-yellow-800 mb-4">
                {t(
                  `You have ${pendingAppointments.length} appointment request${pendingAppointments.length > 1 ? 's' : ''} waiting for your approval`,
                  `لديك ${pendingAppointments.length} طلب موعد في انتظار موافقتك`
                )}
              </p>
              <Link to={createPageUrl("ImamAppointments")}>
                <Button variant="outline" className="border-yellow-600 text-yellow-700 hover:bg-yellow-100">
                  {t("Review Now", "مراجعة الآن")}
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {/* Content Grid */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Today's Appointments */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                {t("Today's Appointments", "مواعيد اليوم")}
              </CardTitle>
              <Link to={createPageUrl("ImamAppointments")}>
                <Button variant="ghost" size="sm">
                  {t("View All", "عرض الكل")}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {todayAppointments.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  {t("No appointments today", "لا توجد مواعيد اليوم")}
                </p>
              ) : (
                <div className="space-y-3">
                  {todayAppointments.map(appointment => (
                    <div key={appointment.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-start gap-3">
                        <User className="w-5 h-5 text-gray-400 mt-1" />
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-1">{appointment.member_name}</h4>
                          <p className="text-sm text-gray-600">{appointment.topic}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {format(new Date(appointment.requested_date), "h:mm a")} • {appointment.duration_minutes} {t("min", "دقيقة")}
                          </p>
                        </div>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-700">
                        {appointment.meeting_type === 'online' ? t("Online", "عبر الإنترنت") : t("In Person", "شخصياً")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Lectures */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-teal-600" />
                {t("Upcoming Lectures", "المحاضرات القادمة")}
              </CardTitle>
              <Link to={createPageUrl("ImamLectures")}>
                <Button variant="ghost" size="sm">
                  {t("View All", "عرض الكل")}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {upcomingLectures.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  {t("No upcoming lectures", "لا توجد محاضرات قادمة")}
                </p>
              ) : (
                <div className="space-y-3">
                  {upcomingLectures.map(lecture => (
                    <div key={lecture.id} className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        {language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en}
                      </h4>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Badge variant="outline">{lecture.category}</Badge>
                        {lecture.scheduled_date && (
                          <span>{format(new Date(lecture.scheduled_date), "MMM d, h:mm a")}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
