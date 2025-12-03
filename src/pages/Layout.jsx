
import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl, getDashboardPath } from "@/utils";
import { listenToAuthChanges, updateCurrentUserProfile, logout as logoutUser, syncEmailVerificationStatus } from "@/services/authService"
import { fetchUnreadNotifications, markNotificationRead as markNotificationReadService } from "@/services/notificationsService"
import { getAppSettings } from "@/services/appSettingsService"
import { format } from "date-fns";
import {
  LayoutDashboard,
  Calendar,
  Megaphone,
  BookOpen,
  Inbox,
  Clock,
  Users,
  Settings,
  LogOut,
  Building2,
  Bell,
  Globe,
  Home,
  ArrowLeft,
  MessageSquare,
  Shield,
  Heart,
  BookMarked,
  MessageCircle,
  Bot,
  Trophy,
  Briefcase,
  HelpCircle,
  TrendingUp,
  Search,
  Moon,
  Sun,
  User,
  UserPlus,
  Phone,
  MapPin,
  Mail,
  ExternalLink,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
  useSidebar
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import HalaqaReminderService from "@/components/halaqa/HalaqaReminderService";
import EventReminderService from "@/components/events/EventReminderService";
import PrayerReminderService from "@/components/prayer/PrayerReminderService";
import AutoPrayerTimeService from "@/components/prayer/AutoPrayerTimeService";
import AIChatbot from "@/components/chatbot/AIChatbot";
import WelcomeOnboarding from "@/components/onboarding/WelcomeOnboarding";
import PWAInstallPrompt from "@/components/pwa/PWAInstallPrompt";
import ServiceWorkerManager from "@/components/pwa/ServiceWorkerManager";
import DailyLoginTracker from "@/components/engagement/DailyLoginTracker";
import PointsDisplay from "@/components/engagement/PointsDisplay";
import MagrLogo from "@/components/ui/MagrLogo";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AutomationScheduler from "@/components/events/AutomationScheduler";
import { auth } from "@/firebase";

const ONBOARDING_KEY = "magr_onboarding_seen_v1";

function SidebarCloser() {
  const { setOpen } = useSidebar();
  const location = useLocation();
  const previousPathRef = useRef(location.pathname);

  useEffect(() => {
    if (previousPathRef.current !== location.pathname) {
      setOpen(false);
      previousPathRef.current = location.pathname;
    }
  }, [location.pathname, setOpen]);

  return null;
}

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [devMode, setDevMode] = useState(false);
  const [tempRole, setTempRole] = useState(null);
  const [tempGender, setTempGender] = useState(null);
  const [showChatbot, setShowChatbot] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [theme, setTheme] = useState("light");
  const [showDonationDialog, setShowDonationDialog] = useState(false);
  const [showIQRADialog, setShowIQRADialog] = useState(false);
  const [gamificationEnabled, setGamificationEnabled] = useState(true);
  const notificationRef = useRef(null);

  const t = (en, ar) => (language === "en" ? en : ar);
  const role = user?.role || "user";
  const isPrivileged = ["admin", "imam", "staff", "fstaff"].includes(role);
  const isGoogleProvider =
    auth.currentUser?.providerData?.some((p) => p.providerId === "google.com") || false;

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showNotifications]);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = listenToAuthChanges((currentUser) => {
      setAuthReady(true);
      if (!currentUser) {
        setUser(null);
        const savedLang = localStorage.getItem('guest_language') || "en";
        setLanguage(savedLang);
        setLoading(false);
        return;
      }

      setUser(currentUser);
      setLanguage(currentUser.preferred_language || "en");
      setLoading(false);

      const hasSeenOnboarding = localStorage.getItem(ONBOARDING_KEY);
      if (!hasSeenOnboarding) {
        setShowOnboarding(true);
      }

      fetchUnreadNotifications()
        .then(setNotifications)
        .catch((error) => console.error("Error fetching notifications:", error));
    });

    return () => {
      unsubscribe();
    };
  }, [navigate]);

  useEffect(() => {
    if (!user?.id) return;

    const interval = setInterval(() => {
      fetchUnreadNotifications().then(setNotifications).catch(() => {});
    }, 30000);

    return () => clearInterval(interval);
  }, [user?.id]);

  // Initialize dev mode values only once when user loads
  useEffect(() => {
    if (user && tempRole === null && tempGender === null) {
      setTempRole(user.role);
      setTempGender(user.gender);
    }
  }, [user, tempRole, tempGender]);

  const { data: gamificationSettings } = useQuery({
    queryKey: ['gamificationSettings'],
    queryFn: getAppSettings,
  });

  useEffect(() => {
    if (gamificationSettings) {
      setGamificationEnabled(gamificationSettings.setting_value?.enabled !== false);
    }
  }, [gamificationSettings]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) return;

    const lowerPath = location.pathname.toLowerCase();
    const handleVerifiedRouting = (u) => {
      if (lowerPath === "/login" || lowerPath === "/signup" || lowerPath === "/verify-email") {
        const dashboard = getDashboardPath(u.role, u.gender);
        navigate(dashboard);
      }
    };

    if (!user.emailVerified && !isGoogleProvider) {
      syncEmailVerificationStatus()
        .then((refreshed) => {
          if (refreshed?.emailVerified) {
            setUser(refreshed);
            handleVerifiedRouting(refreshed);
          } else if (lowerPath !== "/verify-email") {
            navigate("/verify-email");
          }
        })
        .catch(() => {
          if (lowerPath !== "/verify-email") navigate("/verify-email");
        });
      return;
    }

    handleVerifiedRouting(user);
  }, [authReady, user, location.pathname, navigate]);

  const completeOnboarding = () => {
    setShowOnboarding(false);
    if (typeof window !== "undefined") {
      localStorage.setItem(ONBOARDING_KEY, "true");
    }
  };

  const markNotificationRead = async (id) => {
    try {
      await markNotificationReadService(id);
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const switchRole = (newRole) => {
    setTempRole(newRole);
  };

  const switchGender = (newGender) => {
    setTempGender(newGender);
  };

  const toggleLanguage = async () => {
    const newLang = language === "en" ? "ar" : "en";
    setLanguage(newLang);
    localStorage.setItem('guest_language', newLang);
    
    if (user) {
      try {
        await updateCurrentUserProfile({ preferred_language: newLang });
      } catch (error) {
        console.error("Error updating language:", error);
      }
    }
    
    window.dispatchEvent(new Event('languageChanged'));
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const handleLogout = () => {
    logoutUser();
  };

  const isRTL = language === "ar";

  const getNavigationItems = () => {
    if (!user) {
      return [
        { title: t("Home", "الصفحة الرئيسية"), url: createPageUrl("MainPage"), icon: Home },
        { title: t("Events", "الفعاليات"), url: createPageUrl("MemberEvents"), icon: Calendar },
        { title: t("Lectures", "المحاضرات"), url: createPageUrl("MemberLectures"), icon: BookOpen },
        { title: t("Quran", "القرآن"), url: createPageUrl("QuranReader"), icon: BookMarked },
        { title: t("Prayer Times", "أوقات الصلاة"), url: createPageUrl("MemberPrayerTimes"), icon: Clock },
        { title: t("Help", "المساعدة"), url: createPageUrl("Help"), icon: HelpCircle },
      ];
    }

    const role = devMode ? tempRole : (user?.role || "user");
    const gender = devMode ? tempGender : (user?.gender || "male");

    const adminItems = [
      { title: t("Home", "الصفحة الرئيسية"), url: createPageUrl("MainPage"), icon: Home },
      { title: t("Dashboard", "لوحة التحكم"), url: createPageUrl("AdminDashboard"), icon: LayoutDashboard },
      { title: t("Analytics", "التحليلات"), url: createPageUrl("Analytics"), icon: TrendingUp },
      { title: t("Events", "الفعاليات"), url: createPageUrl("AdminEvents"), icon: Calendar },
      { title: t("Announcements", "الإعلانات"), url: createPageUrl("AdminAnnouncements"), icon: Megaphone },
      { title: t("Lectures", "المحاضرات"), url: createPageUrl("AdminLectures"), icon: BookOpen },
      { title: t("Quran", "القرآن"), url: createPageUrl("QuranReader"), icon: BookMarked },
      { title: t("Halaqa", "حلقات التحفيظ"), url: createPageUrl("AdminHalaqa"), icon: BookMarked },
      { title: t("Volunteering", "التطوع"), url: createPageUrl("AdminVolunteering"), icon: Heart },
      { title: t("Volunteer Dashboard", "لوحة المتطوعين"), url: createPageUrl("AdminVolunteerDashboard"), icon: Briefcase },
      { title: t("Appointments", "المواعيد"), url: createPageUrl("AdminAppointments"), icon: Clock },
      { title: t("Users", "المستخدمين"), url: createPageUrl("AdminUsers"), icon: Users },
      { title: t("Feedback", "الملاحظات"), url: createPageUrl("AdminFeedback"), icon: MessageSquare },
      { title: t("Leaderboards", "لوحات الصدارة"), url: createPageUrl("Leaderboards"), icon: Trophy },
      { title: t("Community Chat", "المحادثة"), url: createPageUrl("CommunityChat"), icon: MessageCircle },
      { title: t("Prayer Times", "أوقات الصلاة"), url: createPageUrl("AdminPrayerTimes"), icon: Clock },
      { title: t("Search", "بحث"), url: createPageUrl("AdvancedSearch"), icon: Search },
      { title: t("Help", "المساعدة"), url: createPageUrl("Help"), icon: HelpCircle },
      { title: t("Settings", "الإعدادات"), url: createPageUrl("AdminSettings"), icon: Settings },
    ];

    const imamItems = [
      { title: t("Home", "الصفحة الرئيسية"), url: createPageUrl("MainPage"), icon: Home },
      { title: t("Dashboard", "لوحة التحكم"), url: createPageUrl("ImamDashboard"), icon: LayoutDashboard },
      { title: t("Announcements", "الإعلانات"), url: createPageUrl("AdminAnnouncements"), icon: Megaphone },
      { title: t("Events", "الفعاليات"), url: createPageUrl("AdminEvents"), icon: Calendar },
      { title: t("Lectures", "المحاضرات"), url: createPageUrl("ImamLectures"), icon: BookOpen },
      { title: t("Quran", "القرآن"), url: createPageUrl("QuranReader"), icon: BookMarked },
      { title: t("Halaqa", "حلقات التحفيظ"), url: createPageUrl("ImamHalaqa"), icon: BookMarked },
      { title: t("Volunteering", "التطوع"), url: createPageUrl("AdminVolunteering"), icon: Heart },
      { title: t("Inbox", "الرسائل"), url: createPageUrl("ImamInbox"), icon: Inbox },
      { title: t("Appointments", "المواعيد"), url: createPageUrl("ImamAppointments"), icon: Clock },
      { title: t("Feedback", "الملاحظات"), url: createPageUrl("AdminFeedback"), icon: MessageSquare },
      { title: t("Leaderboards", "لوحات الصدارة"), url: createPageUrl("Leaderboards"), icon: Trophy },
      { title: t("Community Chat", "المحادثة"), url: createPageUrl("CommunityChat"), icon: MessageCircle },
      { title: t("Search", "بحث"), url: createPageUrl("AdvancedSearch"), icon: Search },
      { title: t("Help", "المساعدة"), url: createPageUrl("Help"), icon: HelpCircle },
      { title: t("Settings", "الإعدادات"), url: createPageUrl("ImamProfile"), icon: Settings },
    ];
    
    const fstaffItems = [
      { title: t("Home", "الصفحة الرئيسية"), url: createPageUrl("MainPage"), icon: Home },
      { title: t("Dashboard", "لوحة التحكم"), url: createPageUrl("FStaffDashboard"), icon: LayoutDashboard },
      { title: t("Events", "الفعاليات"), url: createPageUrl("FStaffEvents"), icon: Calendar },
      { title: t("Quran", "القرآن"), url: createPageUrl("QuranReader"), icon: BookMarked },
      { title: t("Halaqa", "حلقات التحفيظ"), url: createPageUrl("FStaffHalaqa"), icon: BookMarked },
      { title: t("Forum", "المنتدى"), url: createPageUrl("FStaffForum"), icon: MessageSquare },
      { title: t("Volunteering", "التطوع"), url: createPageUrl("FStaffVolunteering"), icon: Heart },
      { title: t("Community Chat", "المحادثة"), url: createPageUrl("CommunityChat"), icon: MessageCircle },
      { title: t("Prayer Times", "أوقات الصلاة"), url: createPageUrl("MemberPrayerTimes"), icon: Clock },
      { title: t("Search", "بحث"), url: createPageUrl("AdvancedSearch"), icon: Search },
      { title: t("Help", "المساعدة"), url: createPageUrl("Help"), icon: HelpCircle },
      { title: t("Settings", "الإعدادات"), url: createPageUrl("MemberProfile"), icon: Settings },
    ];

    const memberItems = [
      { title: t("Home", "الصفحة الرئيسية"), url: createPageUrl("MainPage"), icon: Home },
      { title: t("My Dashboard", "لوحتي"), url: createPageUrl(gender === 'female' ? "FemaleMemberDashboard" : "MemberDashboard"), icon: LayoutDashboard },
      { title: t("Announcements", "الإعلانات"), url: createPageUrl("MemberAnnouncements"), icon: Megaphone },
      { title: t("Events", "الفعاليات"), url: createPageUrl("MemberEvents"), icon: Calendar },
      { title: t("Lectures", "المحاضرات"), url: createPageUrl("MemberLectures"), icon: BookOpen },
      { title: t("Quran", "القرآن"), url: createPageUrl("QuranReader"), icon: BookMarked },
      { title: t("Halaqa", "حلقات التحفيظ"), url: createPageUrl("MemberHalaqa"), icon: BookMarked },
      { title: t("Volunteering", "التطوع"), url: createPageUrl("MemberVolunteering"), icon: Heart },
      { title: t("Forum", "المنتدى"), url: createPageUrl("MemberForum"), icon: MessageSquare },
      { title: t("Leaderboards", "لوحات الصدارة"), url: createPageUrl("Leaderboards"), icon: Trophy },
      { title: t("Community Chat", "المحادثة"), url: createPageUrl("CommunityChat"), icon: MessageCircle },
      { title: t("Prayer Times", "أوقات الصلاة"), url: createPageUrl("MemberPrayerTimes"), icon: Clock },
      { title: t("Inbox", "الرسائل"), url: createPageUrl("MemberInbox"), icon: Inbox },
      { title: t("Appointments", "المواعيد"), url: createPageUrl("MemberAppointments"), icon: Calendar },
      { title: t("Feedback", "الملاحظات"), url: createPageUrl("MemberFeedback"), icon: MessageSquare },
      { title: t("Search", "بحث"), url: createPageUrl("AdvancedSearch"), icon: Search },
      { title: t("Help", "المساعدة"), url: createPageUrl("Help"), icon: HelpCircle },
      { title: t("Settings", "الإعدادات"), url: createPageUrl("MemberProfile"), icon: Settings },
    ];

    if (role === "admin") return adminItems;
    if (role === "imam" || role === "staff") return imamItems;
    if (role === "fstaff") return fstaffItems;
    return memberItems;
  };

  const isHomePage = () => {
    return location.pathname === createPageUrl("MainPage");
  };

  const goToHome = () => {
    navigate(createPageUrl("MainPage"));
  };


  const redirectToLogin = () => {
    navigate('/login');
  };
  const redirectToSignup = () => {
    navigate('/signup');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-gray-900 dark:to-gray-800">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 dark:border-emerald-400" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <style>{`
        :root {
          --color-bg-primary: #ffffff;
          --color-bg-secondary: #f9fafb;
          --color-bg-tertiary: #f3f4f6;
          --color-text-primary: #111827;
          --color-text-secondary: #6b7280;
          --color-border: #e5e7eb;
          --color-emerald: #10b981;
          --color-emerald-dark: #059669;
        }

        .dark {
          --color-bg-primary: #1f2937;
          --color-bg-secondary: #111827;
          --color-bg-tertiary: #374151;
          --color-text-primary: #f9fafb;
          --color-text-secondary: #d1d5db;
          --color-border: #374151;
          --color-emerald: #34d399;
          --color-emerald-dark: #10b981;
        }

        .dark body {
          background-color: var(--color-bg-secondary);
          color: var(--color-text-primary);
        }

        @font-face {
          font-family: 'Arabic';
          font-style: normal;
          font-display: swap;
        }

        .font-arabic {
          font-family: 'Traditional Arabic', 'Al Qalam', 'Arabic', serif;
          font-weight: normal;
          line-height: 2;
        }

        /* Touch-friendly buttons */
        @media (max-width: 768px) {
          button, a[role="button"] {
            min-height: 44px;
            min-width: 44px;
          }
        }

        /* iOS safe area */
        @supports (padding: max(0px)) {
          body {
            padding-left: env(safe-area-inset-left);
            padding-right: env(safe-area-inset-right);
            padding-bottom: env(safe-area-inset-bottom);
          }
        }

        /* Smooth scrolling */
        html {
          scroll-behavior: smooth;
          -webkit-overflow-scrolling: touch;
        }

        /* PWA styles */
        @media (display-mode: standalone) {
          body {
            user-select: none;
            -webkit-user-select: none;
          }
        }

        /* Offline indicator */
        .offline::before {
          content: "Offline Mode";
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          background: #f59e0b;
          color: white;
          text-align: center;
          padding: 8px;
          font-size: 14px;
          z-index: 9999;
        }
      `}</style>

      {user && isPrivileged && <HalaqaReminderService />}
      {user && isPrivileged && <EventReminderService />}
      {user && isPrivileged && <PrayerReminderService />}
      {user && isPrivileged && <AutoPrayerTimeService />}
      {user && isPrivileged && <AutomationScheduler />}
      {user && isPrivileged && <DailyLoginTracker />}
      <ServiceWorkerManager />
      <PWAInstallPrompt language={language} />
      <SidebarCloser />

      {showOnboarding && user && (
        <WelcomeOnboarding
          user={user}
          language={language}
          onComplete={completeOnboarding}
        />
      )}

      <div className={`min-h-screen flex w-full bg-gradient-to-br from-gray-50 to-emerald-50/30 dark:from-gray-900 dark:to-gray-800 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <Sidebar side={isRTL ? "right" : "left"} className={`${isRTL ? 'border-l' : 'border-r'} border-emerald-100 dark:border-gray-800 bg-white dark:bg-gray-900`}>
          <SidebarHeader className="border-b border-emerald-100 dark:border-gray-800 p-4 md:p-6">
            <div className="flex items-center gap-2 md:gap-3 cursor-pointer" onClick={goToHome}>
              <div className="rounded-2xl bg-white shadow-sm p-1.5">
                <MagrLogo size={36} />
              </div>
              <div className={isRTL ? "text-right" : ""}>
                <h2 className="font-bold text-lg md:text-xl text-gray-900 dark:text-white">
                  {t("MAGR Masjid", "مسجد ماجر")}
                </h2>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  {t("Community Portal", "بوابة المجتمع")}
                </p>
              </div>
            </div>
          </SidebarHeader>

          <SidebarContent className="p-2">
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-3 py-2">
                {t("Navigation", "التنقل")}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {getNavigationItems().map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        className={`hover:bg-emerald-50 dark:hover:bg-gray-800 hover:text-emerald-700 dark:hover:text-emerald-400 transition-all duration-200 rounded-lg mb-1 ${
                          location.pathname === item.url ? 'bg-emerald-50 dark:bg-gray-800 text-emerald-700 dark:text-emerald-400 font-semibold' : 'dark:text-gray-300'
                        }`}
                      >
                        <Link to={item.url} className={`flex items-center gap-3 px-3 py-2.5 w-full ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                          <item.icon className="w-5 h-5 flex-shrink-0" />
                          <span className="text-sm md:text-base flex-1">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                  
                  {/* IQRA School Button */}
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      className="hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-700 dark:hover:text-indigo-400 transition-all duration-200 rounded-lg mb-1 dark:text-gray-300"
                      onClick={() => setShowIQRADialog(true)}
                    >
                      <div className={`flex items-center gap-3 px-3 py-2.5 w-full ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                        <BookOpen className="w-5 h-5 flex-shrink-0" />
                        <span className="text-sm md:text-base flex-1">{t("IQRA School", "مدرسة إقرأ")}</span>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  
                  {/* Donate Button */}
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      className="hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-700 dark:hover:text-rose-400 transition-all duration-200 rounded-lg mb-1 dark:text-gray-300"
                      onClick={() => setShowDonationDialog(true)}
                    >
                      <div className={`flex items-center gap-3 px-3 py-2.5 w-full ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                        <Heart className="w-5 h-5 flex-shrink-0" />
                        <span className="text-sm md:text-base flex-1">{t("Donate", "تبرع")}</span>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-emerald-100 dark:border-gray-800 p-3 md:p-4 space-y-3">
            {/* Theme Toggle */}
            <Button
              variant="outline"
              className={`w-full gap-2 text-sm border-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 ${isRTL ? 'flex-row-reverse' : 'justify-start'}`}
              onClick={toggleTheme}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              {theme === 'light' ? t("Dark Mode", "الوضع الداكن") : t("Light Mode", "الوضع الفاتح")}
            </Button>

            {/* Language Toggle */}
            <Button
              variant="outline"
              className={`w-full gap-2 text-sm border-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 ${isRTL ? 'flex-row-reverse' : 'justify-start'}`}
              onClick={toggleLanguage}
            >
              <Globe className="w-4 h-4" />
              {language === "en" ? "العربية" : "English"}
            </Button>

            {user ? (
              <>
                {/* Points Display - Only show if gamification is enabled */}
                {gamificationEnabled && (
                  <div className="pb-3 border-b border-gray-200 dark:border-gray-700">
                    <PointsDisplay userId={user.id} language={language} compact={true} />
                  </div>
                )}

                {/* Dev Mode (admin only) */}
                {role === "admin" && (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-2 md:p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-yellow-800 dark:text-yellow-400 flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        {t("Dev Mode", "وضع المطور")}
                      </span>
                      <input
                        type="checkbox"
                        checked={devMode}
                        onChange={(e) => setDevMode(e.target.checked)}
                        className="w-4 h-4"
                      />
                    </div>
                    {devMode && (
                      <div className="space-y-2">
                        <select
                          value={tempRole}
                          onChange={(e) => switchRole(e.target.value)}
                          className="w-full text-xs border border-yellow-300 dark:border-yellow-700 dark:bg-gray-800 dark:text-gray-200 rounded px-2 py-1"
                        >
                          <option value="user">{t("Member", "عضو")}</option>
                          <option value="imam">{t("Imam", "إمام")}</option>
                          <option value="staff">{t("Staff", "موظف")}</option>
                          <option value="fstaff">{t("Female Staff", "موظفة")}</option>
                          <option value="admin">{t("Admin", "مسؤول")}</option>
                        </select>
                        {tempRole === 'user' && (
                          <select
                            value={tempGender}
                            onChange={(e) => switchGender(e.target.value)}
                            className="w-full text-xs border border-yellow-300 dark:border-yellow-700 dark:bg-gray-800 dark:text-gray-200 rounded px-2 py-1"
                          >
                            <option value="male">{t("Male", "ذكر")}</option>
                            <option value="female">{t("Female", "أنثى")}</option>
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* User Profile */}
                <div className={`flex items-center gap-2 md:gap-3 p-2 md:p-3 bg-emerald-50 dark:bg-gray-800 rounded-lg ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <div className="w-8 h-8 md:w-10 md:h-10 bg-emerald-600 dark:bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-xs md:text-sm">
                      {user?.full_name?.[0]?.toUpperCase() || "U"}
                    </span>
                  </div>
                  <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : ''}`}>
                    <p className="font-semibold text-gray-900 dark:text-white text-xs md:text-sm truncate">
                      {user?.full_name || t("User", "مستخدم")}
                    </p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 capitalize">
                      {devMode ? `${tempRole}${tempRole === 'user' ? ` (${tempGender})` : ''} (${t("Dev", "تجريبي")})` : (user?.role || t("member", "عضو"))}
                    </p>
                  </div>
                </div>

                {/* Logout Button */}
                <Button
                  variant="ghost"
                  className={`w-full gap-2 text-sm text-red-600 dark:text-red-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 ${isRTL ? 'flex-row-reverse' : 'justify-start'}`}
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4" />
                  {t("Logout", "تسجيل الخروج")}
                </Button>
              </>
            ) : (
              <>
                {/* Guest Sign In/Sign Up */}
                <div className="space-y-2">
                  <Button
                    className={`w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}
                    onClick={() => redirectToLogin()}
                  >
                    <User className="w-4 h-4" />
                    {t("Sign In", "تسجيل الدخول")}
                  </Button>
                  <Button
                    variant="outline"
                    className={`w-full border-emerald-600 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-900/20 gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}
                    onClick={() => redirectToSignup()}
                  >
                    <UserPlus className="w-4 h-4" />
                    {t("Sign Up", "إنشاء حساب")}
                  </Button>
                </div>
              </>
            )}
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col min-w-0">
          <header className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-emerald-100 dark:border-gray-800 px-3 md:px-6 py-3 md:py-4 sticky top-0 z-40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 md:gap-3">
                <SidebarTrigger className="hover:bg-emerald-50 dark:hover:bg-gray-800 p-2 rounded-lg transition-colors duration-200" />
                {!isHomePage() && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={goToHome}
                    className="hidden lg:flex items-center gap-2 hover:bg-emerald-50 dark:hover:bg-gray-800 dark:text-gray-200"
                  >
                    <Home className="w-4 h-4" />
                    {t("Home", "الرئيسية")}
                  </Button>
                )}
                {!isHomePage() && user && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(-1)}
                    className="hidden lg:flex items-center gap-2 hover:bg-emerald-50 dark:hover:bg-gray-800 dark:text-gray-200"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    {t("Back", "رجوع")}
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-1.5 md:gap-2 lg:hidden">
                <Building2 className="w-5 h-5 md:w-6 md:h-6 text-emerald-600 dark:text-emerald-400" />
                <h1 className="text-sm md:text-lg font-bold text-gray-900 dark:text-white">
                  {t("MAGR Masjid", "مسجد ماجر")}
                </h1>
              </div>
              <div className="flex items-center gap-1 md:gap-2">
                {!isHomePage() && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={goToHome}
                    className="lg:hidden h-8 w-8 md:h-10 md:w-10 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    <Home className="w-4 h-4 md:w-5 md:h-5" />
                  </Button>
                )}

                {user && (
                  <>
                    <div className="relative" ref={notificationRef}>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setShowNotifications(!showNotifications)}
                        className="h-8 w-8 md:h-10 md:w-10 dark:text-gray-200 dark:hover:bg-gray-800"
                      >
                        <Bell className="w-4 h-4 md:w-5 md:h-5" />
                        {notifications.length > 0 && (
                          <span className="absolute top-0.5 right-0.5 md:top-1 md:right-1 w-2 h-2 bg-red-500 rounded-full" />
                        )}
                      </Button>
                      {showNotifications && (
                          <div className={`fixed ${isRTL ? 'left-3 right-3' : 'left-3 right-3'} md:absolute md:${isRTL ? 'left-auto right-0' : 'right-0 left-auto'} top-14 md:top-auto md:mt-2 md:w-80 md:max-w-sm bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 max-h-[70vh] md:max-h-96 overflow-y-auto z-50`}>
                            <div className="p-3 border-b dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800">
                              <h3 className="font-semibold text-gray-900 dark:text-white text-sm md:text-base">{t("Notifications", "الإشعارات")}</h3>
                            </div>
                            {notifications.length === 0 ? (
                              <div className="p-6 md:p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
                                {t("No new notifications", "لا توجد إشعارات جديدة")}
                              </div>
                            ) : (
                              <div className="divide-y dark:divide-gray-700">
                                {notifications.map(notif => (
                                  <div
                                    key={notif.id}
                                    className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                                    onClick={() => {
                                      markNotificationRead(notif.id);
                                      if (notif.link) navigate(notif.link);
                                      setShowNotifications(false);
                                    }}
                                  >
                                    <p className="font-medium text-sm text-gray-900 dark:text-white break-words">
                                      {language === "en" ? notif.title_en : (notif.title_ar || notif.title_en)}
                                    </p>
                                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2 break-words">
                                      {language === "en" ? notif.content_en : (notif.content_ar || notif.content_en)}
                                    </p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                      {format(new Date(notif.created_date), "MMM d, h:mm a")}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          )}
                          </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowChatbot(!showChatbot)}
                      className="relative h-8 w-8 md:h-10 md:w-10 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      <Bot className="w-4 h-4 md:w-5 md:h-5" />
                      <span className="absolute -top-0.5 -right-0.5 md:-top-1 md:-right-1 w-2 h-2 md:w-3 md:h-3 bg-purple-500 rounded-full animate-pulse" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>

        {showChatbot && user && (
          <AIChatbot
            user={user}
            language={language}
            onClose={() => setShowChatbot(false)}
          />
        )}
      </div>

      {/* IQRA School Dialog */}
      <Dialog open={showIQRADialog} onOpenChange={setShowIQRADialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400 text-xl">
              <BookOpen className="w-6 h-6" />
              {t("Rockford IQRA School", "مدرسة إقرأ روكفورد")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
              <h3 className="font-bold text-lg text-indigo-900 dark:text-indigo-300 mb-3">
                {t("Our History", "تاريخنا")}
              </h3>
              <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                <p>
                  {t(
                    "Rockford Iqra' School was established in 1998 to provide academic and Islamic education for students in the Rockford Area. The objective of this school is to offer college preparatory curriculum to students, who will be ready to step into this world with a strong Muslim identity, Insha'Allah (God Willing), armed with the knowledge of this world and with a moral character and principles espoused by Islam.",
                    "تأسست مدرسة إقرأ روكفورد في عام 1998 لتوفير التعليم الأكاديمي والإسلامي للطلاب في منطقة روكفورد. الهدف من هذه المدرسة هو تقديم منهج تحضيري جامعي للطلاب، الذين سيكونون مستعدين للدخول إلى هذا العالم بهوية إسلامية قوية، إن شاء الله، مسلحين بمعرفة هذا العالم وبشخصية أخلاقية ومبادئ يتبناها الإسلام."
                  )}
                </p>
                <p>
                  {t(
                    "Rockford Iqra' School started as an elementary school, but has expanded to a high school, Alhamdulillah (by the grace of God). Our students have done well academically as shown in standardized tests and have a strong base of Islamic knowledge. We, at Iqra, believe in a small student to teacher ratio and plan on, Insha'Allah, maintaining this as the school grows.",
                    "بدأت مدرسة إقرأ روكفورد كمدرسة ابتدائية، لكنها توسعت لتصبح مدرسة ثانوية، الحمد لله. قام طلابنا بأداء جيد أكاديميًا كما هو موضح في الاختبارات الموحدة ولديهم قاعدة قوية من المعرفة الإسلامية. نحن في إقرأ نؤمن بنسبة صغيرة من الطلاب إلى المعلمين ونخطط، إن شاء الله، للحفاظ على ذلك مع نمو المدرسة."
                  )}
                </p>
                <p>
                  {t(
                    "Rockford Iqra' School is committed to providing children with quality education, with all the tools modern education has to offer, in an Islamic environment. The school is dedicated to setting an academic standard well above that of the local public and private schools.",
                    "مدرسة إقرأ روكفورد ملتزمة بتوفير تعليم عالي الجودة للأطفال، مع جميع الأدوات التي يقدمها التعليم الحديث، في بيئة إسلامية. المدرسة مكرسة لوضع معيار أكاديمي أعلى بكثير من المدارس العامة والخاصة."
                  )}
                </p>
              </div>
            </div>

            <div className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
              <h3 className="font-bold text-lg text-indigo-900 dark:text-indigo-300 mb-2">
                {t("Our School", "مدرستنا")}
              </h3>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {t(
                  "IQRA is the premiere School for educational and character excellence. Rockford IQRA School is a fully accredited Islamic School providing an excellent education from PreK 3 to 12th Grade.",
                  "إقرأ هي المدرسة الرائدة للتميز التعليمي والأخلاقي. مدرسة إقرأ روكفورد هي مدرسة إسلامية معتمدة بالكامل توفر تعليمًا ممتازًا من الروضة 3 إلى الصف 12."
                )}
              </p>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Phone className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                {t("Contact Information", "معلومات الاتصال")}
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{t("Address", "العنوان")}</p>
                    <p className="text-gray-600 dark:text-gray-400">5921 Darlene Drive, Rockford, IL 61109</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{t("Phone", "الهاتف")}</p>
                    <a href="tel:+18153976899" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                      (815) 397-6899
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{t("Fax", "فاكس")}</p>
                    <p className="text-gray-600 dark:text-gray-400">(815) 397-1681</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{t("Email", "البريد الإلكتروني")}</p>
                    <a href="mailto:office@rockfordiqraschool.com" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                      office@rockfordiqraschool.com
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{t("Office Hours", "ساعات العمل")}</p>
                    <p className="text-gray-600 dark:text-gray-400">{t("Mon — Fri: 8AM — 4PM", "الإثنين — الجمعة: 8 صباحًا — 4 مساءً")}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowIQRADialog(false)}
                className="flex-1 dark:border-gray-600 dark:text-gray-200"
              >
                {t("Close", "إغلاق")}
              </Button>
              <Button
                onClick={() => {
                  window.open('https://rockfordiqra.com', '_blank');
                  setShowIQRADialog(false);
                }}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                {t("Visit Website", "زيارة الموقع")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Donation Dialog */}
      <Dialog open={showDonationDialog} onOpenChange={setShowDonationDialog}>
        <DialogContent className="max-w-md dark:bg-gray-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <Heart className="w-6 h-6" />
              {t("Support MAGR Masjid", "ادعم مسجد ماجر")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-800 dark:text-blue-300 mb-2">
                🔒 {t("Secure Donation Notice", "إشعار تبرع آمن")}
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {t(
                  "For your security, all donations must be processed through our official website using secure payment systems.",
                  "لأمانك، يجب معالجة جميع التبرعات من خلال موقعنا الرسمي باستخدام أنظمة الدفع الآمنة."
                )}
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t(
                  "You will be redirected to magr.org where you can make a secure donation using:",
                  "سيتم توجيهك إلى magr.org حيث يمكنك التبرع بشكل آمن باستخدام:"
                )}
              </p>
              <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                  {t("Credit/Debit Cards", "بطاقات الائتمان/الخصم")}
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                  {t("Bank Transfer", "التحويل البنكي")}
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                  {t("Zelle", "زيلي")}
                </li>
              </ul>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowDonationDialog(false)}
                className="flex-1 dark:border-gray-600 dark:text-gray-200"
              >
                {t("Cancel", "إلغاء")}
              </Button>
              <Button
                onClick={() => {
                  window.open('https://magr.org/donate', '_blank');
                  setShowDonationDialog(false);
                }}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              >
                <Heart className="w-4 h-4 mr-2" />
                {t("Go to Website", "انتقل إلى الموقع")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
