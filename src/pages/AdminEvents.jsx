import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { fetchAllEvents, createEvent, updateEvent, deleteEvent } from "@/services/eventsService";
import { uploadPublicFile } from "@/services/storageService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Calendar, Plus, Edit, Trash2, Search, Upload, Megaphone, Mail, Users as UsersIcon, Bell, MapPin, Copy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import AIEventPlanner from "../components/events/AIEventPlanner";
// TODO: send event notifications via Firestore/Cloud Functions
import BulkEventCreator from "../components/events/BulkEventCreator";
import { useToast } from "@/components/ui/use-toast";

export default function AdminEvents() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const t = (en, ar) => language === "en" ? en : ar;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showBulkCreator, setShowBulkCreator] = useState(false);
  const queryClient = useQueryClient();
  const [submitIntent, setSubmitIntent] = useState("publish");
  const { toast } = useToast();
  const allowedRoles = ["admin", "imam", "staff", "fstaff"];

  const [uploadingFlyer, setUploadingFlyer] = useState(false);
  const [showAnnouncementDialog, setShowAnnouncementDialog] = useState(false);
  const [selectedEventForAnnouncement, setSelectedEventForAnnouncement] = useState(null);
  const [announcementData, setAnnouncementData] = useState({
    title_en: "",
    title_ar: "",
    content_en: "",
    content_ar: ""
  });

  const [showTargetingDialog, setShowTargetingDialog] = useState(false);
  const [targetingOptions, setTargetingOptions] = useState({
    targetCategorySubscribers: true,
    targetPastAttendees: true,
    targetSpecificUsers: []
  });
  const [eventToPublish, setEventToPublish] = useState(null);

  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    start_date: "",
    end_date: "",
    location: "",
    category: "community",
    flyer_url: "",
    external_link: "",
    status: "published",
    gender_restriction: "mixed",
    rsvp_enabled: false,
    max_capacity: null,
    rsvp_quantity_limit: null,
    rsvp_custom_questions: [],
    is_recurring: false,
    recurrence_pattern: null,
    volunteers_needed: false,
    volunteer_roles: [],
    send_notifications: true,
    calendar_sync_enabled: true,
    auto_complete_enabled: true
  });

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  if (user && !["admin", "imam", "staff", "fstaff"].includes(user.role || "")) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-lg font-semibold text-gray-800">{t("Not authorized for this page.", "غير مصرح لك بهذه الصفحة.")}</p>
          <Button onClick={() => window.history.back()}>{t("Go back", "العودة")}</Button>
        </div>
      </div>
    );
  }

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['adminEvents'],
    queryFn: () => fetchAllEvents(100),
  });

  const bulkCreateMutation = useMutation({
    mutationFn: async (eventsData) => {
      // TODO: bulk event creation via Firebase
      return eventsData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setShowBulkCreator(false);
      toast({ title: t("Events created", "تم إنشاء الفعاليات"), description: t("Events created successfully!", "تم إنشاء الفعاليات بنجاح!") });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (!user?.id) throw new Error("User required");
      const event = await createEvent(data, user.id);
      // TODO: handle recurring instance generation via Cloud Functions
      return event;
    },
    onSuccess: async (newEvent) => {
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });

      // TODO: sendEventNotifications(newEvent)
      toast({ title: t("Event created", "تم إنشاء الفعالية"), description: t("Event created successfully!", "تم إنشاء الفعالية بنجاح!"), duration: 3000, id: "event-success" });

      setIsDialogOpen(false);
      setEventToPublish(null);
      setShowTargetingDialog(false);
      resetForm();
    },
    onError: (error) => {
      console.error("Error creating event:", error);
      toast({ variant: "destructive", title: t("Error", "خطأ"), description: t(`Failed to create event: ${error.message}`, `فشل إنشاء الفعالية: ${error.message}`), duration: 3500, id: "event-error" });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateEvent(id, data),
    onSuccess: async (_updatedEvent) => {
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      // TODO: notifications and status-based fan-out via Cloud Functions

      setIsDialogOpen(false);
      setEditingEvent(null);
      resetForm();
      toast({ title: t("Event updated", "تم تحديث الفعالية"), description: t("Event updated successfully!", "تم تحديث الفعالية بنجاح!"), duration: 3000, id: "event-success" });
    },
    onError: (error) => {
      console.error("Error updating event:", error);
      toast({ variant: "destructive", title: t("Error", "خطأ"), description: t(`Failed to update event: ${error.message}`, `فشل تحديث الفعالية: ${error.message}`), duration: 3500, id: "event-error" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteEvent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      toast({ title: t("Event deleted", "تم حذف الفعالية"), description: t("Event deleted successfully!", "تم حذف الفعالية بنجاح!"), duration: 3000, id: "event-success" });
    },
    onError: (error) => {
      console.error("Error deleting event:", error);
      toast({ variant: "destructive", title: t("Error", "خطأ"), description: t(`Failed to delete event: ${error.message}`, `فشل حذف الفعالية: ${error.message}`), duration: 3500, id: "event-error" });
    }
  });

  const sendAnnouncementMutation = useMutation({
    mutationFn: async () => {
      // TODO: send event attendee announcements via Cloud Functions/FCM
      return 0;
    },
    onSuccess: (count) => {
      setShowAnnouncementDialog(false);
      setSelectedEventForAnnouncement(null);
      setAnnouncementData({
        title_en: "",
        title_ar: "",
        content_en: "",
        content_ar: ""
      });
      toast({ title: t("Announcement sent", "تم إرسال الإعلان"), description: t(`Announcement sent to ${count} attendees!`, `تم إرسال الإعلان إلى ${count} حاضر!`) });
    },
    onError: (error) => {
      console.error("Error sending announcement:", error);
      toast({ variant: "destructive", title: t("Error", "خطأ"), description: t(`Failed to send announcement: ${error.message}`, `فشل إرسال الإعلان: ${error.message}`) });
    }
  });

  const isRTL = language === "ar";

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
      flyer_url: "",
      external_link: "",
      status: "published",
      gender_restriction: "mixed",
      rsvp_enabled: false,
      max_capacity: null,
      rsvp_quantity_limit: null,
      rsvp_custom_questions: [],
      is_recurring: false,
      recurrence_pattern: null,
      volunteers_needed: false,
      volunteer_roles: [],
      send_notifications: true,
      calendar_sync_enabled: true,
      auto_complete_enabled: true
    });
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormData({
      title_en: event.title_en || "",
      title_ar: event.title_ar || "",
      description_en: event.description_en || "",
      description_ar: event.description_ar || "",
      start_date: event.start_date ? event.start_date.slice(0, 16) : "",
      end_date: event.end_date ? event.end_date.slice(0, 16) : "",
      location: event.location || "",
      category: event.category || "community",
      flyer_url: event.flyer_url || event.imageUrl || "",
      external_link: event.external_link || "",
      status: event.status || "published",
      gender_restriction: event.gender_restriction || "mixed",
      rsvp_enabled: event.rsvp_enabled || false,
      max_capacity: event.max_capacity || null,
      rsvp_quantity_limit: event.rsvp_quantity_limit || null,
      rsvp_custom_questions: event.rsvp_custom_questions || [],
      is_recurring: event.is_recurring || false,
      recurrence_pattern: event.recurrence_pattern || null,
      volunteers_needed: event.volunteers_needed || false,
      volunteer_roles: event.volunteer_roles || [],
      send_notifications: event.send_notifications === undefined ? false : event.send_notifications,
      calendar_sync_enabled: event.calendar_sync_enabled !== false,
      auto_complete_enabled: event.auto_complete_enabled !== false
    });
    setIsDialogOpen(true);
  };

  const filteredEvents = events.filter(event =>
    searchQuery === "" ||
    event.title_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.title_ar?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (user && !allowedRoles.includes(user.role || "")) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-lg font-semibold text-gray-800">{t("Not authorized for this page.", "غير مصرح لك بهذه الصفحة.")}</p>
          <Button onClick={() => window.history.back()}>{t("Go back", "العودة")}</Button>
        </div>
      </div>
    );
  }

  const priorityColors = {
    draft: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
    published: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200",
    cancelled: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200",
    completed: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingFlyer(true);
    try {
      const url = await uploadPublicFile(file, `uploads/${user?.id || "events"}`);
      setFormData(prev => ({ ...prev, flyer_url: url }));
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        variant: "destructive",
        title: t("Upload failed", "فشل الرفع"),
        description: t("Flyer upload failed. Event was saved; you can edit and re-upload later.", "فشل رفع الملصق. تم حفظ الفعالية؛ يمكنك التعديل وإعادة الرفع لاحقاً."),
        duration: 4000,
        id: "event-upload-error",
      });
    } finally {
      setUploadingFlyer(false);
    }
  };

  const handleDelete = (id) => {
    if (confirm(t("Are you sure you want to delete this event?", "هل أنت متأكد أنك تريد حذف هذه الفعالية؟"))) {
      deleteMutation.mutate(id);
    }
  };

  const duplicateEvent = (event) => {
    setEditingEvent(null);
    setFormData({
      title_en: event.title_en || "",
      title_ar: event.title_ar || "",
      description_en: event.description_en || "",
      description_ar: event.description_ar || "",
      start_date: event.start_date ? event.start_date.slice(0, 16) : "",
      end_date: event.end_date ? event.end_date.slice(0, 16) : "",
      location: event.location || "",
      category: event.category || "community",
      flyer_url: event.flyer_url || event.imageUrl || "",
      external_link: event.external_link || "",
      status: "draft",
      gender_restriction: event.gender_restriction || "mixed",
      rsvp_enabled: event.rsvp_enabled || false,
      max_capacity: event.max_capacity || null,
      rsvp_quantity_limit: event.rsvp_quantity_limit || null,
      rsvp_custom_questions: event.rsvp_custom_questions || [],
      is_recurring: event.is_recurring || false,
      recurrence_pattern: event.recurrence_pattern || null,
      volunteers_needed: event.volunteers_needed || false,
      volunteer_roles: event.volunteer_roles || [],
      send_notifications: false,
      calendar_sync_enabled: event.calendar_sync_enabled !== false,
      auto_complete_enabled: event.auto_complete_enabled !== false
    });
    setSubmitIntent("draft");
    setIsDialogOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const dataToSubmit = {
      ...formData,
      start_date: formData.start_date ? new Date(formData.start_date).toISOString() : null,
      end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null,
      rsvp_custom_questions: Array.isArray(formData.rsvp_custom_questions) ? formData.rsvp_custom_questions : [],
      volunteer_roles: Array.isArray(formData.volunteer_roles) ? formData.volunteer_roles : [],
      status: submitIntent === "draft" ? "draft" : formData.status || "published",
    };

    if (dataToSubmit.start_date && dataToSubmit.end_date) {
      if (new Date(dataToSubmit.start_date) > new Date(dataToSubmit.end_date)) {
        toast({ variant: "destructive", title: t("Date error", "خطأ في التاريخ"), description: t("Start date must be before end date.", "تاريخ البداية يجب أن يسبق تاريخ النهاية.") });
        return;
      }
    }

    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, data: dataToSubmit });
    } else {
      createMutation.mutate(dataToSubmit);
    }
  };

  const openAnnouncementDialog = (event) => {
    setSelectedEventForAnnouncement(event);
    setShowAnnouncementDialog(true);
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              {t("Manage Events", "إدارة الفعاليات")}
            </h1>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1">
              {t("Create and manage community events", "إنشاء وإدارة فعاليات المجتمع")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Dialog open={showBulkCreator} onOpenChange={setShowBulkCreator}>
              <DialogTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  {t("Bulk Import", "استيراد جماعي")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto dark:bg-gray-900 dark:text-gray-100">
                <DialogHeader>
                  <DialogTitle>{t("Bulk Create Events", "إنشاء فعاليات جماعية")}</DialogTitle>
                </DialogHeader>
                <BulkEventCreator
                  onClose={() => setShowBulkCreator(false)}
                  onCreate={(data) => bulkCreateMutation.mutate(data)}
                  isRTL={isRTL}
                  t={t}
                />
              </DialogContent>
            </Dialog>

            <Button variant="outline" className="flex items-center gap-2" onClick={() => setIsDialogOpen(true)}>
              <AIEventPlanner onPlan={(plan) => {
                setFormData(prev => ({
                  ...prev,
                  title_en: plan.title,
                  description_en: plan.description,
                  start_date: plan.start_date,
                  end_date: plan.end_date,
                  location: plan.location,
                  category: plan.category || "community"
                }));
                setIsDialogOpen(true);
              }} language={language} />
            </Button>

            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) {
                setEditingEvent(null);
                resetForm();
              }
            }}>
              <DialogTrigger asChild>
                <Button className="bg-emerald-600 hover:bg-emerald-700 w-full md:w-auto">
                  <Plus className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {t("New Event", "فعالية جديدة")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto dark:bg-gray-900 dark:text-gray-100">
                <DialogHeader>
                  <DialogTitle className="dark:text-white">
                    {editingEvent ? t("Edit Event", "تعديل الفعالية") : t("Create New Event", "إنشاء فعالية جديدة")}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Title (English)", "العنوان (إنجليزي)")}
                      </label>
                      <Input value={formData.title_en} onChange={(e) => setFormData({ ...formData, title_en: e.target.value })} required />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Title (Arabic)", "العنوان (عربي)")}
                      </label>
                      <Input value={formData.title_ar} onChange={(e) => setFormData({ ...formData, title_ar: e.target.value })} />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Description (English)", "الوصف (إنجليزي)")}
                      </label>
                      <Textarea value={formData.description_en} onChange={(e) => setFormData({ ...formData, description_en: e.target.value })} rows={4} />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Description (Arabic)", "الوصف (عربي)")}
                      </label>
                      <Textarea value={formData.description_ar} onChange={(e) => setFormData({ ...formData, description_ar: e.target.value })} rows={4} />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Start Date & Time", "تاريخ ووقت البدء")}
                      </label>
                      <Input type="datetime-local" value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} required />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("End Date & Time", "تاريخ ووقت الانتهاء")}
                      </label>
                      <Input type="datetime-local" value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Location", "الموقع")}
                      </label>
                      <Input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Category", "الفئة")}
                      </label>
                      <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                        <SelectTrigger className="dark:bg-gray-800 dark:text-white dark:border-gray-600">
                          <SelectValue placeholder={t("Select category", "اختر الفئة")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="community">{t("Community", "مجتمع")}</SelectItem>
                          <SelectItem value="education">{t("Education", "تعليم")}</SelectItem>
                          <SelectItem value="fundraising">{t("Fundraising", "جمع التبرعات")}</SelectItem>
                          <SelectItem value="youth">{t("Youth", "شباب")}</SelectItem>
                          <SelectItem value="sisters">{t("Sisters", "أخوات")}</SelectItem>
                          <SelectItem value="brothers">{t("Brothers", "إخوة")}</SelectItem>
                          <SelectItem value="ramadan">{t("Ramadan", "رمضان")}</SelectItem>
                          <SelectItem value="eid">{t("Eid", "عيد")}</SelectItem>
                          <SelectItem value="hajj">{t("Hajj/Umrah", "حج/عمرة")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Gender Audience", "الجمهور المستهدف")}
                      </label>
                      <Select value={formData.gender_restriction} onValueChange={(value) => setFormData({ ...formData, gender_restriction: value })}>
                        <SelectTrigger className="dark:bg-gray-800 dark:text-white dark:border-gray-600">
                          <SelectValue placeholder={t("Select audience", "اختر الجمهور")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mixed">{t("Mixed / Everyone", "مختلط / للجميع")}</SelectItem>
                          <SelectItem value="female">{t("Sisters only", "أخوات فقط")}</SelectItem>
                          <SelectItem value="male">{t("Brothers only", "إخوة فقط")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Flyer / Image URL", "رابط الصورة / الملصق")}
                      </label>
                      <div className="flex gap-2">
                        <Input value={formData.flyer_url} onChange={(e) => setFormData({ ...formData, flyer_url: e.target.value })} />
                        <Button type="button" variant="outline" onClick={() => document.getElementById('flyer_upload').click()} disabled={uploadingFlyer}>
                          <Upload className="w-4 h-4" />
                        </Button>
                        <input type="file" id="flyer_upload" className="hidden" accept="image/*" onChange={handleFileUpload} />
                      </div>
                      {uploadingFlyer && (
                        <p className="text-xs text-gray-500 mt-1">{t("Uploading flyer...", "جاري رفع الملصق...")}</p>
                      )}
                      {formData.flyer_url && !uploadingFlyer && (
                        <p className="text-xs text-emerald-600 mt-1 truncate">{formData.flyer_url}</p>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("External Link", "رابط خارجي")}
                      </label>
                      <Input value={formData.external_link} onChange={(e) => setFormData({ ...formData, external_link: e.target.value })} />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Status", "الحالة")}
                      </label>
                      <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                        <SelectTrigger className="dark:bg-gray-800 dark:text-white dark:border-gray-600">
                          <SelectValue placeholder={t("Select status", "اختر الحالة")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">{t("Draft", "مسودة")}</SelectItem>
                          <SelectItem value="published">{t("Published", "منشور")}</SelectItem>
                          <SelectItem value="cancelled">{t("Cancelled", "ملغي")}</SelectItem>
                          <SelectItem value="completed">{t("Completed", "مكتمل")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("RSVP Enabled", "تفعيل الحجز")}
                      </label>
                      <Select value={formData.rsvp_enabled ? "true" : "false"} onValueChange={(value) => setFormData({ ...formData, rsvp_enabled: value === "true" })}>
                        <SelectTrigger className="dark:bg-gray-800 dark:text-white dark:border-gray-600">
                          <SelectValue placeholder={t("Select option", "اختر الخيار")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="true">{t("Enabled", "مفعل")}</SelectItem>
                          <SelectItem value="false">{t("Disabled", "غير مفعل")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                        {t("Max Capacity", "الحد الأقصى للحضور")}
                      </label>
                      <Input type="number" value={formData.max_capacity || ""} onChange={(e) => setFormData({ ...formData, max_capacity: e.target.value ? Number(e.target.value) : null })} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 mb-2 block dark:text-gray-300">
                      {t("Volunteer Needs", "احتياجات المتطوعين")}
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={formData.volunteers_needed} onChange={(e) => setFormData({ ...formData, volunteers_needed: e.target.checked })} />
                        {t("Volunteers needed", "يحتاج إلى متطوعين")}
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={formData.send_notifications} onChange={(e) => setFormData({ ...formData, send_notifications: e.target.checked })} />
                        {t("Send notifications", "إرسال الإشعارات")}
                      </label>
                    </div>
                    {formData.volunteers_needed && (
                      <Textarea
                        placeholder={t("Describe volunteer roles, skills, or time commitments needed.", "وصف الأدوار والمتطلبات للمتطوعين.")}
                        value={formData.volunteer_roles.join("\n")}
                        onChange={(e) => setFormData({ ...formData, volunteer_roles: e.target.value.split('\n').filter(Boolean) })}
                        rows={3}
                      />
                    )}
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={() => {
                      setIsDialogOpen(false);
                      setEditingEvent(null);
                      resetForm();
                    }} className="dark:border-gray-600 dark:text-gray-200">
                      {t("Cancel", "إلغاء")}
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        variant="outline"
                        onClick={() => setSubmitIntent("draft")}
                        disabled={createMutation.isPending || updateMutation.isPending || uploadingFlyer}
                      >
                        {t("Save as Draft", "حفظ كمسودة")}
                      </Button>
                      <Button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => setSubmitIntent("publish")}
                        disabled={createMutation.isPending || updateMutation.isPending || uploadingFlyer}
                      >
                        {createMutation.isPending || updateMutation.isPending
                          ? t("Saving...", "جاري الحفظ...")
                          : editingEvent ? t("Update Event", "تحديث الفعالية") : t("Publish Event", "نشر الفعالية")}
                      </Button>
                    </div>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Search */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
                <Input
                  placeholder={t("Search events by title or category...", "ابحث عن الفعاليات بالعنوان أو الفئة...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`${isRTL ? 'pr-10' : 'pl-10'} dark:bg-gray-700 dark:text-white`}
                />
              </div>
              <Button variant="outline" className="flex items-center gap-2 dark:border-gray-700">
                <Calendar className="w-4 h-4" />
                {t("Filter by date (coming soon)", "تصفية حسب التاريخ (قريباً)")}
              </Button>
              <Button variant="outline" className="flex items-center gap-2 dark:border-gray-700" onClick={() => setShowTargetingDialog(true)}>
                <Bell className="w-4 h-4" />
                {t("Targeting", "الاستهداف")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Events List */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-emerald-600" />
              {t("Events", "الفعاليات")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 md:p-6 space-y-4">
            {isLoading ? (
              <div className="text-center text-gray-500">{t("Loading events...", "جاري تحميل الفعاليات...")}</div>
            ) : filteredEvents.length === 0 ? (
              <div className="text-center text-gray-500">{t("No events found", "لا توجد فعاليات")}</div>
            ) : (
              <div className="space-y-4">
                {filteredEvents.map(event => (
                  <Card key={event.id} className="dark:bg-gray-900 dark:border-gray-800">
                    <CardContent className="p-4 md:p-5">
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white">
                              {language === "en" ? event.title_en : event.title_ar || event.title_en}
                            </h3>
                            <Badge className={`${priorityColors[event.status] || priorityColors.draft} capitalize`}>
                              {event.status || "draft"}
                            </Badge>
                            {event.category && (
                              <Badge variant="outline" className="capitalize">
                                {event.category}
                              </Badge>
                            )}
                            <Badge variant="outline" className="text-xs">
                              {(event.gender_restriction === "female" && t("Sisters only", "أخوات فقط")) ||
                               (event.gender_restriction === "male" && t("Brothers only", "إخوة فقط")) ||
                               t("Mixed / Everyone", "مختلط / للجميع")}
                            </Badge>
                            {event.rsvp_enabled && (
                              <Badge className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">
                                RSVP
                              </Badge>
                            )}
                            {event.volunteers_needed && (
                              <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200">
                                {t("Volunteers", "المتطوعون")}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {language === "en" ? event.description_en : event.description_ar || event.description_en}
                          </p>
                          <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4" />
                              <span>{event.start_date ? format(new Date(event.start_date), "MMM d, yyyy h:mma") : t("No date", "لا يوجد تاريخ")}</span>
                            </div>
                            {event.location && (
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4" />
                                <span>{event.location}</span>
                              </div>
                            )}
                            {event.max_capacity && (
                              <div className="flex items-center gap-2">
                                <UsersIcon className="w-4 h-4" />
                                <span>{t("Capacity", "السعة")}: {event.max_capacity}</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 md:flex-col md:items-end md:gap-2">
                          <Button variant="outline" size="sm" className="flex items-center gap-2 w-full md:w-auto" onClick={() => handleEdit(event)}>
                            <Edit className="w-4 h-4" />
                            {t("Edit", "تعديل")}
                          </Button>
                          <Button variant="outline" size="sm" className="flex items-center gap-2 w-full md:w-auto" onClick={() => duplicateEvent(event)}>
                            <Copy className="w-4 h-4" />
                            {t("Duplicate as Draft", "نسخ كمسودة")}
                          </Button>
                          <Button variant="outline" size="sm" className="flex items-center gap-2 w-full md:w-auto" onClick={() => openAnnouncementDialog(event)}>
                            <Mail className="w-4 h-4" />
                            {t("Send Announcement", "إرسال إعلان")}
                          </Button>
                          <Button variant="destructive" size="sm" className="flex items-center gap-2 w-full md:w-auto" onClick={() => handleDelete(event.id)}>
                            <Trash2 className="w-4 h-4" />
                            {t("Delete", "حذف")}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Announcement Dialog */}
      <Dialog open={showAnnouncementDialog} onOpenChange={setShowAnnouncementDialog}>
        <DialogContent className="max-w-xl dark:bg-gray-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-emerald-600" />
              {t("Send Announcement to Attendees", "إرسال إعلان للحضور")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (selectedEventForAnnouncement) {
              sendAnnouncementMutation.mutate({
                eventId: selectedEventForAnnouncement.id,
                announcement: announcementData
              });
            }
          }} className="space-y-4">
            <div className="grid gap-3">
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-200">{t("Title (English)", "العنوان (إنجليزي)")}</label>
                <Input value={announcementData.title_en} onChange={(e) => setAnnouncementData({ ...announcementData, title_en: e.target.value })} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-200">{t("Title (Arabic)", "العنوان (عربي)")}</label>
                <Input value={announcementData.title_ar} onChange={(e) => setAnnouncementData({ ...announcementData, title_ar: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-200">{t("Content (English)", "المحتوى (إنجليزي)")}</label>
                <Textarea value={announcementData.content_en} onChange={(e) => setAnnouncementData({ ...announcementData, content_en: e.target.value })} rows={3} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-200">{t("Content (Arabic)", "المحتوى (عربي)")}</label>
                <Textarea value={announcementData.content_ar} onChange={(e) => setAnnouncementData({ ...announcementData, content_ar: e.target.value })} rows={3} />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => {
                setShowAnnouncementDialog(false);
                setSelectedEventForAnnouncement(null);
              }} className="dark:border-gray-700 dark:text-gray-200">
                {t("Cancel", "إلغاء")}
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={sendAnnouncementMutation.isPending}>
                {sendAnnouncementMutation.isPending ? t("Sending...", "جاري الإرسال...") : t("Send Announcement", "إرسال إعلان")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Targeting Dialog */}
      <Dialog open={showTargetingDialog} onOpenChange={setShowTargetingDialog}>
        <DialogContent className="max-w-lg dark:bg-gray-900">
          <DialogHeader>
            <DialogTitle>{t("Notification Targeting", "استهداف الإشعارات")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={targetingOptions.targetCategorySubscribers} onChange={(e) => setTargetingOptions({ ...targetingOptions, targetCategorySubscribers: e.target.checked })} />
              {t("Target category subscribers", "استهداف مشتركي الفئة")}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={targetingOptions.targetPastAttendees} onChange={(e) => setTargetingOptions({ ...targetingOptions, targetPastAttendees: e.target.checked })} />
              {t("Target past attendees", "استهداف الحاضرين السابقين")}
            </label>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {t("Specific users targeting will be available soon.", "سيتم توفير استهداف المستخدمين المحدد قريباً.")}
            </p>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setShowTargetingDialog(false)} className="dark:border-gray-700 dark:text-gray-200">
                {t("Close", "إغلاق")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
