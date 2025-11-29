import React, { useEffect, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function OfflineManager({ language }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showStatus, setShowStatus] = useState(false);

  const t = (en, ar) => language === "en" ? en : ar;

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowStatus(true);
      setTimeout(() => setShowStatus(false), 3000);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowStatus(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!showStatus && isOnline) return null;

  return (
    <div className="fixed top-20 right-4 z-50 animate-in slide-in-from-top">
      <Badge 
        variant={isOnline ? "default" : "destructive"}
        className="flex items-center gap-2 px-4 py-2 text-sm shadow-lg"
      >
        {isOnline ? (
          <>
            <Wifi className="w-4 h-4" />
            {t("Back Online", "عودة الاتصال")}
          </>
        ) : (
          <>
            <WifiOff className="w-4 h-4" />
            {t("Offline Mode", "وضع عدم الاتصال")}
          </>
        )}
      </Badge>
    </div>
  );
}

// Utility functions for offline data management
export const OfflineStorage = {
  // Prayer times caching
  savePrayerTimes: (date, data) => {
    try {
      const cached = JSON.parse(localStorage.getItem('cached_prayer_times') || '{}');
      cached[date] = {
        data,
        timestamp: Date.now()
      };
      // Keep last 30 days
      const dates = Object.keys(cached).sort().slice(-30);
      const filtered = {};
      dates.forEach(d => filtered[d] = cached[d]);
      localStorage.setItem('cached_prayer_times', JSON.stringify(filtered));
      localStorage.setItem('last_prayer_sync', Date.now().toString());
    } catch (error) {
      console.error('Error caching prayer times:', error);
    }
  },

  getPrayerTimes: (date) => {
    try {
      const cached = JSON.parse(localStorage.getItem('cached_prayer_times') || '{}');
      return cached[date]?.data || null;
    } catch (error) {
      return null;
    }
  },

  getLastSyncTime: () => {
    const lastSync = localStorage.getItem('last_prayer_sync');
    return lastSync ? parseInt(lastSync) : null;
  },

  // Quran page caching metadata
  markPageCached: (pageNum) => {
    try {
      const cached = JSON.parse(localStorage.getItem('cached_quran_pages') || '[]');
      if (!cached.includes(pageNum)) {
        cached.push(pageNum);
        localStorage.setItem('cached_quran_pages', JSON.stringify(cached));
      }
    } catch (error) {
      console.error('Error marking page cached:', error);
    }
  },

  getCachedPages: () => {
    try {
      return JSON.parse(localStorage.getItem('cached_quran_pages') || '[]');
    } catch (error) {
      return [];
    }
  },

  // App data for offline
  saveAppData: (key, data) => {
    try {
      localStorage.setItem(`offline_${key}`, JSON.stringify({
        data,
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error('Error saving offline data:', error);
    }
  },

  getAppData: (key) => {
    try {
      const stored = localStorage.getItem(`offline_${key}`);
      if (!stored) return null;
      const { data, timestamp } = JSON.parse(stored);
      // Data expires after 7 days
      if (Date.now() - timestamp > 7 * 24 * 60 * 60 * 1000) {
        localStorage.removeItem(`offline_${key}`);
        return null;
      }
      return data;
    } catch (error) {
      return null;
    }
  }
};