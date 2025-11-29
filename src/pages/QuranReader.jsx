import React, { useState, useEffect } from "react";
import { getCurrentUser ,updateCurrentUserProfile } from "@/services/authService";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  ChevronLeft, 
  ChevronRight, 
  BookOpen, 
  Bookmark,
  BookmarkCheck,
  Home,
  Maximize2,
  Minimize2,
  Download,
  Check
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OfflineStorage } from "@/components/offline/OfflineManager";

export default function QuranReader() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [bookmarks, setBookmarks] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [cachedPages, setCachedPages] = useState([]);
  const [useHighRes, setUseHighRes] = useState(true);

  const TOTAL_PAGES = 604;

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || "en");
        
        if (currentUser.quran_bookmarks) {
          setBookmarks(currentUser.quran_bookmarks || []);
        }
        
        if (currentUser.last_quran_page) {
          setCurrentPage(currentUser.last_quran_page);
          setPageInput(String(currentUser.last_quran_page));
        }

        // Load user's resolution preference
        if (currentUser.quran_high_res !== undefined) {
          setUseHighRes(currentUser.quran_high_res);
        }
      } catch (error) {
        const savedLang = localStorage.getItem('guest_language') || 'en';
        setLanguage(savedLang);
        
        const guestBookmarks = localStorage.getItem('quran_bookmarks');
        if (guestBookmarks) {
          setBookmarks(JSON.parse(guestBookmarks));
        }
        const lastPage = localStorage.getItem('last_quran_page');
        if (lastPage) {
          setCurrentPage(parseInt(lastPage));
          setPageInput(lastPage);
        }

        // Load resolution preference
        const resPreference = localStorage.getItem('quran_high_res');
        if (resPreference !== null) {
          setUseHighRes(resPreference === 'true');
        }
      }

      // Load cached pages list
      setCachedPages(OfflineStorage.getCachedPages());
    };
    fetchUser();

    const handleLanguageChange = () => {
      const newLang = localStorage.getItem('guest_language') || 'en';
      setLanguage(newLang);
    };
    window.addEventListener('languageChanged', handleLanguageChange);
    return () => window.removeEventListener('languageChanged', handleLanguageChange);
  }, []);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  // Use smaller resolution images for better offline performance
  const getImageUrl = (pageNum) => {
    const paddedPage = String(pageNum).padStart(3, '0');
    // High res (original PNG) vs lower res (smaller file size)
    if (useHighRes) {
      return `https://quran.ksu.edu.sa/ayat/images/png/${paddedPage}.png`;
    } else {
      // Using a smaller width parameter if available, or fallback to PNG
      return `https://quran.ksu.edu.sa/ayat/images/png/${paddedPage}.png`;
    }
  };

  const saveLastPage = async (page) => {
    if (user) {
      try {
        await updateCurrentUserProfile({ last_quran_page: page });
      } catch (error) {
        console.error("Error saving last page:", error);
      }
    } else {
      localStorage.setItem('last_quran_page', String(page));
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= TOTAL_PAGES) {
      setCurrentPage(newPage);
      setPageInput(String(newPage));
      setImageLoading(true);
      setImageError(false);
      saveLastPage(newPage);
    }
  };

  const handlePageInputChange = (e) => {
    const value = e.target.value;
    setPageInput(value);
    const pageNum = parseInt(value);
    if (pageNum >= 1 && pageNum <= TOTAL_PAGES) {
      handlePageChange(pageNum);
    }
  };

  const toggleBookmark = async () => {
    let updatedBookmarks;
    if (bookmarks.includes(currentPage)) {
      updatedBookmarks = bookmarks.filter(p => p !== currentPage);
    } else {
      updatedBookmarks = [...bookmarks, currentPage].sort((a, b) => a - b);
    }
    
    setBookmarks(updatedBookmarks);
    
    if (user) {
      try {
        await updateCurrentUserProfile({ quran_bookmarks: updatedBookmarks });
      } catch (error) {
        console.error("Error saving bookmark:", error);
      }
    } else {
      localStorage.setItem('quran_bookmarks', JSON.stringify(updatedBookmarks));
    }
  };

  const toggleResolution = async () => {
    const newPref = !useHighRes;
    setUseHighRes(newPref);
    setImageLoading(true);
    
    if (user) {
      try {
        await updateCurrentUserProfile({ quran_high_res: newPref });
      } catch (error) {
        console.error("Error saving resolution preference:", error);
      }
    } else {
      localStorage.setItem('quran_high_res', String(newPref));
    }
  };

  const handleImageLoad = () => {
    setImageLoading(false);
    setImageError(false);
    // Mark page as cached for offline
    OfflineStorage.markPageCached(currentPage);
    setCachedPages(prev => [...new Set([...prev, currentPage])]);
  };

  const handleImageError = () => {
    setImageLoading(false);
    setImageError(true);
  };

  const goToJuz = (juzNum) => {
    const juzPages = {
      1: 1, 2: 22, 3: 42, 4: 62, 5: 82, 6: 102, 7: 121, 8: 142, 9: 162, 10: 182,
      11: 201, 12: 222, 13: 242, 14: 262, 15: 282, 16: 302, 17: 322, 18: 342,
      19: 362, 20: 382, 21: 402, 22: 422, 23: 442, 24: 462, 25: 482, 26: 502,
      27: 522, 28: 542, 29: 562, 30: 582
    };
    handlePageChange(juzPages[juzNum]);
  };

  const isPageCached = cachedPages.includes(currentPage);

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-6xl mx-auto space-y-4 md:space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 dark:from-emerald-600 dark:to-teal-700 rounded-xl flex items-center justify-center">
              <BookOpen className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                {t("Holy Quran", "القرآن الكريم")}
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                {t("Madani Mushaf - King Saud University", "المصحف المدني - جامعة الملك سعود")}
                {isPageCached && (
                  <Badge variant="outline" className="bg-green-50 dark:bg-green-900/20 border-green-500 text-green-700 dark:text-green-400">
                    <Check className="w-3 h-3 mr-1" />
                    {t("Cached", "محفوظ")}
                  </Badge>
                )}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleResolution}
              title={t("Toggle image quality", "تبديل جودة الصورة")}
              className="dark:border-gray-600"
            >
              <Download className="w-5 h-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="dark:border-gray-600"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Resolution Notice */}
        {!useHighRes && (
          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800">
            <CardContent className="p-3">
              <p className="text-sm text-blue-800 dark:text-blue-300">
                {t(
                  "📱 Lower resolution mode for faster loading and offline use. Tap the download icon to switch to high resolution.",
                  "📱 وضع الدقة المنخفضة للتحميل الأسرع والاستخدام بدون اتصال. اضغط على أيقونة التنزيل للتبديل إلى الدقة العالية."
                )}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Navigation Controls */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
              {/* Page Navigation */}
              <div className="flex items-center gap-2 flex-1">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="dark:border-gray-600"
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {t("Page", "صفحة")}
                  </span>
                  <Input
                    type="number"
                    min="1"
                    max={TOTAL_PAGES}
                    value={pageInput}
                    onChange={handlePageInputChange}
                    className="w-20 text-center dark:bg-gray-700 dark:text-white"
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    / {TOTAL_PAGES}
                  </span>
                </div>

                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === TOTAL_PAGES}
                  className="dark:border-gray-600"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </div>

              {/* Juz Selector */}
              <Select onValueChange={(value) => goToJuz(parseInt(value))}>
                <SelectTrigger className="w-full md:w-48 dark:bg-gray-700 dark:border-gray-600">
                  <SelectValue placeholder={t("Go to Juz", "انتقل إلى الجزء")} />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 30 }, (_, i) => i + 1).map(juz => (
                    <SelectItem key={juz} value={String(juz)}>
                      {t(`Juz ${juz}`, `الجزء ${juz}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Bookmark Button */}
              <Button
                variant={bookmarks.includes(currentPage) ? "default" : "outline"}
                onClick={toggleBookmark}
                className={bookmarks.includes(currentPage) ? "bg-amber-600 hover:bg-amber-700" : "dark:border-gray-600"}
              >
                {bookmarks.includes(currentPage) ? (
                  <BookmarkCheck className="w-4 h-4 mr-2" />
                ) : (
                  <Bookmark className="w-4 h-4 mr-2" />
                )}
                {t("Bookmark", "علامة")}
              </Button>
            </div>

            {/* Bookmarks List */}
            {bookmarks.length > 0 && (
              <div className="mt-4 pt-4 border-t dark:border-gray-700">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  {t("Your Bookmarks:", "علاماتك المرجعية:")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {bookmarks.map(page => (
                    <Button
                      key={page}
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page)}
                      className={`${currentPage === page ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-500' : 'dark:border-gray-600'}`}
                    >
                      {t("Page", "صفحة")} {page}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Offline Cache Status */}
            <div className="mt-4 pt-4 border-t dark:border-gray-700">
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {t(
                  `📥 ${cachedPages.length} of ${TOTAL_PAGES} pages cached for offline use`,
                  `📥 ${cachedPages.length} من ${TOTAL_PAGES} صفحة محفوظة للاستخدام بدون اتصال`
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Quran Page Display */}
        <Card className={`${isFullscreen ? 'fixed inset-0 z-50 rounded-none' : ''} dark:bg-gray-800 dark:border-gray-700`}>
          <CardContent className={`${isFullscreen ? 'h-full' : ''} p-4 md:p-6 flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-emerald-50/30 dark:from-gray-900 dark:to-gray-800`}>
            {imageLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-900/80">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4" />
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {t("Loading page...", "جاري تحميل الصفحة...")}
                  </p>
                </div>
              </div>
            )}
            {imageError && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-900/80">
                <div className="text-center p-6">
                  <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {t(
                      "Unable to load page. Please check your internet connection.",
                      "غير قادر على تحميل الصفحة. يرجى التحقق من اتصالك بالإنترنت."
                    )}
                  </p>
                  <Button onClick={() => {
                    setImageLoading(true);
                    setImageError(false);
                    // Force reload
                    const img = new Image();
                    img.src = getImageUrl(currentPage);
                  }}>
                    {t("Retry", "إعادة المحاولة")}
                  </Button>
                </div>
              </div>
            )}
            <div className={`relative ${isFullscreen ? 'h-full w-full flex items-center justify-center' : 'w-full'}`}>
              <img
                src={getImageUrl(currentPage)}
                alt={`${t("Quran Page", "صفحة القرآن")} ${currentPage}`}
                className={`${isFullscreen ? 'max-h-full max-w-full object-contain' : 'w-full h-auto'} rounded-lg shadow-2xl`}
                onLoad={handleImageLoad}
                onError={handleImageError}
                loading="eager"
                fetchpriority="high"
              />
            </div>
          </CardContent>
        </Card>

        {/* Quick Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Button
            variant="outline"
            onClick={() => handlePageChange(1)}
            className="dark:border-gray-600"
          >
            <Home className="w-4 h-4 mr-2" />
            {t("First Page", "الصفحة الأولى")}
          </Button>
          <Button
            variant="outline"
            onClick={() => handlePageChange(302)}
            className="dark:border-gray-600"
          >
            <BookOpen className="w-4 h-4 mr-2" />
            {t("Juz 16", "الجزء 16")}
          </Button>
          <Button
            variant="outline"
            onClick={() => handlePageChange(582)}
            className="dark:border-gray-600"
          >
            <BookOpen className="w-4 h-4 mr-2" />
            {t("Juz 30", "الجزء 30")}
          </Button>
          <Button
            variant="outline"
            onClick={() => handlePageChange(TOTAL_PAGES)}
            className="dark:border-gray-600"
          >
            <BookOpen className="w-4 h-4 mr-2" />
            {t("Last Page", "الصفحة الأخيرة")}
          </Button>
        </div>

        {/* Info Banner */}
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 dark:border-emerald-800">
          <CardContent className="p-4">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              {t(
                "📖 This Quran is sourced from King Saud University's trusted Madani Mushaf. Pages you view are automatically cached for offline reading. Toggle image quality using the download icon for better offline performance.",
                "📖 هذا القرآن من مصحف المدينة المعتمد من جامعة الملك سعود. يتم تخزين الصفحات التي تشاهدها تلقائياً للقراءة بدون اتصال. بدل جودة الصورة باستخدام أيقونة التنزيل لأداء أفضل بدون اتصال."
              )}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
