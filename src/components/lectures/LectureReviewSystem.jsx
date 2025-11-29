import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Star, ThumbsUp } from "lucide-react";
import { format } from "date-fns";
import { awardPoints, checkAndAwardActionBadge } from "@/components/engagement/PointsService";

export default function LectureReviewSystem({ lectureId, user, language }) {
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState({ en: "", ar: "" });
  
  const queryClient = useQueryClient();
  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const { data: reviews = [] } = useQuery({
    queryKey: ['lectureReviews', lectureId],
    queryFn: async () => {
      // TODO: load lecture reviews from Firebase
      return [];
    },
    enabled: !!lectureId,
  });

  const { data: userReview } = useQuery({
    queryKey: ['userLectureReview', lectureId, user?.id],
    queryFn: async () => {
      // TODO: fetch user review from Firebase
      return null;
    },
    enabled: !!lectureId && !!user,
  });

  const createReviewMutation = useMutation({
    mutationFn: async (data) => {
      // TODO: persist lecture review to Firebase/Functions
      await awardPoints(data.user_id, data.user_name, 'REVIEW_LECTURE', { lecture_id: lectureId, rating: data.rating });
      await checkAndAwardActionBadge(data.user_id, data.user_name, 'FIRST_REVIEW');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lectureReviews', lectureId] });
      queryClient.invalidateQueries({ queryKey: ['userLectureReview', lectureId, user?.id] });
      setShowReviewForm(false);
      setRating(0);
      setReviewText({ en: "", ar: "" });
    },
  });

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (!user || rating === 0) return;

    createReviewMutation.mutate({
      lecture_id: lectureId,
      user_id: user.id,
      user_name: user.full_name,
      rating: rating,
      review_text_en: reviewText.en,
      review_text_ar: reviewText.ar
    });
  };

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className="space-y-6">
      <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 dark:border-amber-800">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-4xl font-bold text-gray-900 dark:text-white">
                  {averageRating.toFixed(1)}
                </span>
                <div className="flex">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star
                      key={star}
                      className={`w-6 h-6 ${
                        star <= averageRating
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t(`${reviews.length} reviews`, `${reviews.length} تقييم`)}
              </p>
            </div>
            {user && !userReview && (
              <Button
                onClick={() => setShowReviewForm(!showReviewForm)}
                className="bg-amber-600 hover:bg-amber-700"
              >
                <Star className="w-4 h-4 mr-2" />
                {t("Write Review", "كتابة تقييم")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {showReviewForm && user && (
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-6">
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  {t("Your Rating", "تقييمك")}
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                    >
                      <Star
                        className={`w-8 h-8 cursor-pointer transition-colors ${
                          star <= (hoverRating || rating)
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-gray-300 dark:text-gray-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Review (English)", "التقييم (إنجليزي)")}
                  </label>
                  <Textarea
                    value={reviewText.en}
                    onChange={(e) => setReviewText({...reviewText, en: e.target.value})}
                    className="h-24 dark:bg-gray-700 dark:text-white"
                    placeholder={t("Share your thoughts...", "شارك رأيك...")}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                    {t("Review (Arabic)", "التقييم (عربي)")}
                  </label>
                  <Textarea
                    value={reviewText.ar}
                    onChange={(e) => setReviewText({...reviewText, ar: e.target.value})}
                    className="h-24 dark:bg-gray-700 dark:text-white"
                    dir="rtl"
                    placeholder={t("Share your thoughts...", "شارك رأيك...")}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowReviewForm(false)} className="dark:border-gray-600 dark:text-gray-200">
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-amber-600 hover:bg-amber-700" disabled={rating === 0}>
                  {t("Submit Review", "إرسال التقييم")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {t("Reviews", "التقييمات")}
        </h3>
        {reviews.length === 0 ? (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-12 text-center">
              <Star className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-gray-500 dark:text-gray-400">
                {t("No reviews yet", "لا توجد تقييمات بعد")}
              </p>
            </CardContent>
          </Card>
        ) : (
          reviews.map(review => (
            <Card key={review.id} className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold">
                          {review.user_name?.[0]?.toUpperCase() || "U"}
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{review.user_name}</p>
                        <div className="flex items-center gap-2">
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map(star => (
                              <Star
                                key={star}
                                className={`w-4 h-4 ${
                                  star <= review.rating
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-gray-300 dark:text-gray-600'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-gray-500 dark:text-gray-500">
                            {format(new Date(review.created_date), "MMM d, yyyy")}
                          </span>
                        </div>
                      </div>
                    </div>
                    {(review.review_text_en || review.review_text_ar) && (
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                        {language === "en" ? review.review_text_en : review.review_text_ar || review.review_text_en}
                      </p>
                    )}
                  </div>
                  {review.verified_attendee && (
                    <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      {t("Verified", "موثق")}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
