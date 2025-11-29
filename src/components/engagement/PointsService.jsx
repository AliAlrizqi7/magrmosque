import { collection, addDoc, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "@/firebase";
import { createNotificationForUser } from "@/services/notificationsService";

const POINT_VALUES = {
  CREATE_TOPIC: 15,
  REPLY_TO_TOPIC: 5,
  HELPFUL_REPLY: 10,
  RSVP_EVENT: 5,
  ATTEND_EVENT: 20,
  VOLUNTEER_EVENT: 30,
  ATTEND_LECTURE: 10,
  RATE_LECTURE: 5,
  REVIEW_LECTURE: 10,
  VOLUNTEER_APPLICATION: 10,
  VOLUNTEER_HOUR: 5,
  COMPLETE_SHIFT: 15,
  ATTEND_SESSION: 15,
  COMPLETE_HOMEWORK: 20,
  COMPLETE_PROFILE: 25,
  FIRST_LOGIN: 10,
  DAILY_LOGIN: 2,
  SHARE_FEEDBACK: 5
};

async function isGamificationEnabled() {
  try {
    // TODO: load gamification flag from AppSettings collection if available
    return true;
  } catch (error) {
    return true;
  }
}

export async function awardPoints(userId, userName, action, metadata = {}) {
  try {
    const gamificationEnabled = await isGamificationEnabled();
    if (!gamificationEnabled) return { success: true, disabled: true };

    const points = POINT_VALUES[action];
    if (!points || points <= 0) return;

    const latest = await getDocs(
      query(collection(db, "userPoints"), where("user_id", "==", userId), orderBy("createdAt", "desc"), limit(1))
    );
    const currentTotal = latest.empty ? 0 : latest.docs[0].data().total_points || 0;

    await addDoc(collection(db, "userPoints"), {
      user_id: userId,
      user_name: userName,
      action: action,
      points: points,
      total_points: currentTotal + points,
      metadata: metadata,
      createdAt: new Date(),
    });

    await createNotificationForUser(userId, {
      type: "system",
      message: `🎉 ${getActionDescription(action, 'en')} (+${points})`,
      linkTo: null,
    });

    checkPointsMilestone(userId, userName, currentTotal + points);

    return { success: true, points, newTotal: currentTotal + points };
  } catch (error) {
    console.error("Error awarding points:", error);
    return { success: false, error: error.message };
  }
}

function getActionDescription(action, lang) {
  const descriptions = {
    en: {
      CREATE_TOPIC: "Created a forum topic",
      REPLY_TO_TOPIC: "Replied to a discussion",
      HELPFUL_REPLY: "Received helpful vote",
      RSVP_EVENT: "RSVP'd to an event",
      ATTEND_EVENT: "Attended an event",
      VOLUNTEER_EVENT: "Volunteered at event",
      ATTEND_LECTURE: "Attended a lecture",
      RATE_LECTURE: "Rated a lecture",
      REVIEW_LECTURE: "Reviewed a lecture",
      VOLUNTEER_APPLICATION: "Applied to volunteer",
      VOLUNTEER_HOUR: "Logged volunteer hour",
      COMPLETE_SHIFT: "Completed volunteer shift",
      ATTEND_SESSION: "Attended Halaqa session",
      COMPLETE_HOMEWORK: "Completed homework",
      COMPLETE_PROFILE: "Completed profile",
      FIRST_LOGIN: "First login bonus",
      DAILY_LOGIN: "Daily login bonus",
      SHARE_FEEDBACK: "Shared feedback"
    },
    ar: {
      CREATE_TOPIC: "أنشأت موضوع منتدى",
      REPLY_TO_TOPIC: "رددت على مناقشة",
      HELPFUL_REPLY: "حصلت على تصويت مفيد",
      RSVP_EVENT: "أكدت الحضور لفعالية",
      ATTEND_EVENT: "حضرت فعالية",
      VOLUNTEER_EVENT: "تطوعت في فعالية",
      ATTEND_LECTURE: "حضرت محاضرة",
      RATE_LECTURE: "قيمت محاضرة",
      REVIEW_LECTURE: "راجعت محاضرة",
      VOLUNTEER_APPLICATION: "تقدمت بطلب تطوع",
      VOLUNTEER_HOUR: "سجلت ساعة تطوع",
      COMPLETE_SHIFT: "أكملت نوبة تطوع",
      ATTEND_SESSION: "حضرت جلسة حلقة",
      COMPLETE_HOMEWORK: "أكملت الواجب",
      COMPLETE_PROFILE: "أكملت الملف الشخصي",
      FIRST_LOGIN: "مكافأة أول تسجيل دخول",
      DAILY_LOGIN: "مكافأة تسجيل الدخول اليومي",
      SHARE_FEEDBACK: "شاركت ملاحظات"
    }
  };

  return descriptions[lang][action] || action;
}

async function checkPointsMilestone(userId, userName, totalPoints) {
  try {
    const existingSnap = await getDocs(query(collection(db, "badges"), where("user_id", "==", userId)));
    const badgeTypes = existingSnap.docs.map(doc => doc.data().badge_type);

    if (totalPoints >= 1000 && !badgeTypes.includes('platinum_member')) {
      await awardBadge(userId, userName, 'platinum_member', {
        badge_name_en: "Platinum Member",
        badge_name_ar: "عضو بلاتيني",
        description_en: "Earned 1,000+ points",
        description_ar: "حصل على 1,000+ نقطة",
        icon: "💎",
        tier: "platinum",
        points_value: 100
      });
    } else if (totalPoints >= 500 && !badgeTypes.includes('gold_member')) {
      await awardBadge(userId, userName, 'gold_member', {
        badge_name_en: "Gold Member",
        badge_name_ar: "عضو ذهبي",
        description_en: "Earned 500+ points",
        description_ar: "حصل على 500+ نقطة",
        icon: "🥇",
        tier: "gold",
        points_value: 50
      });
    } else if (totalPoints >= 250 && !badgeTypes.includes('silver_member')) {
      await awardBadge(userId, userName, 'silver_member', {
        badge_name_en: "Silver Member",
        badge_name_ar: "عضو فضي",
        description_en: "Earned 250+ points",
        description_ar: "حصل على 250+ نقطة",
        icon: "🥈",
        tier: "silver",
        points_value: 25
      });
    } else if (totalPoints >= 100 && !badgeTypes.includes('bronze_member')) {
      await awardBadge(userId, userName, 'bronze_member', {
        badge_name_en: "Bronze Member",
        badge_name_ar: "عضو برونزي",
        description_en: "Earned 100+ points",
        description_ar: "حصل على 100+ نقطة",
        icon: "🥉",
        tier: "bronze",
        points_value: 10
      });
    }
  } catch (error) {
    console.error("Error checking points milestone:", error);
  }
}

async function awardBadge(userId, userName, badgeType, badgeData) {
  try {
    await addDoc(collection(db, "badges"), {
      user_id: userId,
      badge_type: badgeType,
      ...badgeData,
      earned_date: new Date().toISOString()
    });

    await createNotificationForUser(userId, {
      type: "system",
      message: `🏆 New Badge: ${badgeData.badge_name_en}`,
      linkTo: null,
    });
  } catch (error) {
    console.error("Error awarding badge:", error);
  }
}

export async function checkAndAwardActionBadge(userId, userName, actionType) {
  try {
    const gamificationEnabled = await isGamificationEnabled();
    if (!gamificationEnabled) return;

    const existingBadges = await getDocs(query(collection(db, "badges"), where("user_id", "==", userId)));
    const badgeTypes = existingBadges.docs.map(doc => doc.data().badge_type);

    if (actionType === 'FIRST_POST' && !badgeTypes.includes('first_post')) {
      await awardBadge(userId, userName, 'first_post', {
        badge_name_en: "Discussion Starter",
        badge_name_ar: "بادئ النقاش",
        description_en: "Posted your first forum reply",
        description_ar: "نشرت أول رد في المنتدى",
        icon: "💬",
        tier: "bronze",
        points_value: 10
      });
    }

    if (actionType === 'FIRST_EVENT' && !badgeTypes.includes('event_attendee')) {
      await awardBadge(userId, userName, 'event_attendee', {
        badge_name_en: "Event Goer",
        badge_name_ar: "حاضر الفعاليات",
        description_en: "Attended your first event",
        description_ar: "حضرت أول فعالية",
        icon: "🎉",
        tier: "bronze",
        points_value: 15
      });
    }

    if (actionType === 'FIRST_REVIEW' && !badgeTypes.includes('lecture_enthusiast')) {
      await awardBadge(userId, userName, 'lecture_enthusiast', {
        badge_name_en: "Knowledge Seeker",
        badge_name_ar: "طالب العلم",
        description_en: "Reviewed your first lecture",
        description_ar: "قيمت أول محاضرة",
        icon: "📚",
        tier: "bronze",
        points_value: 10
      });
    }

    if (actionType === 'WELCOME' && !badgeTypes.includes('welcome_member')) {
      await awardBadge(userId, userName, 'welcome_member', {
        badge_name_en: "Welcome to MAGR!",
        badge_name_ar: "مرحباً في ماجر!",
        description_en: "Joined the community",
        description_ar: "انضممت للمجتمع",
        icon: "👋",
        tier: "bronze",
        points_value: 10
      });
    }

    const userPointsSnap = await getDocs(
      query(collection(db, "userPoints"), where("user_id", "==", userId), orderBy("createdAt", "desc"), limit(200))
    );
    const forumPosts = userPointsSnap.docs
      .map(doc => doc.data())
      .filter(p => p.action === 'REPLY_TO_TOPIC' || p.action === 'CREATE_TOPIC').length;
    
    if (forumPosts >= 50 && !badgeTypes.includes('active_contributor')) {
      await awardBadge(userId, userName, 'active_contributor', {
        badge_name_en: "Active Contributor",
        badge_name_ar: "مساهم نشط",
        description_en: "Made 50+ forum contributions",
        description_ar: "ساهمت 50+ مرة في المنتدى",
        icon: "🌟",
        tier: "gold",
        points_value: 50
      });
    }

    const eventAttendance = userPoints.filter(p => p.action === 'ATTEND_EVENT').length;
    if (eventAttendance >= 10 && !badgeTypes.includes('community_leader')) {
      await awardBadge(userId, userName, 'community_leader', {
        badge_name_en: "Community Leader",
        badge_name_ar: "قائد المجتمع",
        description_en: "Attended 10+ community events",
        description_ar: "حضرت 10+ فعاليات مجتمعية",
        icon: "👑",
        tier: "gold",
        points_value: 75
      });
    }

  } catch (error) {
    console.error("Error checking action badges:", error);
  }
}

export default { awardPoints, checkAndAwardActionBadge };
