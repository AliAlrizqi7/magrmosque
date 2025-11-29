import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  X, 
  ArrowRight, 
  Calendar,
  MessageSquare,
  BookMarked,
  Heart,
  Bell,
  Shield,
  CheckCircle
} from "lucide-react";

export default function WelcomeOnboarding({ user, language, onComplete }) {
  const [step, setStep] = useState(0);
  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const steps = [
    {
      title: t("Welcome to MAGR Masjid Portal! 🕌", "مرحباً ببوابة مسجد ماجر! 🕌"),
      description: t(
        "Your complete community platform for events, learning, and connections.",
        "منصتك المجتمعية الكاملة للفعاليات والتعلم والتواصل."
      ),
      icon: Shield,
      color: "emerald",
      features: [
        { icon: Calendar, text: t("Track Events & Lectures", "تتبع الفعاليات والمحاضرات") },
        { icon: BookMarked, text: t("Join Quran Memorization", "انضم لتحفيظ القرآن") },
        { icon: Heart, text: t("Volunteer & Contribute", "تطوع وساهم") },
        { icon: MessageSquare, text: t("Community Forum", "منتدى المجتمع") }
      ]
    },
    {
      title: t("Quick Navigation 🧭", "التنقل السريع 🧭"),
      description: t(
        "Find everything easily from the sidebar menu.",
        "اعثر على كل شيء بسهولة من قائمة الشريط الجانبي."
      ),
      icon: Bell,
      color: "blue",
      tips: [
        t("• Click the menu icon (☰) to open sidebar", "• انقر على أيقونة القائمة (☰) لفتح الشريط الجانبي"),
        t("• Home button for quick return", "• زر الرئيسية للعودة السريعة"),
        t("• Bell icon for notifications", "• أيقونة الجرس للإشعارات"),
        t("• Bot icon for AI assistant", "• أيقونة الروبوت للمساعد الذكي")
      ]
    },
    {
      title: t("Stay Connected 📱", "ابق متصلاً 📱"),
      description: t(
        "Enable notifications to never miss important updates.",
        "فعّل الإشعارات حتى لا تفوتك التحديثات المهمة."
      ),
      icon: Bell,
      color: "purple",
      action: {
        text: t("Go to Settings", "اذهب للإعدادات"),
        onClick: () => window.location.href = '/profile'
      }
    }
  ];

  const currentStep = steps[step];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl shadow-2xl border-0 overflow-hidden">
        <CardContent className="p-0">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-700 dark:to-teal-700 p-6 md:p-8 text-white relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={onComplete}
              className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-full"
            >
              <X className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-4 md:gap-6">
              <div className="w-14 h-14 md:w-16 md:h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <currentStep.icon className="w-8 h-8 md:w-10 md:h-10" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl md:text-3xl font-bold mb-2">{currentStep.title}</h2>
                <p className="text-emerald-50 text-sm md:text-base">{currentStep.description}</p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 md:p-8 bg-white dark:bg-gray-800">
            {step === 0 && (
              <div className="grid md:grid-cols-2 gap-3 md:gap-4">
                {currentStep.features.map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-100 dark:border-emerald-800 hover:shadow-md transition-shadow">
                    <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <span className="font-medium text-gray-900 dark:text-white text-sm md:text-base">{feature.text}</span>
                  </div>
                ))}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-3">
                {currentStep.tips.map((tip, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
                    <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                    <p className="text-gray-700 dark:text-gray-300 text-sm md:text-base">{tip}</p>
                  </div>
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="text-center py-6 md:py-8">
                <div className="w-20 h-20 md:w-24 md:h-24 bg-purple-100 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Bell className="w-12 h-12 md:w-14 md:h-14 text-purple-600 dark:text-purple-400" />
                </div>
                <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm md:text-base px-4">
                  {t(
                    "Enable event, lecture, and message notifications in your profile settings.",
                    "فعّل إشعارات الفعاليات والمحاضرات والرسائل في إعدادات ملفك الشخصي."
                  )}
                </p>
                {currentStep.action && (
                  <Button
                    onClick={currentStep.action.onClick}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    {currentStep.action.text}
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t dark:border-gray-700 p-6 bg-gray-50 dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {steps.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2 rounded-full transition-all ${
                      idx === step 
                        ? 'w-8 bg-emerald-600 dark:bg-emerald-500' 
                        : 'w-2 bg-gray-300 dark:bg-gray-600'
                    }`}
                  />
                ))}
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={onComplete}
                  className="dark:border-gray-600 dark:text-gray-300"
                >
                  {t("Skip", "تخطي")}
                </Button>
                {step < steps.length - 1 ? (
                  <Button
                    onClick={() => setStep(step + 1)}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    {t("Next", "التالي")}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'mr-2' : 'ml-2'}`} />
                  </Button>
                ) : (
                  <Button
                    onClick={onComplete}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {t("Get Started", "ابدأ الآن")}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}