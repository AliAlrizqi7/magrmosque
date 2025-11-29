import { useEffect } from "react";
import { addDays } from "date-fns";
import { fetchPrayerTimesRange } from "@/services/prayerTimesService";

export default function AutoPrayerTimeService() {
  useEffect(() => {
    const fetchPrayerTimes = async () => {
      try {
        // TODO: implement automated prayer time fetching via Cloud Functions or external API
        // For now, just ensure we have docs for the next 7 days (no-op if present)
        const today = new Date();
        const nextWeek = addDays(today, 7);
        const existingTimes = await fetchPrayerTimesRange(today, nextWeek);
        if (existingTimes.length >= 7) return;
        // TODO: populate missing days by calling Cloud Function or manual admin entry
      } catch (error) {
        console.error("Error fetching prayer times:", error);
      }
    };

    // Fetch on mount
    fetchPrayerTimes();

    // Check daily at midnight
    const checkDaily = setInterval(() => {
      const now = new Date();
      if (now.getHours() === 0 && now.getMinutes() < 5) {
        fetchPrayerTimes();
      }
    }, 5 * 60 * 1000); // Check every 5 minutes

    return () => clearInterval(checkDaily);
  }, []);

  return null; // This is a service component
}
