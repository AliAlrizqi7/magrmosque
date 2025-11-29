import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Heart, 
  CheckCircle, 
  ArrowRight, 
  Trophy, 
  Users, 
  Calendar,
  Bell,
  X
} from "lucide-react";
import { fetchVolunteerApplications } from "@/services/volunteeringService";

export default function VolunteerOnboarding({ user, language, onComplete }) {
  const [step, setStep] = useState(1);
  const [checklist, setChecklist] = useState({
    profileComplete: false,
    notificationsSet: false,
    firstOpportunityViewed: false,
    firstApplication: false
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  useEffect(() => {
    checkProgress();
  }, [user]);

  const checkProgress = async () => {
    if (!user) return;

    const hasPhone = !!user.phone;
    const hasNotifications = user.notification_preferences?.events;
    
    // Check if they've viewed opportunities (we'll use a simple heuristic)
    const firstOpportunityViewed = localStorage.getItem(`volunteer_onboarding_${user.id}_viewed`);
    
    // Check if they have applications
    const applications = await fetchVolunteerApplications({ volunteer_id: user.id }, 1);

    setChecklist({
      profileComplete: hasPhone,
      notificationsSet: hasNotifications,
      firstOpportunityViewed: !!firstOpportunityViewed,
      firstApplication: applications.length > 0
    });
  };

  const markOpportunityViewed = () => {
    localStorage.setItem(`volunteer_onboarding_${user.id}_viewed`, 'true');
    setChecklist(prev => ({ ...prev, firstOpportunityViewed: true }));
  };

  const totalSteps = 4;

  const renderWelcomeStep = () => (
    <div className="text-center space-y-6 py-8">
      <div className="w-20 h-20 bg-gradient-to-br from-rose-500 to-pink-600 rounded-full flex items-center justify-center mx-auto shadow-2xl">
        <Heart className="w-12 h-12 text-white" />
      </div>
      <div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">
          {t("Welcome to Volunteer Portal!", "مرحباً بك في بوابة التطوع!")}
        </h2>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          {t(
            "Thank you for choosing to serve our community. Let's get you started on your volunteering journey!",
            "شكراً لاختيارك خدمة مجتمعنا. دعنا نبدأ رحلتك التطوعية!"
          )}
        </p>
      </div>
      <div className="grid md:grid-cols-3 gap-4 max-w-3xl mx-auto mt-8">
        <Card className="border-rose-200">
          <CardContent className="p-6 text-center">
            <Users className="w-10 h-10 text-rose-600 mx-auto mb-3" />
            <h3 className="font-bold text-gray-900 mb-2">{t("Make Impact", "أحدث تأثيراً")}</h3>
            <p className="text-sm text-gray-600">
              {t("Contribute to meaningful community projects", "ساهم في مشاريع مجتمعية مؤثرة")}
            </p>
          </CardContent>
        </Card>
        <Card className="border-rose-200">
          <CardContent className="p-6 text-center">
            <Trophy className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h3 className="font-bold text-gray-900 mb-2">{t("Earn Badges", "احصل على أوسمة")}</h3>
            <p className="text-sm text-gray-600">
              {t("Track your progress and earn recognition", "تتبع تقدمك واحصل على التقدير")}
            </p>
          </CardContent>
        </Card>
        <Card className="border-rose-200">
          <CardContent className="p-6 text-center">
            <Calendar className="w-10 h-10 text-blue-600 mx-auto mb-3" />
            <h3 className="font-bold text-gray-900 mb-2">{t("Flexible Schedule", "جدول مرن")}</h3>
            <p className="text-sm text-gray-600">
              {t("Choose opportunities that fit your time", "اختر فرصاً تناسب وقتك")}
            </p>
          </CardContent>
        </Card>
      </div>
      <Button 
        className="bg-rose-600 hover:bg-rose-700 px-8 py-6 text-lg"
        onClick={() => setStep(2)}
      >
        {t("Get Started", "ابدأ الآن")}
        <ArrowRight className={`w-5 h-5 ${isRTL ? 'mr-2' : 'ml-2'}`} />
      </Button>
    </div>
  );

  const renderProfileStep = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {t("Complete Your Profile", "أكمل ملفك الشخصي")}
        </h2>
        <p className="text-gray-600">
          {t("Help us match you with the right opportunities", "ساعدنا في مطابقتك مع الفرص المناسبة")}
        </p>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            {checklist.profileComplete ? (
              <CheckCircle className="w-6 h-6 text-green-600" />
            ) : (
              <div className="w-6 h-6 border-2 border-gray-300 rounded-full" />
            )}
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">
                {t("Phone Number", "رقم الهاتف")}
              </h3>
              <p className="text-sm text-gray-600">
                {t("So coordinators can reach you", "حتى يتمكن المنسقون من التواصل معك")}
              </p>
            </div>
          </div>

          {!checklist.profileComplete && (
            <div className="ml-9">
              <p className="text-sm text-amber-700 mb-2">
                {t("Please add your phone number in your profile", "يرجى إضافة رقم هاتفك في ملفك الشخصي")}
              </p>
              <Button
                variant="outline"
                onClick={() => window.location.href = '/profile'}
                className="text-rose-600 border-rose-600"
              >
                {t("Go to Profile", "اذهب إلى الملف الشخصي")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setStep(1)}>
          {t("Back", "رجوع")}
        </Button>
        <Button 
          className="bg-rose-600 hover:bg-rose-700"
          onClick={() => setStep(3)}
        >
          {t("Next", "التالي")}
          <ArrowRight className={`w-5 h-5 ${isRTL ? 'mr-2' : 'ml-2'}`} />
        </Button>
      </div>
    </div>
  );

  const renderNotificationsStep = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {t("Stay Updated", "ابق على اطلاع")}
        </h2>
        <p className="text-gray-600">
          {t("Get notified about new opportunities and updates", "احصل على إشعارات حول الفرص الجديدة والتحديثات")}
        </p>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            {checklist.notificationsSet ? (
              <CheckCircle className="w-6 h-6 text-green-600" />
            ) : (
              <div className="w-6 h-6 border-2 border-gray-300 rounded-full" />
            )}
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <Bell className="w-5 h-5" />
                {t("Enable Notifications", "تفعيل الإشعارات")}
              </h3>
              <p className="text-sm text-gray-600">
                {t("Don't miss out on new volunteer opportunities", "لا تفوت الفرص التطوعية الجديدة")}
              </p>
            </div>
          </div>

          {!checklist.notificationsSet && (
            <div className="ml-9">
              <p className="text-sm text-amber-700 mb-2">
                {t("Enable notifications in your profile settings", "قم بتفعيل الإشعارات في إعدادات ملفك الشخصي")}
              </p>
              <Button
                variant="outline"
                onClick={() => window.location.href = '/profile'}
                className="text-rose-600 border-rose-600"
              >
                {t("Go to Settings", "اذهب إلى الإعدادات")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setStep(2)}>
          {t("Back", "رجوع")}
        </Button>
        <Button 
          className="bg-rose-600 hover:bg-rose-700"
          onClick={() => setStep(4)}
        >
          {t("Next", "التالي")}
          <ArrowRight className={`w-5 h-5 ${isRTL ? 'mr-2' : 'ml-2'}`} />
        </Button>
      </div>
    </div>
  );

  const renderCompletionStep = () => {
    const allComplete = Object.values(checklist).every(v => v);
    
    return (
      <div className="space-y-6">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {t("Getting Started Checklist", "قائمة البداية")}
          </h2>
          <p className="text-gray-600">
            {t("Complete these steps to get the most out of volunteering", "أكمل هذه الخطوات للاستفادة القصوى من التطوع")}
          </p>
        </div>

        <Card className="border-2 border-rose-200">
          <CardContent className="p-6 space-y-4">
            <div className={`flex items-center gap-3 ${checklist.profileComplete ? 'opacity-60' : ''}`}>
              {checklist.profileComplete ? (
                <CheckCircle className="w-6 h-6 text-green-600" />
              ) : (
                <div className="w-6 h-6 border-2 border-rose-400 rounded-full" />
              )}
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">
                  {t("✓ Complete Profile", "✓ أكمل الملف الشخصي")}
                </h3>
              </div>
            </div>

            <div className={`flex items-center gap-3 ${checklist.notificationsSet ? 'opacity-60' : ''}`}>
              {checklist.notificationsSet ? (
                <CheckCircle className="w-6 h-6 text-green-600" />
              ) : (
                <div className="w-6 h-6 border-2 border-rose-400 rounded-full" />
              )}
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">
                  {t("✓ Enable Notifications", "✓ فعّل الإشعارات")}
                </h3>
              </div>
            </div>

            <div className={`flex items-center gap-3 ${checklist.firstOpportunityViewed ? 'opacity-60' : ''}`}>
              {checklist.firstOpportunityViewed ? (
                <CheckCircle className="w-6 h-6 text-green-600" />
              ) : (
                <div className="w-6 h-6 border-2 border-rose-400 rounded-full" />
              )}
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">
                  {t("Browse Opportunities", "تصفح الفرص")}
                </h3>
              </div>
              {!checklist.firstOpportunityViewed && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={markOpportunityViewed}
                  className="text-rose-600 border-rose-600"
                >
                  {t("View Now", "شاهد الآن")}
                </Button>
              )}
            </div>

            <div className={`flex items-center gap-3 ${checklist.firstApplication ? 'opacity-60' : ''}`}>
              {checklist.firstApplication ? (
                <CheckCircle className="w-6 h-6 text-green-600" />
              ) : (
                <div className="w-6 h-6 border-2 border-rose-400 rounded-full" />
              )}
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">
                  {t("Apply to First Opportunity", "قدم على أول فرصة")}
                </h3>
              </div>
            </div>
          </CardContent>
        </Card>

        {allComplete && (
          <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
            <CardContent className="p-6 text-center">
              <Trophy className="w-16 h-16 text-amber-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {t("You're All Set! 🎉", "أنت جاهز! 🎉")}
              </h3>
              <p className="text-gray-600 mb-4">
                {t(
                  "You've completed the onboarding process. Start making a difference!",
                  "لقد أكملت عملية الإعداد. ابدأ في إحداث الفرق!"
                )}
              </p>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-between">
          <Button variant="outline" onClick={() => setStep(3)}>
            {t("Back", "رجوع")}
          </Button>
          <Button 
            className="bg-rose-600 hover:bg-rose-700"
            onClick={onComplete}
          >
            {t("Start Volunteering", "ابدأ التطوع")}
            <Heart className={`w-5 h-5 ${isRTL ? 'mr-2' : 'ml-2'}`} />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <Heart className="w-6 h-6 text-rose-600" />
                {t("Volunteer Onboarding", "إعداد المتطوع")}
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                {t(`Step ${step} of ${totalSteps}`, `الخطوة ${step} من ${totalSteps}`)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onComplete}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="flex gap-2 mt-4">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`flex-1 h-2 rounded-full ${
                  s <= step ? 'bg-rose-600' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-8">
          {step === 1 && renderWelcomeStep()}
          {step === 2 && renderProfileStep()}
          {step === 3 && renderNotificationsStep()}
          {step === 4 && renderCompletionStep()}
        </CardContent>
      </Card>
    </div>
  );
}
