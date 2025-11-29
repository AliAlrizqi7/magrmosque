import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Calendar, Download } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from "date-fns";

export default function EventCalendar({ events = [], language = "en", onEventClick, selectedCategory = "all" }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("month"); // month or week

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const categoryColors = {
    community: "bg-blue-500",
    education: "bg-purple-500",
    youth: "bg-green-500",
    ramadan: "bg-amber-500",
    eid: "bg-pink-500",
    fundraising: "bg-orange-500",
    social: "bg-teal-500",
    other: "bg-gray-500",
  };

  const generateCalendarDays = () => {
    if (view === "month") {
      const start = startOfWeek(startOfMonth(currentDate));
      const end = endOfWeek(endOfMonth(currentDate));
      return eachDayOfInterval({ start, end });
    } else {
      const start = startOfWeek(currentDate);
      const end = endOfWeek(currentDate);
      return eachDayOfInterval({ start, end });
    }
  };

  const days = generateCalendarDays();

  const getEventsForDay = (day) => {
    return events.filter(event => {
      const eventDate = new Date(event.start_date);
      const matchesDay = isSameDay(eventDate, day);
      const matchesCategory = selectedCategory === "all" || event.category === selectedCategory;
      return matchesDay && matchesCategory;
    });
  };

  const goToToday = () => setCurrentDate(new Date());
  const goToPreviousMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const exportToCalendar = (event) => {
    const startDate = new Date(event.start_date);
    const endDate = event.end_date ? new Date(event.end_date) : new Date(startDate.getTime() + 60 * 60 * 1000);
    
    const formatDateForICal = (date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
DTSTART:${formatDateForICal(startDate)}
DTEND:${formatDateForICal(endDate)}
SUMMARY:${language === "en" ? event.title_en : event.title_ar || event.title_en}
DESCRIPTION:${language === "en" ? event.description_en : event.description_ar || event.description_en}
LOCATION:${event.location || ''}
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `event-${event.id}.ics`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            {format(currentDate, "MMMM yyyy")}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setView(view === "month" ? "week" : "month")}>
              {view === "month" ? t("Week", "أسبوع") : t("Month", "شهر")}
            </Button>
            <Button variant="outline" size="sm" onClick={goToToday}>
              {t("Today", "اليوم")}
            </Button>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" onClick={goToPreviousMonth}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={goToNextMonth}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-2 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) => (
            <div key={index} className="text-center text-xs font-semibold text-gray-600 py-2">
              {t(day, ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][index])}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {days.map((day, index) => {
            const dayEvents = getEventsForDay(day);
            const isToday = isSameDay(day, new Date());
            const isCurrentMonth = isSameMonth(day, currentDate);

            return (
              <div
                key={index}
                className={`min-h-24 p-2 border rounded-lg ${
                  isCurrentMonth ? "bg-white" : "bg-gray-50"
                } ${isToday ? "border-emerald-500 border-2" : "border-gray-200"}`}
              >
                <div className={`text-sm font-semibold mb-1 ${isToday ? "text-emerald-600" : "text-gray-700"}`}>
                  {format(day, "d")}
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 2).map((event, idx) => (
                    <div
                      key={idx}
                      onClick={() => onEventClick && onEventClick(event)}
                      className={`text-xs p-1 rounded cursor-pointer hover:opacity-80 transition-opacity ${categoryColors[event.category]} text-white truncate`}
                    >
                      {language === "en" ? event.title_en : event.title_ar || event.title_en}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-xs text-gray-500 font-medium">
                      +{dayEvents.length - 2} {t("more", "المزيد")}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}