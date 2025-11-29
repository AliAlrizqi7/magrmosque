import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { FileText, Upload, CheckCircle, Clock, Star } from "lucide-react";
import { format } from "date-fns";
import { fetchHomework, updateHomework } from "@/services/halaqaService";
import { uploadPublicFile } from "@/services/storageService";

export default function HomeworkManager({ sessionId, studentId, user, language, userRole = "student" }) {
  const [submissionText, setSubmissionText] = useState("");
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const queryClient = useQueryClient();
  const t = (en, ar) => language === "en" ? en : ar;

  const { data: homework = [] } = useQuery({
    queryKey: ['homework', sessionId, studentId],
    queryFn: async () => {
      const list = await fetchHomework(sessionId);
      if (userRole === "instructor") return list;
      return list.filter(hw => hw.student_id === studentId);
    },
    enabled: !!sessionId,
  });

  const submitMutation = useMutation({
    mutationFn: async ({ homeworkId, text, audioFile }) => {
      let audioUrl = null;
      if (audioFile) {
        audioUrl = await uploadPublicFile(audioFile, `homework/${studentId || "student"}`);
      }

      return await updateHomework(homeworkId, {
        status: 'submitted',
        submission_text: text,
        submission_audio_url: audioUrl,
        submission_date: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['homework'] });
      setSubmissionText("");
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ homeworkId, feedback, grade, points }) => {
      return updateHomework(homeworkId, {
        status: 'reviewed',
        instructor_feedback: feedback,
        grade: grade,
        points_awarded: points
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['homework'] });
    },
  });

  const handleAudioUpload = async (e, homeworkId) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingAudio(true);
    await submitMutation.mutateAsync({ homeworkId, text: submissionText, audioFile: file });
    setUploadingAudio(false);
  };

  const statusColors = {
    assigned: "bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-200",
    in_progress: "bg-yellow-100 text-yellow-700 dark:bg-yellow-800 dark:text-yellow-200",
    submitted: "bg-purple-100 text-purple-700 dark:bg-purple-800 dark:text-purple-200",
    reviewed: "bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200",
    completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-800 dark:text-emerald-200"
  };

  return (
    <div className="space-y-4">
      {homework.length === 0 ? (
        <p className="text-center text-gray-500 dark:text-gray-400 py-6 text-sm">
          {t("No homework assigned", "لا يوجد واجب محدد")}
        </p>
      ) : (
        homework.map(hw => (
          <Card key={hw.id} className="border-blue-200 dark:bg-gray-700 dark:border-blue-800">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 dark:text-white mb-1">{hw.title}</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{hw.description}</p>
                  {hw.verses_to_memorize && (
                    <p className="text-sm text-emerald-700 dark:text-emerald-400">
                      📖 {hw.surah} ({hw.verses_to_memorize})
                    </p>
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    {t("Due:", "الموعد النهائي:")} {format(new Date(hw.due_date), "MMM d, h:mm a")}
                  </p>
                </div>
                <Badge className={statusColors[hw.status]}>
                  {t(
                    hw.status === 'assigned' ? 'Assigned' :
                    hw.status === 'in_progress' ? 'In Progress' :
                    hw.status === 'submitted' ? 'Submitted' :
                    hw.status === 'reviewed' ? 'Reviewed' : 'Completed',
                    hw.status === 'assigned' ? 'محدد' :
                    hw.status === 'in_progress' ? 'قيد التقدم' :
                    hw.status === 'submitted' ? 'مقدم' :
                    hw.status === 'reviewed' ? 'تمت المراجعة' : 'مكتمل'
                  )}
                </Badge>
              </div>

              {/* Student View - Submit */}
              {userRole === "student" && hw.status === 'assigned' && (
                <div className="space-y-3 border-t dark:border-gray-600 pt-3">
                  <Textarea
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder={t("Add your notes...", "أضف ملاحظاتك...")}
                    className="h-20 dark:bg-gray-600 dark:text-white"
                  />
                  <div className="flex gap-2">
                    <label className="flex-1">
                      <Button
                        variant="outline"
                        disabled={uploadingAudio}
                        asChild
                        className="w-full dark:border-gray-600"
                      >
                        <span>
                          <Upload className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                          {uploadingAudio ? t("Uploading...", "جاري الرفع...") : t("Upload Recitation", "رفع التلاوة")}
                        </span>
                      </Button>
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => handleAudioUpload(e, hw.id)}
                        className="hidden"
                      />
                    </label>
                    <Button
                      onClick={() => submitMutation.mutate({ homeworkId: hw.id, text: submissionText })}
                      disabled={submitMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {t("Submit", "إرسال")}
                    </Button>
                  </div>
                </div>
              )}

              {/* Show submission */}
              {hw.submission_text && (
                <div className="border-t dark:border-gray-600 pt-3 mt-3">
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    {t("Submission:", "التقديم:")}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{hw.submission_text}</p>
                  {hw.submission_audio_url && (
                    <audio controls src={hw.submission_audio_url} className="mt-2 w-full h-10" />
                  )}
                </div>
              )}

              {/* Instructor feedback */}
              {hw.instructor_feedback && (
                <div className="border-t dark:border-gray-600 pt-3 mt-3 bg-green-50 dark:bg-green-900/20 p-3 rounded">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-4 h-4 text-green-600 dark:text-green-400" />
                    <p className="text-sm font-semibold text-green-900 dark:text-green-300">
                      {t("Instructor Feedback:", "ملاحظات المعلم:")}
                    </p>
                  </div>
                  <p className="text-sm text-green-800 dark:text-green-300">{hw.instructor_feedback}</p>
                  {hw.grade && (
                    <Badge className="mt-2 bg-green-600 text-white">
                      {t("Grade:", "الدرجة:")} {hw.grade}
                    </Badge>
                  )}
                  {hw.points_awarded > 0 && (
                    <Badge className="mt-2 ml-2 bg-amber-600 text-white">
                      +{hw.points_awarded} {t("points", "نقاط")}
                    </Badge>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
