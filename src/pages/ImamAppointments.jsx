import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchAppointments, updateAppointment } from "@/services/appointmentsService";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User, Video, MapPin, Check, X, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function ImamAppointments() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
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

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['imamAppointments'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchAppointments({ imam_id: user.id }, 100);
    },
    enabled: !!user,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateAppointment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamAppointments'] });
      setIsDialogOpen(false);
      setSelectedAppointment(null);
      setAdminNotes("");
      setMeetingLink("");
      toast({
        title: t("Appointment updated", "تم تحديث الموعد"),
        duration: 2500,
      });
    },
    onError: (error) => {
      console.error("Update appointment error", error);
      toast({
        title: t("Could not update appointment", "تعذر تحديث الموعد"),
        description: t("Please try again.", "يرجى المحاولة مرة أخرى."),
        variant: "destructive",
        duration: 4000,
      });
    }
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleApprove = (appointment) => {
    setSelectedAppointment(appointment);
    setAdminNotes(appointment.admin_notes || "");
    setMeetingLink(appointment.meeting_link || "");
    setIsDialogOpen(true);
  };

  const handleSubmitApproval = () => {
    if (!selectedAppointment) return;
    
    updateMutation.mutate({
      id: selectedAppointment.id,
      data: {
        status: 'approved',
        admin_notes: adminNotes,
        meeting_link: selectedAppointment.meeting_type === 'online' ? meetingLink : null
      }
    });
  };

  const handleReject = (appointmentId) => {
    if (confirm(t("Reject this appointment?", "رفض هذا الموعد؟"))) {
      updateMutation.mutate({
        id: appointmentId,
        data: { status: 'cancelled' }
      });
    }
  };

  const handleComplete = (appointmentId) => {
    updateMutation.mutate({
      id: appointmentId,
      data: { status: 'completed' }
    });
  };

  const filteredAppointments = appointments.filter(a => {
    if (filterStatus === "all") return true;
    return a.status === filterStatus;
  });

  const statusColors = {
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-green-100 text-green-700",
    rescheduled: "bg-blue-100 text-blue-700",
    cancelled: "bg-red-100 text-red-700",
    completed: "bg-gray-100 text-gray-700",
  };

  const pendingCount = appointments.filter(a => a.status === 'pending').length;

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t("Appointment Requests", "طلبات المواعيد")}
          </h1>
          <p className="text-gray-600">
            {t("Review and manage appointment requests from community members", "مراجعة وإدارة طلبات المواعيد من أعضاء المجتمع")}
          </p>
        </div>

        {/* Filter Tabs */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={filterStatus === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterStatus("all")}
                className={filterStatus === "all" ? "bg-emerald-600" : ""}
              >
                {t("All", "الكل")} ({appointments.length})
              </Button>
              <Button
                variant={filterStatus === "pending" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterStatus("pending")}
                className={filterStatus === "pending" ? "bg-yellow-600" : ""}
              >
                {t("Pending", "معلق")} ({pendingCount})
              </Button>
              <Button
                variant={filterStatus === "approved" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterStatus("approved")}
                className={filterStatus === "approved" ? "bg-green-600" : ""}
              >
                {t("Approved", "موافق عليه")}
              </Button>
              <Button
                variant={filterStatus === "completed" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterStatus("completed")}
              >
                {t("Completed", "مكتمل")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Appointments List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-6 bg-gray-200 rounded mb-3 w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredAppointments.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Calendar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">
                {t("No appointments found", "لم يتم العثور على مواعيد")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredAppointments.map(appointment => (
              <Card key={appointment.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 mb-1">
                            {appointment.topic}
                          </h3>
                          <div className={`flex items-center gap-2 text-gray-600 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <User className="w-4 h-4" />
                            <span>{appointment.member_name}</span>
                          </div>
                        </div>
                        <Badge className={statusColors[appointment.status]}>
                          {t(appointment.status, appointment.status)}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          <Calendar className="w-4 h-4" />
                          <span>{format(new Date(appointment.requested_date), "MMM d, yyyy 'at' h:mm a")}</span>
                        </div>
                        <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          <Clock className="w-4 h-4" />
                          <span>{appointment.duration_minutes} {t("minutes", "دقائق")}</span>
                        </div>
                        <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          {appointment.meeting_type === 'online' ? (
                            <>
                              <Video className="w-4 h-4" />
                              <span>{t("Online", "عبر الإنترنت")}</span>
                            </>
                          ) : (
                            <>
                              <MapPin className="w-4 h-4" />
                              <span>{t("In Person", "شخصياً")}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {appointment.notes && (
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <p className="text-xs font-semibold text-gray-700 mb-1">
                            {t("Member Notes:", "ملاحظات العضو:")}
                          </p>
                          <p className="text-sm text-gray-600">{appointment.notes}</p>
                        </div>
                      )}

                      {appointment.admin_notes && (
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <p className="text-xs font-semibold text-blue-900 mb-1">
                            {t("Your Notes:", "ملاحظاتك:")}
                          </p>
                          <p className="text-sm text-blue-700">{appointment.admin_notes}</p>
                        </div>
                      )}

                      {appointment.meeting_link && (
                        <Button variant="outline" asChild>
                          <a href={appointment.meeting_link} target="_blank" rel="noopener noreferrer">
                            <Video className="w-4 h-4 mr-2" />
                            {t("Join Meeting", "انضم للاجتماع")}
                          </a>
                        </Button>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      {appointment.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => handleApprove(appointment)}
                          >
                            <Check className="w-4 h-4 mr-2" />
                            {t("Approve", "موافقة")}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleReject(appointment.id)}
                          >
                            <X className="w-4 h-4 mr-2" />
                            {t("Reject", "رفض")}
                          </Button>
                        </>
                      )}
                      {appointment.status === 'approved' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleComplete(appointment.id)}
                        >
                          <Check className="w-4 h-4 mr-2" />
                          {t("Mark Complete", "تحديد كمكتمل")}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Approval Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t("Approve Appointment", "الموافقة على الموعد")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Notes for Member (Optional)", "ملاحظات للعضو (اختياري)")}
                </label>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder={t("Any additional information for the member...", "أي معلومات إضافية للعضو...")}
                  className="h-24"
                />
              </div>

              {selectedAppointment?.meeting_type === 'online' && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Online Meeting Link", "رابط الاجتماع عبر الإنترنت")}
                  </label>
                  <Input
                    value={meetingLink}
                    onChange={(e) => setMeetingLink(e.target.value)}
                    placeholder="https://zoom.us/j/..."
                  />
                </div>
              )}

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button 
                  className="bg-green-600 hover:bg-green-700" 
                  onClick={handleSubmitApproval}
                  disabled={updateMutation.isPending}
                >
                  <Check className="w-4 h-4 mr-2" />
                  {t("Approve Appointment", "الموافقة على الموعد")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
