import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X, Download, Apple, Monitor, Smartphone, Check, Wifi, Bell, Zap, Share2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import MagrLogo from "@/components/ui/MagrLogo";

export default function PWAInstallPrompt({ language }) {
  const [showPrompt, setShowPrompt] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [platform, setPlatform] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const t = (en, ar) => language === "en" ? en : ar;

  useEffect(() => {
    // Detect platform
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(userAgent);
    const isAndroid = /android/.test(userAgent);
    const isMac = /macintosh|mac os x/.test(userAgent);
    const isWindows = /windows/.test(userAgent);

    if (isIOS) setPlatform('ios');
    else if (isAndroid) setPlatform('android');
    else if (isMac) setPlatform('mac');
    else if (isWindows) setPlatform('windows');
    else setPlatform('desktop');

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      return;
    }

    // Android/Desktop Chrome install prompt
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      // Show banner after 10 seconds, dialog after 45 seconds if not dismissed
      const hasSeenPrompt = localStorage.getItem('pwa_prompt_dismissed');
      const hasSeenBanner = localStorage.getItem('pwa_banner_dismissed');
      
      if (!hasSeenBanner) {
        setTimeout(() => setShowBanner(true), 10000);
      }
      if (!hasSeenPrompt) {
        setTimeout(() => setShowPrompt(true), 45000);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // iOS - show instructions
    if (isIOS) {
      const hasSeenPrompt = localStorage.getItem('pwa_prompt_dismissed');
      const hasSeenBanner = localStorage.getItem('pwa_banner_dismissed');
      
      if (!hasSeenBanner) {
        setTimeout(() => setShowBanner(true), 10000);
      }
      if (!hasSeenPrompt) {
        setTimeout(() => setShowPrompt(true), 45000);
      }
    }

    // Listen for app installed event
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setShowPrompt(false);
      setShowBanner(false);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setShowPrompt(false);
        setShowBanner(false);
      }
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa_prompt_dismissed', 'true');
  };

  const handleBannerDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('pwa_banner_dismissed', 'true');
  };

  const openInstallDialog = () => {
    setShowBanner(false);
    setShowPrompt(true);
  };

  const features = [
    { icon: Wifi, text: t("Works offline", "يعمل بدون إنترنت") },
    { icon: Bell, text: t("Push notifications", "إشعارات فورية") },
    { icon: Zap, text: t("Faster loading", "تحميل أسرع") },
  ];

  if (isInstalled) return null;

  return (
    <>
      {/* Floating Install Banner */}
      {showBanner && !showPrompt && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 animate-in slide-in-from-bottom-5 duration-300">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-xl shadow-2xl p-4 text-white">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                <MagrLogo />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-bold text-sm">
                    {t("Install MAGR App", "تثبيت تطبيق ماجر")}
                  </h4>
                  <Badge className="bg-white/20 text-white text-xs">
                    {t("Free", "مجاني")}
                  </Badge>
                </div>
                <p className="text-xs text-emerald-100 mb-2">
                  {t("Add to your home screen for quick access", "أضفه إلى شاشتك الرئيسية للوصول السريع")}
                </p>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    className="bg-white text-emerald-700 hover:bg-emerald-50 h-8 text-xs"
                    onClick={platform === 'ios' ? openInstallDialog : handleInstall}
                  >
                    <Download className="w-3 h-3 mr-1" />
                    {t("Install", "تثبيت")}
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="text-white hover:bg-white/20 h-8 text-xs"
                    onClick={handleBannerDismiss}
                  >
                    {t("Later", "لاحقاً")}
                  </Button>
                </div>
              </div>
              <button 
                onClick={handleBannerDismiss}
                className="text-white/70 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Install Dialog */}
      <Dialog open={showPrompt} onOpenChange={setShowPrompt}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          {/* Header with gradient */}
          <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 p-6 text-white text-center">
            <div className="w-20 h-20 bg-white rounded-2xl mx-auto mb-4 shadow-lg overflow-hidden">
              <MagrLogo />
            </div>
            <h2 className="text-xl font-bold mb-1">
              {t("MAGR Masjid App", "تطبيق مسجد ماجر")}
            </h2>
            <p className="text-emerald-100 text-sm">
              {t("Your community in your pocket", "مجتمعك في جيبك")}
            </p>
          </div>

          <div className="p-6 space-y-5">
            {/* Features */}
            <div className="grid grid-cols-3 gap-3">
              {features.map((feature, idx) => (
                <div key={idx} className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <feature.icon className="w-6 h-6 mx-auto mb-2 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-xs text-gray-600 dark:text-gray-400">{feature.text}</p>
                </div>
              ))}
            </div>

            {/* Android/Desktop Chrome */}
            {(platform === 'android' || platform === 'windows' || platform === 'desktop') && deferredPrompt && (
              <Button onClick={handleInstall} className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base">
                <Download className="w-5 h-5 mr-2" />
                {t("Install Now", "تثبيت الآن")}
              </Button>
            )}

            {/* iOS Instructions */}
            {platform === 'ios' && (
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Apple className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <p className="font-semibold text-blue-900 dark:text-blue-300 text-sm">
                    {t("Install on iPhone/iPad", "التثبيت على iPhone/iPad")}
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-lg p-3">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-sm">1</div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {t("Tap the Share button", "اضغط على زر المشاركة")}
                      </p>
                    </div>
                    <Share2 className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-lg p-3">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-sm">2</div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {t('Tap "Add to Home Screen"', 'اضغط "إضافة إلى الشاشة الرئيسية"')}
                      </p>
                    </div>
                    <Smartphone className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-lg p-3">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-sm">3</div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {t("Tap Add to confirm", "اضغط إضافة للتأكيد")}
                      </p>
                    </div>
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                </div>
              </div>
            )}

            {/* Mac Instructions */}
            {platform === 'mac' && (
              <div className="bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-800 dark:to-slate-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Monitor className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">
                    {t("Install on Mac", "التثبيت على Mac")}
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 bg-white dark:bg-gray-900 rounded-lg p-3">
                    <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-400 font-bold text-sm">1</div>
                    <p className="text-sm text-gray-700 dark:text-gray-300 flex-1">
                      {t("Click the share icon in Safari or Chrome", "انقر على أيقونة المشاركة في Safari أو Chrome")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 bg-white dark:bg-gray-900 rounded-lg p-3">
                    <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-400 font-bold text-sm">2</div>
                    <p className="text-sm text-gray-700 dark:text-gray-300 flex-1">
                      {t('Select "Add to Dock" or "Install"', 'حدد "إضافة إلى Dock" أو "تثبيت"')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <Button variant="ghost" onClick={handleDismiss} className="w-full text-gray-500">
              {t("Maybe Later", "ربما لاحقاً")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}