import React, { useEffect, useRef } from "react";
import { getCurrentUser } from "@/services/authService"
import { fetchPrayerTimesByDate } from "@/services/prayerTimesService";


export default function PrayerReminderService() {
  const notifiedRef = useRef(new Set());

  useEffect(() => {
    let interval;

    const requestNotificationPermission = async () => {
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    };

    requestNotificationPermission();

    const checkPrayerReminders = async () => {
      try {
        const user = await getCurrentUser();
        if (!user || !user.prayer_reminders) return;

        const reminderSettings = user.prayer_reminders;
        const minutesBefore = reminderSettings.minutes_before || 5;
        const notificationSound = reminderSettings.notification_sound || 'default';
        
        const today = new Date().toISOString().split('T')[0];
        const prayerTimes = await fetchPrayerTimesByDate(today);
        if (!prayerTimes) return;
        const now = new Date();

        const prayers = [
          { 
            name: 'Fajr', 
            nameAr: 'الفجر',
            adhan: prayerTimes.fajr_adhan, 
            iqama: prayerTimes.fajr_iqama, 
            adhanEnabled: reminderSettings.fajr_adhan,
            iqamaEnabled: reminderSettings.fajr_iqama
          },
          { 
            name: 'Dhuhr', 
            nameAr: 'الظهر',
            adhan: prayerTimes.dhuhr_adhan, 
            iqama: prayerTimes.dhuhr_iqama,
            adhanEnabled: reminderSettings.dhuhr_adhan,
            iqamaEnabled: reminderSettings.dhuhr_iqama
          },
          { 
            name: 'Asr', 
            nameAr: 'العصر',
            adhan: prayerTimes.asr_adhan, 
            iqama: prayerTimes.asr_iqama,
            adhanEnabled: reminderSettings.asr_adhan,
            iqamaEnabled: reminderSettings.asr_iqama
          },
          { 
            name: 'Maghrib', 
            nameAr: 'المغرب',
            adhan: prayerTimes.maghrib_adhan, 
            iqama: prayerTimes.maghrib_iqama,
            adhanEnabled: reminderSettings.maghrib_adhan,
            iqamaEnabled: reminderSettings.maghrib_iqama
          },
          { 
            name: 'Isha', 
            nameAr: 'العشاء',
            adhan: prayerTimes.isha_adhan, 
            iqama: prayerTimes.isha_iqama,
            adhanEnabled: reminderSettings.isha_adhan,
            iqamaEnabled: reminderSettings.isha_iqama
          }
        ];

        for (const prayer of prayers) {
          // Check Adhan reminder
          if (prayer.adhanEnabled && prayer.adhan) {
            checkAndSendReminder(
              prayer.adhan, 
              `${prayer.name}-adhan`, 
              prayer.name,
              prayer.nameAr,
              'Adhan',
              'الأذان',
              minutesBefore,
              notificationSound,
              now
            );
          }

          // Check Iqama reminder
          if (prayer.iqamaEnabled && prayer.iqama) {
            checkAndSendReminder(
              prayer.iqama, 
              `${prayer.name}-iqama`, 
              prayer.name,
              prayer.nameAr,
              'Iqama',
              'الإقامة',
              minutesBefore,
              notificationSound,
              now
            );
          }
        }
      } catch (error) {
        console.log("Prayer reminder service: User not authenticated or error occurred");
      }
    };

    const checkAndSendReminder = (timeStr, tag, prayerName, prayerNameAr, type, typeAr, minutesBefore, sound, now) => {
      if (!timeStr) return;

      const [time, period] = timeStr.split(' ');
      let [hours, minutes] = time.split(':').map(Number);
      
      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;

      const prayerDate = new Date();
      prayerDate.setHours(hours, minutes, 0, 0);

      const diffMs = prayerDate - now;
      const diffMins = Math.floor(diffMs / 60000);

      const notificationId = `${tag}-${minutesBefore}`;

      if (diffMins === minutesBefore && !notifiedRef.current.has(notificationId)) {
        sendNotification(prayerName, prayerNameAr, type, typeAr, minutesBefore, sound, tag);
        notifiedRef.current.add(notificationId);
        
        setTimeout(() => {
          notifiedRef.current.delete(notificationId);
        }, 120000);
      }
    };

    const sendNotification = (prayerName, prayerNameAr, type, typeAr, minutesBefore, sound, tag) => {
      if ('Notification' in window && Notification.permission === 'granted') {
        const userLang = localStorage.getItem('guest_language') || 'en';
        const isArabic = userLang === 'ar';
        
        const title = isArabic 
          ? `تذكير صلاة ${prayerNameAr}` 
          : `${prayerName} Prayer Reminder`;
        
        const body = isArabic
          ? `${typeAr} ${prayerNameAr} بعد ${minutesBefore} دقائق`
          : `${prayerName} ${type} in ${minutesBefore} minutes`;

        const notification = new Notification(title, {
          body: body,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag: tag,
          requireInteraction: false,
          silent: sound === 'silent',
          vibrate: [200, 100, 200],
          data: {
            prayer: prayerName,
            type: type,
            time: new Date().toISOString()
          }
        });

        if (sound !== 'silent' && sound !== 'default') {
          playCustomSound(sound);
        }

        notification.onclick = () => {
          window.focus();
          notification.close();
        };

        setTimeout(() => notification.close(), 10000);
      }
    };

    const playCustomSound = (sound) => {
      const soundUrls = {
        adhan: '/sounds/adhan.mp3',
        bell: '/sounds/bell.mp3',
        chime: '/sounds/chime.mp3'
      };

      if (soundUrls[sound]) {
        const audio = new Audio(soundUrls[sound]);
        audio.volume = 0.5;
        audio.play().catch(err => console.log('Could not play custom sound:', err));
      }
    };

    checkPrayerReminders();
    interval = setInterval(checkPrayerReminders, 60 * 1000);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, []);

  return null;
}
