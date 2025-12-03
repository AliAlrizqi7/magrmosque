import React, { useEffect } from "react";
import { checkAndSendRSVPReminders, checkAndSendOneHourReminders } from "./EventNotificationService";

// Background service component to check for events needing reminders
export default function EventReminderService() {
  useEffect(() => {
    let interval;

    const checkReminders = async () => {
      try {
        // Check for 24-hour reminders
        await checkAndSendRSVPReminders();
        
        // Check for 1-hour reminders
        await checkAndSendOneHourReminders();
      } catch (error) {
        // Silently handle errors - service should not break the app
        console.log("Event reminder service error:", error.message);
      }
    };

    // Check immediately on mount
    checkReminders();

    // Check every 15 minutes for upcoming events
    interval = setInterval(() => {
      checkReminders();
    }, 15 * 60 * 1000); // 15 minutes

    return () => {
      if (interval) clearInterval(interval);
    };
  }, []);

  // This component doesn't render anything
  return null;
}
