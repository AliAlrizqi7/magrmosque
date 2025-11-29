import React, { useEffect } from "react";
import { getCurrentUser } from "@/services/authService"
import { fetchEnrollmentsByUser, fetchHalaqaSessionById } from "@/services/halaqaService";


export default function HalaqaReminderService() {
  useEffect(() => {
    let interval;

    const checkHalaqaReminders = async () => {
      try {
        // Only run if user is authenticated
        const user = await getCurrentUser();
        if (!user) return;

        const now = new Date();
        const enrollments = await fetchEnrollmentsByUser(user.id);
        const sessions = [];
        for (const enroll of enrollments) {
          const session = await fetchHalaqaSessionById(enroll.session_id);
          if (session && session.status === 'scheduled') sessions.push(session);
        }

        for (const session of sessions) {
          const sessionDate = new Date(session.scheduled_date);
          const diffMs = sessionDate - now;
          const diffMins = Math.floor(diffMs / 60000);

          // Send reminder 1 hour before
          if (diffMins > 55 && diffMins <= 65) {
            sendNotification(session, 60);
          }
          // Send reminder 15 minutes before
          if (diffMins > 10 && diffMins <= 20) {
            sendNotification(session, 15);
          }
        }
      } catch (error) {
        // User not authenticated or other error - silently skip
        console.log("Halaqa reminder service: User not authenticated");
      }
    };

    const sendNotification = (session, minutesBefore) => {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`Halaqa Session Reminder`, {
          body: `Your Halaqa session with ${session.instructor_name} starts in ${minutesBefore} minutes`,
          icon: '/icon.png',
          tag: `halaqa-${session.id}-${minutesBefore}`
        });
      }
    };

    // Check every 5 minutes
    checkHalaqaReminders();
    interval = setInterval(checkHalaqaReminders, 5 * 60 * 1000);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, []);

  return null;
}
