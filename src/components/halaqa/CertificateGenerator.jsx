import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Award, Download } from "lucide-react";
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

export default function CertificateGenerator({ student, instructor, language, onClose }) {
  const [generating, setGenerating] = useState(false);
  const [certificateData, setCertificateData] = useState({
    certificate_type: "juz_completion",
    achievement: "",
    juz_number: "",
    surah_name: ""
  });
  const queryClient = useQueryClient();
  const t = (en, ar) => language === "en" ? en : ar;

  const generateMutation = useMutation({
    mutationFn: async (data) => {
      // TODO: Replace with Firebase Function call: functions.httpsCallable("halaqa_generateCertificate")
      const certificateHTML = "AI feature to be implemented.";

      // Create certificate record
      return {
        student_id: student.id,
        student_name: student.full_name,
        instructor_id: instructor.id,
        instructor_name: instructor.full_name,
        certificate_type: data.certificate_type,
        achievement: data.achievement,
        issue_date: new Date().toISOString(),
        certificate_url: certificateHTML,
        signed_by: instructor.full_name,
        details: {
          surah_name: data.surah_name,
          juz_number: data.juz_number ? parseInt(data.juz_number) : null,
          completion_date: new Date().toISOString()
        }
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certificates'] });
      if (onClose) onClose();
    },
  });

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    await generateMutation.mutateAsync(certificateData);
    setGenerating(false);
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md dark:bg-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
            <Award className="w-6 h-6" />
            {t("Generate Certificate", "إصدار شهادة")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              {t("Certificate Type", "نوع الشهادة")}
            </label>
            <Select
              value={certificateData.certificate_type}
              onValueChange={(value) => setCertificateData({...certificateData, certificate_type: value})}
            >
              <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="juz_completion">{t("Juz Completion", "إتمام جزء")}</SelectItem>
                <SelectItem value="surah_completion">{t("Surah Completion", "إتمام سورة")}</SelectItem>
                <SelectItem value="quran_completion">{t("Full Quran", "القرآن كاملاً")}</SelectItem>
                <SelectItem value="excellence_award">{t("Excellence Award", "جائزة التميز")}</SelectItem>
                <SelectItem value="perfect_attendance">{t("Perfect Attendance", "حضور مثالي")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              {t("Achievement Description", "وصف الإنجاز")}
            </label>
            <Input
              value={certificateData.achievement}
              onChange={(e) => setCertificateData({...certificateData, achievement: e.target.value})}
              placeholder={t("e.g., Completed Juz Amma", "مثال: أتم جزء عم")}
              required
              className="dark:bg-gray-700 dark:text-white"
            />
          </div>

          {certificateData.certificate_type === 'juz_completion' && (
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                {t("Juz Number", "رقم الجزء")}
              </label>
              <Input
                type="number"
                min="1"
                max="30"
                value={certificateData.juz_number}
                onChange={(e) => setCertificateData({...certificateData, juz_number: e.target.value})}
                className="dark:bg-gray-700 dark:text-white"
              />
            </div>
          )}

          {certificateData.certificate_type === 'surah_completion' && (
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                {t("Surah Name", "اسم السورة")}
              </label>
              <Input
                value={certificateData.surah_name}
                onChange={(e) => setCertificateData({...certificateData, surah_name: e.target.value})}
                className="dark:bg-gray-700 dark:text-white"
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="dark:border-gray-600 dark:text-gray-300">
              {t("Cancel", "إلغاء")}
            </Button>
            <Button
              type="submit"
              className="bg-amber-600 hover:bg-amber-700"
              disabled={generating}
            >
              <Award className="w-4 h-4 mr-2" />
              {generating ? t("Generating...", "جاري الإصدار...") : t("Generate", "إصدار")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
