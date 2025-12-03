import { useEffect } from "react";
import { addDays, format } from "date-fns";
import { fetchPrayerTimesRange, createOrUpdatePrayerTimes } from "@/services/prayerTimesService";

const ROCKFORD_COORDS = { lat: 42.2711, lng: -89.093995 };

async function fetchAladhan(date) {
  const ts = Math.floor(date.getTime() / 1000);
  const url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${ROCKFORD_COORDS.lat}&longitude=${ROCKFORD_COORDS.lng}&method=2&school=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Aladhan fetch failed ${res.status}`);
  const json = await res.json();
  if (json.code !== 200) throw new Error("Aladhan response error");
  return json.data?.timings || {};
}

function normalizeTimings(timings) {
  const clean = (val) => (val ? val.replace(" (CDT)", "").replace(" (CST)", "") : null);
  return {
    fajr: clean(timings.Fajr),
    dhuhr: clean(timings.Dhuhr),
    asr: clean(timings.Asr),
    maghrib: clean(timings.Maghrib),
    isha: clean(timings.Isha),
    sunrise: clean(timings.Sunrise),
  };
}

export default function AutoPrayerTimeService() {
  useEffect(() => {
    const fetchPrayerTimes = async () => {
      try {
        const today = new Date();
        const nextWeek = addDays(today, 7);
        const existingTimes = await fetchPrayerTimesRange(today, nextWeek);
        if (existingTimes.length >= 7) return;

        // Seed missing days using Aladhan API for Rockford, IL
        const seenDates = new Set(existingTimes.map((t) => format(t.date, "yyyy-MM-dd")));
        const tasks = [];
        for (let i = 0; i < 7; i++) {
          const d = addDays(today, i);
          const key = format(d, "yyyy-MM-dd");
          if (seenDates.has(key)) continue;
          tasks.push(
            (async () => {
              try {
                const timings = await fetchAladhan(d);
                const normalized = normalizeTimings(timings);
                if (!normalized.fajr || !normalized.dhuhr) return;
                await createOrUpdatePrayerTimes(d, normalized, null);
              } catch (error) {
                console.error("Auto seed prayer times error:", error);
              }
            })()
          );
        }
        await Promise.all(tasks);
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
