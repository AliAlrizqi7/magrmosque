import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Clock, Check, X, Calendar } from "lucide-react";
import { format } from "date-fns";

export default function HoursLogDialog({ 
  application, 
  isOpen, 
  onClose, 
  onSubmit, 
  language,
  userRole = "admin" // "admin" or "volunteer"
}) {
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    hours: 0,
    description: ''
  });

  const t = (en, ar) => language === "en" ? en : ar;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
    setFormData({ date: format(new Date(), 'yyyy-MM-dd'), hours: 0, description: '' });
  };

  const approveHourLog = async (logIndex, approved) => {
    // This would be called from the admin view
    const updatedLogs = [...(application.hours_log || [])];
    updatedLogs[logIndex] = {
      ...updatedLogs[logIndex],
      status: approved ? 'approved' : 'rejected',
      approval_date: new Date().toISOString()
    };
    
    // Calculate total approved hours
    const totalApproved = updatedLogs
      .filter(log => log.status === 'approved')
      .reduce((sum, log) => sum + log.hours, 0);
    
    onSubmit({ hours_log: updatedLogs, hours_logged: totalApproved });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 dark:text-white">
            <Clock className="w-5 h-5" />
            {t("Volunteer Hours Log", "سجل ساعات التطوع")}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Log New Hours Form */}
          {userRole === "volunteer" || userRole === "admin" ? (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                {t("Log New Hours", "تسجيل ساعات جديدة")}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Date", "التاريخ")}
                    </label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                      className="dark:bg-gray-700 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                      {t("Hours", "الساعات")}
                    </label>
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      max="24"
                      value={formData.hours}
                      onChange={(e) => setFormData({ ...formData, hours: parseFloat(e.target.value) || 0 })}
                      required
                      className="dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Description", "الوصف")}
                  </label>
                  <Textarea
                    placeholder={t("What did you work on?", "ما الذي عملت عليه؟")}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="h-20 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>

                <div className="flex justify-end">
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                    <Clock className="w-4 h-4 mr-2" />
                    {t("Log Hours", "تسجيل الساعات")}
                  </Button>
                </div>
              </form>
            </div>
          ) : null}

          {/* Hours Log History */}
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
              {t("Hours History", "سجل الساعات")}
            </h3>
            {!application.hours_log || application.hours_log.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                {t("No hours logged yet", "لم يتم تسجيل ساعات بعد")}
              </div>
            ) : (
              <div className="space-y-3">
                {application.hours_log.map((log, index) => (
                  <Card key={index} className="bg-white dark:bg-gray-700">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <span className="font-medium text-gray-900 dark:text-white">
                              {format(new Date(log.date), "MMM d, yyyy")}
                            </span>
                            <Badge className={`text-xs ${
                              log.status === 'approved' ? 'bg-green-100 text-green-700' :
                              log.status === 'rejected' ? 'bg-red-100 text-red-700' :
                              'bg-yellow-100 text-yellow-700'
                            }`}>
                              {log.status}
                            </Badge>
                          </div>
                          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mb-2">
                            {log.hours} {t("hours", "ساعات")}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            {log.description}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            {t("Logged by:", "سجله:")} {log.logged_by_name}
                          </p>
                          {log.approved_by_name && (
                            <p className="text-xs text-gray-500 dark:text-gray-500">
                              {t("Approved by:", "وافق عليه:")} {log.approved_by_name}
                            </p>
                          )}
                        </div>

                        {/* Admin approval buttons */}
                        {userRole === "admin" && log.status === 'pending' && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => approveHourLog(index, true)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Check className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => approveHourLog(index, false)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* Total Summary */}
                <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg border-2 border-emerald-300 dark:border-emerald-700">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("Total Approved Hours:", "إجمالي الساعات الموافق عليها:")}
                    </span>
                    <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                      {application.hours_logged || 0}h
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}