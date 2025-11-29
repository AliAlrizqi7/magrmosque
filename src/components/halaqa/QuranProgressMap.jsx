import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, CheckCircle, Circle } from "lucide-react";

export default function QuranProgressMap({ progress, sessions, language }) {
  const [selectedJuz, setSelectedJuz] = useState(null);
  const t = (en, ar) => language === "en" ? en : ar;

  // Extract completed juz from progress data
  const completedJuz = progress?.juz_completed || [];
  const completedJuzNumbers = completedJuz.map(j => j.juz_number);

  // Calculate which juz are in progress based on recent sessions
  const inProgressJuz = new Set();
  sessions.forEach(session => {
    if (session.status === 'in_progress' || session.status === 'scheduled') {
      // This is simplified - in reality you'd map surah to juz
      // For demo purposes, we'll mark some as in progress
    }
  });

  const juzNames = [
    { number: 1, name: "Alif Laam Meem" },
    { number: 2, name: "Sayaqool" },
    { number: 3, name: "Tilkal Rusul" },
    { number: 4, name: "Lan Tanaloo" },
    { number: 5, name: "Wal Muhsanat" },
    { number: 6, name: "La Yuhibbullah" },
    { number: 7, name: "Wa Iza Samiu" },
    { number: 8, name: "Wa Lau Annana" },
    { number: 9, name: "Qalal Malao" },
    { number: 10, name: "Wa A'lamu" },
    { number: 11, name: "Yatazeroon" },
    { number: 12, name: "Wa Mamin Daabbah" },
    { number: 13, name: "Wa Ma Ubrioo" },
    { number: 14, name: "Rubama" },
    { number: 15, name: "Subhanallazi" },
    { number: 16, name: "Qal Alam" },
    { number: 17, name: "Iqtaraba" },
    { number: 18, name: "Qadd Aflaha" },
    { number: 19, name: "Wa Qalallazina" },
    { number: 20, name: "A'man Khalaq" },
    { number: 21, name: "Utlu Ma Oohi" },
    { number: 22, name: "Wa Manyaqnut" },
    { number: 23, name: "Wa Mali" },
    { number: 24, name: "Faman Azlam" },
    { number: 25, name: "Elayhee Yaruddo" },
    { number: 26, name: "Ha'a Meem" },
    { number: 27, name: "Qala Fama Khatbukum" },
    { number: 28, name: "Qadd Samia" },
    { number: 29, name: "Tabarakallazi" },
    { number: 30, name: "Amma Yatasa'aloon" }
  ];

  const getJuzStatus = (juzNum) => {
    if (completedJuzNumbers.includes(juzNum)) return 'completed';
    if (inProgressJuz.has(juzNum)) return 'in_progress';
    return 'not_started';
  };

  const getJuzColor = (status) => {
    if (status === 'completed') return 'bg-green-500 hover:bg-green-600';
    if (status === 'in_progress') return 'bg-yellow-500 hover:bg-yellow-600';
    return 'bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600';
  };

  const completionPercentage = (completedJuz.length / 30) * 100;

  return (
    <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 dark:border-emerald-800">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300">
            <BookOpen className="w-5 h-5" />
            {t("Quran Completion Map", "خريطة إتمام القرآن")}
          </CardTitle>
          <div className="text-right">
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {completionPercentage.toFixed(1)}%
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {completedJuz.length}/30 {t("Juz", "جزء")}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-5 md:grid-cols-6 gap-2 mb-4">
          {juzNames.map(juz => {
            const status = getJuzStatus(juz.number);
            const juzData = completedJuz.find(j => j.juz_number === juz.number);
            
            return (
              <button
                key={juz.number}
                onClick={() => setSelectedJuz(juz.number === selectedJuz ? null : juz.number)}
                className={`${getJuzColor(status)} p-3 rounded-lg transition-all text-white font-bold shadow-sm relative group`}
                title={juz.name}
              >
                <div className="text-lg">{juz.number}</div>
                {status === 'completed' && (
                  <CheckCircle className="w-3 h-3 absolute top-1 right-1 text-white" />
                )}
                <div className="hidden group-hover:block absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap z-10">
                  {juz.name}
                </div>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded" />
            <span className="text-gray-700 dark:text-gray-300">{t("Completed", "مكتمل")}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500 rounded" />
            <span className="text-gray-700 dark:text-gray-300">{t("In Progress", "قيد التقدم")}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-gray-200 dark:bg-gray-700 rounded" />
            <span className="text-gray-700 dark:text-gray-300">{t("Not Started", "لم يبدأ")}</span>
          </div>
        </div>

        {/* Selected Juz Details */}
        {selectedJuz && completedJuzNumbers.includes(selectedJuz) && (
          <div className="mt-4 p-4 bg-white dark:bg-gray-700 rounded-lg border-2 border-emerald-300 dark:border-emerald-700">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2">
              {t("Juz", "جزء")} {selectedJuz} - {juzNames[selectedJuz - 1].name}
            </h4>
            {completedJuz.find(j => j.juz_number === selectedJuz) && (
              <div className="space-y-1 text-sm">
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>{t("Completed:", "تم الإكمال:")}</strong>{" "}
                  {format(new Date(completedJuz.find(j => j.juz_number === selectedJuz).completion_date), "MMM d, yyyy")}
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  <strong>{t("Mastery:", "الإتقان:")}</strong>{" "}
                  {completedJuz.find(j => j.juz_number === selectedJuz).mastery_level}
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}