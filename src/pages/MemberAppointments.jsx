import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchAppointments, createAppointment, updateAppointment } from "@/services/appointmentsService";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/firebase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Plus, X, User, Video, MapPin } from "lucide-react";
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
import { useToast } from "@/components/ui/use-toast";

export default function MemberAppointments() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    imam_id: "",
    requested_date: "",
    duration_minutes: 10,
    topic: "",
    notes: "",
    meeting_type: "in_person"
  });

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['myAppointments'],
    queryFn: async () => {
      if (!user) return [];
      return await fetchAppointments({ member_id: user.id }, 50);
    },
    enabled: !!user,
  });

  const { data: imams = [] } = useQuery({
    queryKey: ['imams'],
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, "users"), where("role", "in", ["imam", "staff"])));
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => createAppointment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myAppointments'] });
      setIsDialogOpen(false);
      setFormData({
        imam_id: "",
        requested_date: "",
        duration_minutes: 10,
        topic: "",
        notes: "",
        meeting_type: "in_person"
      });
      toast({
        title: t("Appointment requested", "تم إرسال طلب الموعد"),
        description: t("You will be notified once it is reviewed.", "سيتم إشعارك عند المراجعة."),
        duration: 3000,
      });
    },
    onError: (error) => {
      console.error("Create appointment error", error);
      toast({
        title: t("Could not book appointment", "تعذر حجز الموعد"),
        description: t("Please try again or contact support.", "يرجى المحاولة مرة أخرى أو التواصل مع الدعم."),
        variant: "destructive",
        duration: 4000,
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => updateAppointment(id, { status: 'cancelled' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myAppointments'] });
      toast({
        title: t("Appointment cancelled", "تم إلغاء الموعد"),
        duration: 2500,
      });
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) return;
    if (!formData.imam_id) {
      toast({
        title: t("Select an imam or staff member", "اختر إماماً أو موظفاً"),
        variant: "destructive",
        duration: 2500,
      });
      return;
    }

    const selectedImam = imams.find(i => i.id === formData.imam_id);
    
    createMutation.mutate({
      ...formData,
      member_id: user.id,
      member_name: user.full_name,
      imam_name: selectedImam?.full_name || "",
      status: "pending"
    });
  };

  const statusColors = {
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-green-100 text-green-700",
    rescheduled: "bg-blue-100 text-blue-700",
    cancelled: "bg-red-100 text-red-700",
    completed: "bg-gray-100 text-gray-700",
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {t("My Appointments", "مواعيدي")}
            </h1>
            <p className="text-gray-600">
              {t("Book and manage appointments with imams and staff", "احجز وأدر المواعيد مع الأئمة والموظفين")}
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="w-5 h-5 mr-2" />
                {t("New Appointment", "موعد جديد")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{t("Book New Appointment", "حجز موعد جديد")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Select Imam/Staff", "اختر الإمام/الموظف")}
                  </label>
                  <Select value={formData.imam_id} onValueChange={(value) => setFormData({...formData, imam_id: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("Choose imam or staff member", "اختر إمام أو موظف")} />
                    </SelectTrigger>
                    <SelectContent>
                      {imams.map(imam => (
                        <SelectItem key={imam.id} value={imam.id}>
                          {imam.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Date & Time", "التاريخ والوقت")}
                  </label>
                  <Input
                    type="datetime-local"
                    value={formData.requested_date}
                    onChange={(e) => setFormData({...formData, requested_date: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Duration", "المدة")}
                  </label>
                  <Select value={formData.duration_minutes.toString()} onValueChange={(value) => setFormData({...formData, duration_minutes: parseInt(value)})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 {t("minutes", "دقائق")}</SelectItem>
                      <SelectItem value="10">10 {t("minutes", "دقائق")}</SelectItem>
                      <SelectItem value="15">15 {t("minutes", "دقائق")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Meeting Type", "نوع الاجتماع")}
                  </label>
                  <Select value={formData.meeting_type} onValueChange={(value) => setFormData({...formData, meeting_type: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in_person">{t("In Person", "شخصياً")}</SelectItem>
                      <SelectItem value="online">{t("Online", "عبر الإنترنت")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Topic", "الموضوع")}
                  </label>
                  <Input
                    value={formData.topic}
                    onChange={(e) => setFormData({...formData, topic: e.target.value})}
                    placeholder={t("Brief topic or reason", "موضوع مختصر أو سبب")}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Additional Notes", "ملاحظات إضافية")}
                  </label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    placeholder={t("Any additional details...", "أي تفاصيل إضافية...")}
                    className="h-24"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    {t("Cancel", "إلغاء")}
                  </Button>
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={createMutation.isPending}>
                    {t("Book Appointment", "حجز موعد")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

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
        ) : appointments.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Calendar className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500 mb-4">
                {t("No appointments scheduled", "لا توجد مواعيد مجدولة")}
              </p>
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setIsDialogOpen(true)}>
                <Plus className="w-5 h-5 mr-2" />
                {t("Book Your First Appointment", "احجز موعدك الأول")}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {appointments.map(appointment => (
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
                            <span>{t("With", "مع")} {appointment.imam_name}</span>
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
                        <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                          {appointment.notes}
                        </p>
                      )}

                      {appointment.admin_notes && (
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <p className="text-xs font-semibold text-blue-900 mb-1">
                            {t("Staff Notes:", "ملاحظات الموظفين:")}
                          </p>
                          <p className="text-sm text-blue-700">{appointment.admin_notes}</p>
                        </div>
                      )}

                      {appointment.meeting_link && appointment.meeting_type === 'online' && (
                        <Button variant="outline" asChild>
                          <a href={appointment.meeting_link} target="_blank" rel="noopener noreferrer">
                            <Video className="w-4 h-4 mr-2" />
                            {t("Join Meeting", "انضم للاجتماع")}
                          </a>
                        </Button>
                      )}
                    </div>

                    {appointment.status === 'pending' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => cancelMutation.mutate(appointment.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
