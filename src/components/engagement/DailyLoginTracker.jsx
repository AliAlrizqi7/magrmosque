import React, { useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { awardPoints, checkAndAwardActionBadge } from "./PointsService";
import { collection, addDoc, getDocs, query, where, limit } from "firebase/firestore";
import { db } from "@/firebase";

export default function DailyLoginTracker() {
  useEffect(() => {
    const trackLogin = async () => {
      try {
        const user = await getCurrentUser();
        if (!user) return;

        const today = new Date().toISOString().split('T')[0];
        const lastLoginKey = `last_login_${user.id}`;
        const lastLogin = localStorage.getItem(lastLoginKey);

        // Check if this is first login ever
        if (!lastLogin) {
          // Gamification currently disabled; skip award calls to avoid permission errors
        }

        // Check if already logged in today
        if (lastLogin !== today) {
          // Gamification currently disabled; skip award calls to avoid permission errors
          localStorage.setItem(lastLoginKey, today);
        }
      } catch (error) {
        // Silent catch to avoid console spam when not authenticated
      }
    };

    trackLogin();
  }, []);

  return null;
}
