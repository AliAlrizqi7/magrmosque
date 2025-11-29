import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, BellOff, Calendar, MessageSquare, Megaphone, BookOpen, Save } from "lucide-react";
import { getCurrentUser ,updateCurrentUserProfile } from "@/services/authService"


export default function NotificationPreferences({ user, language, onUpdate }) {
  const [preferences, setPreferences] = useState(user.notification_preferences || {
    events: true,
    announcements: true,
    lectures: true,
    messages: true,
    rsvp_reminders: true,
    event_updates: true
  });

  const [categorySubscriptions, setCategorySubscriptions] = useState(
    user.event_category_subscriptions || ['community', 'education', 'youth', 'ramadan', 'eid']
  );

  const [saving, setSaving] = useState(false);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  const notificationTypes = [
    {
      key: 'events',
      label: t('Event Notifications', 'إشعارات الفعاليات'),
      description: t('Get notified about new events', 'احصل على إشعارات حول الفعاليات الجديدة'),
      icon: Calendar
    },
    {
      key: 'rsvp_reminders',
      label: t('RSVP Reminders', 'تذكيرات الحضور'),
      description: t('Reminders for events you registered for', 'تذكيرات للفعاليات التي سجلت فيها'),
      icon: Bell
    },
    {
      key: 'event_updates',
      label: t('Event Updates', 'تحديثات الفعاليات'),
      description: t('Updates about events you registered for', 'تحديثات حول الفعاليات المسجلة'),
      icon: Calendar
    },
    {
      key: 'announcements',
      label: t('Announcements', 'الإعلانات'),
      description: t('Important mosque announcements', 'إعلانات المسجد المهمة'),
      icon: Megaphone
    },
    {
      key: 'lectures',
      label: t('Lectures', 'المحاضرات'),
      description: t('New lectures and classes', 'محاضرات ودروس جديدة'),
      icon: BookOpen
    },
    {
      key: 'messages',
      label: t('Messages', 'الرسائل'),
      description: t('Direct messages from imams/staff', 'رسائل مباشرة من الأئمة/الموظفين'),
      icon: MessageSquare
    }
  ];

  const eventCategories = [
    { value: 'community', label: t('Community', 'مجتمعي'), color: 'bg-blue-100 text-blue-700' },
    { value: 'education', label: t('Education', 'تعليمي'), color: 'bg-purple-100 text-purple-700' },
    { value: 'youth', label: t('Youth', 'شبابي'), color: 'bg-green-100 text-green-700' },
    { value: 'ramadan', label: t('Ramadan', 'رمضان'), color: 'bg-amber-100 text-amber-700' },
    { value: 'eid', label: t('Eid', 'عيد'), color: 'bg-pink-100 text-pink-700' },
    { value: 'fundraising', label: t('Fundraising', 'جمع تبرعات'), color: 'bg-orange-100 text-orange-700' },
    { value: 'social', label: t('Social', 'اجتماعي'), color: 'bg-teal-100 text-teal-700' },
    { value: 'other', label: t('Other', 'أخرى'), color: 'bg-gray-100 text-gray-700' }
  ];

  const togglePreference = (key) => {
    setPreferences({ ...preferences, [key]: !preferences[key] });
  };

  const toggleCategory = (category) => {
    if (categorySubscriptions.includes(category)) {
      setCategorySubscriptions(categorySubscriptions.filter(c => c !== category));
    } else {
      setCategorySubscriptions([...categorySubscriptions, category]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateCurrentUserProfile({
        notification_preferences: preferences,
        event_category_subscriptions: categorySubscriptions
      });
      
      if (onUpdate) {
        onUpdate({ notification_preferences: preferences, event_category_subscriptions: categorySubscriptions });
      }
      
      alert(t('Preferences saved successfully!', 'تم حفظ التفضيلات بنجاح!'));
    } catch (error) {
      console.error('Error saving preferences:', error);
      alert(t('Failed to save preferences', 'فشل حفظ التفضيلات'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* General Notification Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            {t('Notification Preferences', 'تفضيلات الإشعارات')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {notificationTypes.map(type => {
            const Icon = type.icon;
            const isEnabled = preferences[type.key];
            
            return (
              <div
                key={type.key}
                onClick={() => togglePreference(type.key)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  isEnabled 
                    ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20' 
                    : 'border-gray-200 bg-gray-50 dark:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isEnabled ? 'text-emerald-600' : 'text-gray-400'}`} />
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{type.label}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{type.description}</p>
                    </div>
                  </div>
                  {isEnabled ? (
                    <Bell className="w-6 h-6 text-emerald-600" />
                  ) : (
                    <BellOff className="w-6 h-6 text-gray-400" />
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Event Category Subscriptions */}
      <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-300">
            <Calendar className="w-5 h-5" />
            {t('Event Category Subscriptions', 'الاشتراك في فئات الفعاليات')}
          </CardTitle>
          <p className="text-sm text-blue-700 dark:text-blue-400 mt-2">
            {t(
              'Select which types of events you want to be notified about',
              'اختر أنواع الفعاليات التي تريد تلقي إشعارات عنها'
            )}
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {eventCategories.map(category => {
              const isSubscribed = categorySubscriptions.includes(category.value);
              
              return (
                <Badge
                  key={category.value}
                  className={`cursor-pointer text-sm px-4 py-2 transition-all ${
                    isSubscribed 
                      ? category.color + ' ring-2 ring-blue-400' 
                      : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                  }`}
                  onClick={() => toggleCategory(category.value)}
                >
                  {category.label}
                  {isSubscribed && ' ✓'}
                </Badge>
              );
            })}
          </div>
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-4">
            {t(
              `You're subscribed to ${categorySubscriptions.length} categories`,
              `أنت مشترك في ${categorySubscriptions.length} فئات`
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
          {saving ? t('Saving...', 'جاري الحفظ...') : t('Save Preferences', 'حفظ التفضيلات')}
        </Button>
      </div>
    </div>
  );
}
