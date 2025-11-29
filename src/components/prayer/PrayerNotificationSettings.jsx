import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, BellOff, Volume2, VolumeX, Save, Clock } from "lucide-react";
import { updateCurrentUserProfile } from "@/services/authService"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function PrayerNotificationSettings({ user, language, onUpdate }) {
  const [reminders, setReminders] = useState(
    user?.prayer_reminders || {
      fajr_adhan: false,
      fajr_iqama: false,
      dhuhr_adhan: false,
      dhuhr_iqama: false,
      asr_adhan: false,
      asr_iqama: false,
      maghrib_adhan: false,
      maghrib_iqama: false,
      isha_adhan: false,
      isha_iqama: false,
      minutes_before: 5,
      notification_sound: 'default'
    }
  );

  const [saving, setSaving] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState('default');

  useEffect(() => {
    if ('Notification' in window) {
      setPermissionStatus(Notification.permission);
    }
  }, []);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const prayers = [
    { key: 'fajr', name: t('Fajr', 'الفجر') },
    { key: 'dhuhr', name: t('Dhuhr', 'الظهر') },
    { key: 'asr', name: t('Asr', 'العصر') },
    { key: 'maghrib', name: t('Maghrib', 'المغرب') },
    { key: 'isha', name: t('Isha', 'العشاء') }
  ];

  const soundOptions = [
    { value: 'default', label: t('Default', 'افتراضي') },
    { value: 'adhan', label: t('Adhan', 'أذان') },
    { value: 'bell', label: t('Bell', 'جرس') },
    { value: 'chime', label: t('Chime', 'رنين') },
    { value: 'silent', label: t('Silent (Vibrate Only)', 'صامت (اهتزاز فقط)') }
  ];

  const timeOptions = [
    { value: 3, label: t('3 minutes before', '3 دقائق قبل') },
    { value: 5, label: t('5 minutes before', '5 دقائق قبل') },
    { value: 10, label: t('10 minutes before', '10 دقائق قبل') },
    { value: 15, label: t('15 minutes before', '15 دقيقة قبل') },
    { value: 30, label: t('30 minutes before', '30 دقيقة قبل') }
  ];

  const requestPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setPermissionStatus(permission);
      
      if (permission === 'granted') {
        new Notification(t('Notifications Enabled!', 'تم تفعيل الإشعارات!'), {
          body: t('You will now receive prayer reminders', 'ستتلقى الآن تذكيرات الصلاة'),
          icon: '/icon-192.png'
        });
      }
    }
  };

  const toggleReminder = (prayer, type) => {
    const key = `${prayer}_${type}`;
    setReminders({ ...reminders, [key]: !reminders[key] });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateCurrentUserProfile({ prayer_reminders: reminders });
      
      if (onUpdate) {
        onUpdate({ prayer_reminders: reminders });
      }
      
      alert(t('Prayer reminder settings saved!', 'تم حفظ إعدادات تذكير الصلاة!'));
    } catch (error) {
      console.error('Error saving prayer reminders:', error);
      alert(t('Failed to save settings', 'فشل حفظ الإعدادات'));
    } finally {
      setSaving(false);
    }
  };

  const testNotification = () => {
    if (Notification.permission === 'granted') {
      const sound = reminders.notification_sound || 'default';
      
      new Notification(
        t('Prayer Reminder Test', 'اختبار تذكير الصلاة'),
        {
          body: t('This is how your prayer reminders will look', 'هكذا ستبدو تذكيرات الصلاة'),
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          silent: sound === 'silent',
          vibrate: [200, 100, 200]
        }
      );

      if (sound !== 'silent' && sound !== 'default') {
        const audio = new Audio(`/sounds/${sound}.mp3`);
        audio.volume = 0.5;
        audio.play().catch(() => {});
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Permission Request */}
      {permissionStatus !== 'granted' && (
        <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <Bell className="w-8 h-8 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="font-bold text-amber-900 dark:text-amber-300 mb-2">
                  {t('Enable Notifications', 'تفعيل الإشعارات')}
                </h3>
                <p className="text-sm text-amber-800 dark:text-amber-200 mb-4">
                  {t(
                    'Allow notifications to receive prayer time reminders directly on your device.',
                    'اسمح بالإشعارات لتلقي تذكيرات أوقات الصلاة مباشرة على جهازك.'
                  )}
                </p>
                <Button onClick={requestPermission} className="bg-amber-600 hover:bg-amber-700">
                  <Bell className="w-4 h-4 mr-2" />
                  {t('Enable Notifications', 'تفعيل الإشعارات')}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* General Settings */}
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 dark:text-white">
            <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            {t('Reminder Settings', 'إعدادات التذكير')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                {t('Remind me before', 'ذكرني قبل')}
              </label>
              <Select 
                value={reminders.minutes_before?.toString() || '5'} 
                onValueChange={(value) => setReminders({...reminders, minutes_before: parseInt(value)})}
              >
                <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {timeOptions.map(option => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                {t('Notification Sound', 'صوت الإشعار')}
              </label>
              <Select 
                value={reminders.notification_sound || 'default'} 
                onValueChange={(value) => setReminders({...reminders, notification_sound: value})}
              >
                <SelectTrigger className="dark:bg-gray-700 dark:text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {soundOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {permissionStatus === 'granted' && (
            <Button
              variant="outline"
              size="sm"
              onClick={testNotification}
              className="w-full dark:border-gray-600 dark:text-gray-200"
            >
              <Volume2 className="w-4 h-4 mr-2" />
              {t('Test Notification', 'اختبار الإشعار')}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Prayer-specific Reminders */}
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 dark:text-white">
            <Bell className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            {t('Prayer Reminders', 'تذكيرات الصلاة')}
          </CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            {t(
              'Choose to be reminded before Adhan (call to prayer) or Iqama (prayer start)',
              'اختر التذكير قبل الأذان أو الإقامة'
            )}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {prayers.map(prayer => {
            const adhanEnabled = reminders[`${prayer.key}_adhan`];
            const iqamaEnabled = reminders[`${prayer.key}_iqama`];
            const anyEnabled = adhanEnabled || iqamaEnabled;

            return (
              <div
                key={prayer.key}
                className={`p-4 rounded-lg border-2 transition-all ${
                  anyEnabled
                    ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900/20'
                    : 'border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-gray-900 dark:text-white">
                    {prayer.name}
                  </h4>
                  {anyEnabled && (
                    <Badge className="bg-emerald-600 text-white">
                      {t('Active', 'نشط')}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReminder(prayer.key, 'adhan')}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      adhanEnabled
                        ? 'border-blue-400 bg-blue-100 dark:border-blue-600 dark:bg-blue-900/40'
                        : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-700'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      {adhanEnabled ? (
                        <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      ) : (
                        <BellOff className="w-5 h-5 text-gray-400" />
                      )}
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {t('Adhan', 'الأذان')}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleReminder(prayer.key, 'iqama')}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      iqamaEnabled
                        ? 'border-emerald-400 bg-emerald-100 dark:border-emerald-600 dark:bg-emerald-900/40'
                        : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-700'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      {iqamaEnabled ? (
                        <Bell className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <BellOff className="w-5 h-5 text-gray-400" />
                      )}
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {t('Iqama', 'الإقامة')}
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
        <CardContent className="p-4">
          <p className="text-sm text-blue-800 dark:text-blue-300">
            💡 {t(
              `Reminders will be sent ${reminders.minutes_before} minutes before each selected time.`,
              `سيتم إرسال التذكيرات قبل ${reminders.minutes_before} دقائق من كل وقت محدد.`
            )}
          </p>
          <p className="text-xs text-blue-700 dark:text-blue-400 mt-2">
            {t(
              'Make sure your device notifications are enabled and the browser has permission.',
              'تأكد من تفعيل إشعارات جهازك وأن المتصفح لديه الإذن.'
            )}
          </p>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          <Save className="w-4 h-4 mr-2" />
          {saving ? t('Saving...', 'جاري الحفظ...') : t('Save Settings', 'حفظ الإعدادات')}
        </Button>
      </div>
    </div>
  );
}
