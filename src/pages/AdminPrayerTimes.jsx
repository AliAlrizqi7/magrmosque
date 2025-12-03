import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchPrayerTimesByDate,
  createOrUpdatePrayerTimes,
} from "@/services/prayerTimesService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Clock, Save, Calendar, Copy, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { format, addDays, subDays } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function AdminPrayerTimes() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    date: selectedDate,
    fajr_adhan: "",
    fajr_iqama: "",
    dhuhr_adhan: "",
    dhuhr_iqama: "",
    asr_adhan: "",
    asr_iqama: "",
    maghrib_adhan: "",
    maghrib_iqama: "",
    isha_adhan: "",
    isha_iqama: "",
    sunrise: "",
    jummah1: "",
    jummah2: ""
  });

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: prayerTimes, refetch } = useQuery({
    queryKey: ['prayerTimesAdmin', selectedDate],
    queryFn: async () => {
      return await fetchPrayerTimesByDate(selectedDate);
    },
  });

  useEffect(() => {
    if (prayerTimes) {
      setFormData({
        date: prayerTimes.date || selectedDate,
        fajr_adhan: prayerTimes.fajr_adhan || "",
        fajr_iqama: prayerTimes.fajr_iqama || "",
        dhuhr_adhan: prayerTimes.dhuhr_adhan || "",
        dhuhr_iqama: prayerTimes.dhuhr_iqama || "",
        asr_adhan: prayerTimes.asr_adhan || "",
        asr_iqama: prayerTimes.asr_iqama || "",
        maghrib_adhan: prayerTimes.maghrib_adhan || "",
        maghrib_iqama: prayerTimes.maghrib_iqama || "",
        isha_adhan: prayerTimes.isha_adhan || "",
        isha_iqama: prayerTimes.isha_iqama || "",
        sunrise: prayerTimes.sunrise || "",
        jummah1: prayerTimes.jummah1 || "",
        jummah2: prayerTimes.jummah2 || ""
      });
    } else {
      setFormData({
        date: selectedDate,
        fajr_adhan: "",
        fajr_iqama: "",
        dhuhr_adhan: "",
        dhuhr_iqama: "",
        asr_adhan: "",
        asr_iqama: "",
        maghrib_adhan: "",
        maghrib_iqama: "",
        isha_adhan: "",
        isha_iqama: "",
        sunrise: "",
        jummah1: "",
        jummah2: ""
      });
    }
  }, [prayerTimes, selectedDate]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        ...data,
        fajr: data.fajr_iqama || data.fajr_adhan || data.fajr,
        dhuhr: data.dhuhr_iqama || data.dhuhr_adhan || data.dhuhr,
        asr: data.asr_iqama || data.asr_adhan || data.asr,
        maghrib: data.maghrib_iqama || data.maghrib_adhan || data.maghrib,
        isha: data.isha_iqama || data.isha_adhan || data.isha,
        sunrise: data.sunrise || data.sunrise_time || "",
        jumaaKhutba: data.jummah1 || null,
        jumaaPrayer: data.jummah2 || null,
      };
      return await createOrUpdatePrayerTimes(selectedDate, payload, user?.id || null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prayerTimesAdmin'] });
      queryClient.invalidateQueries({ queryKey: ['todayPrayerTimes'] });
      toast({ title: t("Prayer times saved successfully!", "تم حفظ أوقات الصلاة بنجاح!"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Save prayer times error", error);
      toast({ title: t("Could not save prayer times", "تعذر حفظ أوقات الصلاة"), variant: "destructive", duration: 3500 });
    }
  });

  const copyYesterdayMutation = useMutation({
    mutationFn: async () => {
      const yesterday = format(subDays(new Date(selectedDate), 1), 'yyyy-MM-dd');
      const yesterdayTimes = await fetchPrayerTimesByDate(yesterday);
      if (!yesterdayTimes) {
        throw new Error(t("No prayer times found for yesterday", "لم يتم العثور على أوقات صلاة للأمس"));
      }
      
      const { id, createdAt, updatedAt, createdBy, date, ...timesToCopy } = yesterdayTimes;
      return await createOrUpdatePrayerTimes(selectedDate, timesToCopy, user?.id || null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prayerTimesAdmin'] });
      refetch();
      toast({ title: t("Copied from yesterday!", "تم النسخ من الأمس!"), duration: 2500 });
    },
    onError: (error) => {
      toast({ title: error.message || t("Could not copy times", "تعذر النسخ"), variant: "destructive", duration: 3500 });
    }
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleDateChange = (newDate) => {
    setSelectedDate(newDate);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  const goToPreviousDay = () => {
    const prevDay = format(subDays(new Date(selectedDate), 1), 'yyyy-MM-dd');
    setSelectedDate(prevDay);
  };

  const goToNextDay = () => {
    const nextDay = format(addDays(new Date(selectedDate), 1), 'yyyy-MM-dd');
    setSelectedDate(nextDay);
  };

  const goToToday = () => {
    setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const isFriday = new Date(selectedDate).getDay() === 5;

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t("Manage Prayer Times", "إدارة أوقات الصلاة")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {t("Update daily prayer times for the mosque", "تحديث أوقات الصلاة اليومية للمسجد")}
          </p>
        </div>

        {/* Date Selector */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={goToPreviousDay}
                  className="dark:border-gray-600 dark:text-gray-300"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-48 dark:bg-gray-700 dark:text-white"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={goToNextDay}
                  className="dark:border-gray-600 dark:text-gray-300"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={goToToday}
                className="dark:border-gray-600 dark:text-gray-300"
              >
                <Calendar className="w-4 h-4 mr-2" />
                {t("Today", "اليوم")}
              </Button>

              <div className="flex items-center gap-2 sm:ml-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyYesterdayMutation.mutate()}
                  disabled={copyYesterdayMutation.isPending}
                  className="dark:border-gray-600 dark:text-gray-300"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  {t("Copy from Yesterday", "نسخ من الأمس")}
                </Button>
                
                {prayerTimes ? (
                  <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                    {t("Editing", "تعديل")}
                  </span>
                ) : (
                  <span className="text-sm text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1">
                    <Plus className="w-4 h-4" />
                    {t("New", "جديد")}
                  </span>
                )}
              </div>
            </div>
            
            {isFriday && (
              <div className="mt-3 p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-sm rounded">
                🕌 {t("It's Friday - Don't forget to set Jummah times", "إنه يوم الجمعة - لا تنس تحديد أوقات الجمعة")}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Prayer Times Form */}
        <form onSubmit={handleSubmit}>
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 dark:text-white">
                <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                {t("Prayer Times", "أوقات الصلاة")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Fajr */}
              <div className="grid md:grid-cols-3 gap-4 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-100 dark:border-indigo-800">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{t("Fajr", "الفجر")}</h3>
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Adhan", "الأذان")}</label>
                  <Input
                    type="time"
                    value={formData.fajr_adhan}
                    onChange={(e) => setFormData({...formData, fajr_adhan: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Iqama", "الإقامة")}</label>
                  <Input
                    type="time"
                    value={formData.fajr_iqama}
                    onChange={(e) => setFormData({...formData, fajr_iqama: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Sunrise */}
              <div className="grid md:grid-cols-3 gap-4 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-800">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{t("Sunrise", "الشروق")}</h3>
                </div>
                <div className="md:col-span-2">
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Time", "الوقت")}</label>
                  <Input
                    type="time"
                    value={formData.sunrise}
                    onChange={(e) => setFormData({...formData, sunrise: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Dhuhr */}
              <div className="grid md:grid-cols-3 gap-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-100 dark:border-yellow-800">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{t("Dhuhr", "الظهر")}</h3>
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Adhan", "الأذان")}</label>
                  <Input
                    type="time"
                    value={formData.dhuhr_adhan}
                    onChange={(e) => setFormData({...formData, dhuhr_adhan: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Iqama", "الإقامة")}</label>
                  <Input
                    type="time"
                    value={formData.dhuhr_iqama}
                    onChange={(e) => setFormData({...formData, dhuhr_iqama: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Asr */}
              <div className="grid md:grid-cols-3 gap-4 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-100 dark:border-orange-800">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{t("Asr", "العصر")}</h3>
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Adhan", "الأذان")}</label>
                  <Input
                    type="time"
                    value={formData.asr_adhan}
                    onChange={(e) => setFormData({...formData, asr_adhan: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Iqama", "الإقامة")}</label>
                  <Input
                    type="time"
                    value={formData.asr_iqama}
                    onChange={(e) => setFormData({...formData, asr_iqama: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Maghrib */}
              <div className="grid md:grid-cols-3 gap-4 p-4 bg-rose-50 dark:bg-rose-900/20 rounded-lg border border-rose-100 dark:border-rose-800">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{t("Maghrib", "المغرب")}</h3>
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Adhan", "الأذان")}</label>
                  <Input
                    type="time"
                    value={formData.maghrib_adhan}
                    onChange={(e) => setFormData({...formData, maghrib_adhan: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Iqama", "الإقامة")}</label>
                  <Input
                    type="time"
                    value={formData.maghrib_iqama}
                    onChange={(e) => setFormData({...formData, maghrib_iqama: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Isha */}
              <div className="grid md:grid-cols-3 gap-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-100 dark:border-purple-800">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{t("Isha", "العشاء")}</h3>
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Adhan", "الأذان")}</label>
                  <Input
                    type="time"
                    value={formData.isha_adhan}
                    onChange={(e) => setFormData({...formData, isha_adhan: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Iqama", "الإقامة")}</label>
                  <Input
                    type="time"
                    value={formData.isha_iqama}
                    onChange={(e) => setFormData({...formData, isha_iqama: e.target.value})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Jummah - Only show on Fridays */}
              <div className={`grid md:grid-cols-3 gap-4 p-4 rounded-lg border ${
                isFriday 
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' 
                  : 'bg-gray-50 dark:bg-gray-700/20 border-gray-200 dark:border-gray-700'
              }`}>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                    {t("Jummah", "الجمعة")}
                    {isFriday && <span className="text-xs bg-emerald-600 text-white px-2 py-0.5 rounded">
                      {t("Friday", "الجمعة")}
                    </span>}
                  </h3>
                  {!isFriday && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {t("Optional - for Fridays only", "اختياري - للجمعة فقط")}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("First Prayer", "الصلاة الأولى")}</label>
                  <Input
                    type="time"
                    value={formData.jummah1}
                    onChange={(e) => setFormData({...formData, jummah1: e.target.value})}
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">{t("Second Prayer", "الصلاة الثانية")}</label>
                  <Input
                    type="time"
                    value={formData.jummah2}
                    onChange={(e) => setFormData({...formData, jummah2: e.target.value})}
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button 
                  type="submit" 
                  className="bg-emerald-600 hover:bg-emerald-700" 
                  disabled={saveMutation.isPending}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveMutation.isPending ? t("Saving...", "جاري الحفظ...") : t("Save Prayer Times", "حفظ أوقات الصلاة")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}
