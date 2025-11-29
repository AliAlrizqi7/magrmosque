
import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import { fetchPublicLectures } from "@/services/lecturesService";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Search, User, Calendar, Clock, Video, Headphones, FileText, Download, Star } from "lucide-react";
import { format } from "date-fns";
import LectureReviewSystem from "../components/lectures/LectureReviewSystem";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function MemberLectures() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedLecture, setSelectedLecture] = useState(null);
  const [showReviews, setShowReviews] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || "en");
      } catch (error) {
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

  const { data: lectures = [], isLoading } = useQuery({
    queryKey: ['lectures'],
    queryFn: () => fetchPublicLectures(50),
  });

  const { data: series = [] } = useQuery({
    queryKey: ['lectureSeries'],
    queryFn: async () => {
      // TODO: lecture series via Firebase
      return [];
    },
  });

  const exportToCalendar = (lecture) => {
    const title = language === "en" ? lecture.title_en : (lecture.title_ar || lecture.title_en);
    const description = language === "en" ? lecture.description_en : (lecture.description_ar || lecture.description_en);
    
    const startDate = new Date(lecture.scheduled_date);
    const endDate = new Date(startDate.getTime() + (lecture.duration_minutes || 60) * 60 * 1000);

    const formatICSDate = (date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//MAGR Masjid//Community Portal//EN
BEGIN:VEVENT
UID:${lecture.id}@magr.org
DTSTAMP:${formatICSDate(new Date())}
DTSTART:${formatICSDate(startDate)}
DTEND:${formatICSDate(endDate)}
SUMMARY:${title}
DESCRIPTION:${(description || '').replace(/\n/g, '\\n')}\\n\\nSpeaker: ${lecture.speaker}
LOCATION:${lecture.location || 'MAGR Masjid'}
STATUS:CONFIRMED
BEGIN:VALARM
TRIGGER:-PT1H
DESCRIPTION:Lecture reminder
ACTION:DISPLAY
END:VALARM
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.download = `${title.replace(/[^a-z0-9]/gi, '_')}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const categories = [
    { value: "all", label: t("All Topics", "جميع المواضيع") },
    { value: "tafseer", label: t("Tafseer", "تفسير") },
    { value: "hadith", label: t("Hadith", "حديث") },
    { value: "fiqh", label: t("Fiqh", "فقه") },
    { value: "seerah", label: t("Seerah", "سيرة") },
    { value: "youth", label: t("Youth", "شبابي") },
    { value: "family", label: t("Family", "عائلي") },
  ];

  const filteredLectures = lectures.filter(lecture => {
    const matchesSearch = searchQuery === "" || 
      (language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en)
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      lecture.speaker.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || lecture.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getSeriesInfo = (lectureSeriesId) => {
    return series.find(s => s.id === lectureSeriesId);
  };

  const statusColors = {
    scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    live: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
    completed: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    cancelled: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  };

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t("Lectures & Classes", "المحاضرات والدروس")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {t("Deepen your knowledge through Islamic lectures and educational sessions", "عمق معرفتك من خلال المحاضرات والدروس الإسلامية")}
          </p>
        </div>

        {/* Search and Filters */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
                <Input
                  placeholder={t("Search by title or speaker...", "البحث بالعنوان أو المحاضر...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`${isRTL ? 'pr-10' : 'pl-10'} dark:bg-gray-700 dark:text-white`}
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {categories.map(cat => (
                  <Button
                    key={cat.value}
                    variant={selectedCategory === cat.value ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(cat.value)}
                    className={selectedCategory === cat.value ? "bg-teal-600" : "dark:border-gray-600 dark:text-gray-300"}
                  >
                    {cat.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lectures List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <Card key={i} className="animate-pulse dark:bg-gray-800">
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-3 w-3/4" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2 w-1/2" />
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredLectures.length === 0 ? (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-12 text-center">
              <BookOpen className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                {t("No lectures found", "لم يتم العثور على محاضرات")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {filteredLectures.map(lecture => {
              const seriesInfo = lecture.series_id ? getSeriesInfo(lecture.series_id) : null;
              
              return (
                <Card key={lecture.id} className="overflow-hidden hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                  <CardContent className="p-3 md:p-4 space-y-2 md:space-y-3">
                    <div className="flex flex-col md:flex-row gap-6">
                      {/* Lecture Info */}
                      <div className="flex-1 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-base md:text-lg text-gray-900 dark:text-white line-clamp-2">
                            {language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en}
                          </h3>
                          <Badge className={statusColors[lecture.status]}>
                            {lecture.status}
                          </Badge>
                        </div>

                        {/* NEW: Series Badge */}
                        {seriesInfo && (
                          <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                            📚 {language === "en" ? seriesInfo.title_en : seriesInfo.title_ar || seriesInfo.title_en}
                            {lecture.series_order && ` #${lecture.series_order}`}
                          </Badge>
                        )}

                        {/* NEW: Rating Display */}
                        {lecture.average_rating > 0 && (
                          <div className="flex items-center gap-2">
                            <div className="flex">
                              {[1, 2, 3, 4, 5].map(star => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= lecture.average_rating
                                      ? 'text-amber-500 fill-amber-500'
                                      : 'text-gray-300 dark:text-gray-600'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                              {lecture.average_rating.toFixed(1)} ({lecture.review_count || 0})
                            </span>
                          </div>
                        )}

                        <div className={`flex items-center gap-2 text-gray-600 dark:text-gray-400 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          <User className="w-4 h-4" />
                          <span className="font-medium">{lecture.speaker}</span>
                        </div>

                        {lecture.description_en && (
                          <p className="text-gray-600 dark:text-gray-400">
                            {language === "en" ? lecture.description_en : lecture.description_ar || lecture.description_en}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                          {lecture.scheduled_date && (
                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                              <Calendar className="w-4 h-4" />
                              <span>{format(new Date(lecture.scheduled_date), "MMM d, yyyy 'at' h:mm a")}</span>
                            </div>
                          )}
                          {lecture.duration_minutes && (
                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                              <Clock className="w-4 h-4" />
                              <span>{lecture.duration_minutes} {t("minutes", "دقيقة")}</span>
                            </div>
                          )}
                          <Badge variant="outline" className="dark:border-gray-600">
                            {lecture.category?.replace(/_/g, ' ')}
                          </Badge>
                        </div>

                        {/* Resources Section */}
                        {lecture.resources && lecture.resources.length > 0 && (
                          <div className="border-t dark:border-gray-700 pt-3 mt-3">
                            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                              <FileText className="w-4 h-4" />
                              {t("Available Resources:", "الموارد المتاحة:")}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {lecture.resources.map((resource, idx) => (
                                <Button key={idx} variant="outline" size="sm" asChild className="dark:border-gray-600 dark:text-gray-300">
                                  <a href={resource.url} target="_blank" rel="noopener noreferrer">
                                    <FileText className="w-4 h-4 mr-2" />
                                    {resource.title}
                                  </a>
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Enhanced Action Buttons */}
                        <div className="flex gap-1.5 md:gap-2 pt-2 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => exportToCalendar(lecture)}
                            className="flex-1 min-w-[120px] text-xs md:text-sm dark:border-gray-600 dark:text-gray-300"
                          >
                            <Download className="w-3 h-3 md:w-4 md:h-4 mr-1" />
                            {t("Add to Calendar", "أضف للتقويم")}
                          </Button>
                          {lecture.video_url && (
                            <Button variant="outline" size="sm" asChild className="flex-1 min-w-[120px] text-xs md:text-sm dark:border-gray-600 dark:text-gray-300">
                              <a href={lecture.video_url} target="_blank" rel="noopener noreferrer">
                                <Video className="w-3 h-3 md:w-4 md:h-4 mr-1" />
                                {t("Watch Video", "شاهد الفيديو")}
                              </a>
                            </Button>
                          )}
                          {lecture.audio_url && (
                            <Button variant="outline" size="sm" asChild className="flex-1 min-w-[120px] text-xs md:text-sm dark:border-gray-600 dark:text-gray-300">
                              <a href={lecture.audio_url} target="_blank" rel="noopener noreferrer">
                                <Headphones className="w-3 h-3 md:w-4 md:h-4 mr-1" />
                                {t("Listen Audio", "استمع للصوت")}
                              </a>
                            </Button>
                          )}
                          
                          {lecture.transcript_url && (
                            <Button variant="outline" size="sm" asChild className="flex-1 min-w-[120px] text-xs md:text-sm dark:border-gray-600 dark:text-gray-300">
                              <a href={lecture.transcript_url} target="_blank" rel="noopener noreferrer">
                                <FileText className="w-3 h-3 md:w-4 md:h-4 mr-1" />
                                {t("Transcript", "النص")}
                              </a>
                            </Button>
                          )}
                          
                          {lecture.status === 'completed' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedLecture(lecture);
                                setShowReviews(true);
                              }}
                              className="flex-1 min-w-[120px] text-xs md:text-sm border-amber-600 text-amber-600 dark:border-amber-500 dark:text-amber-400"
                            >
                              <Star className="w-3 h-3 md:w-4 md:h-4 mr-1" />
                              {t("Reviews", "التقييمات")}
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Lecture Thumbnail */}
                      {lecture.flyer_url && (
                        <div className="w-full md:w-48 h-32 md:h-auto bg-gradient-to-br from-teal-100 to-emerald-100 dark:from-teal-900 dark:to-emerald-900 rounded-lg overflow-hidden flex-shrink-0">
                          <img 
                            src={lecture.flyer_url} 
                            alt={language === "en" ? lecture.title_en : lecture.title_ar || lecture.title_en}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Reviews Dialog */}
      <Dialog open={showReviews} onOpenChange={setShowReviews}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto dark:bg-gray-800">
          <DialogHeader>
            <DialogTitle className="dark:text-white">
              {selectedLecture && (language === "en" ? selectedLecture.title_en : selectedLecture.title_ar || selectedLecture.title_en)}
            </DialogTitle>
          </DialogHeader>
          {selectedLecture && user && (
            <LectureReviewSystem
              lectureId={selectedLecture.id}
              user={user}
              language={language}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
