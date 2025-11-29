import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchAllEvents } from "@/services/eventsService";
import { fetchAllLectures } from "@/services/lecturesService";
import { fetchAllHalaqaSessions } from "@/services/halaqaService";
import { fetchVolunteerApplications } from "@/services/volunteeringService";
import { fetchForumTopics } from "@/services/forumService";
import { db } from "@/firebase";
import { collection, getDocs } from "firebase/firestore";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import {
  TrendingUp,
  Users,
  Calendar,
  MessageSquare,
  Heart,
  BookMarked,
  Activity,
  Download,
  Filter,
  Award,
  Star,
  TrendingDown
} from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths, isWithinInterval, parseISO } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Analytics() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [timeRange, setTimeRange] = useState("30days");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: users = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, "users"));
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
    },
  });

  const { data: events = [] } = useQuery({
    queryKey: ['allEvents'],
    queryFn: () => fetchAllEvents(500),
  });

  const { data: lectures = [] } = useQuery({
    queryKey: ['allLectures'],
    queryFn: () => fetchAllLectures(500),
  });

  const { data: volunteerApps = [] } = useQuery({
    queryKey: ['allVolunteerApps'],
    queryFn: () => fetchVolunteerApplications({}, 1000),
  });

  const { data: halaqaSessions = [] } = useQuery({
    queryKey: ['allHalaqaSessions'],
    queryFn: () => fetchAllHalaqaSessions(),
  });

  const { data: forumTopics = [] } = useQuery({
    queryKey: ['allForumTopics'],
    queryFn: () => fetchForumTopics({}, 500),
  });

  const { data: eventFeedback = [] } = useQuery({
    queryKey: ['allEventFeedback'],
    queryFn: async () => {
      // TODO: load event feedback from Firebase
      return [];
    },
  });

  const { data: communityFeedback = [] } = useQuery({
    queryKey: ['allFeedback'],
    queryFn: async () => {
      // TODO: load community feedback from Firestore/Functions
      return [];
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  // Filter data by time range
  const filterByTimeRange = (items, dateField) => {
    const now = new Date();
    let startDate;
    
    switch(timeRange) {
      case '7days':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30days':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90days':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '6months':
        startDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        return items;
    }

    return items.filter(item => {
      const raw = item[dateField] || item.createdAt || item.created_date;
      if (!raw) return false;
      const itemDate = new Date(raw);
      return itemDate >= startDate;
    });
  };

  // Filter events by category
  const filteredEvents = categoryFilter === 'all' 
    ? events 
    : events.filter(e => e.category === categoryFilter);

  // Calculate comprehensive stats
  const stats = {
    totalUsers: users.length,
    verifiedUsers: users.filter(u => u.verified).length,
    newUsersThisPeriod: filterByTimeRange(users, 'createdAt').length,
    
    totalEvents: filteredEvents.length,
    publishedEvents: filteredEvents.filter(e => e.status === 'published').length,
    upcomingEvents: filteredEvents.filter(e => new Date(e.start_date) > new Date()).length,
    completedEvents: filteredEvents.filter(e => e.status === 'completed').length,
    totalEventAttendance: filteredEvents.reduce((sum, e) => sum + (e.rsvp_count || 0), 0),
    avgEventAttendance: filteredEvents.filter(e => e.rsvp_enabled).length > 0 
      ? Math.round(filteredEvents.reduce((sum, e) => sum + (e.rsvp_count || 0), 0) / filteredEvents.filter(e => e.rsvp_enabled).length)
      : 0,
    
    totalVolunteerHours: volunteerApps.reduce((sum, app) => sum + (app.hours_logged || 0), 0),
    activeVolunteers: new Set(volunteerApps.filter(a => a.status === 'approved').map(a => a.volunteer_id)).size,
    volunteerApplications: volunteerApps.length,
    
    totalHalaqaSessions: halaqaSessions.length,
    completedHalaqaSessions: halaqaSessions.filter(s => s.status === 'completed').length,
    activeHalaqaStudents: new Set(halaqaSessions.map(s => s.student_id)).size,
    
    forumTopics: forumTopics.length,
    forumPosts: forumTopics.reduce((sum, t) => sum + (t.reply_count || 0), 0),
    
    totalFeedback: eventFeedback.length + communityFeedback.length,
    avgEventRating: eventFeedback.length > 0 
      ? (eventFeedback.reduce((sum, f) => sum + f.overall_rating, 0) / eventFeedback.length).toFixed(1)
      : 0,
    
    totalLectures: lectures.length,
    completedLectures: lectures.filter(l => l.status === 'completed').length
  };

  // User growth over last 12 months
  const userGrowthData = [];
  for (let i = 11; i >= 0; i--) {
    const monthStart = startOfMonth(subMonths(new Date(), i));
    const monthEnd = endOfMonth(subMonths(new Date(), i));
    const usersInMonth = users.filter(u => {
      const created = new Date(u.createdAt || u.created_date);
      return created >= monthStart && created <= monthEnd;
    }).length;
    
    const cumulativeUsers = users.filter(u => {
      const created = new Date(u.createdAt || u.created_date);
      return created <= monthEnd;
    }).length;
    
    userGrowthData.push({
      month: format(monthStart, "MMM yyyy"),
      newUsers: usersInMonth,
      totalUsers: cumulativeUsers
    });
  }

  // Event attendance trends
  const eventAttendanceData = filterByTimeRange(
    filteredEvents.filter(e => e.rsvp_enabled && e.rsvp_count > 0),
    'start_date'
  )
    .slice(0, 15)
    .map(e => ({
      name: (language === "en" ? e.title_en : e.title_ar || e.title_en).substring(0, 20),
      attendees: e.rsvp_count || 0,
      capacity: e.max_capacity || e.rsvp_count || 0
    }));

  // Event categories distribution
  const eventCategoriesData = [
    { name: t("Community", "مجتمعي"), value: filteredEvents.filter(e => e.category === 'community').length, color: "#3b82f6" },
    { name: t("Education", "تعليمي"), value: filteredEvents.filter(e => e.category === 'education').length, color: "#8b5cf6" },
    { name: t("Youth", "شبابي"), value: filteredEvents.filter(e => e.category === 'youth').length, color: "#10b981" },
    { name: t("Ramadan", "رمضان"), value: filteredEvents.filter(e => e.category === 'ramadan').length, color: "#f59e0b" },
    { name: t("Fundraising", "جمع تبرعات"), value: filteredEvents.filter(e => e.category === 'fundraising').length, color: "#ef4444" },
    { name: t("Other", "أخرى"), value: filteredEvents.filter(e => !['community', 'education', 'youth', 'ramadan', 'fundraising'].includes(e.category)).length, color: "#6b7280" }
  ].filter(c => c.value > 0);

  // Volunteer hours trends (monthly)
  const volunteerTrendsData = [];
  for (let i = 5; i >= 0; i--) {
    const monthStart = startOfMonth(subMonths(new Date(), i));
    const monthEnd = endOfMonth(subMonths(new Date(), i));
    const hoursInMonth = volunteerApps.filter(app => {
      const created = new Date(app.created_date);
      return created >= monthStart && created <= monthEnd;
    }).reduce((sum, app) => sum + (app.hours_logged || 0), 0);
    
    volunteerTrendsData.push({
      month: format(monthStart, "MMM"),
      hours: hoursInMonth
    });
  }

  // Top volunteers
  const topVolunteers = volunteerApps
    .filter(app => app.status === 'approved')
    .reduce((acc, app) => {
      const existing = acc.find(v => v.volunteer_id === app.volunteer_id);
      if (existing) {
        existing.hours += app.hours_logged || 0;
      } else {
        acc.push({
          volunteer_id: app.volunteer_id,
          volunteer_name: app.volunteer_name,
          hours: app.hours_logged || 0
        });
      }
      return acc;
    }, [])
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 10);

  // Most popular event types
  const eventTypePopularity = Object.entries(
    filteredEvents.reduce((acc, event) => {
      const cat = event.category || 'other';
      acc[cat] = (acc[cat] || 0) + (event.rsvp_count || 0);
      return acc;
    }, {})
  )
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Feedback volume over time
  const feedbackTrendsData = [];
  for (let i = 5; i >= 0; i--) {
    const monthStart = startOfMonth(subMonths(new Date(), i));
    const monthEnd = endOfMonth(subMonths(new Date(), i));
    
    const eventFeedbackCount = eventFeedback.filter(f => {
      const created = new Date(f.created_date);
      return created >= monthStart && created <= monthEnd;
    }).length;
    
    const communityFeedbackCount = communityFeedback.filter(f => {
      const created = new Date(f.created_date);
      return created >= monthStart && created <= monthEnd;
    }).length;
    
    feedbackTrendsData.push({
      month: format(monthStart, "MMM"),
      event: eventFeedbackCount,
      community: communityFeedbackCount,
      total: eventFeedbackCount + communityFeedbackCount
    });
  }

  // Engagement rate calculation
  const engagementRate = users.length > 0 
    ? Math.round((stats.activeVolunteers / users.length) * 100)
    : 0;

  // Export data function
  const exportData = () => {
    const data = {
      generatedDate: new Date().toISOString(),
      timeRange,
      categoryFilter,
      stats,
      userGrowth: userGrowthData,
      eventAttendance: eventAttendanceData,
      volunteerTrends: volunteerTrendsData,
      feedbackTrends: feedbackTrendsData
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8">
          <p className="text-gray-600">{t("Admin access only", "وصول المسؤولين فقط")}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-3">
              <Activity className="w-8 h-8 text-indigo-600" />
              {t("Community Impact Analytics", "تحليلات تأثير المجتمع")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Comprehensive insights into community engagement and growth", "رؤى شاملة حول مشاركة ونمو المجتمع")}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={exportData}
              className="gap-2"
            >
              <Download className="w-4 h-4" />
              {t("Export", "تصدير")}
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex items-center gap-2 flex-1">
                <Filter className="w-4 h-4 text-gray-500" />
                <Select value={timeRange} onValueChange={setTimeRange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7days">{t("Last 7 Days", "آخر 7 أيام")}</SelectItem>
                    <SelectItem value="30days">{t("Last 30 Days", "آخر 30 يوم")}</SelectItem>
                    <SelectItem value="90days">{t("Last 3 Months", "آخر 3 أشهر")}</SelectItem>
                    <SelectItem value="6months">{t("Last 6 Months", "آخر 6 أشهر")}</SelectItem>
                    <SelectItem value="year">{t("Last Year", "آخر سنة")}</SelectItem>
                    <SelectItem value="all">{t("All Time", "كل الوقت")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center gap-2 flex-1">
                <Calendar className="w-4 h-4 text-gray-500" />
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("All Categories", "جميع الفئات")}</SelectItem>
                    <SelectItem value="community">{t("Community", "مجتمعي")}</SelectItem>
                    <SelectItem value="education">{t("Education", "تعليمي")}</SelectItem>
                    <SelectItem value="youth">{t("Youth", "شبابي")}</SelectItem>
                    <SelectItem value="ramadan">{t("Ramadan", "رمضان")}</SelectItem>
                    <SelectItem value="fundraising">{t("Fundraising", "جمع تبرعات")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Key Metrics Dashboard */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-8 h-8 text-blue-600" />
                <Badge className="bg-blue-600 text-white">
                  +{stats.newUsersThisPeriod}
                </Badge>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalUsers}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Members", "إجمالي الأعضاء")}</p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                {stats.verifiedUsers} {t("verified", "موثق")} ({Math.round((stats.verifiedUsers/stats.totalUsers)*100)}%)
              </p>
            </CardContent>
          </Card>

          <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Calendar className="w-8 h-8 text-emerald-600" />
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalEventAttendance}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{t("Total Event Attendance", "إجمالي حضور الفعاليات")}</p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                {stats.avgEventAttendance} {t("avg per event", "متوسط لكل فعالية")}
              </p>
            </CardContent>
          </Card>

          <Card className="border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Heart className="w-8 h-8 text-rose-600" />
                <Badge className="bg-rose-600 text-white">
                  {stats.activeVolunteers}
                </Badge>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalVolunteerHours}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{t("Volunteer Hours", "ساعات التطوع")}</p>
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {engagementRate}% {t("engagement rate", "معدل المشاركة")}
              </p>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Star className="w-8 h-8 text-amber-600" />
                <Badge className="bg-amber-600 text-white">
                  {stats.avgEventRating}/5
                </Badge>
              </div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalFeedback}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{t("Feedback Responses", "ردود الملاحظات")}</p>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                {Math.round((eventFeedback.filter(f => f.would_attend_again).length / eventFeedback.length) * 100) || 0}% {t("would return", "سيعود")}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 1: Growth Trends */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("User Growth Over Time", "نمو المستخدمين بمرور الوقت")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={userGrowthData}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="totalUsers" stroke="#10b981" fillOpacity={1} fill="url(#colorUsers)" name={t("Total Users", "إجمالي المستخدمين")} />
                  <Line type="monotone" dataKey="newUsers" stroke="#3b82f6" strokeWidth={2} name={t("New Users", "مستخدمون جدد")} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("Volunteer Hours Trend", "اتجاه ساعات التطوع")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={volunteerTrendsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="hours" fill="#f43f5e" name={t("Hours", "ساعات")} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 2: Attendance & Categories */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("Event Attendance", "حضور الفعاليات")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={eventAttendanceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="attendees" fill="#3b82f6" name={t("Attendees", "الحضور")} />
                  <Bar dataKey="capacity" fill="#e5e7eb" name={t("Capacity", "السعة")} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("Event Categories Distribution", "توزيع فئات الفعاليات")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={eventCategoriesData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {eventCategoriesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Feedback Trends */}
        <Card>
          <CardHeader>
            <CardTitle>{t("Feedback Volume Over Time", "حجم الملاحظات بمرور الوقت")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={feedbackTrendsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="event" stroke="#f59e0b" strokeWidth={2} name={t("Event Feedback", "ملاحظات الفعاليات")} />
                <Line type="monotone" dataKey="community" stroke="#8b5cf6" strokeWidth={2} name={t("Community Feedback", "ملاحظات المجتمع")} />
                <Line type="monotone" dataKey="total" stroke="#10b981" strokeWidth={2} name={t("Total", "الإجمالي")} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Contributors & Popular Events */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-900">
                <Award className="w-5 h-5" />
                {t("Top Volunteers", "المتطوعون الأوائل")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {topVolunteers.map((volunteer, idx) => (
                  <div key={volunteer.volunteer_id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-amber-200">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center">
                        <span className="font-bold text-amber-700">#{idx + 1}</span>
                      </div>
                      <span className="font-medium text-gray-900">{volunteer.volunteer_name}</span>
                    </div>
                    <Badge className="bg-amber-600 text-white">
                      {volunteer.hours}h
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <TrendingUp className="w-5 h-5" />
                {t("Most Popular Event Types", "أكثر أنواع الفعاليات شعبية")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {eventTypePopularity.map((type, idx) => (
                  <div key={type.category} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-900 capitalize">{type.category}</span>
                      <span className="text-gray-600">{type.count} {t("attendees", "حضور")}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${(type.count / Math.max(...eventTypePopularity.map(t => t.count))) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Statistics */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="border-purple-200">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BookMarked className="w-5 h-5 text-purple-600" />
                {t("Halaqa Program", "برنامج الحلقة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Active Students:", "طلاب نشطون:")}</span>
                  <span className="font-bold">{stats.activeHalaqaStudents}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Total Sessions:", "إجمالي الجلسات:")}</span>
                  <span className="font-bold">{stats.totalHalaqaSessions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Completed:", "مكتملة:")}</span>
                  <span className="font-bold">{stats.completedHalaqaSessions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Completion Rate:", "معدل الإكمال:")}</span>
                  <span className="font-bold">
                    {stats.totalHalaqaSessions > 0 
                      ? Math.round((stats.completedHalaqaSessions / stats.totalHalaqaSessions) * 100)
                      : 0}%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                {t("Events Impact", "تأثير الفعاليات")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Total Events:", "إجمالي الفعاليات:")}</span>
                  <span className="font-bold">{stats.totalEvents}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Completed:", "مكتملة:")}</span>
                  <span className="font-bold">{stats.completedEvents}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Total Attendance:", "إجمالي الحضور:")}</span>
                  <span className="font-bold">{stats.totalEventAttendance}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Avg Rating:", "متوسط التقييم:")}</span>
                  <span className="font-bold">{stats.avgEventRating}/5 ⭐</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-indigo-200">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-indigo-600" />
                {t("Community Engagement", "مشاركة المجتمع")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Forum Topics:", "مواضيع المنتدى:")}</span>
                  <span className="font-bold">{stats.forumTopics}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Forum Replies:", "ردود المنتدى:")}</span>
                  <span className="font-bold">{stats.forumPosts}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Avg Replies/Topic:", "متوسط الردود/موضوع:")}</span>
                  <span className="font-bold">
                    {stats.forumTopics > 0 ? (stats.forumPosts / stats.forumTopics).toFixed(1) : 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("Engagement Rate:", "معدل المشاركة:")}</span>
                  <span className="font-bold">{engagementRate}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
