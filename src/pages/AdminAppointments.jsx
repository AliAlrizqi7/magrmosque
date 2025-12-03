import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/firebase";
import { fetchAppointments, updateAppointment, deleteAppointment } from "@/services/appointmentsService";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User, Search, Filter, Video, MapPin, CheckCircle, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function AdminAppointments() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterImam, setFilterImam] = useState("all");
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
    queryKey: ['adminAppointments'],
    queryFn: () => fetchAppointments({}, 200),
  });

  const { data: imams = [] } = useQuery({
    queryKey: ['imams'],
    queryFn: async () => {
      const snap = await getDocs(query(collection(db, "users"), where("role", "in", ["imam", "staff"])));
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateAppointment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAppointments'] });
      toast({ title: t("Appointment updated", "تم تحديث الموعد"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Update appointment error", error);
      toast({ title: t("Could not update appointment", "تعذر تحديث الموعد"), variant: "destructive", duration: 3500 });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAppointment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAppointments'] });
      toast({ title: t("Appointment deleted", "تم حذف الموعد"), duration: 2500 });
    },
    onError: (error) => {
      console.error("Delete appointment error", error);
      toast({ title: t("Could not delete appointment", "تعذر حذف الموعد"), variant: "destructive", duration: 3500 });
    }
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const handleStatusChange = (appointmentId, newStatus) => {
    updateMutation.mutate({
      id: appointmentId,
      data: { status: newStatus }
    });
  };

  const handleDelete = (appointmentId) => {
    if (confirm(t("Delete this appointment?", "حذف هذا الموعد؟"))) {
      deleteMutation.mutate(appointmentId);
    }
  };

  const filteredAppointments = appointments.filter(a => {
    const matchesSearch = searchQuery === "" ||
      a.member_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.imam_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.topic?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === "all" || a.status === filterStatus;
    const matchesImam = filterImam === "all" || a.imam_id === filterImam;
    return matchesSearch && matchesStatus && matchesImam;
  });

  const statusColors = {
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-green-100 text-green-700",
    rescheduled: "bg-blue-100 text-blue-700",
    cancelled: "bg-red-100 text-red-700",
    completed: "bg-gray-100 text-gray-700",
  };

  const stats = {
    total: appointments.length,
    pending: appointments.filter(a => a.status === 'pending').length,
    approved: appointments.filter(a => a.status === 'approved').length,
    completed: appointments.filter(a => a.status === 'completed').length,
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t("All Appointments", "جميع المواعيد")}
          </h1>
          <p className="text-gray-600">
            {t("View and manage all appointment requests", "عرض وإدارة جميع طلبات المواعيد")}
          </p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                <p className="text-sm text-gray-600">{t("Total", "الإجمالي")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
                <p className="text-sm text-gray-600">{t("Pending", "معلق")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
                <p className="text-sm text-gray-600">{t("Approved", "موافق عليه")}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-600">{stats.completed}</p>
                <p className="text-sm text-gray-600">{t("Completed", "مكتمل")}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
                <Input
                  placeholder={t("Search by member, imam, or topic...", "البحث بالعضو أو الإمام أو الموضوع...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`${isRTL ? 'pr-10' : 'pl-10'}`}
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder={t("Filter by status", "تصفية حسب الحالة")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All Status", "جميع الحالات")}</SelectItem>
                  <SelectItem value="pending">{t("Pending", "معلق")}</SelectItem>
                  <SelectItem value="approved">{t("Approved", "موافق عليه")}</SelectItem>
                  <SelectItem value="completed">{t("Completed", "مكتمل")}</SelectItem>
                  <SelectItem value="cancelled">{t("Cancelled", "ملغي")}</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterImam} onValueChange={setFilterImam}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder={t("Filter by imam", "تصفية حسب الإمام")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All Imams", "جميع الأئمة")}</SelectItem>
                  {imams.map(imam => (
                    <SelectItem key={imam.id} value={imam.id}>
                      {imam.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                              <User className="w-4 h-4" />
                              <span>{t("Member:", "العضو:")} <strong>{appointment.member_name}</strong></span>
                            </div>
                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                              <User className="w-4 h-4" />
                              <span>{t("Imam:", "الإمام:")} <strong>{appointment.imam_name}</strong></span>
                            </div>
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
                            {t("Notes:", "ملاحظات:")}
                          </p>
                          <p className="text-sm text-gray-600">{appointment.notes}</p>
                        </div>
                      )}

                      {appointment.admin_notes && (
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <p className="text-xs font-semibold text-blue-900 mb-1">
                            {t("Imam Notes:", "ملاحظات الإمام:")}
                          </p>
                          <p className="text-sm text-blue-700">{appointment.admin_notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <Select 
                        value={appointment.status} 
                        onValueChange={(value) => handleStatusChange(appointment.id, value)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">{t("Pending", "معلق")}</SelectItem>
                          <SelectItem value="approved">{t("Approved", "موافق")}</SelectItem>
                          <SelectItem value="completed">{t("Completed", "مكتمل")}</SelectItem>
                          <SelectItem value="cancelled">{t("Cancelled", "ملغي")}</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleDelete(appointment.id)}
                      >
                        {t("Delete", "حذف")}
                      </Button>
                    </div>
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
