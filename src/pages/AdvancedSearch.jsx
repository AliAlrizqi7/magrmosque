import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchPublicEvents } from "@/services/eventsService";
import { fetchVolunteerOpportunities } from "@/services/volunteeringService";
import { fetchPublicLectures } from "@/services/lecturesService";
import { fetchForumTopics } from "@/services/forumService";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Calendar, 
  BookOpen, 
  MessageSquare, 
  Heart,
  Filter,
  X
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdvancedSearch() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState({
    events: [],
    lectures: [],
    forumTopics: [],
    volunteers: []
  });

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const performSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    const query = searchQuery.toLowerCase();
    const now = new Date();

    try {
      let searchResults = {
        events: [],
        lectures: [],
        forumTopics: [],
        volunteers: []
      };

      // Search Events
      if (searchType === "all" || searchType === "events") {
        const events = await fetchPublicEvents(100);
        searchResults.events = events.filter(e => 
          e.title_en?.toLowerCase().includes(query) ||
          e.title_ar?.toLowerCase().includes(query) ||
          e.description_en?.toLowerCase().includes(query) ||
          e.description_ar?.toLowerCase().includes(query) ||
          e.location?.toLowerCase().includes(query)
        );

        // Apply date filter
        if (dateFilter === "upcoming") {
          searchResults.events = searchResults.events.filter(e => new Date(e.start_date) > now);
        } else if (dateFilter === "past") {
          searchResults.events = searchResults.events.filter(e => new Date(e.start_date) < now);
        }
      }

      // Search Lectures
      if (searchType === "all" || searchType === "lectures") {
        const lectures = await fetchPublicLectures(100);
        searchResults.lectures = lectures.filter(l =>
          l.title_en?.toLowerCase().includes(query) ||
          l.title_ar?.toLowerCase().includes(query) ||
          l.speaker?.toLowerCase().includes(query) ||
          l.description_en?.toLowerCase().includes(query)
        );
      }

      // Search Forum Topics
      if (searchType === "all" || searchType === "forum") {
        const topics = await fetchForumTopics({ status: 'active' }, 100);
        searchResults.forumTopics = topics.filter(t =>
          t.title_en?.toLowerCase().includes(query) ||
          t.title_ar?.toLowerCase().includes(query) ||
          t.content_en?.toLowerCase().includes(query) ||
          t.content_ar?.toLowerCase().includes(query)
        );
      }

      // Search Volunteer Opportunities
      if (searchType === "all" || searchType === "volunteering") {
        const opportunities = await fetchVolunteerOpportunities({ status: 'open' }, 50);
        searchResults.volunteers = opportunities.filter(v =>
          v.title_en?.toLowerCase().includes(query) ||
          v.title_ar?.toLowerCase().includes(query) ||
          v.description_en?.toLowerCase().includes(query)
        );
      }

      setResults(searchResults);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    performSearch();
  };

  const clearSearch = () => {
    setSearchQuery("");
    setResults({ events: [], lectures: [], forumTopics: [], volunteers: [] });
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const totalResults = results.events.length + results.lectures.length + 
                       results.forumTopics.length + results.volunteers.length;

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            {t("Advanced Search", "بحث متقدم")}
          </h1>
          <p className="text-lg text-gray-600">
            {t("Search across all events, lectures, forums, and opportunities", "ابحث عبر جميع الفعاليات والمحاضرات والمنتديات والفرص")}
          </p>
        </div>

        {/* Search Form */}
        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="relative">
                <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
                <Input
                  placeholder={t("What are you looking for?", "عن ماذا تبحث؟")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`${isRTL ? 'pr-12' : 'pl-12'} text-lg h-14`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className={`absolute ${isRTL ? 'left-4' : 'right-4'} top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600`}
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Search In", "ابحث في")}
                  </label>
                  <Select value={searchType} onValueChange={setSearchType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("All Content", "كل المحتوى")}</SelectItem>
                      <SelectItem value="events">{t("Events Only", "الفعاليات فقط")}</SelectItem>
                      <SelectItem value="lectures">{t("Lectures Only", "المحاضرات فقط")}</SelectItem>
                      <SelectItem value="forum">{t("Forum Only", "المنتدى فقط")}</SelectItem>
                      <SelectItem value="volunteering">{t("Volunteering Only", "التطوع فقط")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Date Range", "النطاق الزمني")}
                  </label>
                  <Select value={dateFilter} onValueChange={setDateFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("All Time", "كل الأوقات")}</SelectItem>
                      <SelectItem value="upcoming">{t("Upcoming Only", "القادم فقط")}</SelectItem>
                      <SelectItem value="past">{t("Past Only", "الماضي فقط")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={isSearching}>
                <Search className="w-5 h-5 mr-2" />
                {isSearching ? t("Searching...", "جاري البحث...") : t("Search", "بحث")}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Results */}
        {totalResults > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {t("Search Results", "نتائج البحث")} ({totalResults})
              </h2>
              <Button variant="outline" size="sm" onClick={clearSearch}>
                <X className="w-4 h-4 mr-1" />
                {t("Clear", "مسح")}
              </Button>
            </div>

            {/* Events Results */}
            {results.events.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-600" />
                  {t("Events", "الفعاليات")} ({results.events.length})
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {results.events.map(event => (
                    <Link key={event.id} to={createPageUrl("MemberEvents")}>
                      <Card className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-4">
                          <h4 className="font-bold text-gray-900 mb-1">
                            {language === "en" ? event.title_en : event.title_ar || event.title_en}
                          </h4>
                          <p className="text-sm text-gray-600 mb-2">
                            {format(new Date(event.start_date), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                          <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                            {event.category}
                          </Badge>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Lectures Results */}
            {results.lectures.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  {t("Lectures", "المحاضرات")} ({results.lectures.length})
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {results.lectures.map(lecture => (
                    <Link key={lecture.id} to={createPageUrl("MemberLectures")}>
                      <Card className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-4">
                          <h4 className="font-bold text-gray-900 mb-1">
                            {language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en}
                          </h4>
                          <p className="text-sm text-gray-600 mb-2">
                            {lecture.speaker} • {format(new Date(lecture.scheduled_date), "MMM d, yyyy")}
                          </p>
                          <Badge className="bg-blue-100 text-blue-700 text-xs">
                            {lecture.category}
                          </Badge>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Forum Results */}
            {results.forumTopics.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-purple-600" />
                  {t("Forum Topics", "مواضيع المنتدى")} ({results.forumTopics.length})
                </h3>
                <div className="space-y-3">
                  {results.forumTopics.map(topic => (
                    <Link key={topic.id} to={createPageUrl(`ForumTopic?id=${topic.id}`)}>
                      <Card className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-4">
                          <h4 className="font-bold text-gray-900 mb-1">
                            {language === "en" ? topic.title_en : topic.title_ar || topic.title_en}
                          </h4>
                          <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                            {language === "en" ? topic.content_en : topic.content_ar || topic.content_en}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span>{topic.author_name}</span>
                            <span>•</span>
                            <span>{topic.reply_count || 0} {t("replies", "ردود")}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Volunteer Opportunities Results */}
            {results.volunteers.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-600" />
                  {t("Volunteer Opportunities", "فرص التطوع")} ({results.volunteers.length})
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {results.volunteers.map(opp => (
                    <Link key={opp.id} to={createPageUrl("MemberVolunteering")}>
                      <Card className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-4">
                          <h4 className="font-bold text-gray-900 mb-1">
                            {language === "en" ? opp.title_en : opp.title_ar || opp.title_en}
                          </h4>
                          <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                            {language === "en" ? opp.description_en : opp.description_ar || opp.description_en}
                          </p>
                          <Badge className="bg-rose-100 text-rose-700 text-xs">
                            {opp.slots_available - opp.slots_filled} {t("slots left", "أماكن متبقية")}
                          </Badge>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* No Results */}
        {totalResults === 0 && searchQuery && !isSearching && (
          <Card>
            <CardContent className="p-12 text-center">
              <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {t("No Results Found", "لم يتم العثور على نتائج")}
              </h3>
              <p className="text-gray-600">
                {t(
                  "Try different keywords or adjust your filters",
                  "جرب كلمات مفتاحية مختلفة أو عدّل الفلاتر"
                )}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
