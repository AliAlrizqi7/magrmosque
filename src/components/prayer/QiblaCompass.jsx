import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Navigation, MapPin, Smartphone, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function QiblaCompass({ language = "en" }) {
  const [qiblaDirection, setQiblaDirection] = useState(null);
  const [heading, setHeading] = useState(0);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [permissionState, setPermissionState] = useState("prompt");
  const [compassSupported, setCompassSupported] = useState(true);

  const t = (en, ar) => language === "en" ? en : ar;

  const calculateQibla = (lat, lng) => {
    const kaabaLat = 21.4225;
    const kaabaLng = 39.8262;

    const phi1 = (lat * Math.PI) / 180;
    const phi2 = (kaabaLat * Math.PI) / 180;
    const deltaLambda = ((kaabaLng - lng) * Math.PI) / 180;

    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
    const theta = Math.atan2(y, x);
    const bearing = ((theta * 180) / Math.PI + 360) % 360;

    return bearing;
  };

  const requestMotionPermission = async () => {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceMotionEvent.requestPermission();
        setPermissionState(permission);
        return permission === 'granted';
      } catch (error) {
        console.error('Error requesting motion permission:', error);
        setPermissionState("denied");
        return false;
      }
    }
    return true;
  };

  const requestOrientationPermission = async () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceOrientationEvent.requestPermission();
        setPermissionState(permission);
        return permission === 'granted';
      } catch (error) {
        console.error('Error requesting orientation permission:', error);
        setPermissionState("denied");
        return false;
      }
    }
    return true;
  };

  const findQibla = async () => {
    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      setError(t("Geolocation is not supported by your device", "الموقع الجغرافي غير مدعوم على جهازك"));
      setLoading(false);
      return;
    }

    const motionGranted = await requestMotionPermission();
    const orientationGranted = await requestOrientationPermission();
    
    if (!motionGranted || !orientationGranted) {
      setError(t("Please allow motion & orientation access in settings", "يرجى السماح بالوصول للحركة والاتجاه في الإعدادات"));
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const direction = calculateQibla(latitude, longitude);
        setQiblaDirection(direction);
        setLoading(false);
      },
      (err) => {
        console.error('Geolocation error:', err);
        setError(t("Unable to get your location. Please enable location services.", "تعذر الحصول على موقعك. يرجى تفعيل خدمات الموقع."));
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  useEffect(() => {
    if (!window.DeviceOrientationEvent) {
      setCompassSupported(false);
      return;
    }

    if (qiblaDirection !== null) {
      const handleOrientation = (event) => {
        let compassHeading = null;

        if (event.webkitCompassHeading !== undefined) {
          compassHeading = event.webkitCompassHeading;
        } else if (event.alpha !== null) {
          compassHeading = 360 - event.alpha;
        }

        if (compassHeading !== null) {
          setHeading(compassHeading);
        }
      };

      window.addEventListener("deviceorientation", handleOrientation, true);
      window.addEventListener("deviceorientationabsolute", handleOrientation, true);

      return () => {
        window.removeEventListener("deviceorientation", handleOrientation, true);
        window.removeEventListener("deviceorientationabsolute", handleOrientation, true);
      };
    }
  }, [qiblaDirection]);

  const relativeQibla = qiblaDirection !== null ? (qiblaDirection - heading + 360) % 360 : 0;

  return (
    <Card className="shadow-lg border-teal-100 dark:border-gray-700 dark:bg-gray-800">
      <CardHeader className="border-b border-teal-50 dark:border-gray-700">
        <CardTitle className="flex items-center gap-2 text-teal-900 dark:text-teal-300">
          <Navigation className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          {t("Qibla Direction", "اتجاه القبلة")}
          <Badge variant="outline" className="ml-2 bg-green-50 dark:bg-green-900/20 border-green-500 text-green-700 dark:text-green-400 text-xs">
            <WifiOff className="w-3 h-3 mr-1" />
            {t("Works Offline", "يعمل بدون اتصال")}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {!compassSupported ? (
          <div className="text-center space-y-4">
            <div className="w-32 h-32 mx-auto bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 rounded-full flex items-center justify-center">
              <Smartphone className="w-16 h-16 text-gray-400 dark:text-gray-500" />
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              {t(
                "Compass feature not supported on this device",
                "ميزة البوصلة غير مدعومة على هذا الجهاز"
              )}
            </p>
          </div>
        ) : qiblaDirection === null ? (
          <div className="text-center space-y-4">
            <div className="w-32 h-32 mx-auto bg-gradient-to-br from-teal-100 to-emerald-100 dark:from-teal-800 dark:to-emerald-800 rounded-full flex items-center justify-center">
              <MapPin className="w-16 h-16 text-teal-600 dark:text-teal-300" />
            </div>
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                {t(
                  "Allow location & motion access to find Qibla direction using GPS",
                  "اسمح بالوصول إلى الموقع والحركة لمعرفة اتجاه القبلة عبر GPS"
                )}
              </p>
              {permissionState === "denied" && (
                <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 mb-3">
                  {t("Permission denied - Check device settings", "تم رفض الإذن - تحقق من إعدادات الجهاز")}
                </Badge>
              )}
            </div>
            <Button 
              onClick={findQibla} 
              disabled={loading}
              className="w-full bg-teal-600 hover:bg-teal-700"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  {t("Finding...", "جاري البحث...")}
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4 mr-2" />
                  {t("Find Qibla", "البحث عن القبلة")}
                </>
              )}
            </Button>
            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
              </div>
            )}
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-xs text-blue-800 dark:text-blue-300">
                ℹ️ {t(
                  "Works offline using GPS on mobile devices with compass sensors",
                  "يعمل بدون اتصال باستخدام GPS على الأجهزة المحمولة مع مستشعرات البوصلة"
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Compass Display */}
            <div className="relative w-48 h-48 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-gray-200 dark:border-gray-700 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700" />
              
              <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-gray-600 dark:text-gray-400">
                <div className="absolute top-2">{t("N", "ش")}</div>
                <div className="absolute bottom-2">{t("S", "ج")}</div>
                <div className="absolute left-2">{t("W", "غ")}</div>
                <div className="absolute right-2">{t("E", "ش")}</div>
              </div>

              <div 
                className="absolute inset-0 flex items-center justify-center transition-transform duration-300 ease-out"
                style={{ transform: `rotate(${relativeQibla}deg)` }}
              >
                <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
                  <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-b-[20px] border-l-transparent border-r-transparent border-b-emerald-600 dark:border-b-emerald-500" />
                  <div className="w-1.5 h-20 bg-gradient-to-b from-emerald-600 to-emerald-400 dark:from-emerald-500 dark:to-emerald-300 rounded-full shadow-lg" />
                </div>
              </div>

              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 bg-emerald-600 dark:bg-emerald-500 rounded-full shadow-lg flex items-center justify-center">
                  <span className="text-white text-xs">🕋</span>
                </div>
              </div>
            </div>

            {/* Direction Info */}
            <div className="text-center space-y-2">
              <p className="text-4xl font-bold text-emerald-700 dark:text-emerald-400">
                {Math.round(qiblaDirection)}°
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t("Qibla Direction", "اتجاه القبلة")}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-500">
                {t("Point your device toward the green arrow", "وجه جهازك نحو السهم الأخضر")}
              </p>
            </div>

            {/* Alignment indicator */}
            <div className="flex items-center justify-center">
              {Math.abs(relativeQibla) < 5 || Math.abs(relativeQibla - 360) < 5 ? (
                <Badge className="bg-green-500 text-white">
                  ✓ {t("Aligned with Qibla", "محاذاة مع القبلة")}
                </Badge>
              ) : (
                <Badge className="bg-amber-500 text-white">
                  {t("Keep rotating", "استمر في التدوير")}
                </Badge>
              )}
            </div>

            <Button 
              onClick={findQibla} 
              variant="outline"
              className="w-full dark:border-gray-600 dark:text-gray-300"
              disabled={loading}
            >
              <Navigation className="w-4 h-4 mr-2" />
              {t("Recalculate", "إعادة الحساب")}
            </Button>

            <div className="p-3 bg-teal-50 dark:bg-teal-900/20 rounded-lg">
              <p className="text-xs text-teal-800 dark:text-teal-300 text-center">
                💡 {t(
                  "Hold your device flat and rotate slowly for best accuracy. Works offline via GPS!",
                  "امسك جهازك بشكل مسطح وأدره ببطء للحصول على أفضل دقة. يعمل بدون اتصال عبر GPS!"
                )}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}