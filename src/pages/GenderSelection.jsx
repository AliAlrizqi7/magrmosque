import React, { useState, useEffect } from "react";
import { getCurrentUser, updateCurrentUserProfile } from "@/services/authService";

import { useNavigate } from "react-router-dom";
import { createPageUrl, getDashboardPath } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function GenderSelection() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        if (!currentUser) {
          navigate(createPageUrl("Login"));
          return;
        }
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || localStorage.getItem("guest_language") || "en");

        if (currentUser.gender) {
          const redirect = getDashboardPath(currentUser.role, currentUser.gender);
          navigate(redirect);
        }
      } catch (error) {
        console.error("Error fetching user:", error);
        navigate(createPageUrl("MainPage"));
      }
    };
    fetchUser();
  }, [navigate]);

  const handleGenderSelect = async (gender) => {
    setSaving(true);
    try {
      await updateCurrentUserProfile({ 
        gender,
        verified: false
      });

      const role = user?.role || "user";
      const target = getDashboardPath(role, gender);
      navigate(target);
    } catch (error) {
      console.error("Error updating gender:", error);
      toast({
        title: t("Could not save selection", "تعذر حفظ الاختيار"),
        variant: "destructive",
        duration: 3500,
      });
      setSaving(false);
    }
  };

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
    <div className={`min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-gray-900 dark:to-gray-800 p-6 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <Card className="max-w-2xl w-full dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t("Welcome to MAGR Masjid", "مرحباً بك في مسجد ماجر")}
          </CardTitle>
          <p className="text-gray-600 dark:text-gray-400">
            {t("Please select your gender to personalize your experience", "الرجاء اختيار جنسك لتخصيص تجربتك")}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <button
              onClick={() => handleGenderSelect("male")}
              disabled={saving}
              className="p-8 border-2 border-emerald-200 dark:border-emerald-700 rounded-xl hover:border-emerald-500 dark:hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-800 rounded-full flex items-center justify-center">
                  <User className="w-8 h-8 text-emerald-600 dark:text-emerald-300" />
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                    {t("Brother", "أخ")}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {t("Access all community features", "الوصول لجميع ميزات المجتمع")}
                  </p>
                </div>
              </div>
            </button>

            <button
              onClick={() => handleGenderSelect("female")}
              disabled={saving}
              className="p-8 border-2 border-pink-200 dark:border-pink-700 rounded-xl hover:border-pink-500 dark:hover:border-pink-500 hover:bg-pink-50 dark:hover:bg-pink-900/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-pink-100 dark:bg-pink-800 rounded-full flex items-center justify-center">
                  <User className="w-8 h-8 text-pink-600 dark:text-pink-300" />
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                    {t("Sister", "أخت")}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {t("Access sisters community features", "الوصول لميزات مجتمع الأخوات")}
                  </p>
                </div>
              </div>
            </button>
          </div>

          {saving && (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 dark:border-emerald-400 mx-auto" />
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {t("Saving...", "جاري الحفظ...")}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
