import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Upload, Download } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function BulkEventCreator({ onBulkCreate, language, t }) {
  const [events, setEvents] = useState([
    {
      title_en: "",
      title_ar: "",
      description_en: "",
      start_date: "",
      location: "",
      category: "community"
    }
  ]);

  const categoryColors = {
    community: "#3B82F6",
    education: "#8B5CF6",
    youth: "#10B981",
    ramadan: "#F59E0B",
    eid: "#EC4899",
    fundraising: "#EF4444",
    social: "#06B6D4",
    other: "#6B7280"
  };

  const addEvent = () => {
    setEvents([...events, {
      title_en: "",
      title_ar: "",
      description_en: "",
      start_date: "",
      location: "",
      category: "community"
    }]);
  };

  const removeEvent = (index) => {
    setEvents(events.filter((_, i) => i !== index));
  };

  const updateEvent = (index, field, value) => {
    const updated = [...events];
    updated[index][field] = value;
    setEvents(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validEvents = events.filter(e => e.title_en && e.start_date);
    if (validEvents.length === 0) {
      alert(t("Please add at least one valid event", "يرجى إضافة فعالية واحدة صالحة على الأقل"));
      return;
    }
    onBulkCreate(validEvents);
  };

  const downloadTemplate = () => {
    const csvContent = "Title (English),Title (Arabic),Description,Date (YYYY-MM-DD HH:mm),Location,Category\n" +
      "Sample Event,فعالية مثال,Event description,2025-12-01 18:00,Main Hall,community";
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.download = 'bulk_events_template.csv';
    link.click();
  };

  return (
    <Card className="dark:bg-gray-800 dark:border-gray-700">
      <CardHeader>
        <CardTitle className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 dark:text-white">
          <span>{t("Bulk Event Creation", "إنشاء فعاليات متعددة")}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={downloadTemplate} className="dark:border-gray-600 dark:text-gray-200">
              <Download className="w-4 h-4 mr-2" />
              {t("CSV Template", "قالب CSV")}
            </Button>
            <Button size="sm" onClick={addEvent} className="bg-emerald-600 hover:bg-emerald-700">
              <Plus className="w-4 h-4 mr-2" />
              {t("Add Event", "إضافة فعالية")}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {events.map((event, index) => (
            <Card key={index} className="border-l-4 dark:bg-gray-800 dark:border-gray-700" style={{ borderLeftColor: categoryColors[event.category] }}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {t("Event", "فعالية")} #{index + 1}
                  </span>
                  {events.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeEvent(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      {t("Title (English)", "العنوان (إنجليزي)")} *
                    </label>
                    <Input
                      value={event.title_en}
                      onChange={(e) => updateEvent(index, 'title_en', e.target.value)}
                      required
                      className="dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      {t("Title (Arabic)", "العنوان (عربي)")}
                    </label>
                    <Input
                      value={event.title_ar}
                      onChange={(e) => updateEvent(index, 'title_ar', e.target.value)}
                      dir="rtl"
                      className="dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                    {t("Description", "الوصف")}
                  </label>
                  <Textarea
                    value={event.description_en}
                    onChange={(e) => updateEvent(index, 'description_en', e.target.value)}
                    className="h-20 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      {t("Date & Time", "التاريخ والوقت")} *
                    </label>
                    <Input
                      type="datetime-local"
                      value={event.start_date}
                      onChange={(e) => updateEvent(index, 'start_date', e.target.value)}
                      required
                      className="dark:bg-gray-700 dark:text-white dark:[color-scheme:dark]"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      {t("Location", "الموقع")}
                    </label>
                    <Input
                      value={event.location}
                      onChange={(e) => updateEvent(index, 'location', e.target.value)}
                      className="dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      {t("Category", "الفئة")}
                    </label>
                    <Select
                      value={event.category}
                      onValueChange={(value) => updateEvent(index, 'category', value)}
                    >
                      <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="community">{t("Community", "مجتمعي")}</SelectItem>
                        <SelectItem value="education">{t("Education", "تعليمي")}</SelectItem>
                        <SelectItem value="youth">{t("Youth", "شبابي")}</SelectItem>
                        <SelectItem value="ramadan">{t("Ramadan", "رمضان")}</SelectItem>
                        <SelectItem value="eid">{t("Eid", "عيد")}</SelectItem>
                        <SelectItem value="fundraising">{t("Fundraising", "جمع التبرعات")}</SelectItem>
                        <SelectItem value="social">{t("Social", "اجتماعي")}</SelectItem>
                        <SelectItem value="other">{t("Other", "أخرى")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          <div className="flex justify-end gap-3 pt-4">
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
              {t("Create All Events", "إنشاء جميع الفعاليات")} ({events.length})
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}