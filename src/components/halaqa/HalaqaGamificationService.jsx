// TODO: Implement Halaqa gamification (points, badges, streaks) in Firebase/Cloud Functions

export const POINTS = {
  SESSION_COMPLETED: 10,
  WELL_PREPARED: 5,
  EXCELLENT_RECITATION: 10,
  EXCELLENT_TAJWEED: 10,
  STRONG_MEMORIZATION: 10,
  VERSES_MEMORIZED: 2,
  SURAH_COMPLETED: 50,
  JUZ_COMPLETED: 200,
  PERFECT_ATTENDANCE_WEEK: 20,
  PERFECT_ATTENDANCE_MONTH: 100,
}

export const LEVELS = [
  { level: 1, name: "Beginner", min: 0, max: 100 },
  { level: 2, name: "Student", min: 101, max: 300 },
  { level: 3, name: "Learner", min: 301, max: 600 },
  { level: 4, name: "Memorizer", min: 601, max: 1000 },
  { level: 5, name: "Advanced", min: 1001, max: 1500 },
  { level: 6, name: "Master", min: 1501, max: 2500 },
  { level: 7, name: "Scholar", min: 2501, max: Infinity },
]

export function calculateLevel(points) {
  return LEVELS.find((l) => points >= l.min && points <= l.max) || LEVELS[0]
}

export async function awardSessionPoints(session, user) {
  // TODO: Replace with Firebase Function call: functions.httpsCallable("halaqa_awardSessionPoints")
  return { sessionId: session?.id, userId: user?.id, points: POINTS.SESSION_COMPLETED, message: "AI feature to be implemented." }
}

export async function calculateAttendanceStreaks(userId) {
  // TODO: Replace with Firebase Function call: functions.httpsCallable("halaqa_calculateStreaks")
  return { weekStreak: 0, monthStreak: 0, pointsAwarded: 0, message: "AI feature to be implemented." }
}

export async function checkAndAwardBadges() {
  // TODO: Replace with Firebase Function call: functions.httpsCallable("halaqa_awardBadges")
  return { badges: [], message: "AI feature to be implemented." }
}
