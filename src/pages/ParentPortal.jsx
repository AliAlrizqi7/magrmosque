import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users } from "lucide-react";
import ParentDashboard from "../components/halaqa/ParentDashboard";

export default function ParentPortal() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-600 via-emerald-600 to-teal-700 dark:from-teal-700 dark:via-emerald-700 dark:to-teal-800 p-8 md:p-12 shadow-2xl">
          <div className="relative z-10">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
              {t("Parent Portal", "بوابة أولياء الأمور")}
            </h1>
            <p className="text-teal-50 text-lg">
              {t("Track your children's Quran memorization progress", "تتبع تقدم أطفالك في حفظ القرآن")}
            </p>
          </div>
        </div>

        {/* Parent Dashboard */}
        <ParentDashboard parentEmail={user.email} language={language} />
      </div>
    </div>
  );
}
