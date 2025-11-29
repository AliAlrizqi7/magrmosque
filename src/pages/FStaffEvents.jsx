import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchPublicEvents, createEvent, updateEvent, deleteEvent } from "@/services/eventsService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, Plus, Edit, Trash2, MapPin, Clock, Users, Search, Copy } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";

export default function FStaffEvents() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [showDialog, setShowDialog] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    start_date: "",
    end_date: "",
    location: "",
    category: "community",
    gender_restriction: "female",
    rsvp_enabled: false,
    max_capacity: "",
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: events = [] } = useQuery({
    queryKey: ["femaleEvents"],
    queryFn: () => fetchPublicEvents(200),
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (!user?.id) throw new Error("User required");
      return createEvent(
        {
          ...data,
          title: data.title_en || data.title || "",
          description: data.description_en || data.description || "",
          organizer_id: user.id,
          organizer_name: user.full_name,
          organizer_email: user.email,
          status: "published",
          gender_restriction: data.gender_restriction || "mixed",
          isPublic: true,
        },
        user.id
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["femaleEvents"] });
      setShowDialog(false);
      resetForm();
      toast({ title: t("Event created", "تم إنشاء الفعالية"), description: t("Saved as draft by default", "تم الحفظ كمسودة بشكل افتراضي") });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateEvent(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["femaleEvents"] });
      setShowDialog(false);
      setEditingEvent(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["femaleEvents"] });
    },
  });

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      start_date: "",
      end_date: "",
      location: "",
      category: "community",
      gender_restriction: "female",
      rsvp_enabled: false,
      max_capacity: "",
    });
    setSubmitIntent("publish");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      status: submitIntent === "draft" ? "draft" : formData.status || "published",
    };
    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleEdit = (event) => {
    const toInputDate = (value) => {
      if (!value) return "";
      const date = value instanceof Date ? value : new Date(value);
      if (isNaN(date.getTime())) return "";
      return date.toISOString().slice(0, 16);
    };

    setEditingEvent(event);
    setFormData({
      title_en: event.title_en,
      title_ar: event.title_ar || "",
      description_en: event.description_en || "",
      description_ar: event.description_ar || "",
      start_date: toInputDate(event.start_date),
      end_date: event.end_date ? toInputDate(event.end_date) : "",
      location: event.location || "",
      category: event.category,
      gender_restriction: event.gender_restriction || "female",
      rsvp_enabled: event.rsvp_enabled || false,
      max_capacity: event.max_capacity || "",
    });
    setShowDialog(true);
  };

  const handleDelete = (id) => {
    if (confirm(t("Delete this event?", "حذف هذه الفعالية؟"))) {
      deleteMutation.mutate(id);
    }
  };

  const isRTL = language === "ar";
  const t = (en, ar) => (language === "en" ? en : ar);

  const filteredEvents = events
    .filter((event) => event.gender_restriction === "female")
    .filter(
      (event) =>
        searchQuery === "" ||
        event.title_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (event.title_ar && event.title_ar.includes(searchQuery))
    );

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? "rtl" : ""}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t("Sisters Events", "فعاليات الأخوات")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Manage events for sisters only", "إدارة الفعاليات الخاصة بالأخوات")}
            </p>
          </div>
          <Button onClick={() => { resetForm(); setShowDialog(true); }} className="bg-pink-600 hover:bg-pink-700">
            <Plus className="w-5 h-5 mr-2" />
            {t("New Event", "فعالية جديدة")}
          </Button>
        </div>

        {/* Search */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="relative">
              <Search className={`absolute ${isRTL ? "right-3" : "left-3"} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
              <Input
                placeholder={t("Search events...", "البحث عن الفعاليات...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${isRTL ? "pr-10" : "pl-10"} dark:bg-gray-700 dark:text-white`}
              />
            </div>
          </CardContent>
        </Card>

        {/* Events Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => {
            const startDate = event.start_date ? new Date(event.start_date) : null;
            return (
              <Card key={event.id} className="overflow-hidden hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                <div className="h-32 bg-gradient-to-br from-pink-100 to-rose-100 dark:from-pink-900 dark:to-rose-900 flex items-center justify-center">
                  <Calendar className="w-12 h-12 text-pink-600 dark:text-pink-300" />
                </div>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-gray-900 dark:text-white line-clamp-2">
                      {language === "en" ? event.title_en : event.title_ar || event.title_en}
                    </h3>
                    <Badge className="bg-pink-100 text-pink-700 dark:bg-pink-800 dark:text-pink-200">
                      {event.category}
                    </Badge>
                  </div>

                  {event.description_en && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                      {language === "en" ? event.description_en : event.description_ar || event.description_en}
                    </p>
                  )}

                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    {startDate && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>{format(startDate, "MMM d, yyyy 'at' h:mm a")}</span>
                      </div>
                    )}
                    {event.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        <span>{event.location}</span>
                      </div>
                    )}
                    {event.rsvp_enabled && (
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        <span>{event.rsvp_count || 0} {t("attending", "حضور")}</span>
                      </div>
                    )}
                    <Badge variant="outline" className="text-xs dark:border-gray-600">
                      {(event.gender_restriction === "female" && t("Sisters only", "أخوات فقط")) ||
                        (event.gender_restriction === "male" && t("Brothers only", "إخوة فقط")) ||
                        t("Mixed / Everyone", "مختلط / للجميع")}
                    </Badge>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(event)} className="flex-1 dark:border-gray-600">
                      <Edit className="w-4 h-4 mr-1" />
                      {t("Edit", "تعديل")}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => {
                      setEditingEvent(null);
                      setFormData({
                        title_en: event.title_en || "",
                        title_ar: event.title_ar || "",
                        description_en: event.description_en || "",
                        description_ar: event.description_ar || "",
                        start_date: event.start_date ? (event.start_date instanceof Date ? event.start_date.toISOString().slice(0,16) : new Date(event.start_date).toISOString().slice(0,16)) : "",
                        end_date: event.end_date ? (event.end_date instanceof Date ? event.end_date.toISOString().slice(0,16) : new Date(event.end_date).toISOString().slice(0,16)) : "",
                        location: event.location || "",
                        category: event.category || "community",
                        gender_restriction: event.gender_restriction || "female",
                        rsvp_enabled: event.rsvp_enabled || false,
                        max_capacity: event.max_capacity || "",
                      });
                      setSubmitIntent("draft");
                      setShowDialog(true);
                    }} className="flex-1 dark:border-gray-600">
                      <Copy className="w-4 h-4 mr-1" />
                      {t("Duplicate as Draft", "نسخ كمسودة")}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(event.id)} className="text-red-600 dark:text-red-400">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Create/Edit Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {editingEvent ? t("Edit Event", "تعديل الفعالية") : t("Create New Event", "إنشاء فعالية جديدة")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Title (English)", "العنوان (إنجليزي)")}
                  </label>
                  <Input
                    value={formData.title_en}
                    onChange={(e) => setFormData({ ...formData, title_en: e.target.value })}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Title (Arabic)", "العنوان (عربي)")}
                  </label>
                  <Input
                    value={formData.title_ar}
                    onChange={(e) => setFormData({ ...formData, title_ar: e.target.value })}
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Description (English)", "الوصف (إنجليزي)")}
                </label>
                <Textarea
                  value={formData.description_en}
                  onChange={(e) => setFormData({ ...formData, description_en: e.target.value })}
                  className="h-24 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Description (Arabic)", "الوصف (عربي)")}
                </label>
                <Textarea
                  value={formData.description_ar}
                  onChange={(e) => setFormData({ ...formData, description_ar: e.target.value })}
                  className="h-24 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Start Date & Time", "تاريخ البداية")}
                  </label>
                  <Input
                    type="datetime-local"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("End Date & Time", "تاريخ النهاية")}
                  </label>
                  <Input
                    type="datetime-local"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Location", "الموقع")}
                  </label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Category", "التصنيف")}
                  </label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="community">{t("Community", "مجتمعي")}</SelectItem>
                      <SelectItem value="education">{t("Education", "تعليمي")}</SelectItem>
                      <SelectItem value="youth">{t("Youth", "شبابي")}</SelectItem>
                      <SelectItem value="social">{t("Social", "اجتماعي")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Gender Audience", "الجمهور المستهدف")}
                  </label>
                  <Select value={formData.gender_restriction} onValueChange={(value) => setFormData({ ...formData, gender_restriction: value })}>
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">{t("Mixed / Everyone", "مختلط / للجميع")}</SelectItem>
                      <SelectItem value="female">{t("Sisters only", "أخوات فقط")}</SelectItem>
                      <SelectItem value="male">{t("Brothers only", "إخوة فقط")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.rsvp_enabled}
                    onChange={(e) => setFormData({ ...formData, rsvp_enabled: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{t("Enable RSVP", "تفعيل تأكيد الحضور")}</span>
                </label>

                {formData.rsvp_enabled && (
                  <Input
                    type="number"
                    placeholder={t("Max capacity", "الحد الأقصى")}
                    value={formData.max_capacity}
                    onChange={(e) => setFormData({ ...formData, max_capacity: parseInt(e.target.value) || "" })}
                    className="w-32 dark:bg-gray-700 dark:text-white"
                  />
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowDialog(false)} className="dark:border-gray-600 dark:text-gray-300">
                  {t("Cancel", "إلغاء")}
                </Button>
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    variant="outline"
                    onClick={() => setSubmitIntent("draft")}
                    disabled={createMutation.isPending || updateMutation.isPending}
                  >
                    {t("Save as Draft", "حفظ كمسودة")}
                  </Button>
                  <Button
                    type="submit"
                    className="bg-pink-600 hover:bg-pink-700"
                    onClick={() => setSubmitIntent("publish")}
                    disabled={createMutation.isPending || updateMutation.isPending}
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? t("Saving...", "جاري الحفظ...")
                      : editingEvent ? t("Update", "تحديث") : t("Create", "إنشاء")}
                  </Button>
                </div>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
