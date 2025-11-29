import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Lock } from "lucide-react";
import { format } from "date-fns";
import { collection, getDocs, orderBy, query, where, limit } from "firebase/firestore";
import { db } from "@/firebase";

export default function BadgeShowcase({ userId, language = "en" }) {
  const t = (en, ar) => language === "en" ? en : ar;

  const { data: badges = [] } = useQuery({
    queryKey: ['userBadges', userId],
    queryFn: async () => {
      const snap = await getDocs(
        query(collection(db, "badges"), where("user_id", "==", userId), orderBy("earned_date", "desc"), limit(100))
      );
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },
    enabled: !!userId,
  });

  const allPossibleBadges = [
    { type: 'welcome_member', name_en: 'Welcome!', name_ar: 'مرحباً!', desc_en: 'Join the community', desc_ar: 'انضم للمجتمع', icon: '👋', tier: 'bronze' },
    { type: 'first_post', name_en: 'Discussion Starter', name_ar: 'بادئ النقاش', desc_en: 'First forum post', desc_ar: 'أول منشور في المنتدى', icon: '💬', tier: 'bronze' },
    { type: 'event_attendee', name_en: 'Event Goer', name_ar: 'حاضر الفعاليات', desc_en: 'Attended first event', desc_ar: 'حضر أول فعالية', icon: '🎉', tier: 'bronze' },
    { type: 'lecture_enthusiast', name_en: 'Knowledge Seeker', name_ar: 'طالب العلم', desc_en: 'Reviewed first lecture', desc_ar: 'قيم أول محاضرة', icon: '📚', tier: 'bronze' },
    { type: 'active_contributor', name_en: 'Active Contributor', name_ar: 'مساهم نشط', desc_en: '50+ forum posts', desc_ar: '50+ منشور في المنتدى', icon: '🌟', tier: 'gold' },
    { type: 'community_leader', name_en: 'Community Leader', name_ar: 'قائد المجتمع', desc_en: '10+ events attended', desc_ar: '10+ فعاليات محضورة', icon: '👑', tier: 'gold' },
    { type: 'super_volunteer', name_en: 'Super Volunteer', name_ar: 'متطوع ممتاز', desc_en: '100+ volunteer hours', desc_ar: '100+ ساعة تطوع', icon: '🦸', tier: 'platinum' },
    { type: 'bronze_member', name_en: 'Bronze Member', name_ar: 'عضو برونزي', desc_en: '100+ points', desc_ar: '100+ نقطة', icon: '🥉', tier: 'bronze' },
    { type: 'silver_member', name_en: 'Silver Member', name_ar: 'عضو فضي', desc_en: '250+ points', desc_ar: '250+ نقطة', icon: '🥈', tier: 'silver' },
    { type: 'gold_member', name_en: 'Gold Member', name_ar: 'عضو ذهبي', desc_en: '500+ points', desc_ar: '500+ نقطة', icon: '🥇', tier: 'gold' },
    { type: 'platinum_member', name_en: 'Platinum Member', name_ar: 'عضو بلاتيني', desc_en: '1000+ points', desc_ar: '1000+ نقطة', icon: '💎', tier: 'platinum' },
  ];

  const earnedBadgeTypes = badges.map(b => b.badge_type);

  const getTierColor = (tier) => {
    const colors = {
      platinum: "from-purple-500 to-pink-500",
      gold: "from-amber-500 to-yellow-500",
      silver: "from-gray-400 to-gray-500",
      bronze: "from-orange-600 to-amber-700"
    };
    return colors[tier] || colors.bronze;
  };

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 dark:text-white">
          <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          {t("Badge Collection", "مجموعة الشارات")}
        </CardTitle>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {t(`${badges.length} of ${allPossibleBadges.length} badges earned`, `${badges.length} من ${allPossibleBadges.length} شارة مكتسبة`)}
        </p>
      </CardHeader>
      <CardContent className="p-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {allPossibleBadges.map(possibleBadge => {
            const earned = badges.find(b => b.badge_type === possibleBadge.type);
            const isLocked = !earned;

            return (
              <div
                key={possibleBadge.type}
                className={`p-4 rounded-lg transition-all ${
                  isLocked
                    ? 'bg-gray-100 dark:bg-gray-700 opacity-50 grayscale'
                    : `bg-gradient-to-br ${getTierColor(possibleBadge.tier)} text-white shadow-lg hover:shadow-xl`
                }`}
              >
                <div className="text-center">
                  <div className="text-4xl mb-2 relative">
                    {possibleBadge.icon}
                    {isLocked && (
                      <Lock className="absolute top-0 right-0 w-4 h-4 text-gray-500" />
                    )}
                  </div>
                  <p className="font-bold text-sm mb-1">
                    {language === "en" ? possibleBadge.name_en : possibleBadge.name_ar}
                  </p>
                  <p className="text-xs opacity-90">
                    {language === "en" ? possibleBadge.desc_en : possibleBadge.desc_ar}
                  </p>
                  {earned && (
                    <p className="text-xs mt-2 opacity-75">
                      {format(new Date(earned.earned_date), "MMM d, yyyy")}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
