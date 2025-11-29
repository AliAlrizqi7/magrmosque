import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Trash2, Calendar, Ban, CheckSquare } from "lucide-react";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateHalaqaSession, deleteHalaqaSession } from "@/services/halaqaService";

export default function BulkSessionManager({ sessions, language, onRefresh }) {
  const [selectedSessions, setSelectedSessions] = useState([]);
  const [bulkAction, setBulkAction] = useState("");
  const queryClient = useQueryClient();
  const t = (en, ar) => language === "en" ? en : ar;
  const isRTL = language === "ar";

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ sessionIds, updateData }) => {
      const promises = sessionIds.map(id => updateHalaqaSession(id, updateData));
      return await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamHalaqaSessions'] });
      setSelectedSessions([]);
      setBulkAction("");
      if (onRefresh) onRefresh();
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (sessionIds) => {
      const promises = sessionIds.map(id => deleteHalaqaSession(id));
      return await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imamHalaqaSessions'] });
      setSelectedSessions([]);
      if (onRefresh) onRefresh();
    },
  });

  const toggleSession = (sessionId) => {
    setSelectedSessions(prev => 
      prev.includes(sessionId) 
        ? prev.filter(id => id !== sessionId)
        : [...prev, sessionId]
    );
  };

  const selectAll = () => {
    if (selectedSessions.length === sessions.length) {
      setSelectedSessions([]);
    } else {
      setSelectedSessions(sessions.map(s => s.id));
    }
  };

  const handleBulkAction = () => {
    if (selectedSessions.length === 0 || !bulkAction) return;

    switch(bulkAction) {
      case 'cancel':
        if (confirm(t(`Cancel ${selectedSessions.length} sessions?`, `إلغاء ${selectedSessions.length} جلسة؟`))) {
          bulkUpdateMutation.mutate({
            sessionIds: selectedSessions,
            updateData: { status: 'cancelled' }
          });
        }
        break;
      case 'delete':
        if (confirm(t(`Delete ${selectedSessions.length} sessions permanently?`, `حذف ${selectedSessions.length} جلسة نهائياً؟`))) {
          bulkDeleteMutation.mutate(selectedSessions);
        }
        break;
      case 'reschedule':
        alert(t("Reschedule feature coming soon", "ميزة إعادة الجدولة قريباً"));
        break;
    }
  };

  if (sessions.length === 0) return null;

  return (
    <Card className="border-purple-200 bg-purple-50 dark:bg-purple-900/20 dark:border-purple-800">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-purple-900 dark:text-purple-300">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5" />
            {t("Bulk Operations", "عمليات جماعية")}
          </div>
          <Badge className="bg-purple-600 text-white">
            {selectedSessions.length} {t("selected", "محدد")}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2 items-center">
          <Button
            variant="outline"
            size="sm"
            onClick={selectAll}
            className="dark:border-gray-600"
          >
            {selectedSessions.length === sessions.length ? t("Deselect All", "إلغاء الكل") : t("Select All", "اختر الكل")}
          </Button>
          <Select value={bulkAction} onValueChange={setBulkAction}>
            <SelectTrigger className="w-48 dark:bg-gray-700 dark:text-white">
              <SelectValue placeholder={t("Choose action...", "اختر إجراء...")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cancel">{t("Cancel Sessions", "إلغاء الجلسات")}</SelectItem>
              <SelectItem value="delete">{t("Delete Sessions", "حذف الجلسات")}</SelectItem>
              <SelectItem value="reschedule">{t("Reschedule", "إعادة جدولة")}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={handleBulkAction}
            disabled={selectedSessions.length === 0 || !bulkAction || bulkUpdateMutation.isPending || bulkDeleteMutation.isPending}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {t("Apply", "تطبيق")}
          </Button>
        </div>

        {/* Session Checkboxes */}
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {sessions.map(session => (
            <div
              key={session.id}
              className="flex items-center gap-3 p-3 bg-white dark:bg-gray-700 rounded-lg border dark:border-gray-600"
            >
              <Checkbox
                checked={selectedSessions.includes(session.id)}
                onCheckedChange={() => toggleSession(session.id)}
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 dark:text-white text-sm truncate">
                  {session.student_name || (language === "en" ? session.title_en : session.title_ar)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {format(new Date(session.scheduled_date), "MMM d, h:mm a")}
                </p>
              </div>
              <Badge className="text-xs" variant="outline">
                {session.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
