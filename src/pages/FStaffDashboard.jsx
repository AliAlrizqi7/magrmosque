import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchPublicEvents } from "@/services/eventsService";
import { fetchActiveHalaqaSessions } from "@/services/halaqaService";
import { fetchVolunteerOpportunities } from "@/services/volunteeringService";
import { fetchForumTopics } from "@/services/forumService";

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Users, 
  MessageSquare, 
  Heart,
  BookMarked,
  TrendingUp,
  Shield,
  Sparkles
} from "lucide-react";

export default function FStaffDashboard() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setLanguage(currentUser?.preferred_language || "en");
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    };
    fetchUser();
  }, []);

  const { data: femaleEvents = [] } = useQuery({
    queryKey: ['femaleEvents'],
    queryFn: () => fetchPublicEvents(50),
  });

  const { data: femaleHalaqaSessions = [] } = useQuery({
    queryKey: ['femaleHalaqaSessions'],
    queryFn: () => fetchActiveHalaqaSessions({ gender: 'female' }),
  });

  const { data: femaleForumTopics = [] } = useQuery({
    queryKey: ['femaleForumTopics'],
    queryFn: () => fetchForumTopics({ status: 'active', gender_restriction: 'female' }, 5),
  });

  const { data: femaleVolunteers = [] } = useQuery({
    queryKey: ['femaleVolunteers'],
    queryFn: () => fetchVolunteerOpportunities({ status: 'open', gender_restriction: 'female' }, 5),
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-pink-600 via-rose-600 to-pink-700 dark:from-pink-700 dark:via-rose-700 dark:to-pink-800 p-6 md:p-8 shadow-xl">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -mr-24 -mt-24 blur-3xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white">
                  {t("Sisters Community Dashboard", "لوحة مجتمع الأخوات")}
                </h1>
                <p className="text-pink-100">
                  {t("Private & Safe Space for Sisters", "مساحة خاصة وآمنة للأخوات")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-pink-200 bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-pink-100 dark:bg-pink-800 rounded-xl flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-pink-600 dark:text-pink-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{femaleEvents.length}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{t("Events", "فعاليات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-800 rounded-xl flex items-center justify-center">
                  <BookMarked className="w-6 h-6 text-purple-600 dark:text-purple-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{femaleHalaqaSessions.length}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{t("Halaqa", "حلقات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-rose-200 bg-gradient-to-br from-rose-50 to-red-50 dark:from-rose-900/20 dark:to-red-900/20">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-rose-100 dark:bg-rose-800 rounded-xl flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-rose-600 dark:text-rose-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{femaleForumTopics.length}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{t("Discussions", "نقاشات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-amber-100 dark:bg-amber-800 rounded-xl flex items-center justify-center">
                  <Heart className="w-6 h-6 text-amber-600 dark:text-amber-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{femaleVolunteers.length}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{t("Volunteer", "تطوع")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="border-pink-200 bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-pink-900 dark:text-pink-300">
              <Sparkles className="w-5 h-5" />
              {t("Quick Actions", "إجراءات سريعة")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Link to={createPageUrl("FStaffEvents")}>
                <Button className="w-full bg-pink-600 hover:bg-pink-700 gap-2">
                  <Calendar className="w-4 h-4" />
                  {t("Manage Events", "إدارة الفعاليات")}
                </Button>
              </Link>
              <Link to={createPageUrl("FStaffHalaqa")}>
                <Button className="w-full bg-purple-600 hover:bg-purple-700 gap-2">
                  <BookMarked className="w-4 h-4" />
                  {t("Manage Halaqa", "إدارة الحلقة")}
                </Button>
              </Link>
              <Link to={createPageUrl("FStaffForum")}>
                <Button className="w-full bg-rose-600 hover:bg-rose-700 gap-2">
                  <MessageSquare className="w-4 h-4" />
                  {t("Manage Forum", "إدارة المنتدى")}
                </Button>
              </Link>
              <Link to={createPageUrl("FStaffVolunteering")}>
                <Button className="w-full bg-amber-600 hover:bg-amber-700 gap-2">
                  <Heart className="w-4 h-4" />
                  {t("Manage Volunteers", "إدارة التطوع")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity Grid */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Events */}
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 dark:text-white">
                  <Calendar className="w-5 h-5 text-pink-600 dark:text-pink-400" />
                  {t("Recent Events", "أحدث الفعاليات")}
                </CardTitle>
                <Link to={createPageUrl("FStaffEvents")}>
                  <Button variant="ghost" size="sm" className="text-pink-600 dark:text-pink-400">
                    {t("View All", "عرض الكل")} →
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {femaleEvents.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  {t("No events yet", "لا توجد فعاليات بعد")}
                </p>
              ) : (
                <div className="space-y-3">
                  {femaleEvents.slice(0, 3).map(event => (
                    <div key={event.id} className="p-3 border border-pink-100 dark:border-pink-800 rounded-lg">
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {language === "en" ? event.title_en : event.title_ar || event.title_en}
                      </h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {new Date(event.start_date).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Forum Topics */}
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 dark:text-white">
                  <MessageSquare className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  {t("Recent Discussions", "أحدث النقاشات")}
                </CardTitle>
                <Link to={createPageUrl("FStaffForum")}>
                  <Button variant="ghost" size="sm" className="text-rose-600 dark:text-rose-400">
                    {t("View All", "عرض الكل")} →
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {femaleForumTopics.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  {t("No discussions yet", "لا توجد نقاشات بعد")}
                </p>
              ) : (
                <div className="space-y-3">
                  {femaleForumTopics.slice(0, 3).map(topic => (
                    <div key={topic.id} className="p-3 border border-rose-100 dark:border-rose-800 rounded-lg">
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {language === "en" ? topic.title_en : topic.title_ar || topic.title_en}
                      </h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {topic.reply_count || 0} {t("replies", "ردود")}
                      </p>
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
