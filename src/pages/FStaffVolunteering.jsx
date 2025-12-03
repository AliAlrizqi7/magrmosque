import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchVolunteerOpportunities,
  fetchVolunteerApplications,
  createVolunteerOpportunity,
  updateVolunteerOpportunity,
  deleteVolunteerOpportunity,
  updateVolunteerApplication,
} from "@/services/volunteeringService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Heart, Plus, Edit, Trash2, Users, Clock, Check, X } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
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

export default function FStaffVolunteering() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [showDialog, setShowDialog] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState(null);
  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    category: "community_service",
    gender_restriction: "female",
    time_commitment: "",
    slots_available: 5,
    status: "open",
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: opportunities = [] } = useQuery({
    queryKey: ['femaleVolunteerOpportunities'],
    queryFn: () => fetchVolunteerOpportunities({}, 50),
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['femaleVolunteerApplications'],
    queryFn: async () => {
      const allApps = await fetchVolunteerApplications({}, 100);
      const femaleOppIds = opportunities.map(o => o.id);
      return allApps.filter(app => femaleOppIds.includes(app.opportunity_id));
    },
    enabled: opportunities.length > 0,
  });

  const createMutation = useMutation({
    mutationFn: (data) => createVolunteerOpportunity({
      ...data,
      coordinator_id: user.id,
      coordinator_name: user.full_name,
      coordinator_email: user.email,
      slots_filled: 0,
      gender_restriction: data.gender_restriction || "mixed",
    }, user.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['femaleVolunteerOpportunities'] });
      setShowDialog(false);
      resetForm();
      toast({ title: t("Opportunity created", "تم إنشاء الفرصة"), description: t("Saved successfully", "تم الحفظ بنجاح"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Create volunteer opportunity error", error);
      toast({ title: t("Could not create opportunity", "تعذر إنشاء الفرصة"), variant: "destructive", duration: 3500 });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateVolunteerOpportunity(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['femaleVolunteerOpportunities'] });
      setShowDialog(false);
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
      queryClient.invalidateQueries({ queryKey: ['femaleVolunteerOpportunities'] });
      toast({ title: t("Deleted", "تم الحذف"), description: t("Opportunity removed", "تم حذف الفرصة"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Delete volunteer opportunity error", error);
      toast({ title: t("Could not delete opportunity", "تعذر حذف الفرصة"), variant: "destructive", duration: 3500 });
    }
  });

  const applicationMutation = useMutation({
    mutationFn: ({ id, status }) => updateVolunteerApplication(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['femaleVolunteerApplications'] });
      toast({ title: t("Application updated", "تم تحديث الطلب"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Update volunteer application error", error);
      toast({ title: t("Could not update application", "تعذر تحديث الطلب"), variant: "destructive", duration: 3500 });
    }
  });

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      category: "community_service",
      gender_restriction: "female",
      time_commitment: "",
      slots_available: 5,
      status: "open",
    });
    setSubmitIntent("publish");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingOpportunity) {
      updateMutation.mutate({ id: editingOpportunity.id, data: { ...formData, status: submitIntent === "draft" ? "draft" : formData.status || "open" } });
    } else {
      createMutation.mutate({ ...formData, status: submitIntent === "draft" ? "draft" : formData.status || "open" });
    }
  };

  const handleEdit = (opportunity) => {
    setEditingOpportunity(opportunity);
    setFormData({
      title_en: opportunity.title_en,
      title_ar: opportunity.title_ar || "",
      description_en: opportunity.description_en,
      description_ar: opportunity.description_ar || "",
      category: opportunity.category,
      gender_restriction: opportunity.gender_restriction || "mixed",
      time_commitment: opportunity.time_commitment || "",
      slots_available: opportunity.slots_available || 5,
      status: opportunity.status,
    });
    setShowDialog(true);
  };

  const handleDelete = (id) => {
    if (confirm(t("Delete this opportunity?", "حذف هذه الفرصة؟"))) {
      deleteMutation.mutate(id);
    }
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const pendingApplications = applications.filter(app => app.status === 'pending');

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t("Sisters Volunteering", "تطوع الأخوات")}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {t("Manage volunteer opportunities for sisters", "إدارة فرص التطوع للأخوات")}
            </p>
          </div>
          <Button onClick={() => { resetForm(); setShowDialog(true); }} className="bg-amber-600 hover:bg-amber-700">
            <Plus className="w-5 h-5 mr-2" />
            {t("New Opportunity", "فرصة جديدة")}
          </Button>
        </div>

        {/* Pending Applications Alert */}
        {pendingApplications.length > 0 && (
          <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20">
            <CardContent className="p-4">
              <p className="text-yellow-800 dark:text-yellow-300 font-medium">
                {t(
                  `${pendingApplications.length} pending application${pendingApplications.length > 1 ? 's' : ''} awaiting review`,
                  `${pendingApplications.length} طلب تطوع في انتظار المراجعة`
                )}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Opportunities and Applications Grid */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Opportunities */}
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 dark:text-white">
                <Heart className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                {t("Volunteer Opportunities", "فرص التطوع")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {opportunities.length === 0 ? (
                <div className="text-center py-12">
                  <Heart className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    {t("No opportunities yet", "لا توجد فرص بعد")}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {opportunities.map(opp => (
                    <div key={opp.id} className="p-4 border dark:border-gray-700 rounded-lg">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900 dark:text-white mb-1">
                            {language === "en" ? opp.title_en : opp.title_ar || opp.title_en}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-2">
                            {language === "en" ? opp.description_en : opp.description_ar || opp.description_en}
                          </p>
                          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                            <Badge variant="outline" className="dark:border-gray-600">{opp.category}</Badge>
                            <Badge variant="outline" className="dark:border-gray-600">
                              {opp.gender_restriction === "female" ? t("Sisters only", "أخوات فقط") : opp.gender_restriction === "male" ? t("Brothers only", "إخوة فقط") : t("Mixed", "مختلط")}
                            </Badge>
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {opp.slots_filled || 0}/{opp.slots_available || 0}
                            </span>
                            {opp.time_commitment && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {opp.time_commitment}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm" onClick={() => handleEdit(opp)} className="dark:border-gray-600">
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDelete(opp.id)} className="text-red-600 dark:text-red-400">
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pending Applications */}
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 dark:text-white">
                <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                {t("Pending Applications", "الطلبات المعلقة")}
                <Badge className="bg-yellow-100 text-yellow-700 dark:bg-yellow-800 dark:text-yellow-200">
                  {pendingApplications.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingApplications.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    {t("No pending applications", "لا توجد طلبات معلقة")}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingApplications.map(app => (
                    <div key={app.id} className="p-4 border dark:border-gray-700 rounded-lg">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h4 className="font-bold text-gray-900 dark:text-white mb-1">{app.volunteer_name}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{app.volunteer_email}</p>
                          {app.message && (
                            <p className="text-sm text-gray-700 dark:text-gray-300 italic">"{app.message}"</p>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => applicationMutation.mutate({ id: app.id, status: 'approved' })}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 dark:text-red-400"
                            onClick={() => applicationMutation.mutate({ id: app.id, status: 'rejected' })}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Create/Edit Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-2xl dark:bg-gray-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">
                {editingOpportunity ? t("Edit Opportunity", "تعديل الفرصة") : t("Create New Opportunity", "إنشاء فرصة جديدة")}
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
                    onChange={(e) => setFormData({...formData, title_en: e.target.value})}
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
                    onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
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
                  onChange={(e) => setFormData({...formData, description_en: e.target.value})}
                  required
                  className="h-24 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Description (Arabic)", "الوصف (عربي)")}
                </label>
                <Textarea
                  value={formData.description_ar}
                  onChange={(e) => setFormData({...formData, description_ar: e.target.value})}
                  className="h-24 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Category", "التصنيف")}
                  </label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                    <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="community_service">{t("Community Service", "خدمة المجتمع")}</SelectItem>
                      <SelectItem value="education">{t("Education", "تعليم")}</SelectItem>
                      <SelectItem value="event">{t("Event", "فعالية")}</SelectItem>
                      <SelectItem value="fundraising">{t("Fundraising", "جمع تبرعات")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Time Commitment", "الالتزام الزمني")}
                  </label>
                  <Input
                    value={formData.time_commitment}
                    onChange={(e) => setFormData({...formData, time_commitment: e.target.value})}
                    placeholder="e.g., 2 hours/week"
                    className="dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Slots Available", "العدد المطلوب")}
                  </label>
                  <Input
                    type="number"
                    value={formData.slots_available}
                    onChange={(e) => setFormData({...formData, slots_available: parseInt(e.target.value)})}
                    required
                    className="dark:bg-gray-700 dark:text-white"
                  />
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
                        className="bg-amber-600 hover:bg-amber-700"
                        onClick={() => setSubmitIntent("publish")}
                        disabled={createMutation.isPending || updateMutation.isPending}
                      >
                        {createMutation.isPending || updateMutation.isPending
                          ? t("Saving...", "جاري الحفظ...")
                          : editingOpportunity ? t("Update", "تحديث") : t("Create", "إنشاء")}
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
