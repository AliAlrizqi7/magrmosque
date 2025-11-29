
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  HelpCircle, 
  Search, 
  ChevronDown, 
  ChevronUp,
  Book,
  MessageSquare,
  Calendar,
  Heart,
  BookMarked,
  Users,
  Settings,
  Shield,
  Bell
} from "lucide-react";
import { getCurrentUser } from "@/services/authService"


export default function Help() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || "en");
      } catch (error) {
        // Guest user - use saved preference
        const savedLang = localStorage.getItem('guest_language') || 'en';
        setLanguage(savedLang);
      }
    };
    fetchUser();

    // Listen for language changes
    const handleLanguageChange = () => {
      const newLang = localStorage.getItem('guest_language') || 'en';
      setLanguage(newLang);
    };
    window.addEventListener('languageChanged', handleLanguageChange);
    return () => window.removeEventListener('languageChanged', handleLanguageChange);
  }, []);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const categories = [
    { id: "all", name: t("All", "الكل"), icon: Book },
    { id: "getting-started", name: t("Getting Started", "البداية"), icon: Shield },
    { id: "events", name: t("Events", "الفعاليات"), icon: Calendar },
    { id: "halaqa", name: t("Halaqa", "حلقة التحفيظ"), icon: BookMarked },
    { id: "volunteering", name: t("Volunteering", "التطوع"), icon: Heart },
    { id: "forum", name: t("Forum", "المنتدى"), icon: MessageSquare },
    { id: "account", name: t("Account", "الحساب"), icon: Settings }
  ];

  const faqs = [
    {
      category: "getting-started",
      question: t("How do I get started?", "كيف أبدأ؟"),
      answer: t(
        "1. Complete your profile with phone number\n2. Enable notifications in settings\n3. Browse events and lectures\n4. Join Halaqa or volunteer opportunities\n5. Use the AI assistant for help",
        "1. أكمل ملفك الشخصي برقم الهاتف\n2. فعّل الإشعارات في الإعدادات\n3. تصفح الفعاليات والمحاضرات\n4. انضم للحلقة أو فرص التطوع\n5. استخدم المساعد الذكي للمساعدة"
      )
    },
    {
      category: "getting-started",
      question: t("What is my role?", "ما هو دوري؟"),
      answer: t(
        "There are 4 roles:\n• Member - Can attend events, join Halaqa, volunteer\n• Imam - Manages lectures, Halaqa sessions, appointments\n• Staff - Assists with daily operations\n• Admin - Full system access and management",
        "هناك 4 أدوار:\n• عضو - يمكنه حضور الفعاليات والانضمام للحلقة والتطوع\n• إمام - يدير المحاضرات وجلسات الحلقة والمواعيد\n• موظف - يساعد في العمليات اليومية\n• مسؤول - وصول كامل للنظام والإدارة"
      )
    },
    {
      category: "events",
      question: t("How do I RSVP for an event?", "كيف أؤكد حضوري لفعالية؟"),
      answer: t(
        "1. Go to Events page\n2. Find the event you want to attend\n3. Click 'RSVP' button\n4. You'll receive a confirmation and reminders\n5. You can download .ics file to add to your calendar",
        "1. اذهب لصفحة الفعاليات\n2. ابحث عن الفعالية التي تريد حضورها\n3. انقر على زر 'تأكيد الحضور'\n4. ستتلقى تأكيداً وتذكيرات\n5. يمكنك تنزيل ملف .ics لإضافته لتقويمك"
      )
    },
    {
      category: "events",
      question: t("Can I volunteer at events?", "هل يمكنني التطوع في الفعاليات؟"),
      answer: t(
        "Yes! Many events need volunteers. Look for events with 'Volunteers Needed' badge. You can apply for specific volunteer roles and earn volunteer badges.",
        "نعم! العديد من الفعاليات تحتاج متطوعين. ابحث عن الفعاليات التي عليها علامة 'متطوعون مطلوبون'. يمكنك التقديم على أدوار تطوعية محددة وكسب أوسمة التطوع."
      )
    },
    {
      category: "halaqa",
      question: t("How do I join Halaqa?", "كيف أنضم للحلقة؟"),
      answer: t(
        "1. Go to Halaqa page\n2. View available sessions with imams\n3. Request a session time\n4. Imam will approve and schedule\n5. Attend regularly to track your progress",
        "1. اذهب لصفحة الحلقة\n2. شاهد الجلسات المتاحة مع الأئمة\n3. اطلب موعد جلسة\n4. سيوافق الإمام ويحدد الموعد\n5. احضر بانتظام لتتبع تقدمك"
      )
    },
    {
      category: "halaqa",
      question: t("Can I create my own learning plan?", "هل يمكنني إنشاء خطة تعلم خاصة؟"),
      answer: t(
        "Yes! Members can create weekly memorization plans:\n1. Go to Halaqa page\n2. Click 'Create Weekly Plan'\n3. Design your custom plan\n4. Submit to imam for review\n5. Imam will approve or suggest improvements",
        "نعم! يمكن للأعضاء إنشاء خطط حفظ أسبوعية:\n1. اذهب لصفحة الحلقة\n2. انقر 'إنشاء خطة أسبوعية'\n3. صمم خطتك المخصصة\n4. أرسلها للإمام للمراجعة\n5. سيوافق الإمام أو يقترح تحسينات"
      )
    },
    {
      category: "halaqa",
      question: t("What are Halaqa badges and points?", "ما هي أوسمة ونقاط الحلقة؟"),
      answer: t(
        "As you progress in memorization, you earn:\n• Points for completed sessions\n• Badges for milestones (first juz, consistency, etc.)\n• Levels based on total points\n• Recognition on leaderboards",
        "مع تقدمك في الحفظ، تكسب:\n• نقاط للجلسات المكتملة\n• أوسمة للإنجازات (أول جزء، الاستمرارية، إلخ)\n• مستويات بناءً على إجمالي النقاط\n• تقدير في لوحات الصدارة"
      )
    },
    {
      category: "volunteering",
      question: t("How do I start volunteering?", "كيف أبدأ التطوع؟"),
      answer: t(
        "1. Go to Volunteering page\n2. Browse available opportunities\n3. Click 'Apply' on opportunities that interest you\n4. Fill out application with your skills and availability\n5. Wait for coordinator approval",
        "1. اذهب لصفحة التطوع\n2. تصفح الفرص المتاحة\n3. انقر 'تقديم طلب' على الفرص التي تهمك\n4. املأ الطلب بمهاراتك ومدى توفرك\n5. انتظر موافقة المنسق"
      )
    },
    {
      category: "volunteering",
      question: t("How do I track volunteer hours?", "كيف أتتبع ساعات التطوع؟"),
      answer: t(
        "Volunteer hours are tracked automatically:\n• Clock in/out of shifts\n• Hours logged by coordinators\n• View total hours in profile\n• Earn badges at milestones (10, 50, 100 hours)",
        "يتم تتبع ساعات التطوع تلقائياً:\n• تسجيل الدخول/الخروج من المناوبات\n• الساعات المسجلة من قبل المنسقين\n• شاهد إجمالي الساعات في الملف الشخصي\n• اكسب أوسمة عند الإنجازات (10، 50، 100 ساعة)"
      )
    },
    {
      category: "forum",
      question: t("How do I access the forum?", "كيف أصل للمنتدى؟"),
      answer: t(
        "Forum access requires verification:\n1. Your account must be verified by admin\n2. For each topic, request participation\n3. Imam/admin will review and approve\n4. Once approved, you can post replies\n\nNote: Only staff can create new topics.",
        "الوصول للمنتدى يتطلب التحقق:\n1. يجب أن يكون حسابك موثقاً من قبل المسؤول\n2. لكل موضوع، اطلب المشاركة\n3. سيراجع الإمام/المسؤول ويوافق\n4. بعد الموافقة، يمكنك نشر الردود\n\nملاحظة: الموظفون فقط يمكنهم إنشاء مواضيع جديدة."
      )
    },
    {
      category: "forum",
      question: t("What is AI moderation?", "ما هو فحص المحتوى بالذكاء الاصطناعي؟"),
      answer: t(
        "All forum posts are analyzed by AI for:\n• Spam detection\n• Inappropriate content\n• Misinformation\n• Harmful content\n\nAdmins are notified of high-risk content for review.",
        "جميع منشورات المنتدى يتم فحصها بالذكاء الاصطناعي لـ:\n• كشف الرسائل المزعجة\n• المحتوى غير اللائق\n• المعلومات الخاطئة\n• المحتوى الضار\n\nيتم إخطار المسؤولين بالمحتوى عالي الخطورة للمراجعة."
      )
    },
    {
      category: "account",
      question: t("How do I change my language?", "كيف أغير لغتي؟"),
      answer: t(
        "1. Go to Settings/Profile page\n2. Find 'Language & Display' section\n3. Select English or Arabic\n4. Click 'Save Changes'\n5. Page will reload in selected language",
        "1. اذهب لصفحة الإعدادات/الملف الشخصي\n2. ابحث عن قسم 'اللغة والعرض'\n3. اختر الإنجليزية أو العربية\n4. انقر 'حفظ التغييرات'\n5. ستعاد تحميل الصفحة باللغة المختارة"
      )
    },
    {
      category: "account",
      question: t("How do I book an appointment with the imam?", "كيف أحجز موعداً مع الإمام؟"),
      answer: t(
        "1. Go to Appointments page\n2. Click 'Request Appointment'\n3. Select imam, date, and time\n4. Provide topic and notes\n5. Wait for approval\n6. You'll receive notification when approved",
        "1. اذهب لصفحة المواعيد\n2. انقر 'طلب موعد'\n3. اختر الإمام والتاريخ والوقت\n4. قدم الموضوع والملاحظات\n5. انتظر الموافقة\n6. ستتلقى إشعاراً عند الموافقة"
      )
    },
    {
      category: "account",
      question: t("What are notifications for?", "لماذا الإشعارات؟"),
      answer: t(
        "Notifications keep you updated on:\n• Event reminders (24h and 1h before)\n• Halaqa session reminders\n• Appointment approvals\n• New announcements\n• Forum participation approvals\n• Volunteer shift reminders\n\nConfigure in Settings > Notification Preferences",
        "الإشعارات تبقيك محدثاً بـ:\n• تذكيرات الفعاليات (24 ساعة وساعة قبل)\n• تذكيرات جلسات الحلقة\n• موافقات المواعيد\n• إعلانات جديدة\n• موافقات مشاركة المنتدى\n• تذكيرات مناوبات التطوع\n\nقم بالتكوين في الإعدادات > تفضيلات الإشعارات"
      )
    }
  ];

  const quickLinks = [
    { title: t("Watch Tutorial Video", "شاهد فيديو تعليمي"), url: "https://magr.org", icon: Book },
    { title: t("Contact Imam", "تواصل مع الإمام"), url: "/inbox", icon: MessageSquare },
    { title: t("Visit MAGR Website", "زر موقع MAGR"), url: "https://magr.org", icon: Shield, external: true }
  ];

  const filteredFaqs = faqs.filter(faq => {
    const matchesCategory = selectedCategory === "all" || faq.category === selectedCategory;
    const matchesSearch = searchQuery === "" ||
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className={`min-h-screen p-3 md:p-6 lg:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 dark:from-blue-600 dark:to-indigo-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <HelpCircle className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            {t("Help & Support", "المساعدة والدعم")}
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            {t("Find answers to common questions", "ابحث عن إجابات للأسئلة الشائعة")}
          </p>
        </div>

        {/* Search */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="relative">
              <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
              <Input
                placeholder={t("Search help articles...", "ابحث في مقالات المساعدة...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${isRTL ? 'pr-12' : 'pl-12'} text-lg h-14 dark:bg-gray-700 dark:text-white dark:border-gray-600`}
              />
            </div>
          </CardContent>
        </Card>

        {/* Categories */}
        <div className="flex flex-wrap gap-2">
          {categories.map(cat => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border dark:border-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Links */}
        <div className="grid md:grid-cols-3 gap-4">
          {quickLinks.map((link, idx) => {
            const Icon = link.icon;
            return (
              <a
                key={idx}
                href={link.url}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noopener noreferrer" : undefined}
                className="block"
              >
                <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-blue-300 dark:bg-gray-800 dark:border-gray-700 dark:hover:border-blue-600">
                  <CardContent className="p-6 text-center">
                    <Icon className="w-12 h-12 text-blue-600 dark:text-blue-400 mx-auto mb-3" />
                    <h3 className="font-bold text-gray-900 dark:text-white">{link.title}</h3>
                  </CardContent>
                </Card>
              </a>
            );
          })}
        </div>

        {/* FAQs */}
        <div className="space-y-3">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {t("Frequently Asked Questions", "الأسئلة الشائعة")}
          </h2>
          {filteredFaqs.length === 0 ? (
            <Card className="dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-12 text-center">
                <p className="text-gray-500 dark:text-gray-400">
                  {t("No results found. Try a different search.", "لم يتم العثور على نتائج. جرب بحثاً مختلفاً.")}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredFaqs.map((faq, idx) => (
              <Card key={idx} className="overflow-hidden dark:bg-gray-800 dark:border-gray-700">
                <button
                  onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                  className="w-full text-left p-5 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 text-xs">
                          {categories.find(c => c.id === faq.category)?.name}
                        </Badge>
                      </div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-lg">{faq.question}</h3>
                    </div>
                    {expandedFaq === idx ? (
                      <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    )}
                  </div>
                </button>
                {expandedFaq === idx && (
                  <div className="px-5 pb-5">
                    <div className="pt-4 border-t dark:border-gray-700">
                      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>

        {/* Contact Support */}
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 dark:bg-gray-800 dark:border-emerald-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300">
              <Bell className="w-5 h-5" />
              {t("Still Need Help?", "لا تزال بحاجة للمساعدة؟")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 dark:text-gray-300 mb-4">
              {t(
                "Can't find what you're looking for? Use the AI assistant (bot icon) or contact the mosque administration.",
                "لا يمكنك العثور على ما تبحث عنه؟ استخدم المساعد الذكي (أيقونة الروبوت) أو تواصل مع إدارة المسجد."
              )}
            </p>
            <div className="space-y-2 text-sm dark:text-gray-300">
              <div>
                <p className="font-semibold text-gray-800 dark:text-gray-200 mb-1">
                  {t("General Inquiries - Barbra Martinez:", "الاستفسارات العامة - باربرا مارتينيز:")}
                </p>
                <p><strong>{t("Email:", "البريد الإلكتروني:")}</strong> info@magr.org</p>
                <p><strong>{t("Phone:", "الهاتف:")}</strong> (815) 397-3311</p>
              </div>
              <div className="pt-2 border-t dark:border-gray-700">
                <p className="font-semibold text-gray-800 dark:text-gray-200 mb-1">
                  {t("Imam Dr. Mohamed Ahmed Elghobashy:", "الإمام د. محمد أحمد الغباشي:")}
                </p>
                <p><strong>{t("Email:", "البريد الإلكتروني:")}</strong> imam@magr.org</p>
                <p><strong>{t("Cell:", "الجوال:")}</strong> (361) 232-1485</p>
              </div>
              <div className="pt-2">
                <p><strong>{t("Address:", "العنوان:")}</strong> 5921 Darlene Dr, Rockford, IL 61109</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
