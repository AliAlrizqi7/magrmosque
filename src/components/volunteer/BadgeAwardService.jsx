// Badge criteria definitions
const BADGE_CRITERIA = {
  first_10_hours: {
    hours: 10,
    name_en: "First 10 Hours",
    name_ar: "أول 10 ساعات",
    description_en: "Completed your first 10 hours of volunteering",
    description_ar: "أكملت أول 10 ساعات من التطوع",
    icon: "🌟"
  },
  first_50_hours: {
    hours: 50,
    name_en: "50 Hours Champion",
    name_ar: "بطل الـ 50 ساعة",
    description_en: "Reached 50 hours of dedicated service",
    description_ar: "وصلت إلى 50 ساعة من الخدمة المتفانية",
    icon: "⭐"
  },
  first_100_hours: {
    hours: 100,
    name_en: "100 Hours Hero",
    name_ar: "بطل الـ 100 ساعة",
    description_en: "Achieved 100 hours of community service",
    description_ar: "حققت 100 ساعة من خدمة المجتمع",
    icon: "🏆"
  },
  event_helper: {
    projects: 5,
    name_en: "Event Helper",
    name_ar: "مساعد الفعاليات",
    description_en: "Helped with 5 different events",
    description_ar: "ساعدت في 5 فعاليات مختلفة",
    icon: "🎉"
  },
  long_term_volunteer: {
    months: 6,
    name_en: "Long-Term Volunteer",
    name_ar: "متطوع طويل الأمد",
    description_en: "Volunteered consistently for 6 months",
    description_ar: "تطوع باستمرار لمدة 6 أشهر",
    icon: "💪"
  },
  dedicated_volunteer: {
    hours: 200,
    name_en: "Dedicated Volunteer",
    name_ar: "متطوع متفاني",
    description_en: "Surpassed 200 hours of volunteering",
    description_ar: "تجاوزت 200 ساعة من التطوع",
    icon: "🌠"
  },
  community_champion: {
    hours: 500,
    name_en: "Community Champion",
    name_ar: "بطل المجتمع",
    description_en: "Legendary 500+ hours of service",
    description_ar: "500+ ساعة أسطورية من الخدمة",
    icon: "👑"
  },
  youth_mentor: {
    category: "youth",
    projects: 3,
    name_en: "Youth Mentor",
    name_ar: "مرشد الشباب",
    description_en: "Mentored youth in 3+ programs",
    description_ar: "أرشدت الشباب في 3+ برامج",
    icon: "🎓"
  },
  education_supporter: {
    category: "education",
    projects: 3,
    name_en: "Education Supporter",
    name_ar: "داعم التعليم",
    description_en: "Supported 3+ educational initiatives",
    description_ar: "دعمت 3+ مبادرات تعليمية",
    icon: "📚"
  }
};

// Check and award badges for a volunteer
export async function checkAndAwardBadges(volunteerId) {
  // TODO: implement badge awarding via Firebase (applications + badges collections)
  return [];
}

// Export for use in other components
export { BADGE_CRITERIA };
