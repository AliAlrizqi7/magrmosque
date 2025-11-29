import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Clock, 
  Users, 
  CheckCircle, 
  XCircle,
  LogIn,
  LogOut,
  Plus
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { updateVolunteerShift } from "@/services/volunteeringService";

export default function ShiftManagement({ shifts, language, onShiftCreate, onShiftUpdate, userRole }) {
  const [selectedShift, setSelectedShift] = useState(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [newTask, setNewTask] = useState({ task_title: "", task_description: "", assigned_to_id: "" });
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    shift_title: "",
    shift_description: "",
    shift_date: "",
    start_time: "",
    end_time: "",
    location: "",
    slots_available: 5,
    required_skills: ""
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const checkInMutation = useMutation({
    mutationFn: async ({ shiftId, volunteerId }) => {
      const shift = shifts.find(s => s.id === shiftId);
      const updatedVolunteers = shift.assigned_volunteers.map(v => {
        if (v.volunteer_id === volunteerId) {
          return {
            ...v,
            checked_in: true,
            check_in_time: new Date().toISOString()
          };
        }
        return v;
      });

      return await updateVolunteerShift(shiftId, {
        assigned_volunteers: updatedVolunteers
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerShifts'] });
    },
  });

  const checkOutMutation = useMutation({
    mutationFn: async ({ shiftId, volunteerId }) => {
      const shift = shifts.find(s => s.id === shiftId);
      const updatedVolunteers = shift.assigned_volunteers.map(v => {
        if (v.volunteer_id === volunteerId) {
          const checkInTime = new Date(v.check_in_time);
          const checkOutTime = new Date();
          const hoursWorked = (checkOutTime - checkInTime) / (1000 * 60 * 60);
          
          return {
            ...v,
            checked_out: true,
            check_out_time: checkOutTime.toISOString(),
            hours_worked: Math.round(hoursWorked * 10) / 10
          };
        }
        return v;
      });

      return await updateVolunteerShift(shiftId, {
        assigned_volunteers: updatedVolunteers
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerShifts'] });
    },
  });

  const addTaskMutation = useMutation({
    mutationFn: async ({ shiftId, task }) => {
      const shift = shifts.find(s => s.id === shiftId);
      const updatedTasks = [...(shift.tasks || []), {
        ...task,
        status: "pending"
      }];

      return await updateVolunteerShift(shiftId, {
        tasks: updatedTasks
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteerShifts'] });
      setShowTaskDialog(false);
      setNewTask({ task_title: "", task_description: "", assigned_to_id: "" });
    },
  });

  const handleCreateShift = (e) => {
    e.preventDefault();
    onShiftCreate({
      ...formData,
      required_skills: formData.required_skills.split(',').map(s => s.trim()).filter(Boolean),
      assigned_volunteers: [],
      tasks: [],
      slots_filled: 0,
      status: "open"
    });
    setShowCreateDialog(false);
    setFormData({
      shift_title: "",
      shift_description: "",
      shift_date: "",
      start_time: "",
      end_time: "",
      location: "",
      slots_available: 5,
      required_skills: ""
    });
  };

  return (
    <div className="space-y-6">
      {/* Create Shift Button (Admin only) */}
      {userRole === 'admin' && (
        <Button onClick={() => setShowCreateDialog(true)} className="bg-rose-600 hover:bg-rose-700">
          <Plus className="w-4 h-4 mr-2" />
          {t("إنشاء وردية", "Create Shift")}
        </Button>
      )}

      {/* Shifts List */}
      <div className="grid md:grid-cols-2 gap-4">
        {shifts.map(shift => (
          <Card key={shift.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{shift.shift_title}</CardTitle>
                  <p className="text-sm text-gray-600 mt-1">{shift.shift_description}</p>
                </div>
                <Badge className={
                  shift.status === 'open' ? "bg-green-100 text-green-700" :
                  shift.status === 'full' ? "bg-yellow-100 text-yellow-700" :
                  shift.status === 'completed' ? "bg-blue-100 text-blue-700" :
                  "bg-gray-100 text-gray-700"
                }>
                  {shift.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-4 h-4" />
                  {shift.start_time} - {shift.end_time}
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Users className="w-4 h-4" />
                  {shift.slots_filled} / {shift.slots_available}
                </div>
              </div>

              {shift.assigned_volunteers && shift.assigned_volunteers.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-sm font-semibold text-gray-900">
                    {t("المتطوعون:", "Volunteers:")}
                  </h5>
                  {shift.assigned_volunteers.map((volunteer, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm">{volunteer.volunteer_name}</span>
                      <div className="flex gap-2">
                        {!volunteer.checked_in && userRole === 'admin' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => checkInMutation.mutate({ 
                              shiftId: shift.id, 
                              volunteerId: volunteer.volunteer_id 
                            })}
                          >
                            <LogIn className="w-3 h-3 mr-1" />
                            {t("تسجيل دخول", "Check In")}
                          </Button>
                        )}
                        {volunteer.checked_in && !volunteer.checked_out && userRole === 'admin' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => checkOutMutation.mutate({ 
                              shiftId: shift.id, 
                              volunteerId: volunteer.volunteer_id 
                            })}
                          >
                            <LogOut className="w-3 h-3 mr-1" />
                            {t("تسجيل خروج", "Check Out")}
                          </Button>
                        )}
                        {volunteer.checked_in && <CheckCircle className="w-4 h-4 text-green-500" />}
                        {volunteer.checked_out && (
                          <Badge className="bg-blue-100 text-blue-700 text-xs">
                            {volunteer.hours_worked}h
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {shift.tasks && shift.tasks.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-sm font-semibold text-gray-900">
                    {t("المهام:", "Tasks:")}
                  </h5>
                  {shift.tasks.map((task, idx) => (
                    <div key={idx} className="p-2 bg-blue-50 rounded border border-blue-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">{task.task_title}</p>
                          {task.assigned_to_name && (
                            <p className="text-xs text-gray-600">
                              {t("مسند إلى:", "Assigned to:")} {task.assigned_to_name}
                            </p>
                          )}
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {task.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {userRole === 'admin' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setSelectedShift(shift);
                    setShowTaskDialog(true);
                  }}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {t("إضافة مهمة", "Add Task")}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Create Shift Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("إنشاء وردية جديدة", "Create New Shift")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateShift} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                {t("عنوان الوردية", "Shift Title")} *
              </label>
              <Input
                value={formData.shift_title}
                onChange={(e) => setFormData({...formData, shift_title: e.target.value})}
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                {t("الوصف", "Description")}
              </label>
              <Textarea
                value={formData.shift_description}
                onChange={(e) => setFormData({...formData, shift_description: e.target.value})}
                className="h-20"
              />
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("التاريخ", "Date")} *
                </label>
                <Input
                  type="date"
                  value={formData.shift_date}
                  onChange={(e) => setFormData({...formData, shift_date: e.target.value})}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("وقت البداية", "Start Time")} *
                </label>
                <Input
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData({...formData, start_time: e.target.value})}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("وقت النهاية", "End Time")} *
                </label>
                <Input
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData({...formData, end_time: e.target.value})}
                  required
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("الموقع", "Location")}
                </label>
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  {t("عدد المتطوعين", "Volunteers Needed")} *
                </label>
                <Input
                  type="number"
                  value={formData.slots_available}
                  onChange={(e) => setFormData({...formData, slots_available: parseInt(e.target.value)})}
                  min="1"
                  required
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
                placeholder={t("مثال: التنظيم، التواصل", "e.g., Organization, Communication")}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                {t("إلغاء", "Cancel")}
              </Button>
              <Button type="submit" className="bg-rose-600 hover:bg-rose-700">
                {t("إنشاء", "Create")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Task Dialog */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("إضافة مهمة", "Add Task")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                {t("عنوان المهمة", "Task Title")} *
              </label>
              <Input
                value={newTask.task_title}
                onChange={(e) => setNewTask({...newTask, task_title: e.target.value})}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                {t("الوصف", "Description")}
              </label>
              <Textarea
                value={newTask.task_description}
                onChange={(e) => setNewTask({...newTask, task_description: e.target.value})}
                className="h-20"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                {t("تعيين إلى متطوع", "Assign to Volunteer")}
              </label>
              <select
                className="w-full border rounded px-3 py-2"
                value={newTask.assigned_to_id}
                onChange={(e) => {
                  const volunteer = selectedShift?.assigned_volunteers?.find(
                    v => v.volunteer_id === e.target.value
                  );
                  setNewTask({
                    ...newTask,
                    assigned_to_id: e.target.value,
                    assigned_to_name: volunteer?.volunteer_name || ""
                  });
                }}
              >
                <option value="">{t("اختر متطوع", "Select volunteer")}</option>
                {selectedShift?.assigned_volunteers?.map(v => (
                  <option key={v.volunteer_id} value={v.volunteer_id}>
                    {v.volunteer_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShowTaskDialog(false)}>
                {t("إلغاء", "Cancel")}
              </Button>
              <Button
                onClick={() => {
                  if (newTask.task_title && selectedShift) {
                    addTaskMutation.mutate({ shiftId: selectedShift.id, task: newTask });
                  }
                }}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {t("إضافة", "Add")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
