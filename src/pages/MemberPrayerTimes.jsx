import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"

import PrayerTimesCard from "../components/prayer/PrayerTimesCard";
import QiblaCompass from "../components/prayer/QiblaCompass";

export default function MemberPrayerTimes() {
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    const fetchLanguage = async () => {
      try {
        const user = await getCurrentUser();
        setLanguage(user.preferred_language || "en");
      } catch (error) {
        const savedLang = localStorage.getItem('guest_language') || 'en';
        setLanguage(savedLang);
      }
    };
    fetchLanguage();

    // Listen for language changes
    const handleLanguageChange = () => {
      const newLang = localStorage.getItem('guest_language') || 'en';
      setLanguage(newLang);
    };
    window.addEventListener('languageChanged', handleLanguageChange);
    return () => window.removeEventListener('languageChanged', handleLanguageChange);
  }, []);

  const isRTL = language === "ar";

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <PrayerTimesCard language={language} />
          </div>
          <div>
            <QiblaCompass language={language} />
          </div>
        </div>
      </div>
    </div>
  );
}
