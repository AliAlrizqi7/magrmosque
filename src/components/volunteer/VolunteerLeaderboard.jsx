import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Medal, Award, Star } from "lucide-react";

export default function VolunteerLeaderboard({ applications, language }) {
  const t = (en, ar) => language === "en" ? en : ar;

  const topVolunteers = applications
    .filter(app => app.status === 'approved')
    .reduce((acc, app) => {
      const existing = acc.find(v => v.volunteer_id === app.volunteer_id);
      if (existing) {
        existing.hours += app.hours_logged || 0;
        existing.projects += 1;
      } else {
        acc.push({
          volunteer_id: app.volunteer_id,
          volunteer_name: app.volunteer_name,
          hours: app.hours_logged || 0,
          projects: 1
        });
      }
      return acc;
    }, [])
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 10);

  const getRankIcon = (rank) => {
    switch(rank) {
      case 0: return <Trophy className="w-6 h-6 text-amber-500" />;
      case 1: return <Medal className="w-6 h-6 text-gray-400" />;
      case 2: return <Award className="w-6 h-6 text-orange-600" />;
      default: return <Star className="w-5 h-5 text-blue-500" />;
    }
  };

  const getRankBackground = (rank) => {
    switch(rank) {
      case 0: return "bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-300";
      case 1: return "bg-gradient-to-r from-gray-50 to-slate-50 border-gray-300";
      case 2: return "bg-gradient-to-r from-orange-50 to-amber-50 border-orange-300";
      default: return "bg-white border-gray-200";
    }
  };

  if (topVolunteers.length === 0) {
    return null;
  }

  return (
    <Card className="border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-amber-900">
          <Trophy className="w-6 h-6" />
          {t("لوحة المتصدرين - المتطوعون", "Volunteer Leaderboard")}
        </CardTitle>
        <p className="text-sm text-amber-700 mt-2">
          {t("المتطوعون الأكثر نشاطًا في المجتمع", "Most active volunteers in our community")}
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {topVolunteers.map((volunteer, idx) => (
            <div
              key={volunteer.volunteer_id}
              className={`p-4 border-2 rounded-lg transition-all hover:shadow-md ${getRankBackground(idx)}`}
            >
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center w-12 h-12 bg-white rounded-full shadow-sm">
                  {getRankIcon(idx)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg font-bold text-gray-900">
                      #{idx + 1}
                    </span>
                    <h4 className="font-bold text-gray-900 truncate">
                      {volunteer.volunteer_name}
                    </h4>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-emerald-700">{volunteer.hours}</span>
                      <span>{t("ساعة", "hours")}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-blue-700">{volunteer.projects}</span>
                      <span>{t("مشروع", "projects")}</span>
                    </div>
                  </div>
                </div>
                {idx < 3 && (
                  <div className="text-right">
                    <div className={`text-2xl font-bold ${
                      idx === 0 ? 'text-amber-600' :
                      idx === 1 ? 'text-gray-500' :
                      'text-orange-600'
                    }`}>
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}