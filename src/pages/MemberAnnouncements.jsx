import React, { useState, useEffect } from "react";
import { listenToCurrentUser } from "@/services/usersService"
import { fetchPublicAnnouncements } from "@/services/announcementsService"
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Megaphone, Search, Pin, Calendar } from "lucide-react";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function MemberAnnouncements() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    const unsubscribe = listenToCurrentUser((currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || "en");
      } else {
        const savedLang = localStorage.getItem('guest_language') || 'en';
        setUser(null);
        setLanguage(savedLang);
      }
    });

    const handleLanguageChange = () => {
      const newLang = localStorage.getItem('guest_language') || 'en';
      setLanguage(newLang);
    };
    window.addEventListener('languageChanged', handleLanguageChange);
    return () => {
      unsubscribe();
      window.removeEventListener('languageChanged', handleLanguageChange);
    };
  }, []);

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ['memberAnnouncements'],
    queryFn: () => fetchPublicAnnouncements(50),
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const filteredAnnouncements = announcements.filter(announcement => {
    const matchesSearch = searchQuery === "" ||
      announcement.title_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      announcement.title_ar?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || announcement.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const pinnedAnnouncements = filteredAnnouncements.filter(a => a.pinned);
  const regularAnnouncements = filteredAnnouncements.filter(a => !a.pinned);

  const priorityColors = {
    normal: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
    high: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
    urgent: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center md:text-left">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t("Announcements", "الإعلانات")}
          </h1>
          <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">
            {t("Stay updated with the latest news from the mosque", "ابق على اطلاع بآخر أخبار المسجد")}
          </p>
        </div>

        {/* Search and Filter */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
                <Input
                  placeholder={t("Search announcements...", "البحث عن الإعلانات...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`${isRTL ? 'pr-10' : 'pl-10'} dark:bg-gray-700 dark:text-white`}
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full md:w-48 dark:bg-gray-700 dark:text-white dark:border-gray-600">
                  <SelectValue placeholder={t("All Categories", "كل الفئات")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All Categories", "كل الفئات")}</SelectItem>
                  <SelectItem value="general">{t("General", "عام")}</SelectItem>
                  <SelectItem value="prayer_times">{t("Prayer Times", "أوقات الصلاة")}</SelectItem>
                  <SelectItem value="events">{t("Events", "فعاليات")}</SelectItem>
                  <SelectItem value="urgent">{t("Urgent", "عاجل")}</SelectItem>
                  <SelectItem value="ramadan">{t("Ramadan", "رمضان")}</SelectItem>
                  <SelectItem value="community">{t("Community", "مجتمعي")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse dark:bg-gray-800">
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-3 w-3/4" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pinned Announcements */}
        {!isLoading && pinnedAnnouncements.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <Pin className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              {t("Pinned Announcements", "الإعلانات المثبتة")}
            </h2>
            {pinnedAnnouncements.map(announcement => (
              <Card key={announcement.id} className="border-2 border-orange-300 dark:border-orange-700 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 shadow-lg">
                <CardContent className="p-4 md:p-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Pin className="w-4 h-4 text-orange-600 dark:text-orange-400 flex-shrink-0" />
                          <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white break-words">
                            {language === "en" ? announcement.title_en : announcement.title_ar || announcement.title_en}
                          </h3>
                        </div>
                        <p className="text-sm md:text-base text-gray-700 dark:text-gray-300 break-words whitespace-pre-wrap">
                          {language === "en" ? announcement.content_en : announcement.content_ar || announcement.content_en}
                        </p>
                      </div>
                      <Badge className={`${priorityColors[announcement.priority]} flex-shrink-0`}>
                        {announcement.priority}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs md:text-sm text-gray-600 dark:text-gray-400">
                      <span>📂 {announcement.category}</span>
                      <span>📅 {format(new Date(announcement.timestamp || announcement.createdAt || announcement.publish_date), "MMM d, yyyy")}</span>
                      {announcement.expiry_date && (
                        <span>⏰ {t("Expires:", "ينتهي:")} {format(new Date(announcement.expiry_date), "MMM d, yyyy")}</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Regular Announcements */}
        {!isLoading && regularAnnouncements.length > 0 && (
          <div className="space-y-4">
            {pinnedAnnouncements.length > 0 && (
              <h2 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-white">
                {t("All Announcements", "جميع الإعلانات")}
              </h2>
            )}
            {regularAnnouncements.map(announcement => (
              <Card key={announcement.id} className="hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-4 md:p-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white mb-2 break-words">
                          {language === "en" ? announcement.title_en : announcement.title_ar || announcement.title_en}
                        </h3>
                        <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 break-words whitespace-pre-wrap">
                          {language === "en" ? announcement.content_en : announcement.content_ar || announcement.content_en}
                        </p>
                      </div>
                      <Badge className={`${priorityColors[announcement.priority]} flex-shrink-0`}>
                        {announcement.priority}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs md:text-sm text-gray-600 dark:text-gray-400">
                      <span>📂 {announcement.category}</span>
                      <span>📅 {format(new Date(announcement.timestamp || announcement.createdAt || announcement.publish_date), "MMM d, yyyy")}</span>
                      {announcement.expiry_date && (
                        <span>⏰ {t("Expires:", "ينتهي:")} {format(new Date(announcement.expiry_date), "MMM d, yyyy")}</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* No Results */}
        {!isLoading && filteredAnnouncements.length === 0 && (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-12 text-center">
              <Megaphone className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                {t("No announcements found", "لم يتم العثور على إعلانات")}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}