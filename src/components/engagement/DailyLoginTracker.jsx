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
          await awardPoints(user.id, user.full_name, 'FIRST_LOGIN');
          await checkAndAwardActionBadge(user.id, user.full_name, 'WELCOME');
          
          // Award welcome badge
          const existingBadges = await getDocs(
            query(collection(db, "badges"), where("user_id", "==", user.id), where("badge_type", "==", "welcome_member"), limit(1))
          );
          if (existingBadges.empty) {
            await addDoc(collection(db, "badges"), {
              user_id: user.id,
              badge_type: 'welcome_member',
              badge_name_en: 'Welcome to MAGR!',
              badge_name_ar: 'مرحباً في ماجر!',
              description_en: 'Joined the community',
              description_ar: 'انضممت للمجتمع',
              icon: '👋',
              tier: 'bronze',
              points_value: 10,
              earned_date: new Date().toISOString()
            });
          }
        }

        // Check if already logged in today
        if (lastLogin !== today) {
          await awardPoints(user.id, user.full_name, 'DAILY_LOGIN');
          localStorage.setItem(lastLoginKey, today);
        }
      } catch (error) {
        console.log("Daily login tracker: User not authenticated");
      }
    };

    trackLogin();
  }, []);

  return null;
}
