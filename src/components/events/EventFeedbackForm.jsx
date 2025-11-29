import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function EventFeedbackForm({ event, user, userType, isOpen, onClose, language }) {
  const queryClient = useQueryClient();
  const submitFeedback = async (data) => {
    // TODO: persist event feedback in Firebase
    return data;
  };
  const [feedback, setFeedback] = useState({
    overall_rating: 0,
    organization_rating: 0,
    content_rating: 0,
    venue_rating: 0,
    what_went_well: "",
    improvements: "",
    additional_comments: "",
    would_attend_again: true,
    recommend_to_others: true
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const submitMutation = useMutation({
    mutationFn: (data) => submitFeedback(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eventFeedback'] });
      alert(t("Thank you for your feedback!", "شكراً لملاحظاتك!"));
      onClose();
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (feedback.overall_rating === 0) {
      alert(t("Please provide an overall rating", "يرجى تقديم تقييم عام"));
      return;
    }

    submitMutation.mutate({
      event_id: event.id,
      event_title: language === "en" ? event.title_en : event.title_ar || event.title_en,
      user_id: user.id,
      user_name: user.full_name,
      user_type: userType,
      ...feedback
    });
  };

  const StarRating = ({ value, onChange, label }) => (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="transition-transform hover:scale-110"
          >
            <Star
              className={`w-8 h-8 ${
                star <= value
                  ? "fill-amber-400 text-amber-400"
                  : "text-gray-300"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {t("Event Feedback", "تقييم الفعالية")}
          </DialogTitle>
          <p className="text-sm text-gray-600">
            {language === "en" ? event.title_en : event.title_ar || event.title_en}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Overall Rating */}
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-4">
              <StarRating
                value={feedback.overall_rating}
                onChange={(val) => setFeedback({ ...feedback, overall_rating: val })}
                label={t("Overall Experience *", "التجربة الإجمالية *")}
              />
            </CardContent>
          </Card>

          {/* Detailed Ratings */}
          <div className="grid md:grid-cols-3 gap-4">
            <StarRating
              value={feedback.organization_rating}
              onChange={(val) => setFeedback({ ...feedback, organization_rating: val })}
              label={t("Organization", "التنظيم")}
            />
            <StarRating
              value={feedback.content_rating}
              onChange={(val) => setFeedback({ ...feedback, content_rating: val })}
              label={t("Content", "المحتوى")}
            />
            <StarRating
              value={feedback.venue_rating}
              onChange={(val) => setFeedback({ ...feedback, venue_rating: val })}
              label={t("Venue", "المكان")}
            />
          </div>

          {/* Text Feedback */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              {t("What went well?", "ما الذي سار بشكل جيد؟")}
            </label>
            <Textarea
              value={feedback.what_went_well}
              onChange={(e) => setFeedback({ ...feedback, what_went_well: e.target.value })}
              className="h-24"
              placeholder={t("Share what you enjoyed...", "شارك ما استمتعت به...")}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              {t("Suggestions for improvement", "اقتراحات للتحسين")}
            </label>
            <Textarea
              value={feedback.improvements}
              onChange={(e) => setFeedback({ ...feedback, improvements: e.target.value })}
              className="h-24"
              placeholder={t("How can we improve?", "كيف يمكننا التحسين؟")}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              {t("Additional comments", "تعليقات إضافية")}
            </label>
            <Textarea
              value={feedback.additional_comments}
              onChange={(e) => setFeedback({ ...feedback, additional_comments: e.target.value })}
              className="h-20"
            />
          </div>

          {/* Yes/No Questions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-700">
                {t("Would you attend a similar event again?", "هل ستحضر فعالية مماثلة مرة أخرى؟")}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={feedback.would_attend_again ? "default" : "outline"}
                  onClick={() => setFeedback({ ...feedback, would_attend_again: true })}
                  className={feedback.would_attend_again ? "bg-green-600" : ""}
                >
                  {t("Yes", "نعم")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={!feedback.would_attend_again ? "default" : "outline"}
                  onClick={() => setFeedback({ ...feedback, would_attend_again: false })}
                  className={!feedback.would_attend_again ? "bg-red-600" : ""}
                >
                  {t("No", "لا")}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-700">
                {t("Would you recommend this to others?", "هل توصي بهذا للآخرين؟")}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={feedback.recommend_to_others ? "default" : "outline"}
                  onClick={() => setFeedback({ ...feedback, recommend_to_others: true })}
                  className={feedback.recommend_to_others ? "bg-green-600" : ""}
                >
                  {t("Yes", "نعم")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={!feedback.recommend_to_others ? "default" : "outline"}
                  onClick={() => setFeedback({ ...feedback, recommend_to_others: false })}
                  className={!feedback.recommend_to_others ? "bg-red-600" : ""}
                >
                  {t("No", "لا")}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              {t("Cancel", "إلغاء")}
            </Button>
            <Button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={submitMutation.isPending}
            >
              <Send className="w-4 h-4 mr-2" />
              {submitMutation.isPending ? t("Submitting...", "جاري الإرسال...") : t("Submit Feedback", "إرسال التقييم")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
