
import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Heart, BookOpen, TrendingUp, Medal, Award, Crown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Leaderboards() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [category, setCategory] = useState("engagement"); // engagement, volunteering or halaqa
  const [timePeriod, setTimePeriod] = useState("all_time"); // monthly, yearly, all_time

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || "en");
      } catch (error) {
        // If fetching user fails (e.g., not logged in), check local storage for guest language
        const savedLang = localStorage.getItem('guest_language') || 'en';
        setLanguage(savedLang);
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

  const { data: volunteerApplications = [] } = useQuery({
    queryKey: ['allVolunteerApps'],
    queryFn: async () => {
      // TODO: load volunteer applications leaderboard from Firebase
      return [];
    },
    enabled: category === 'volunteering',
  });

  const { data: halaqaPoints = [] } = useQuery({
    queryKey: ['allHalaqaPoints'],
    queryFn: async () => {
      // TODO: load Halaqa points leaderboard from Firebase
      return [];
    },
    enabled: category === 'halaqa',
  });

  const { data: studentProgress = [] } = useQuery({
    queryKey: ['allStudentProgress'],
    queryFn: async () => {
      // TODO: load student progress leaderboard from Firebase
      return [];
    },
    enabled: category === 'halaqa',
  });

  const { data: userPointsData = [] } = useQuery({
    queryKey: ['allUserPoints'],
    queryFn: async () => {
      // TODO: load engagement leaderboard from Firebase
      return [];
    },
    enabled: category === 'engagement',
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  // Filter by time period
  const filterByTimePeriod = (items, dateField) => {
    if (timePeriod === 'all_time') return items;

    const now = new Date();
    const cutoffDate = new Date();

    if (timePeriod === 'monthly') {
      cutoffDate.setMonth(now.getMonth() - 1);
    } else if (timePeriod === 'yearly') {
      cutoffDate.setFullYear(now.getFullYear() - 1);
    }

    return items.filter(item => {
      const itemDate = new Date(item[dateField] || item.created_date);
      return itemDate >= cutoffDate;
    });
  };

  // Calculate volunteer leaderboard
  const calculateVolunteerLeaderboard = () => {
    const filteredApps = filterByTimePeriod(volunteerApplications, 'created_date');
    
    const volunteerStats = {};
    filteredApps.forEach(app => {
      if (app.status !== 'approved') return;
      
      if (!volunteerStats[app.volunteer_id]) {
        volunteerStats[app.volunteer_id] = {
          id: app.volunteer_id,
          name: app.volunteer_name,
          hours: 0,
          events: 0
        };
      }
      volunteerStats[app.volunteer_id].hours += app.hours_logged || 0;
      volunteerStats[app.volunteer_id].events += 1;
    });

    return Object.values(volunteerStats)
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 50);
  };

  // Calculate Halaqa leaderboard
  const calculateHalaqaLeaderboard = () => {
    // Combine points and progress
    const combined = halaqaPoints.map(points => {
      const progress = studentProgress.find(p => p.student_id === points.user_id);
      return {
        id: points.user_id,
        name: points.user_name,
        points: points.total_points || 0, // Default to 0 if null/undefined
        level: points.level_name || t("Beginner", "مبتدئ"), // Default to "Beginner"
        progress: progress?.overall_memorization_percentage || 0,
        juz: progress?.juz_completed?.length || 0,
        surahs: progress?.surahs_memorized?.length || 0
      };
    });

    return combined.sort((a, b) => b.points - a.points).slice(0, 50);
  };

  const volunteerLeaderboard = category === 'volunteering' ? calculateVolunteerLeaderboard() : [];
  const halaqaLeaderboard = category === 'halaqa' ? calculateHalaqaLeaderboard() : [];

  // Calculate engagement leaderboard
  const engagementLeaderboard = category === 'engagement' 
    ? userPointsData.slice(0, 50) // userPointsData is already sorted by total_points due to queryFn
    : [];

  const getRankIcon = (rank) => {
    if (rank === 1) return <Crown className="w-6 h-6 text-amber-400" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-600" />;
    return null;
  };

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2 flex items-center gap-2 md:gap-3 dark:text-white">
            <Trophy className="w-6 h-6 md:w-8 md:h-8 text-amber-500" />
            {t("Community Leaderboards", "لوحات الصدارة")}
          </h1>
          <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">
            {t("Celebrate our top contributors and achievers", "احتفل بأفضل المساهمين والمتفوقين")}
          </p>
        </div>

        {/* Filters */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-3 md:p-4">
            <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
              <div className="flex-1 min-w-0">
                <label className="text-xs md:text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Category", "الفئة")}
                </label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="text-sm md:text-base dark:bg-gray-700 dark:text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="engagement">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        {t("Overall Engagement", "المشاركة الإجمالية")}
                      </div>
                    </SelectItem>
                    <SelectItem value="volunteering">
                      <div className="flex items-center gap-2">
                        <Heart className="w-4 h-4" />
                        {t("Volunteering", "التطوع")}
                      </div>
                    </SelectItem>
                    <SelectItem value="halaqa">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        {t("Halaqa Progress", "تقدم الحلقة")}
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1 min-w-0">
                <label className="text-xs md:text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Time Period", "الفترة الزمنية")}
                </label>
                <Select value={timePeriod} onValueChange={setTimePeriod}>
                  <SelectTrigger className="text-sm md:text-base dark:bg-gray-700 dark:text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">{t("This Month", "هذا الشهر")}</SelectItem>
                    <SelectItem value="yearly">{t("This Year", "هذا العام")}</SelectItem>
                    <SelectItem value="all_time">{t("All Time", "كل الوقت")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Engagement Leaderboard - NEW */}
        {category === 'engagement' && (
          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-300">
                <TrendingUp className="w-6 h-6" />
                {t("Top Engaged Members", "الأعضاء الأكثر مشاركة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {engagementLeaderboard.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No engagement data available", "لا توجد بيانات مشاركة متاحة")}
                </p>
              ) : (
                <div className="space-y-2">
                  {engagementLeaderboard.map((member, index) => (
                    <div
                      key={member.user_id}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        index < 3
                          ? 'border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 dark:border-amber-700'
                          : 'border-purple-200 bg-white dark:bg-gray-800 dark:border-purple-700'
                      } ${user?.id === member.user_id ? 'ring-2 ring-emerald-500' : ''}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 w-16">
                          {getRankIcon(index + 1)}
                          <span className="text-2xl font-bold text-gray-700 dark:text-gray-300">#{index + 1}</span>
                        </div>
                        
                        <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 dark:from-purple-600 dark:to-indigo-700 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white font-bold text-lg">
                            {member.user_name?.[0]?.toUpperCase()}
                          </span>
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-gray-900 dark:text-white">{member.user_name}</h3>
                            {user?.id === member.user_id && (
                              <Badge className="bg-emerald-600">{t("You", "أنت")}</Badge>
                            )}
                            <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                              {member.level_name || t("Member", "عضو")}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-gray-500 dark:text-gray-400">{t("Points", "النقاط")}</p>
                              <p className="font-bold text-purple-700 dark:text-purple-400">{member.total_points || 0}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 dark:text-gray-400">{t("Level", "المستوى")}</p>
                              <p className="font-bold text-indigo-700 dark:text-indigo-400">{member.level || 1}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 dark:text-gray-400">{t("Streak", "متتالية")}</p>
                              <p className="font-bold text-emerald-700 dark:text-emerald-400">{member.streak_days || 0}d</p>
                            </div>
                          </div>
                        </div>

                        {index < 3 && (
                          <Award className={`w-8 h-8 ${
                            index === 0 ? 'text-amber-400' :
                            index === 1 ? 'text-gray-400' :
                            'text-amber-600'
                          }`} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Volunteering Leaderboard */}
        {category === 'volunteering' && (
          <Card className="border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 dark:bg-gray-800 dark:border-rose-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-rose-900 dark:text-rose-300">
                <Heart className="w-6 h-6" />
                {t("Top Volunteers", "أفضل المتطوعين")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {volunteerLeaderboard.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No volunteer data available", "لا توجد بيانات تطوع متاحة")}
                </p>
              ) : (
                <div className="space-y-2">
                  {volunteerLeaderboard.map((volunteer, index) => (
                    <div
                      key={volunteer.id}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        index < 3
                          ? 'border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 dark:border-amber-700'
                          : 'border-rose-200 bg-white dark:bg-gray-800 dark:border-rose-700'
                      } ${user?.id === volunteer.id ? 'ring-2 ring-emerald-500' : ''}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 w-16">
                          {getRankIcon(index + 1)}
                          <span className="text-2xl font-bold text-gray-700 dark:text-gray-300">#{index + 1}</span>
                        </div>
                        
                        <div className="w-12 h-12 bg-gradient-to-br from-rose-500 to-pink-600 dark:from-rose-600 dark:to-pink-700 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white font-bold text-lg">
                            {volunteer.name?.[0]?.toUpperCase()}
                          </span>
                        </div>

                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900 dark:text-white">
                            {volunteer.name}
                            {user?.id === volunteer.id && (
                              <Badge className="ml-2 bg-emerald-600">{t("You", "أنت")}</Badge>
                            )}
                          </h3>
                          <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <span className="flex items-center gap-1">
                              <TrendingUp className="w-4 h-4" />
                              {volunteer.hours} {t("hours", "ساعات")}
                            </span>
                            <span>{volunteer.events} {t("events", "فعاليات")}</span>
                          </div>
                        </div>

                        {index < 3 && (
                          <Trophy className={`w-8 h-8 ${
                            index === 0 ? 'text-amber-400' :
                            index === 1 ? 'text-gray-400' :
                            'text-amber-600'
                          }`} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Halaqa Leaderboard */}
        {category === 'halaqa' && (
          <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 dark:bg-gray-800 dark:border-emerald-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300">
                <BookOpen className="w-6 h-6" />
                {t("Top Halaqa Students", "أفضل طلاب الحلقة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {halaqaLeaderboard.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  {t("No Halaqa data available", "لا توجد بيانات حلقة متاحة")}
                </p>
              ) : (
                <div className="space-y-2">
                  {halaqaLeaderboard.map((student, index) => (
                    <div
                      key={student.id}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        index < 3
                          ? 'border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 dark:border-amber-700'
                          : 'border-emerald-200 bg-white dark:bg-gray-800 dark:border-emerald-700'
                      } ${user?.id === student.id ? 'ring-2 ring-blue-500' : ''}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 w-16">
                          {getRankIcon(index + 1)}
                          <span className="text-2xl font-bold text-gray-700 dark:text-gray-300">#{index + 1}</span>
                        </div>
                        
                        <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 dark:from-emerald-600 dark:to-teal-700 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-white font-bold text-lg">
                            {student.name?.[0]?.toUpperCase()}
                          </span>
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-gray-900 dark:text-white">{student.name}</h3>
                            {user?.id === student.id && (
                              <Badge className="bg-blue-600">{t("You", "أنت")}</Badge>
                            )}
                            <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">{student.level}</Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-gray-500 dark:text-gray-400">{t("Points", "النقاط")}</p>
                              <p className="font-bold text-emerald-700 dark:text-emerald-400">{student.points}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 dark:text-gray-400">{t("Progress", "التقدم")}</p>
                              <p className="font-bold text-blue-700 dark:text-blue-400">{student.progress}%</p>
                            </div>
                            <div>
                              <p className="text-gray-500 dark:text-gray-400">{t("Juz", "أجزاء")}</p>
                              <p className="font-bold text-amber-700 dark:text-amber-400">{student.juz}</p>
                            </div>
                          </div>
                        </div>

                        {index < 3 && (
                          <Award className={`w-8 h-8 ${
                            index === 0 ? 'text-amber-400' :
                            index === 1 ? 'text-gray-400' :
                            'text-amber-600'
                          }`} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* User's Rank Card */}
        {user && (
          <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
            <CardHeader>
              <CardTitle className="text-blue-900 dark:text-blue-300">
                {t("Your Ranking", "ترتيبك")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {category === 'engagement' ? (
                (() => {
                  const userRank = engagementLeaderboard.findIndex(m => m.user_id === user.id);
                  if (userRank === -1) {
                    return (
                      <p className="text-gray-600 dark:text-gray-400">
                        {t("Start engaging to appear on the leaderboard!", "ابدأ المشاركة للظهور في لوحة الصدارة!")}
                      </p>
                    );
                  }
                  const userStats = engagementLeaderboard[userRank];
                  return (
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-3xl font-bold text-blue-900 dark:text-blue-300">#{userRank + 1}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{t("out of", "من")} {engagementLeaderboard.length}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{userStats.total_points} {t("points", "نقاط")}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Level {userStats.level || 1} - {userStats.level_name || t("Member", "عضو")}</p>
                      </div>
                    </div>
                  );
                })()
              ) : category === 'volunteering' ? (
                (() => {
                  const userRank = volunteerLeaderboard.findIndex(v => v.id === user.id);
                  if (userRank === -1) {
                    return (
                      <p className="text-gray-600 dark:text-gray-400">
                        {t("Start volunteering to appear on the leaderboard!", "ابدأ التطوع للظهور في لوحة الصدارة!")}
                      </p>
                    );
                  }
                  const userStats = volunteerLeaderboard[userRank];
                  return (
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-3xl font-bold text-blue-900 dark:text-blue-300">#{userRank + 1}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{t("out of", "من")} {volunteerLeaderboard.length}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{userStats.hours} {t("hours", "ساعات")}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{userStats.events} {t("events", "فعاليات")}</p>
                      </div>
                    </div>
                  );
                })()
              ) : ( // Halaqa category
                (() => {
                  const userRank = halaqaLeaderboard.findIndex(s => s.id === user.id);
                  if (userRank === -1) {
                    return (
                      <p className="text-gray-600 dark:text-gray-400">
                        {t("Join Halaqa sessions to appear on the leaderboard!", "انضم لجلسات الحلقة للظهور في لوحة الصدارة!")}
                      </p>
                    );
                  }
                  const userStats = halaqaLeaderboard[userRank];
                  return (
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-3xl font-bold text-blue-900 dark:text-blue-300">#{userRank + 1}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{t("out of", "من")} {halaqaLeaderboard.length}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{userStats.points} {t("points", "نقاط")}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{userStats.progress}% {t("memorized", "محفوظ")}</p>
                      </div>
                    </div>
                  );
                })()
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
