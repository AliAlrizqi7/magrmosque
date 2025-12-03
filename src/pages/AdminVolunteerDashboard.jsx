import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import {
  fetchVolunteerApplications,
  fetchVolunteerShifts,
} from "@/services/volunteeringService";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Mail,
  Plus,
  Calendar,
  TrendingUp
} from "lucide-react";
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
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function AdminVolunteerDashboard() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [selectedVolunteers, setSelectedVolunteers] = useState([]);
  const [messageData, setMessageData] = useState({ subject: "", content: "" });
  const [taskData, setTaskData] = useState({
    task_title: "",
    task_description: "",
    category: "general",
    priority: "medium",
    due_date: "",
    is_recurring: false,
    recurrence_pattern: "weekly"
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

  const { data: applications = [] } = useQuery({
    queryKey: ['allVolunteerApplications'],
    queryFn: () => fetchVolunteerApplications({}, 500),
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ['allVolunteerShifts'],
    queryFn: () => fetchVolunteerShifts({}, 100),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['volunteerTasks'],
    queryFn: async () => {
      // TODO: implement volunteer tasks collection in Firebase
      return [];
    },
  });

  const { data: volunteers = [] } = useQuery({
    queryKey: ['volunteers'],
    queryFn: async () => {
      // TODO: load volunteers from Firestore users collection and filter by applications
      return [];
    },
    enabled: applications.length > 0,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data) => {
      // TODO: send messages via Firebase messaging service
      return data;
    },
    onSuccess: () => {
      setShowMessageDialog(false);
      setMessageData({ subject: "", content: "" });
      setSelectedVolunteers([]);
      toast({ title: t("Messages sent successfully", "تم إرسال الرسائل بنجاح"), duration: 3000 });
    },
    onError: (error) => {
      console.error("Send volunteer messages error", error);
      toast({ title: t("Could not send messages", "تعذر إرسال الرسائل"), variant: "destructive", duration: 3500 });
    }
  });

  const createTaskMutation = useMutation({
    mutationFn: (data) => {
      // TODO: create volunteer task in Firebase
      return { ...data, created_by_id: user.id, created_by_name: user.full_name, status: "pending" };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerTasks'] });
      setShowTaskDialog(false);
      setTaskData({
        task_title: "",
        task_description: "",
        category: "general",
        priority: "medium",
        due_date: "",
        is_recurring: false,
        recurrence_pattern: "weekly"
      });
    },
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  // Calculate statistics
  const activeVolunteers = new Set(applications.filter(a => a.status === 'approved').map(a => a.volunteer_id)).size;
  const totalHours = applications.reduce((sum, app) => sum + (app.hours_logged || 0), 0);
  const pendingApplications = applications.filter(a => a.status === 'pending').length;
  const upcomingShifts = shifts.filter(s => new Date(s.shift_date) >= new Date() && s.status === 'open').length;

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (selectedVolunteers.length === 0) {
      toast({ title: t("Please select at least one volunteer", "يرجى اختيار متطوع واحد على الأقل"), variant: "destructive", duration: 3000 });
      return;
    }
    sendMessageMutation.mutate({
      recipients: selectedVolunteers,
      subject: messageData.subject,
      content: messageData.content
    });
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    if (selectedVolunteers.length === 0) {
      toast({ title: t("Please assign to at least one volunteer", "يرجى التعيين لمتطوع واحد على الأقل"), variant: "destructive", duration: 3000 });
      return;
    }
    createTaskMutation.mutate({
      ...taskData,
      assigned_to: selectedVolunteers
    });
  };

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
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t("Volunteer Management Dashboard", "لوحة تحكم إدارة التطوع")}
          </h1>
          <p className="text-gray-600">
            {t("Comprehensive volunteer management and coordination", "إدارة وتنسيق شامل للمتطوعين")}
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-blue-900">{activeVolunteers}</p>
                  <p className="text-sm text-blue-700">{t("Active Volunteers", "متطوعون نشطون")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-emerald-900">{totalHours}</p>
                  <p className="text-sm text-emerald-700">{t("Total Hours", "إجمالي الساعات")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-yellow-200 bg-gradient-to-br from-yellow-50 to-amber-50">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-yellow-900">{pendingApplications}</p>
                  <p className="text-sm text-yellow-700">{t("Pending Apps", "طلبات معلقة")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-purple-900">{upcomingShifts}</p>
                  <p className="text-sm text-purple-700">{t("Upcoming Shifts", "ورديات قادمة")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>{t("Quick Actions", "إجراءات سريعة")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button
              onClick={() => setShowMessageDialog(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Mail className="w-4 h-4 mr-2" />
              {t("Message Volunteers", "مراسلة المتطوعين")}
            </Button>
            <Button
              onClick={() => setShowTaskDialog(true)}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t("Create Task", "إنشاء مهمة")}
            </Button>
          </CardContent>
        </Card>

        {/* Upcoming Shifts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-purple-600" />
              {t("Upcoming Shifts", "الورديات القادمة")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {shifts.filter(s => new Date(s.shift_date) >= new Date()).slice(0, 5).length === 0 ? (
              <p className="text-center text-gray-500 py-4">
                {t("No upcoming shifts", "لا توجد ورديات قادمة")}
              </p>
            ) : (
              <div className="space-y-2">
                {shifts
                  .filter(s => new Date(s.shift_date) >= new Date())
                  .slice(0, 5)
                  .map(shift => (
                    <div key={shift.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-semibold text-gray-900">{shift.shift_title}</p>
                        <p className="text-sm text-gray-600">
                          {format(new Date(shift.shift_date), "MMM d, yyyy")} • {shift.start_time} - {shift.end_time}
                        </p>
                      </div>
                      <Badge className={
                        shift.status === 'open' ? "bg-green-100 text-green-700" :
                        shift.status === 'full' ? "bg-yellow-100 text-yellow-700" :
                        "bg-gray-100 text-gray-700"
                      }>
                        {shift.slots_filled}/{shift.slots_available}
                      </Badge>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Tasks */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              {t("Active Tasks", "المهام النشطة")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {tasks.filter(t => t.status !== 'completed' && t.status !== 'cancelled').length === 0 ? (
              <p className="text-center text-gray-500 py-4">
                {t("No active tasks", "لا توجد مهام نشطة")}
              </p>
            ) : (
              <div className="space-y-2">
                {tasks
                  .filter(t => t.status !== 'completed' && t.status !== 'cancelled')
                  .slice(0, 5)
                  .map(task => (
                    <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{task.task_title}</p>
                        <p className="text-sm text-gray-600">
                          {t("Assigned to", "مسند إلى")} {task.assigned_to?.length || 0} {t("volunteers", "متطوعين")}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Badge className={
                          task.priority === 'urgent' ? "bg-red-100 text-red-700" :
                          task.priority === 'high' ? "bg-orange-100 text-orange-700" :
                          task.priority === 'medium' ? "bg-yellow-100 text-yellow-700" :
                          "bg-blue-100 text-blue-700"
                        }>
                          {task.priority}
                        </Badge>
                        {task.is_recurring && (
                          <Badge variant="outline">{t("Recurring", "متكرر")}</Badge>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Message Volunteers Dialog */}
        <Dialog open={showMessageDialog} onOpenChange={setShowMessageDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t("Send Message to Volunteers", "إرسال رسالة للمتطوعين")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSendMessage} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Select Volunteers", "اختر المتطوعين")}
                </label>
                <div className="border rounded-lg p-3 max-h-48 overflow-y-auto">
                  {volunteers.map(volunteer => (
                    <label key={volunteer.id} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedVolunteers.includes(volunteer.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedVolunteers([...selectedVolunteers, volunteer.id]);
                          } else {
                            setSelectedVolunteers(selectedVolunteers.filter(id => id !== volunteer.id));
                          }
                        }}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">{volunteer.full_name}</span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {selectedVolunteers.length} {t("selected", "مختار")}
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Subject", "الموضوع")}
                </label>
                <Input
                  value={messageData.subject}
                  onChange={(e) => setMessageData({...messageData, subject: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Message", "الرسالة")}
                </label>
                <Textarea
                  value={messageData.content}
                  onChange={(e) => setMessageData({...messageData, content: e.target.value})}
                  className="h-32"
                  required
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowMessageDialog(false)}>
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  <Mail className="w-4 h-4 mr-2" />
                  {t("Send Message", "إرسال الرسالة")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Create Task Dialog */}
        <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t("Create Volunteer Task", "إنشاء مهمة تطوعية")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Assign To", "تعيين إلى")}
                </label>
                <div className="border rounded-lg p-3 max-h-48 overflow-y-auto">
                  {volunteers.map(volunteer => (
                    <label key={volunteer.id} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedVolunteers.includes(volunteer.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedVolunteers([...selectedVolunteers, volunteer.id]);
                          } else {
                            setSelectedVolunteers(selectedVolunteers.filter(id => id !== volunteer.id));
                          }
                        }}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">{volunteer.full_name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Task Title", "عنوان المهمة")}
                </label>
                <Input
                  value={taskData.task_title}
                  onChange={(e) => setTaskData({...taskData, task_title: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("Description", "الوصف")}
                </label>
                <Textarea
                  value={taskData.task_description}
                  onChange={(e) => setTaskData({...taskData, task_description: e.target.value})}
                  className="h-24"
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Category", "الفئة")}
                  </label>
                  <Select
                    value={taskData.category}
                    onValueChange={(value) => setTaskData({...taskData, category: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="maintenance">{t("Maintenance", "صيانة")}</SelectItem>
                      <SelectItem value="events">{t("Events", "فعاليات")}</SelectItem>
                      <SelectItem value="education">{t("Education", "تعليم")}</SelectItem>
                      <SelectItem value="community">{t("Community", "مجتمع")}</SelectItem>
                      <SelectItem value="administrative">{t("Administrative", "إداري")}</SelectItem>
                      <SelectItem value="other">{t("Other", "أخرى")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Priority", "الأولوية")}
                  </label>
                  <Select
                    value={taskData.priority}
                    onValueChange={(value) => setTaskData({...taskData, priority: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">{t("Low", "منخفض")}</SelectItem>
                      <SelectItem value="medium">{t("Medium", "متوسط")}</SelectItem>
                      <SelectItem value="high">{t("High", "عالي")}</SelectItem>
                      <SelectItem value="urgent">{t("Urgent", "عاجل")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Due Date", "تاريخ الاستحقاق")}
                  </label>
                  <Input
                    type="date"
                    value={taskData.due_date}
                    onChange={(e) => setTaskData({...taskData, due_date: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={taskData.is_recurring}
                  onChange={(e) => setTaskData({...taskData, is_recurring: e.target.checked})}
                  className="w-4 h-4"
                />
                <label className="text-sm font-medium text-gray-700">
                  {t("Recurring Task", "مهمة متكررة")}
                </label>
              </div>

              {taskData.is_recurring && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    {t("Recurrence Pattern", "نمط التكرار")}
                  </label>
                  <Select
                    value={taskData.recurrence_pattern}
                    onValueChange={(value) => setTaskData({...taskData, recurrence_pattern: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">{t("Daily", "يومي")}</SelectItem>
                      <SelectItem value="weekly">{t("Weekly", "أسبوعي")}</SelectItem>
                      <SelectItem value="biweekly">{t("Biweekly", "كل أسبوعين")}</SelectItem>
                      <SelectItem value="monthly">{t("Monthly", "شهري")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowTaskDialog(false)}>
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                  <Plus className="w-4 h-4 mr-2" />
                  {t("Create Task", "إنشاء المهمة")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
