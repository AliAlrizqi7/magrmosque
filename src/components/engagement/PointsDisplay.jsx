import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp, Award } from "lucide-react";
import { collection, getDocs, orderBy, query, where, limit } from "firebase/firestore";
import { db } from "@/firebase";

export default function PointsDisplay({ userId, language = "en", compact = false }) {
  const t = (en, ar) => language === "en" ? en : ar;

  const { data: pointsRecords = [] } = useQuery({
    queryKey: ['userPointsTotal', userId],
    queryFn: async () => {
      const snap = await getDocs(
        query(collection(db, "userPoints"), where("user_id", "==", userId), orderBy("createdAt", "desc"), limit(1))
      );
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },
    enabled: !!userId,
  });

  const { data: badges = [] } = useQuery({
    queryKey: ['userBadges', userId],
    queryFn: async () => {
      const snap = await getDocs(
        query(collection(db, "badges"), where("user_id", "==", userId), orderBy("earned_date", "desc"), limit(50))
      );
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },
    enabled: !!userId,
  });

  const totalPoints = pointsRecords[0]?.total_points || 0;
  const recentBadges = badges.slice(0, 3);

  const getTierColor = (tier) => {
    const colors = {
      platinum: "from-purple-500 to-pink-500",
      gold: "from-amber-500 to-yellow-500",
      silver: "from-gray-400 to-gray-500",
      bronze: "from-orange-600 to-amber-700"
    };
    return colors[tier] || colors.bronze;
  };

  const getLevel = (points) => {
    if (points >= 1000) return { level: 10, name: "Community Champion", nameAr: "بطل المجتمع" };
    if (points >= 750) return { level: 9, name: "Master", nameAr: "ماستر" };
    if (points >= 500) return { level: 8, name: "Expert", nameAr: "خبير" };
    if (points >= 350) return { level: 7, name: "Advanced", nameAr: "متقدم" };
    if (points >= 250) return { level: 6, name: "Experienced", nameAr: "متمرس" };
    if (points >= 150) return { level: 5, name: "Regular", nameAr: "منتظم" };
    if (points >= 100) return { level: 4, name: "Active", nameAr: "نشط" };
    if (points >= 50) return { level: 3, name: "Engaged", nameAr: "منخرط" };
    if (points >= 25) return { level: 2, name: "Newcomer", nameAr: "قادم جديد" };
    return { level: 1, name: "Beginner", nameAr: "مبتدئ" };
  };

  const userLevel = getLevel(totalPoints);
  const nextLevel = getLevel(totalPoints + 1);
  const pointsToNext = nextLevel.level > userLevel.level 
    ? ([25, 50, 100, 150, 250, 350, 500, 750, 1000][userLevel.level] - totalPoints)
    : 0;

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full">
          <Trophy className="w-4 h-4 text-white" />
          <span className="text-sm font-bold text-white">{totalPoints}</span>
        </div>
        {recentBadges.map((badge, idx) => (
          <div key={idx} className="text-lg" title={language === "en" ? badge.badge_name_en : badge.badge_name_ar}>
            {badge.icon}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Level and Points */}
      <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                {t("Level", "المستوى")} {userLevel.level}
              </p>
              <h3 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {language === "en" ? userLevel.name : userLevel.nameAr}
              </h3>
            </div>
            <div className="text-right">
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">{totalPoints}</span>
                <Trophy className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {t("Total Points", "إجمالي النقاط")}
              </p>
            </div>
          </div>

          {/* Progress to Next Level */}
          {pointsToNext > 0 && (
            <div>
              <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                <span>{t("Progress to next level", "التقدم للمستوى التالي")}</span>
                <span>{pointsToNext} {t("points needed", "نقاط مطلوبة")}</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 h-2 rounded-full transition-all"
                  style={{ 
                    width: `${((totalPoints % 100) / 100) * 100}%` 
                  }}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Badges */}
      {badges.length > 0 && (
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              {t("Badges", "الشارات")} ({badges.length})
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {badges.map(badge => (
                <div
                  key={badge.id}
                  className={`p-3 rounded-lg bg-gradient-to-br ${getTierColor(badge.tier)} text-white shadow-md hover:shadow-lg transition-shadow`}
                >
                  <div className="text-3xl mb-2">{badge.icon}</div>
                  <p className="font-bold text-sm">
                    {language === "en" ? badge.badge_name_en : badge.badge_name_ar}
                  </p>
                  <p className="text-xs opacity-90 mt-1">
                    {language === "en" ? badge.description_en : badge.description_ar}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            {t("Ways to Earn Points", "طرق كسب النقاط")}
          </h3>
          <div className="grid md:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
              <span className="text-gray-700 dark:text-gray-300">{t("Attend Event", "حضور فعالية")}</span>
              <Badge className="bg-emerald-600">+20</Badge>
            </div>
            <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
              <span className="text-gray-700 dark:text-gray-300">{t("Volunteer", "تطوع")}</span>
              <Badge className="bg-rose-600">+30</Badge>
            </div>
            <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
              <span className="text-gray-700 dark:text-gray-300">{t("Complete Homework", "إكمال واجب")}</span>
              <Badge className="bg-purple-600">+20</Badge>
            </div>
            <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
              <span className="text-gray-700 dark:text-gray-300">{t("Create Topic", "إنشاء موضوع")}</span>
              <Badge className="bg-blue-600">+15</Badge>
            </div>
            <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
              <span className="text-gray-700 dark:text-gray-300">{t("Attend Lecture", "حضور محاضرة")}</span>
              <Badge className="bg-teal-600">+10</Badge>
            </div>
            <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
              <span className="text-gray-700 dark:text-gray-300">{t("Review Lecture", "تقييم محاضرة")}</span>
              <Badge className="bg-amber-600">+10</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
