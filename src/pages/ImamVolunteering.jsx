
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Heart, Plus, Edit, Trash2, Users, CheckCircle, XCircle, Clock } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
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
import VolunteerLeaderboard from "../components/volunteer/VolunteerLeaderboard";

export default function ImamVolunteering() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState(null);
  const [viewApplications, setViewApplications] = useState(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    category: "education",
    required_skills: "",
    time_commitment: "",
    start_date: "",
    end_date: "",
    slots_available: 10,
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

  const { data: myOpportunities = [] } = useQuery({
    queryKey: ['imamVolunteerOpportunities'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchVolunteerOpportunities({ coordinator_id: user.id }, 50);
    },
    enabled: !!user,
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['volunteerApplications'],
    queryFn: () => fetchVolunteerApplications({}, 200),
  });

  const createMutation = useMutation({
    mutationFn: (data) => createVolunteerOpportunity(data, user?.id || null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamVolunteerOpportunities'] });
      setIsDialogOpen(false);
      resetForm();
      toast({ title: t("Opportunity created", "تم إنشاء الفرصة"), description: t("Saved successfully", "تم الحفظ بنجاح") });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateVolunteerOpportunity(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamVolunteerOpportunities'] });
      setIsDialogOpen(false);
      setEditingOpportunity(null);
      resetForm();
      toast({ title: t("Opportunity updated", "تم تحديث الفرصة"), description: t("Changes saved", "تم حفظ التغييرات") });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteVolunteerOpportunity(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamVolunteerOpportunities'] });
      toast({ title: t("Deleted", "تم الحذف"), description: t("Opportunity removed", "تم حذف الفرصة") });
    },
  });

  const updateApplicationMutation = useMutation({
    mutationFn: ({ id, data }) => updateVolunteerApplication(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerApplications'] });
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const resetForm = () => {
    setFormData({
      title_en: "",
      title_ar: "",
      description_en: "",
      description_ar: "",
      category: "education",
      required_skills: "",
      time_commitment: "",
      start_date: "",
      end_date: "",
      slots_available: 10,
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
      category: opportunity.category || "education",
      required_skills: opportunity.required_skills?.join(", ") || "",
      time_commitment: opportunity.time_commitment || "",
      start_date: opportunity.start_date || "",
      end_date: opportunity.end_date || "",
      slots_available: opportunity.slots_available || 10,
      status: opportunity.status || "open",
      gender_restriction: opportunity.gender_restriction || "mixed"
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) return;

    const dataToSubmit = {
      ...formData,
      required_skills: formData.required_skills.split(',').map(s => s.trim()).filter(Boolean),
      coordinator_id: user.id,
      coordinator_name: user.full_name
    };

    if (editingOpportunity) {
      updateMutation.mutate({ id: editingOpportunity.id, data: dataToSubmit });
    } else {
      createMutation.mutate(dataToSubmit);
    }
  };

  const handleApplicationAction = (applicationId, status) => {
    updateApplicationMutation.mutate({
      id: applicationId,
      data: { status }
    });
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {t("إدارة التطوع", "Volunteer Management")}
            </h1>
            <p className="text-gray-600">
              {t("إنشاء وإدارة فرص التطوع", "Create and manage volunteer opportunities")}
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setEditingOpportunity(null);
              resetForm();
            }
          }}>
            <DialogTrigger asChild>
              <Button className="bg-rose-600 hover:bg-rose-700">
                <Plus className="w-5 h-5 mr-2" />
                {t("فرصة جديدة", "New Opportunity")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingOpportunity ? t("تعديل الفرصة", "Edit Opportunity") : t("إنشاء فرصة جديدة", "Create New Opportunity")}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("العنوان (إنجليزي)", "Title (English)")}
                    </label>
                    <Input
                      value={formData.title_en}
                      onChange={(e) => setFormData({...formData, title_en: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("العنوان (عربي)", "Title (Arabic)")}
                    </label>
                    <Input
                      value={formData.title_ar}
                      onChange={(e) => setFormData({...formData, title_ar: e.target.value})}
                      dir="rtl"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("الوصف (إنجليزي)", "Description (English)")}
                    </label>
                    <Textarea
                      value={formData.description_en}
                      onChange={(e) => setFormData({...formData, description_en: e.target.value})}
                      className="h-24"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("الوصف (عربي)", "Description (Arabic)")}
                    </label>
                    <Textarea
                      value={formData.description_ar}
                      onChange={(e) => setFormData({...formData, description_ar: e.target.value})}
                      className="h-24"
                      dir="rtl"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("الفئة", "Category")}
                    </label>
                    <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="education">{t("تعليمي", "Education")}</SelectItem>
                        <SelectItem value="community_service">{t("خدمة مجتمعية", "Community Service")}</SelectItem>
                        <SelectItem value="events">{t("فعاليات", "Events")}</SelectItem>
                        <SelectItem value="youth">{t("شبابي", "Youth")}</SelectItem>
                        <SelectItem value="other">{t("أخرى", "Other")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("الالتزام الزمني", "Time Commitment")}
                    </label>
                    <Input
                      value={formData.time_commitment}
                      onChange={(e) => setFormData({...formData, time_commitment: e.target.value})}
                      placeholder={t("مثال: 2 ساعات/أسبوع", "e.g., 2 hours/week")}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("المقاعد المتاحة", "Slots Available")}
                    </label>
                    <Input
                      type="number"
                      value={formData.slots_available}
                      onChange={(e) => setFormData({...formData, slots_available: parseInt(e.target.value)})}
                      min="1"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("المهارات المطلوبة (مفصولة بفواصل)", "Required Skills (comma separated)")}
                  </label>
                  <Input
                    value={formData.required_skills}
                    onChange={(e) => setFormData({...formData, required_skills: e.target.value})}
                    placeholder={t("مثال: التنظيم، التواصل، التقنية", "e.g., Organization, Communication, Technical")}
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("تاريخ البدء", "Start Date")}
                    </label>
                    <Input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("تاريخ الانتهاء", "End Date")}
                    </label>
                    <Input
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("الحالة", "Status")}
                    </label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">{t("مسودة", "Draft")}</SelectItem>
                      <SelectItem value="open">{t("مفتوح", "Open")}</SelectItem>
                      <SelectItem value="closed">{t("مغلق", "Closed")}</SelectItem>
                      <SelectItem value="completed">{t("مكتمل", "Completed")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                      {t("الجمهور المستهدف", "Gender Audience")}
                    </label>
                    <Select value={formData.gender_restriction} onValueChange={(value) => setFormData({ ...formData, gender_restriction: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mixed">{t("مختلط / للجميع", "Mixed / Everyone")}</SelectItem>
                        <SelectItem value="female">{t("أخوات فقط", "Sisters only")}</SelectItem>
                        <SelectItem value="male">{t("إخوة فقط", "Brothers only")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    {t("إلغاء", "Cancel")}
                  </Button>
                  <Button type="submit" className="bg-rose-600 hover:bg-rose-700">
                    {editingOpportunity ? t("تحديث", "Update") : t("إنشاء", "Create")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Volunteer Leaderboard */}
        <VolunteerLeaderboard applications={applications} language={language} />

        {/* Opportunities List */}
        <div className="space-y-4">
          {myOpportunities.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Heart className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 mb-4">
                  {t("لم تقم بإنشاء أي فرص تطوع بعد", "You haven't created any volunteer opportunities yet")}
                </p>
                <Button className="bg-rose-600 hover:bg-rose-700" onClick={() => setIsDialogOpen(true)}>
                  <Plus className="w-5 h-5 mr-2" />
                  {t("إنشاء فرصة", "Create Opportunity")}
                </Button>
              </CardContent>
            </Card>
          ) : (
            myOpportunities.map(opportunity => {
              const opportunityApplications = applications.filter(app => app.opportunity_id === opportunity.id);
              const pendingCount = opportunityApplications.filter(app => app.status === 'pending').length;

              return (
                <Card key={opportunity.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">
                          {language === "en" ? opportunity.title_en : opportunity.title_ar || opportunity.title_en}
                        </h3>
                        <p className="text-gray-600 mb-2">
                          {language === "en" ? opportunity.description_en : opportunity.description_ar || opportunity.description_en}
                        </p>
                        <div className="flex flex-wrap gap-2 text-sm mb-3">
                          <Badge variant="outline">{opportunity.category}</Badge>
                          <Badge variant="outline">
                            {(opportunity.gender_restriction === "female" && t("أخوات فقط", "Sisters only")) ||
                             (opportunity.gender_restriction === "male" && t("إخوة فقط", "Brothers only")) ||
                             t("مختلط / للجميع", "Mixed / Everyone")}
                          </Badge>
                          <Badge className={
                            opportunity.status === 'open' ? "bg-green-100 text-green-700" :
                            opportunity.status === 'closed' ? "bg-red-100 text-red-700" :
                            opportunity.status === 'completed' ? "bg-blue-100 text-blue-700" :
                            "bg-gray-100 text-gray-700"
                          }>
                            {opportunity.status}
                          </Badge>
                          <span className="text-gray-600">
                            {opportunity.slots_filled || 0}/{opportunity.slots_available} {t("مقاعد", "slots")}
                          </span>
                          {pendingCount > 0 && (
                            <Badge className="bg-yellow-100 text-yellow-700">
                              {pendingCount} {t("معلق", "pending")}
                            </Badge>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => setViewApplications(opportunity)}>
                            <Users className="w-4 h-4 mr-2" />
                            {t("الطلبات", "Applications")} ({opportunityApplications.length})
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleEdit(opportunity)}>
                            <Edit className="w-4 h-4 mr-2" />
                            {t("تعديل", "Edit")}
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-red-600 hover:text-red-700"
                            onClick={() => {
                              if (confirm(t("حذف هذه الفرصة؟", "Delete this opportunity?"))) {
                                deleteMutation.mutate(opportunity.id);
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            {t("حذف", "Delete")}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Applications Dialog */}
        <Dialog open={!!viewApplications} onOpenChange={(open) => !open && setViewApplications(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {t("طلبات التطوع", "Volunteer Applications")}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {viewApplications && applications.filter(app => app.opportunity_id === viewApplications.id).length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  {t("لا توجد طلبات", "No applications yet")}
                </p>
              ) : (
                viewApplications && applications.filter(app => app.opportunity_id === viewApplications.id).map(application => (
                  <Card key={application.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-rose-100 rounded-full flex items-center justify-center">
                              <span className="text-rose-700 font-bold">
                                {application.volunteer_name?.[0]?.toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">{application.volunteer_name}</h4>
                              <p className="text-sm text-gray-600">{application.volunteer_email}</p>
                            </div>
                            <Badge className={
                              application.status === 'approved' ? "bg-green-100 text-green-700" :
                              application.status === 'rejected' ? "bg-red-100 text-red-700" :
                              "bg-yellow-100 text-yellow-700"
                            }>
                              {application.status}
                            </Badge>
                          </div>

                          <div className="space-y-2 text-sm">
                            <p className="text-gray-700">
                              <strong>{t("الرسالة:", "Message:")}</strong> {application.message}
                            </p>
                            {application.skills && application.skills.length > 0 && (
                              <div>
                                <strong>{t("المهارات:", "Skills:")}</strong>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {application.skills.map((skill, idx) => (
                                    <Badge key={idx} variant="outline" className="text-xs">{skill}</Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                            <p className="text-gray-600">
                              <strong>{t("التوفر:", "Availability:")}</strong> {application.availability}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          {application.status === 'pending' && (
                            <>
                              <Button 
                                size="sm" 
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => handleApplicationAction(application.id, 'approved')}
                              >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                {t("قبول", "Approve")}
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => handleApplicationAction(application.id, 'rejected')}
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                {t("رفض", "Reject")}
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
