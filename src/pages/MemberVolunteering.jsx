
import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchVolunteerOpportunities,
  fetchVolunteerApplications,
  fetchVolunteerShifts,
  createVolunteerApplication,
  updateVolunteerShift,
} from "@/services/volunteeringService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Heart, Users, Clock, Calendar, CheckCircle, Trophy } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import VolunteerOnboarding from "../components/volunteer/VolunteerOnboarding";
import { useToast } from "@/components/ui/use-toast";

export default function MemberVolunteering() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    message: "",
    skills: "",
    availability: ""
  });

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
      
      // Check if user needs onboarding
      const hasSeenOnboarding = localStorage.getItem(`volunteer_onboarding_completed_${currentUser.id}`);
      if (!hasSeenOnboarding) {
        setShowOnboarding(true);
      }
    };
    fetchUser();
  }, []);

  const { data: opportunities = [], error: opportunitiesError, isLoading: oppLoading } = useQuery({
    queryKey: ['volunteerOpportunities'],
    queryFn: () => fetchVolunteerOpportunities({ status: 'open' }, 50),
  });

  const { data: myApplications = [] } = useQuery({
    queryKey: ['myApplications'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchVolunteerApplications({ volunteer_id: user.id }, 50);
    },
    enabled: !!user,
  });

  const { data: volunteerShifts = [] } = useQuery({
    queryKey: ['availableShifts'],
    queryFn: () => fetchVolunteerShifts({ status: 'open' }, 50),
  });

  const applyMutation = useMutation({
    mutationFn: (data) => createVolunteerApplication(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myApplications'] });
      setIsDialogOpen(false);
      setSelectedOpportunity(null);
      setFormData({ message: "", skills: "", availability: "" });
      toast({ title: t("Application submitted", "تم إرسال الطلب"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Create volunteer application error", error);
      toast({ title: t("Could not submit application", "تعذر إرسال الطلب"), variant: "destructive", duration: 3500 });
    }
  });

  const signUpForShiftMutation = useMutation({
    mutationFn: async ({ shiftId }) => {
      if (!user) throw new Error("User not authenticated.");

      const shift = volunteerShifts.find(s => s.id === shiftId);
      if (!shift) throw new Error("Shift not found");
      
      const updatedVolunteers = [
        ...(shift.assigned_volunteers || []),
        {
          volunteer_id: user.id,
          volunteer_name: user.full_name,
          checked_in: false,
          checked_out: false,
          hours_worked: 0
        }
      ];

      const newSlotsFilled = (shift.slots_filled || 0) + 1;
      const newStatus = newSlotsFilled >= shift.slots_available ? 'full' : 'open';

      return await updateVolunteerShift(shiftId, {
        assigned_volunteers: updatedVolunteers,
        slots_filled: newSlotsFilled,
        status: newStatus
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['availableShifts'] });
      toast({ title: t("Signed up for shift", "تم التسجيل في الوردية"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Sign up shift error", error);
      toast({ title: t("Could not sign up for shift", "تعذر التسجيل في الوردية"), variant: "destructive", duration: 3500 });
    }
  });

  const handleOnboardingComplete = () => {
    if (user) {
      localStorage.setItem(`volunteer_onboarding_completed_${user.id}`, 'true');
    }
    setShowOnboarding(false);
  };

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;
  const audienceLabel = (aud) => {
    if (aud === "female") return t("Sisters only", "أخوات فقط");
    if (aud === "male") return t("Brothers only", "إخوة فقط");
    return t("Mixed / Everyone", "مختلط / للجميع");
  };

  const handleApply = (opportunity) => {
    setSelectedOpportunity(opportunity);
    setIsDialogOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user || !selectedOpportunity) return;

    applyMutation.mutate({
      opportunity_id: selectedOpportunity.id,
      volunteer_id: user.id,
      volunteer_name: user.full_name,
      volunteer_email: user.email,
      volunteer_phone: user.phone || "",
      message: formData.message,
      skills: formData.skills.split(',').map(s => s.trim()).filter(Boolean),
      availability: formData.availability,
      status: "pending"
    });
  };

  const hasApplied = (opportunityId) => {
    return myApplications.some(app => app.opportunity_id === opportunityId);
  };

  const hasSignedUp = (shiftId) => {
    const shift = volunteerShifts.find(s => s.id === shiftId);
    return shift?.assigned_volunteers?.some(v => v.volunteer_id === user?.id);
  };

  const totalHoursLogged = myApplications.reduce((sum, app) => sum + (app.hours_logged || 0), 0);
  const approvedApplications = myApplications.filter(app => app.status === 'approved').length;

  const filteredOpportunities = opportunities.filter((opp) => {
    const aud = (opp.gender_restriction || "mixed").toLowerCase();
    const gender = (user?.gender || "").toLowerCase();
    if (!gender && aud !== "mixed" && aud !== "") return false; // guests see mixed only
    if (gender === "male" && aud === "female") return false;
    if (gender === "female" && aud === "male") return false;
    return true;
  });

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      {showOnboarding && user && (
        <VolunteerOnboarding
          user={user}
          language={language}
          onComplete={handleOnboardingComplete}
        />
      )}
      
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-600 via-pink-600 to-rose-700 p-8 md:p-12 shadow-2xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full -ml-48 -mb-48" />
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <Heart className="w-10 h-10 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-white">
                  {t("Volunteer Opportunities", "فرص التطوع")}
                </h1>
                <p className="text-rose-50 text-lg">
                  {t("Make a difference in your community", "أحدث فرقًا في مجتمعك")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-100 rounded-lg flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-rose-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{totalHoursLogged}</p>
                  <p className="text-sm text-gray-600">{t("Hours Volunteered", "ساعات التطوع")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{approvedApplications}</p>
                  <p className="text-sm text-gray-600">{t("Active Projects", "المشاريع النشطة")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{myApplications.length}</p>
                  <p className="text-sm text-gray-600">{t("Applications", "التطبيقات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Available Shifts */}
        {volunteerShifts.length > 0 && (
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <Clock className="w-5 h-5" />
                {t("Available Shifts", "الورديات المتاحة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                {volunteerShifts.map(shift => {
                  const signedUp = hasSignedUp(shift.id);
                  
                  return (
                    <div key={shift.id} className="p-4 bg-white rounded-lg border-2 border-blue-200">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-bold text-gray-900">{shift.shift_title}</h4>
                          <p className="text-sm text-gray-600">{shift.shift_description}</p>
                        </div>
                        {signedUp && (
                          <Badge className="bg-green-100 text-green-700">
                            {t("Signed Up", "مسجل")}
                          </Badge>
                        )}
                      </div>
                      <div className="space-y-2 text-sm text-gray-600 mb-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(shift.shift_date), "MMM d, yyyy")}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          {shift.start_time} - {shift.end_time}
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          {shift.slots_filled} / {shift.slots_available} {t("volunteers", "متطوعين")}
                        </div>
                      </div>
                      {!signedUp && shift.status !== 'full' && (
                        <Button
                          className="w-full bg-blue-600 hover:bg-blue-700"
                          size="sm"
                          onClick={() => signUpForShiftMutation.mutate({ shiftId: shift.id })}
                          disabled={signUpForShiftMutation.isLoading}
                        >
                          {t("Sign Up", "التسجيل")}
                        </Button>
                      )}
                      {shift.status === 'full' && (
                        <Button
                          className="w-full"
                          variant="outline"
                          size="sm"
                          disabled
                        >
                          {t("Full", "ممتلئ")}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Opportunities List */}
        <div className="grid lg:grid-cols-2 gap-6">
          {opportunitiesError ? (
            <Card className="lg:col-span-2">
              <CardContent className="p-8 text-center text-red-600">
                {t("Failed to load opportunities.", "فشل تحميل الفرص.")}
              </CardContent>
            </Card>
          ) : oppLoading ? (
            <Card className="lg:col-span-2">
              <CardContent className="p-8 text-center text-gray-500">
                {t("Loading opportunities...", "جاري تحميل الفرص...")}
              </CardContent>
            </Card>
          ) : filteredOpportunities.length === 0 ? (
            <Card className="lg:col-span-2">
              <CardContent className="p-8 text-center text-gray-500">
                {t("No matching opportunities right now", "لا توجد فرص مناسبة حالياً")}
              </CardContent>
            </Card>
          ) : filteredOpportunities.map(opportunity => {
            const applied = hasApplied(opportunity.id);
            const application = myApplications.find(app => app.opportunity_id === opportunity.id);
            
            return (
              <Card key={opportunity.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-2">
                        {language === "en" ? opportunity.title_en : opportunity.title_ar || opportunity.title_en}
                      </CardTitle>
                      <div className="flex gap-2 flex-wrap">
                        <Badge className="bg-rose-100 text-rose-700 mb-2">
                          {opportunity.category}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {audienceLabel(opportunity.gender_restriction || "mixed")}
                        </Badge>
                      </div>
                    </div>
                    {applied && (
                      <Badge className={
                        application?.status === 'approved' ? "bg-green-100 text-green-700" :
                        application?.status === 'rejected' ? "bg-red-100 text-red-700" :
                        "bg-yellow-100 text-yellow-700"
                      }>
                        {application?.status}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-700">
                    {language === "en" ? opportunity.description_en : opportunity.description_ar || opportunity.description_en}
                  </p>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Clock className="w-4 h-4" />
                      <span>{opportunity.time_commitment}</span>
                    </div>
                    {opportunity.start_date && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {format(new Date(opportunity.start_date), "MMM d")}
                          {opportunity.end_date && ` - ${format(new Date(opportunity.end_date), "MMM d, yyyy")}`}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-gray-600">
                      <Users className="w-4 h-4" />
                      <span>
                        {opportunity.slots_available - opportunity.slots_filled} {t("spots left", "مقاعد متبقية")}
                      </span>
                    </div>
                  </div>

                  {opportunity.required_skills && opportunity.required_skills.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-gray-700 mb-2">{t("Required Skills:", "المهارات المطلوبة:")}</p>
                      <div className="flex flex-wrap gap-2">
                        {opportunity.required_skills.map((skill, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {applied ? (
                    <Button variant="outline" className="w-full" disabled>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      {t("Applied", "تم التقديم")}
                    </Button>
                  ) : (
                    <Button 
                      className="w-full bg-rose-600 hover:bg-rose-700"
                      onClick={() => handleApply(opportunity)}
                    >
                      <Heart className="w-4 h-4 mr-2" />
                      {t("Apply Now", "قدم الآن")}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Application Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t("Apply to Volunteer", "التقديم للتطوع")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Why do you want to volunteer for this opportunity?", "لماذا تريد التطوع لهذه الفرصة؟")}
                </label>
                <Textarea
                  value={formData.message}
                  onChange={(e) => setFormData({...formData, message: e.target.value})}
                  className="h-24"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Your Skills (comma separated)", "مهاراتك (مفصولة بفواصل)")}
                </label>
                <Input
                  value={formData.skills}
                  onChange={(e) => setFormData({...formData, skills: e.target.value})}
                  placeholder={t("e.g., Teaching, Organization, Technical", "مثال: التدريس، التنظيم، التقني")}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Your Availability", "توفرك")}
                </label>
                <Input
                  value={formData.availability}
                  onChange={(e) => setFormData({...formData, availability: e.target.value})}
                  placeholder={t("e.g., Weekends, Evenings", "مثال: عطلات نهاية الأسبوع، المساء")}
                  required
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-rose-600 hover:bg-rose-700">
                  {t("Submit Application", "إرسال الطلب")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
