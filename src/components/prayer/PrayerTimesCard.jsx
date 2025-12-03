
import React, { useState, useEffect } from "react";
import { getCurrentUser ,updateCurrentUserProfile } from "@/services/authService"
import { fetchPrayerTimesByDate, createOrUpdatePrayerTimes } from "@/services/prayerTimesService";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Bell, BellOff, WifiOff, Settings, RefreshCcw } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PrayerNotificationSettings from "./PrayerNotificationSettings"; // Assuming this component exists
import { OfflineStorage } from "@/components/offline/OfflineManager";

const ROCKFORD_COORDS = { lat: 42.2711, lng: -89.093995 };

async function fetchAladhanForToday(date) {
  const ts = Math.floor(date.getTime() / 1000);
  const url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${ROCKFORD_COORDS.lat}&longitude=${ROCKFORD_COORDS.lng}&method=2&school=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Aladhan fetch failed ${res.status}`);
  const json = await res.json();
  if (json.code !== 200) throw new Error("Aladhan response error");
  const timings = json.data?.timings || {};
  const clean = (val) => (val ? val.replace(" (CDT)", "").replace(" (CST)", "") : null);
  const base = {
    fajr: clean(timings.Fajr),
    dhuhr: clean(timings.Dhuhr),
    asr: clean(timings.Asr),
    maghrib: clean(timings.Maghrib),
    isha: clean(timings.Isha),
    sunrise: clean(timings.Sunrise),
  };
  // Duplicate to adhan/iqama fields so UI has values
  return {
    ...base,
    fajr_adhan: base.fajr,
    fajr_iqama: base.fajr,
    dhuhr_adhan: base.dhuhr,
    dhuhr_iqama: base.dhuhr,
    asr_adhan: base.asr,
    asr_iqama: base.asr,
    maghrib_adhan: base.maghrib,
    maghrib_iqama: base.maghrib,
    isha_adhan: base.isha,
    isha_iqama: base.isha,
    sunrise_time: base.sunrise,
  };
}

export default function PrayerTimesCard({ language = "en" }) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [user, setUser] = useState(null);
  const [reminders, setReminders] = useState({}); // Changed initial state to empty object
  const [showSettings, setShowSettings] = useState(false); // New state for settings dialog
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [cachedData, setCachedData] = useState(null);

  const t = (en, ar) => language === "en" ? en : ar;

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        
        if (currentUser.prayer_reminders) {
          setReminders(currentUser.prayer_reminders);
        }
      } catch (error) {
        setUser(null);
        setReminders({}); // Ensure reminders are cleared if user fetching fails
      }
    };
    fetchUser();
  }, []);

  const { data: prayerTimes, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['todayPrayerTimes'],
    queryFn: async () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      
      // Try to fetch from API if online
      if (isOnline) {
        try {
          const todayTimes = await fetchPrayerTimesByDate(today);
          setIsOnline(true);
          
          // Cache the data
          if (todayTimes) {
            OfflineStorage.savePrayerTimes(today, todayTimes);
          }
          
          if (todayTimes) return todayTimes;

          // If missing in Firestore, fetch external timings for Rockford and seed
          const external = await fetchAladhanForToday(new Date());
          if (external?.fajr && external?.dhuhr) {
            const saved = await createOrUpdatePrayerTimes(today, external, null);
            OfflineStorage.savePrayerTimes(today, saved);
            return saved;
          }
        } catch (error) {
          console.error("Error fetching prayer times:", error);
          // If Firestore read fails (rules/offline), still try external API to show something
          try {
            const external = await fetchAladhanForToday(new Date());
            if (external?.fajr && external?.dhuhr) {
              const savedData = await createOrUpdatePrayerTimes(today, external, null).catch(() => external);
              OfflineStorage.savePrayerTimes(today, savedData);
              setIsOnline(true);
              return savedData;
            }
          } catch (apiError) {
            console.error("Fallback external fetch failed:", apiError);
          }
        }
      }
      
      // Fall back to cached data
      const cached = OfflineStorage.getPrayerTimes(today);
      if (cached) {
        setCachedData(cached);
        return cached;
      }
      
      return null;
    },
    enabled: true,
    refetchInterval: 5 * 60 * 1000, // keep data feeling “alive”
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 2,
  });

  const toggleQuickReminder = async (prayerKey) => {
    if (!user) return; // Only allow toggling if user is logged in
    
    const adhanKey = `${prayerKey}_adhan`;
    const iqamaKey = `${prayerKey}_iqama`;
    const currentlyEnabled = reminders[adhanKey] || reminders[iqamaKey];
    
    const newReminders = {
      ...reminders,
      [adhanKey]: !currentlyEnabled, // Toggle adhan reminder
      [iqamaKey]: !currentlyEnabled // Toggle iqama reminder
    };
    
    setReminders(newReminders);
    
    try {
      await updateCurrentUserProfile({ prayer_reminders: newReminders });
      
      if (!currentlyEnabled && 'Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    } catch (error) {
      console.error("Error updating reminders:", error);
      // Revert state if API call fails
      setReminders(reminders);
    }
  };

  const hasAnyReminder = (prayerKey) => {
    return reminders[`${prayerKey}_adhan`] || reminders[`${prayerKey}_iqama`];
  };

  const getNextPrayer = () => {
    if (!prayerTimes) return null;

    const now = currentTime;
    const prayers = [
      { name: 'Fajr', time: prayerTimes.fajr_iqama, nameAr: 'الفجر' },
      { name: 'Dhuhr', time: prayerTimes.dhuhr_iqama, nameAr: 'الظهر' },
      { name: 'Asr', time: prayerTimes.asr_iqama, nameAr: 'العصر' },
      { name: 'Maghrib', time: prayerTimes.maghrib_iqama, nameAr: 'المغرب' },
      { name: 'Isha', time: prayerTimes.isha_iqama, nameAr: 'العشاء' }
    ];

    for (const prayer of prayers) {
      if (!prayer.time) continue;
      
      const [hours, minutes] = prayer.time.split(':');
      const prayerDate = new Date();
      prayerDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      if (prayerDate > now) {
        const diffMs = prayerDate - now;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const remainingMins = diffMins % 60;

        return {
          ...prayer,
          timeUntil: diffHours > 0 
            ? `${diffHours}h ${remainingMins}m`
            : `${diffMins}m`,
          isNext: true
        };
      }
    }

    return {
      name: 'Fajr',
      nameAr: 'الفجر',
      time: prayers[0].time,
      timeUntil: t("Tomorrow", "غداً"),
      isNext: true
    };
  };

  const getCurrentPrayer = () => {
    if (!prayerTimes) return null;

    const now = currentTime;
    const prayers = [
      { name: 'Fajr', time: prayerTimes.fajr_iqama, nameAr: 'الفجر' },
      { name: 'Dhuhr', time: prayerTimes.dhuhr_iqama, nameAr: 'الظهر' },
      { name: 'Asr', time: prayerTimes.asr_iqama, nameAr: 'العصر' },
      { name: 'Maghrib', time: prayerTimes.maghrib_iqama, nameAr: 'المغرب' },
      { name: 'Isha', time: prayerTimes.isha_iqama, nameAr: 'العشاء' }
    ];

    let currentPrayer = null;
    for (let i = 0; i < prayers.length; i++) {
      if (!prayers[i].time) continue;
      
      const [hours, minutes] = prayers[i].time.split(':');
      const prayerDate = new Date();
      prayerDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      if (prayerDate <= now) {
        currentPrayer = prayers[i];
      } else {
        break;
      }
    }

    return currentPrayer;
  };

  const nextPrayer = getNextPrayer();
  const currentPrayer = getCurrentPrayer();
  const isFriday = currentTime.getDay() === 5;
  const lastSyncTime = OfflineStorage.getLastSyncTime();

  const prayerRows = [
    { name: 'Fajr', nameAr: 'الفجر', adhan: prayerTimes?.fajr_adhan, iqama: prayerTimes?.fajr_iqama, key: 'fajr' },
    { name: 'Dhuhr', nameAr: 'الظهر', adhan: prayerTimes?.dhuhr_adhan, iqama: prayerTimes?.dhuhr_iqama, key: 'dhuhr' },
    { name: 'Asr', nameAr: 'العصر', adhan: prayerTimes?.asr_adhan, iqama: prayerTimes?.asr_iqama, key: 'asr' },
    { name: 'Maghrib', nameAr: 'المغرب', adhan: prayerTimes?.maghrib_adhan, iqama: prayerTimes?.maghrib_iqama, key: 'maghrib' },
    { name: 'Isha', nameAr: 'العشاء', adhan: prayerTimes?.isha_adhan, iqama: prayerTimes?.isha_iqama, key: 'isha' }
  ];

  return (
    <>
      <Card className="shadow-lg border-emerald-100 dark:border-gray-700 dark:bg-gray-800">
        <CardHeader className="border-b border-emerald-50 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-400">
              <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              {t("Prayer Times", "أوقات الصلاة")}
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {isOnline && prayerTimes && (
                <Badge variant="outline" className="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-500 text-emerald-700 dark:text-emerald-300 text-xs">
                  {t("Live", "متصل")}
                </Badge>
              )}
              {!isOnline && cachedData && (
                <Badge variant="outline" className="bg-amber-50 dark:bg-amber-900/20 border-amber-500 text-amber-700 dark:text-amber-400 text-xs">
                  <WifiOff className="w-3 h-3 mr-1" />
                  {t("Offline", "بدون اتصال")}
                </Badge>
              )}
              {isOnline && prayerTimes && (
                <Badge variant="outline" className="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-500 text-emerald-700 dark:text-emerald-300 text-xs">
                  {t("Live", "متصل")}
                </Badge>
              )}
              {user && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSettings(true)}
                  className="gap-2 dark:border-gray-600 dark:text-gray-200 text-xs sm:text-sm"
                >
                  <Settings className="w-4 h-4" />
                  <span className="hidden sm:inline">{t("Reminder Settings", "إعدادات التذكير")}</span>
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="gap-2 dark:border-gray-600 dark:text-gray-200 text-xs sm:text-sm"
              >
                {isFetching ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                ) : (
                  <RefreshCcw className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">{t("Refresh", "تحديث")}</span>
                <span className="sm:hidden">{t("Sync", "مزامنة")}</span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6">
          {/* Current Status */}
          {nextPrayer && (
            <div className="mb-6 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-1">
                    {currentPrayer 
                      ? t(`Current: ${language === "en" ? currentPrayer.name : currentPrayer.nameAr}`, `الحالي: ${currentPrayer.nameAr}`)
                      : t("Before Fajr", "قبل الفجر")
                    }
                  </p>
                  <p className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {t(`Next: ${nextPrayer.name}`, `التالية: ${nextPrayer.nameAr}`)}
                  </p>
                  <p className="text-xs sm:text-sm text-emerald-600 dark:text-emerald-500 mt-1">
                    {t(`in ${nextPrayer.timeUntil}`, `خلال ${nextPrayer.timeUntil}`)}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                    {format(currentTime, 'h:mm')}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                    {format(currentTime, 'a')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Prayer Times Table */}
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 dark:border-emerald-400 mx-auto mb-2" />
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                {t("Loading prayer times...", "جاري تحميل أوقات الصلاة...")}
              </p>
            </div>
          ) : !prayerTimes ? (
            <div className="text-center py-8">
              <Clock className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-gray-500 dark:text-gray-400 mb-2">
                {t("No prayer times available for today", "لا توجد أوقات صلاة متاحة لهذا اليوم")}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {t("Please check back later or contact the masjid admin", "يرجى المحاولة لاحقاً أو الاتصال بإدارة المسجد")}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-1 sm:gap-2 pb-2 border-b border-gray-200 dark:border-gray-700 text-xs md:text-sm font-semibold text-gray-600 dark:text-gray-400">
                <div className="truncate">{t("Prayer", "الصلاة")}</div>
                <div className="text-center truncate">{t("Adhan", "الأذان")}</div>
                <div className="text-center truncate">{t("Iqama", "الإقامة")}</div>
                <div className="text-center truncate">{t("Notify", "تذكير")}</div>
              </div>
              
              {prayerRows.map((prayer) => {
                const isNext = nextPrayer?.name === prayer.name;
                const isCurrent = currentPrayer?.name === prayer.name;
                const hasReminder = hasAnyReminder(prayer.key);
                
                return (
                  <div 
                    key={prayer.key}
                    className={`grid grid-cols-4 gap-1 sm:gap-2 p-2 md:p-3 rounded-lg transition-colors items-center ${
                      isNext 
                        ? 'bg-emerald-100 dark:bg-emerald-900/30 border-2 border-emerald-400 dark:border-emerald-600' 
                        : isCurrent
                        ? 'bg-teal-50 dark:bg-teal-900/20'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                    }`}
                  >
                    <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1 text-xs sm:text-sm">
                      <span className="truncate">{language === "en" ? prayer.name : prayer.nameAr}</span>
                      {isNext && (
                        <Badge className="bg-emerald-600 text-white text-[10px] sm:text-xs px-1 whitespace-nowrap">
                          {t("Next", "التالية")}
                        </Badge>
                      )}
                    </div>
                    <div className="text-center text-gray-700 dark:text-gray-300 text-xs sm:text-sm truncate flex items-center justify-center">
                      {prayer.adhan || '-'}
                    </div>
                    <div className="text-center font-medium text-gray-900 dark:text-white text-xs sm:text-sm truncate flex items-center justify-center">
                      {prayer.iqama || '-'}
                    </div>
                    <div className="text-center flex items-center justify-center">
                      {user ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleQuickReminder(prayer.key)}
                          className={`h-6 w-6 sm:h-8 sm:w-8 p-0 ${
                            hasReminder
                              ? 'text-emerald-600 dark:text-emerald-400 hover:text-emerald-700'
                              : 'text-gray-400 dark:text-gray-600 hover:text-gray-600'
                          }`}
                        >
                          {hasReminder ? (
                            <Bell className="w-3 h-3 sm:w-4 sm:h-4 fill-current" />
                          ) : (
                            <BellOff className="w-3 h-3 sm:w-4 sm:h-4" />
                          )}
                        </Button>
                      ) : (
                        <span className="text-gray-300 dark:text-gray-600 text-xs">-</span>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Special Times */}
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-xs sm:text-sm">
                  {prayerTimes.sunrise && (
                    <div className="flex items-center justify-between p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                      <span className="text-gray-700 dark:text-gray-300 truncate">{t("Sunrise", "الشروق")}</span>
                      <span className="font-medium text-gray-900 dark:text-white ml-2">{prayerTimes.sunrise}</span>
                    </div>
                  )}
                  {isFriday && prayerTimes.jummah1 && (
                    <div className="flex items-center justify-between p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-700">
                      <span className="text-gray-700 dark:text-gray-300 font-medium truncate">🕌 {t("Jummah 1", "الجمعة ١")}</span>
                      <span className="font-bold text-blue-900 dark:text-blue-300 ml-2">{prayerTimes.jummah1}</span>
                    </div>
                  )}
                  {isFriday && prayerTimes.jummah2 && (
                    <div className="flex items-center justify-between p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-700">
                      <span className="text-gray-700 dark:text-gray-300 font-medium truncate">🕌 {t("Jummah 2", "الجمعة ٢")}</span>
                      <span className="font-bold text-blue-900 dark:text-blue-300 ml-2">{prayerTimes.jummah2}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Info */}
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-xs text-blue-800 dark:text-blue-300 text-center">
              {t(
                "Prayer times for MAGR Masjid, Rockford, IL",
                "أوقات الصلاة لمسجد ماجر، روكفورد، إلينوي"
              )}
              {!isOnline && lastSyncTime && (
                <span className="block mt-1 text-amber-700 dark:text-amber-400">
                  {t(
                    `Last synced: ${format(new Date(lastSyncTime), "MMM d 'at' h:mm a")}`,
                    `آخر مزامنة: ${format(new Date(lastSyncTime), "d MMM 'الساعة' h:mm a")}`
                  )}
                </span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 dark:text-white">
              <Bell className="w-5 h-5" />
              {t("Prayer Reminder Settings", "إعدادات تذكير الصلاة")}
            </DialogTitle>
          </DialogHeader>
          {user && (
            <PrayerNotificationSettings
              user={user}
              language={language}
              onUpdate={(updated) => {
                // Update local user and reminders state based on settings changes
                setUser({ ...user, ...updated });
                setReminders(updated.prayer_reminders || {});
                setShowSettings(false); // Close dialog after update
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
