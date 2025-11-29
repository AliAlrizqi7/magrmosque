
import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchForumTopics } from "@/services/forumService";

import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Search, Eye, Pin, Lock, User, Clock, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function MemberForum() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [forumMembership, setForumMembership] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: membership } = useQuery({
    queryKey: ['forumMembership', user?.id],
    queryFn: async () => {
      if (!user) return null;
      // TODO: fetch forum membership/role from Firestore once schema is defined
      return null;
    },
    enabled: !!user,
    onSuccess: (data) => {
      setForumMembership(data);
    }
  });

  const { data: topics = [], isLoading } = useQuery({
    queryKey: ['forumTopics'],
    queryFn: () => fetchForumTopics({}, 100),
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  // Check if user has forum access - only staff can post/create
  const canCreateTopics = () => {
    if (!user) return false;
    return user.role === 'admin' || user.role === 'imam' || user.role === 'staff';
  };

  const canParticipate = () => {
    if (!user) return false;
    // Staff can always participate
    if (user.role === 'admin' || user.role === 'imam' || user.role === 'staff') return true;
    // Members need verified account AND approved membership
    return user.verified && forumMembership?.status === 'approved';
  };

  let filteredTopics = topics.filter(topic => {
    const matchesSearch = searchQuery === "" ||
      topic.title_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      topic.title_ar?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      topic.content_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      topic.content_ar?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === "all" || topic.category === filterCategory;
    return matchesSearch && matchesCategory && topic.status === "active";
  });

  // Sort topics
  if (sortBy === "popular") {
    filteredTopics = filteredTopics.sort((a, b) => (b.views || 0) - (a.views || 0));
  } else if (sortBy === "replies") {
    filteredTopics = filteredTopics.sort((a, b) => (b.reply_count || 0) - (a.reply_count || 0));
  } else {
    filteredTopics = filteredTopics.sort((a, b) => new Date(b.createdAt || b.created_date) - new Date(a.createdAt || a.created_date));
  }

  const pinnedTopics = filteredTopics.filter(t => t.pinned);
  const regularTopics = filteredTopics.filter(t => !t.pinned);

  const categories = [
    { value: "all", label: t("All Categories", "جميع الفئات") },
    { value: "general", label: t("General", "عام") },
    { value: "islamic_questions", label: t("Islamic Questions", "أسئلة إسلامية") },
    { value: "community", label: t("Community", "مجتمعي") },
    { value: "events", label: t("Events", "فعاليات") },
    { value: "education", label: t("Education", "تعليمي") },
    { value: "youth", label: t("Youth", "شبابي") },
    { value: "family", label: t("Family", "عائلي") },
    { value: "other", label: t("Other", "أخرى") },
  ];

  const categoryColors = {
    general: "bg-gray-100 text-gray-700",
    islamic_questions: "bg-emerald-100 text-emerald-700",
    community: "bg-blue-100 text-blue-700",
    events: "bg-purple-100 text-purple-700",
    education: "bg-yellow-100 text-yellow-700",
    youth: "bg-pink-100 text-pink-700",
    family: "bg-teal-100 text-teal-700",
    other: "bg-orange-100 text-orange-700",
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
      </div>
    );
  }

  // If user is not staff and doesn't have verified account
  if (!canCreateTopics() && !user.verified) {
    return (
      <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
        <div className="max-w-3xl mx-auto">
          <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-800">
            <CardContent className="p-12 text-center">
              <AlertCircle className="w-16 h-16 mx-auto text-yellow-600 dark:text-yellow-400 mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                {t("Account Verification Required", "مطلوب التحقق من الحساب")}
              </h2>
              <p className="text-gray-700 dark:text-gray-300 mb-6">
                {t(
                  "Your account needs to be verified by an administrator before you can access the community forum. Please contact the mosque administration.",
                  "يجب التحقق من حسابك من قبل المسؤول قبل أن تتمكن من الوصول إلى منتدى المجتمع. يرجى الاتصال بإدارة المسجد."
                )}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t("Community Forum", "منتدى المجتمع")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Join discussions and connect with the community", "انضم للمناقشات وتواصل مع المجتمع")}
            </p>
            {!canCreateTopics() && (
              <div className="mt-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  <AlertCircle className="w-4 h-4 inline mr-1" />
                  {t(
                    "Only administrators and imams can create new topics. Members can participate in discussions with approval.",
                    "يمكن للمسؤولين والأئمة فقط إنشاء مواضيع جديدة. يمكن للأعضاء المشاركة في المناقشات بعد الموافقة."
                  )}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Search, Filters and Sort */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
                <Input
                  placeholder={t("Search topics...", "البحث عن المواضيع...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`${isRTL ? 'pr-10' : 'pl-10'} dark:bg-gray-700 dark:text-white dark:border-gray-600`}
                />
              </div>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-full md:w-48 dark:bg-gray-700 dark:text-white dark:border-gray-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full md:w-40 dark:bg-gray-700 dark:text-white dark:border-gray-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">{t("Recent", "الأحدث")}</SelectItem>
                  <SelectItem value="popular">{t("Popular", "الأشهر")}</SelectItem>
                  <SelectItem value="replies">{t("Most Replies", "الأكثر ردوداً")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Topics List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 rounded mb-3 w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <>
            {/* Pinned Topics */}
            {pinnedTopics.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <Pin className="w-5 h-5 text-emerald-600" />
                  {t("Pinned Topics", "مواضيع مثبتة")}
                </h2>
                {pinnedTopics.map(topic => (
                  <Link key={topic.id} to={createPageUrl(`ForumTopic?id=${topic.id}`)}>
                    <Card className="hover:shadow-lg transition-shadow border-l-4 border-emerald-500 dark:bg-gray-800 dark:border-gray-700">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-start gap-3 mb-2">
                              <Pin className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-1 flex-shrink-0" />
                              <div className="flex-1">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                                  {language === "en" ? topic.title_en : topic.title_ar || topic.title_en}
                                </h3>
                                <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                                  <div className="flex items-center gap-1">
                                    <User className="w-4 h-4" />
                                    <span>{topic.author_name}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    <span>{format(new Date(topic.createdAt || topic.created_date), "MMM d, yyyy")}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <MessageSquare className="w-4 h-4" />
                                    <span>{topic.reply_count || 0}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Eye className="w-4 h-4" />
                                    <span>{topic.views || 0}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Badge className={categoryColors[topic.category]}>
                              {categories.find(c => c.value === topic.category)?.label}
                            </Badge>
                            {topic.locked && (
                              <Badge className="bg-red-100 text-red-700">
                                <Lock className="w-3 h-3 mr-1" />
                                {t("Locked", "مقفل")}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}

            {/* Regular Topics */}
            <div className="space-y-3">
              {regularTopics.length === 0 ? (
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardContent className="p-12 text-center">
                    <MessageSquare className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                    <p className="text-gray-500 dark:text-gray-400 mb-4">
                      {t("No topics found", "لم يتم العثور على مواضيع")}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                regularTopics.map(topic => (
                  <Link key={topic.id} to={createPageUrl(`ForumTopic?id=${topic.id}`)}>
                    <Card className="hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                              {language === "en" ? topic.title_en : topic.title_ar || topic.title_en}
                            </h3>
                            <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                              <div className="flex items-center gap-1">
                                <User className="w-4 h-4" />
                                <span>{topic.author_name}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                <span>{format(new Date(topic.createdAt || topic.created_date), "MMM d, yyyy")}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <MessageSquare className="w-4 h-4" />
                                <span>{topic.reply_count || 0} {t("replies", "ردود")}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Eye className="w-4 h-4" />
                                <span>{topic.views || 0}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Badge className={categoryColors[topic.category]}>
                              {categories.find(c => c.value === topic.category)?.label}
                            </Badge>
                            {topic.locked && (
                              <Badge className="bg-red-100 text-red-700">
                                <Lock className="w-3 h-3 mr-1" />
                                {t("Locked", "مقفل")}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
