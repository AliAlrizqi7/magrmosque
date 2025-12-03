
import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchVolunteerOpportunities,
  fetchVolunteerApplications,
  fetchVolunteerShifts,
  createVolunteerOpportunity,
  updateVolunteerOpportunity,
  deleteVolunteerOpportunity,
  updateVolunteerApplication,
  createVolunteerShift,
  updateVolunteerShift,
} from "@/services/volunteeringService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Heart, Plus, Edit, Trash2, Users, Trophy, CheckCircle, XCircle, Clock } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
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
import VolunteerLeaderboard from "../components/volunteer/VolunteerLeaderboard";
import { checkAndAwardBadges } from "../components/volunteer/BadgeAwardService";
import ShiftManagement from "../components/volunteer/ShiftManagement";

export default function AdminVolunteering() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState(null);
  const [viewApplications, setViewApplications] = useState(null);
  const [loggingHoursFor, setLoggingHoursFor] = useState(null);
  const [loggedHours, setLoggedHours] = useState(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [submitIntent, setSubmitIntent] = useState("publish");

  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    category: "event",
    start_date: "",
    end_date: "",
    location: "",
    slots_available: 10,
    skills_required: "",
    status: "open",
    gender_restriction: "mixed"
  });

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: opportunities = [], isLoading } = useQuery({
    queryKey: ['volunteerOpportunities'],
    queryFn: () => fetchVolunteerOpportunities({}, 50),
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['volunteerApplications'],
    queryFn: () => fetchVolunteerApplications({}, 200),
  });

  const { data: volunteerShifts = [] } = useQuery({
    queryKey: ['volunteerShifts'],
    queryFn: () => fetchVolunteerShifts({}, 100),
  });

  const createMutation = useMutation({
    mutationFn: (data) => createVolunteerOpportunity({
      ...data,
      slots: data.slots_available ?? data.slots ?? null,
      slots_filled: data.slots_filled ?? 0,
    }, user?.id || null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerOpportunities'] });
      setIsDialogOpen(false);
      resetForm();
      toast({ title: t("Opportunity created", "تم إنشاء الفرصة"), description: t("Saved successfully", "تم الحفظ بنجاح"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Create volunteer opportunity error", error);
      toast({ title: t("Could not create opportunity", "تعذر إنشاء الفرصة"), variant: "destructive", duration: 3500 });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateVolunteerOpportunity(id, {
      ...data,
      slots: data.slots_available ?? data.slots,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerOpportunities'] });
      setIsDialogOpen(false);
      setEditingOpportunity(null);
      resetForm();
      toast({ title: t("Opportunity updated", "تم تحديث الفرصة"), description: t("Changes saved", "تم حفظ التغييرات"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Update volunteer opportunity error", error);
      toast({ title: t("Could not update opportunity", "تعذر تحديث الفرصة"), variant: "destructive", duration: 3500 });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteVolunteerOpportunity(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerOpportunities'] });
      toast({ title: t("Deleted", "تم الحذف"), description: t("Opportunity removed", "تم حذف الفرصة"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Delete volunteer opportunity error", error);
      toast({ title: t("Could not delete opportunity", "تعذر حذف الفرصة"), variant: "destructive", duration: 3500 });
    }
  });

  const updateApplicationMutation = useMutation({
    mutationFn: ({ id, data }) => updateVolunteerApplication(id, data),
    onSuccess: async (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['volunteerApplications'] });
      
      // If approved, check and award badges
      if (variables.data.status === 'approved') {
        const application = applications.find(app => app.id === variables.id);
        if (application) {
          // TODO: award volunteer badges via Firebase
          await checkAndAwardBadges(application.volunteer_id);
        }
      }
      toast({ title: t("Application updated", "تم تحديث الطلب"), description: t("Status saved", "تم حفظ الحالة"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Update volunteer application error", error);
      toast({ title: t("Could not update application", "تعذر تحديث الطلب"), variant: "destructive", duration: 3500 });
    }
  });

  const createShiftMutation = useMutation({
    mutationFn: (data) => createVolunteerShift(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerShifts'] });
      toast({ title: t("Shift created", "تم إنشاء الوردية"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Create shift error", error);
      toast({ title: t("Could not create shift", "تعذر إنشاء الوردية"), variant: "destructive", duration: 3500 });
    }
  });

  const updateShiftMutation = useMutation({
    mutationFn: ({ id, data }) => updateVolunteerShift(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerShifts'] });
      toast({ title: t("Shift updated", "تم تحديث الوردية"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Update shift error", error);
      toast({ title: t("Could not update shift", "تعذر تحديث الوردية"), variant: "destructive", duration: 3500 });
    }
  });

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      category: "event",
      start_date: "",
      end_date: "",
      location: "",
      slots_available: 10,
      skills_required: "",
      status: "open",
      gender_restriction: "mixed"
    });
  };

  const handleEdit = (opportunity) => {
    setEditingOpportunity(opportunity);
    setFormData({
      title_en: opportunity.title_en || "",
      title_ar: opportunity.title_ar || "",
      description_en: opportunity.description_en || "",
      description_ar: opportunity.description_ar || "",
      category: opportunity.category || "event",
      start_date: opportunity.start_date || "",
      end_date: opportunity.end_date || "",
      location: opportunity.location || "",
      slots_available: opportunity.slots_available || 10,
      skills_required: opportunity.skills_required || "",
      status: opportunity.status || "open",
      gender_restriction: opportunity.gender_restriction || "mixed"
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingOpportunity) {
      updateMutation.mutate({ id: editingOpportunity.id, data: { ...formData, status: submitIntent === "draft" ? "draft" : formData.status || "open" } });
    } else {
      createMutation.mutate({ ...formData, status: submitIntent === "draft" ? "draft" : formData.status || "open" });
    }
  };

  const handleDelete = (id) => {
    if (window.confirm(t("Are you sure you want to delete this opportunity?", "هل أنت متأكد من حذف هذه الفرصة؟"))) {
      deleteMutation.mutate(id);
    }
  };

  const saveLoggedHours = async () => {
    if (!viewApplications || loggingHoursFor === null) return;

    const application = applications.find(app => app.id === loggingHoursFor);
    if (!application) return;

    await updateApplicationMutation.mutateAsync({
      id: loggingHoursFor,
      data: { hours_logged: loggedHours }
    });

    // Check and award badges after logging hours
    await checkAndAwardBadges(application.volunteer_id);

    setLoggingHoursFor(null);
    setLoggedHours(0);
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const categoryColors = {
    event: "bg-purple-100 text-purple-700",
    education: "bg-blue-100 text-blue-700",
    community: "bg-green-100 text-green-700",
    youth: "bg-orange-100 text-orange-700",
    general: "bg-gray-100 text-gray-700"
  };

  const statusColors = {
    open: "bg-green-100 text-green-700",
    closed: "bg-red-100 text-red-700",
    full: "bg-yellow-100 text-yellow-700"
  };

  const pendingApps = applications.filter(app => app.status === 'pending');
  const approvedApps = applications.filter(app => app.status === 'approved');
  const rejectedApps = applications.filter(app => app.status === 'rejected');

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
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              {t("Volunteer Management", "إدارة التطوع")}
            </h1>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1">
              {t("Manage volunteer opportunities and applications", "إدارة فرص التطوع والطلبات")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-yellow-100 text-yellow-700 dark:bg-yellow-800 dark:text-yellow-200">
              {t("Pending", "معلق")}: {pendingApps.length}
            </Badge>
            <Badge className="bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200">
              {t("Approved", "مقبول")}: {approvedApps.length}
            </Badge>
            <Badge className="bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200">
              {t("Rejected", "مرفوض")}: {rejectedApps.length}
            </Badge>
          </div>
          <Button
            onClick={() => {
              setEditingOpportunity(null);
              resetForm();
              setIsDialogOpen(true);
            }}
            className="bg-rose-600 hover:bg-rose-700 w-full md:w-auto"
          >
            <Plus className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
            {t("New Opportunity", "فرصة جديدة")}
          </Button>
        </div>

        {/* Volunteer Leaderboard */}
        <VolunteerLeaderboard applications={applications} language={language} />

        {/* Shift Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-rose-600" />
              {t("Shift & Task Management", "إدارة الورديات والمهام")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ShiftManagement
              shifts={volunteerShifts}
              language={language}
              onShiftCreate={(data) => createShiftMutation.mutate(data)}
              onShiftUpdate={(id, data) => updateShiftMutation.mutate({ id, data })}
              userRole="admin"
            />
          </CardContent>
        </Card>

        {/* Opportunities List */}
        {isLoading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-600" />
          </div>
        ) : opportunities.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center p-12">
              <Heart className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-gray-500 text-center">
                {t("No volunteer opportunities yet. Create your first one!", "لا توجد فرص تطوع بعد. قم بإنشاء أول فرصة!")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {opportunities.map((opportunity) => {
              const opportunityApplications = applications.filter(
                app => app.opportunity_id === opportunity.id
              );
              const approvedCount = opportunityApplications.filter(app => app.status === 'approved').length;

              return (
                <Card key={opportunity.id} className="hover:shadow-lg transition-shadow dark:bg-gray-800 dark:border-gray-700">
                  <CardContent className="p-4 md:p-6">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-white break-words">
                                {language === "en" ? opportunity.title_en : opportunity.title_ar || opportunity.title_en}
                              </h3>
                              <Badge className={categoryColors[opportunity.category]}>
                                {opportunity.category}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {(opportunity.gender_restriction === "female" && t("Sisters only", "أخوات فقط")) ||
                                  (opportunity.gender_restriction === "male" && t("Brothers only", "إخوة فقط")) ||
                                  t("Mixed / Everyone", "مختلط / للجميع")}
                              </Badge>
                              <Badge className={statusColors[opportunity.status]}>
                                {opportunity.status}
                              </Badge>
                            </div>

                            <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 mb-3 break-words">
                              {language === "en" ? opportunity.description_en : opportunity.description_ar || opportunity.description_en}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-3 text-xs md:text-sm">
                              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                                <Users className="w-4 h-4 flex-shrink-0" />
                                <span>{approvedCount} / {opportunity.slots_available} {t("volunteers", "متطوعين")}</span>
                              </div>
                              {opportunity.start_date && (
                                <div className="text-gray-600 dark:text-gray-400 break-words">
                                  {t("Start:", "البداية:")} {format(new Date(opportunity.start_date), "MMM d, yyyy")}
                                </div>
                              )}
                              {opportunity.location && (
                                <div className="text-gray-600 dark:text-gray-400 break-words">
                                  {t("Location:", "الموقع:")} {opportunity.location}
                                </div>
                              )}
                            </div>

                            <div className="mt-3">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setViewApplications(opportunity)}
                                className="w-full sm:w-auto dark:border-gray-600 dark:text-gray-300"
                              >
                                <Users className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                                {t("Applications", "الطلبات")} ({opportunityApplications.length})
                              </Button>
                            </div>
                          </div>

                          <div className="flex gap-2 flex-shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(opportunity)}
                              className="dark:text-gray-300"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(opportunity.id)}
                              className="text-red-600 hover:text-red-700 dark:text-red-400"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Create/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingOpportunity 
                  ? t("Edit Volunteer Opportunity", "تعديل فرصة التطوع")
                  : t("Create Volunteer Opportunity", "إنشاء فرصة تطوع")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Title (English)", "العنوان (إنجليزي)")}
                  </label>
                  <Input
                    value={formData.title_en}
                    onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Title (Arabic)", "العنوان (عربي)")}
                  </label>
                  <Input
                    value={formData.title_ar}
                    onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
                    dir="rtl"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Description (English)", "الوصف (إنجليزي)")}
                </label>
                <Textarea
                  value={formData.description_en}
                  onChange={(e) => setFormData({...formData, description_en: e.target.value})}
                  rows={3}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Description (Arabic)", "الوصف (عربي)")}
                </label>
                <Textarea
                  value={formData.description_ar}
                  onChange={(e) => setFormData({...formData, description_ar: e.target.value})}
                  rows={3}
                  dir="rtl"
                />
              </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">
                        {t("Category", "الفئة")}
                      </label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({...formData, category: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="event">{t("Event", "فعالية")}</SelectItem>
                      <SelectItem value="education">{t("Education", "تعليم")}</SelectItem>
                      <SelectItem value="community">{t("Community", "مجتمع")}</SelectItem>
                      <SelectItem value="youth">{t("Youth", "شباب")}</SelectItem>
                      <SelectItem value="general">{t("General", "عام")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">
                        {t("Status", "الحالة")}
                      </label>
                      <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({...formData, status: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">{t("Open", "مفتوح")}</SelectItem>
                      <SelectItem value="closed">{t("Closed", "مغلق")}</SelectItem>
                      <SelectItem value="full">{t("Full", "ممتلئ")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Gender Audience", "الجمهور المستهدف")}
                  </label>
                  <Select
                    value={formData.gender_restriction}
                    onValueChange={(value) => setFormData({ ...formData, gender_restriction: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">{t("Mixed / Everyone", "مختلط / للجميع")}</SelectItem>
                      <SelectItem value="female">{t("Sisters only", "أخوات فقط")}</SelectItem>
                      <SelectItem value="male">{t("Brothers only", "إخوة فقط")}</SelectItem>
                    </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">
                        {t("Gender Audience", "الجمهور المستهدف")}
                      </label>
                      <Select
                        value={formData.gender_restriction}
                        onValueChange={(value) => setFormData({ ...formData, gender_restriction: value })}
                      >
                        <SelectTrigger>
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

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Start Date", "تاريخ البداية")}
                  </label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("End Date", "تاريخ النهاية")}
                  </label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Location", "الموقع")}
                </label>
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  placeholder={t("e.g. Main Hall", "مثال: القاعة الرئيسية")}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Available Slots", "الأماكن المتاحة")}
                </label>
                <Input
                  type="number"
                  value={formData.slots_available}
                  onChange={(e) => setFormData({...formData, slots_available: parseInt(e.target.value)})}
                  min="1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Skills Required (Optional)", "المهارات المطلوبة (اختياري)")}
                </label>
                <Input
                  value={formData.skills_required}
                  onChange={(e) => setFormData({...formData, skills_required: e.target.value})}
                  placeholder={t("e.g. Communication, Organization", "مثال: التواصل، التنظيم")}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-rose-600 hover:bg-rose-700">
                  {editingOpportunity ? t("Update", "تحديث") : t("Create", "إنشاء")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Applications Dialog */}
        <Dialog open={!!viewApplications} onOpenChange={() => setViewApplications(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {t("Volunteer Applications", "طلبات التطوع")} - {viewApplications && (language === "en" ? viewApplications.title_en : viewApplications.title_ar || viewApplications.title_en)}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {applications.filter(app => app.opportunity_id === viewApplications?.id).length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  {t("No applications yet", "لا توجد طلبات بعد")}
                </p>
              ) : (
                applications
                  .filter(app => app.opportunity_id === viewApplications?.id)
                  .map(application => (
                    <Card key={application.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="font-semibold text-gray-900">{application.volunteer_name}</h4>
                              <Badge className={
                                application.status === 'approved' ? "bg-green-100 text-green-700" :
                                application.status === 'pending' ? "bg-yellow-100 text-yellow-700" :
                                "bg-red-100 text-red-700"
                              }>
                                {application.status}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{application.volunteer_email}</p>
                            {application.message && (
                              <p className="text-sm text-gray-700 mb-2">
                                <strong>{t("Message:", "الرسالة:")}</strong> {application.message}
                              </p>
                            )}
                            {application.skills && (
                              <p className="text-sm text-gray-700 mb-2">
                                <strong>{t("Skills:", "المهارات:")}</strong> {application.skills}
                              </p>
                            )}
                            {application.status === 'approved' && (
                              <div className="mt-2">
                                {loggingHoursFor === application.id ? (
                                  <div className="flex items-center gap-2">
                                    <Input
                                      type="number"
                                      value={loggedHours}
                                      onChange={(e) => setLoggedHours(parseInt(e.target.value) || 0)}
                                      className="w-24"
                                      min="0"
                                      placeholder="Hours"
                                    />
                                    <Button size="sm" onClick={saveLoggedHours}>
                                      {t("Save", "حفظ")}
                                    </Button>
                                    <Button 
                                      size="sm" 
                                      variant="outline" 
                                      onClick={() => {
                                        setLoggingHoursFor(null);
                                        setLoggedHours(0);
                                      }}
                                    >
                                      {t("Cancel", "إلغاء")}
                                    </Button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <Badge className="bg-emerald-100 text-emerald-700">
                                      <Clock className="w-3 h-3 mr-1" />
                                      {application.hours_logged || 0} {t("hours logged", "ساعة مسجلة")}
                                    </Badge>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setLoggingHoursFor(application.id);
                                        setLoggedHours(application.hours_logged || 0);
                                      }}
                                    >
                                      {t("Log Hours", "تسجيل الساعات")}
                                    </Button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {application.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => updateApplicationMutation.mutate({
                                    id: application.id,
                                    data: { status: 'approved' }
                                  })}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  <CheckCircle className="w-4 h-4 mr-1" />
                                  {t("Approve", "قبول")}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => updateApplicationMutation.mutate({
                                    id: application.id,
                                    data: { status: 'rejected' }
                                  })}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <XCircle className="w-4 h-4 mr-1" />
                                  {t("Reject", "رفض")}
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
