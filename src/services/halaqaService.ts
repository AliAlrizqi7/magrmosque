import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore"
import { db, toTimestamp } from "@/firebase"

type SessionInput = {
  sessionTitle?: string
  session_type?: string
  instructor_id?: string
  instructor_name?: string
  schedule?: any
  scheduled_date?: any
  level?: string
  gender?: string
  room?: string
  location?: string
  description?: string
  isActive?: boolean
  status?: string
  max_participants?: number
  current_participants?: number
  meeting_link?: string
  surah?: string
  duration_minutes?: number
  [key: string]: any
}

type EnrollmentInput = {
  user_id: string
  user_name?: string
  status?: string
  attendance_status?: string
  [key: string]: any
}

type HomeworkSubmission = {
  user_id: string
  user_name?: string
  submission?: string
  notes?: string
  attachments?: string[]
  submittedAt?: any
  [key: string]: any
}

type ProgressData = {
  progress?: string
  notes?: string
  score?: number
  updatedAt?: any
  [key: string]: any
}

type CertificateData = {
  user_id: string
  user_name?: string
  issue_date?: any
  level?: string
  notes?: string
  [key: string]: any
}

const sessionsRef = collection(db, "halaqaSessions")

const normalizeDate = (val: any) => (val?.toDate ? val.toDate() : val)

function mapSession(docSnap: any) {
  const data = docSnap.data() || {}
  return {
    id: docSnap.id,
    ...data,
    schedule: normalizeDate(data.schedule),
    scheduled_date: normalizeDate(data.scheduled_date),
    createdAt: normalizeDate(data.createdAt),
    updatedAt: normalizeDate(data.updatedAt),
  }
}

function mapSubDoc(docSnap: any) {
  const data = docSnap.data() || {}
  return {
    id: docSnap.id,
    ...data,
    createdAt: normalizeDate(data.createdAt),
    updatedAt: normalizeDate(data.updatedAt),
    submittedAt: normalizeDate(data.submittedAt),
    issue_date: normalizeDate(data.issue_date),
    date: normalizeDate(data.date),
  }
}

function buildSessionPayload(data: SessionInput, currentUserId?: string | null) {
  const now = Timestamp.now()
  return {
    sessionTitle: data.sessionTitle || data.title || "",
    session_type: data.session_type || data.type || "general",
    instructor_id: data.instructor_id || data.teacherId || null,
    instructor_name: data.instructor_name || data.teacherName || "",
    schedule: data.schedule ? toTimestamp(data.schedule) ?? data.schedule : null,
    scheduled_date: data.scheduled_date ? toTimestamp(data.scheduled_date) ?? data.scheduled_date : null,
    level: data.level || "",
    gender: data.gender || "mixed",
    room: data.room || "",
    location: data.location || "",
    description: data.description || "",
    isActive: data.isActive !== undefined ? data.isActive : true,
    status: data.status || "scheduled",
    max_participants: data.max_participants ?? data.capacity ?? null,
    current_participants: data.current_participants ?? 0,
    meeting_link: data.meeting_link || data.link || "",
    surah: data.surah || "",
    duration_minutes: data.duration_minutes ?? 60,
    createdBy: currentUserId || null,
    createdAt: now,
    updatedAt: now,
    ...data,
  }
}

export async function fetchActiveHalaqaSessions(filters: Record<string, any> = {}) {
  const constraints: any[] = [where("isActive", "==", true)]
  if (filters.gender) constraints.push(where("gender", "==", filters.gender))
  if (filters.level) constraints.push(where("level", "==", filters.level))
  try {
    const snapshot = await getDocs(query(sessionsRef, ...constraints, orderBy("scheduled_date", "asc")))
    return snapshot.docs.map(mapSession)
  } catch (error) {
    const fallbackSnap = await getDocs(query(sessionsRef, ...constraints))
    return fallbackSnap.docs.map(mapSession)
  }
}

export async function fetchAllHalaqaSessions(filters: Record<string, any> = {}) {
  const constraints: any[] = []
  if (filters.gender) constraints.push(where("gender", "==", filters.gender))
  if (filters.level) constraints.push(where("level", "==", filters.level))
  const q = constraints.length ? query(sessionsRef, ...constraints, orderBy("scheduled_date", "desc")) : query(sessionsRef, orderBy("scheduled_date", "desc"))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapSession)
}

export async function fetchHalaqaSessionById(id: string) {
  const ref = doc(db, "halaqaSessions", id)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return mapSession(snap)
}

export async function createHalaqaSession(data: SessionInput, currentUserId: string | null) {
  const payload = buildSessionPayload(data, currentUserId)
  const docRef = await addDoc(sessionsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateHalaqaSession(id: string, data: Partial<SessionInput>) {
  const ref = doc(db, "halaqaSessions", id)
  await updateDoc(ref, {
    ...data,
    ...(data.schedule !== undefined ? { schedule: toTimestamp(data.schedule) ?? data.schedule } : {}),
    ...(data.scheduled_date !== undefined ? { scheduled_date: toTimestamp(data.scheduled_date) ?? data.scheduled_date } : {}),
    updatedAt: Timestamp.now(),
  })
}

export async function deleteHalaqaSession(id: string) {
  const ref = doc(db, "halaqaSessions", id)
  await deleteDoc(ref)
}

export async function enrollStudent(sessionId: string, userId: string, extra: EnrollmentInput = { user_id: userId }) {
  const ref = doc(db, "halaqaSessions", sessionId, "students", userId)
  const now = Timestamp.now()
  await setDoc(ref, {
    user_id: userId,
    session_id: sessionId,
    status: extra.status || extra.attendance_status || "registered",
    attendance_status: extra.attendance_status || "registered",
    ...extra,
    createdAt: now,
    updatedAt: now,
  })
}

export async function updateStudentStatus(sessionId: string, userId: string, status: string) {
  const ref = doc(db, "halaqaSessions", sessionId, "students", userId)
  await updateDoc(ref, { status, updatedAt: Timestamp.now() })
}

export async function fetchEnrollmentsByUser(userId: string) {
  const snapshot = await getDocs(query(collectionGroup(db, "students"), where("user_id", "==", userId)))
  return snapshot.docs.map(mapSubDoc)
}

export async function fetchSessionStudents(sessionId: string) {
  const ref = collection(db, "halaqaSessions", sessionId, "students")
  const snapshot = await getDocs(ref)
  return snapshot.docs.map(mapSubDoc)
}

export async function recordAttendance(sessionId: string, date: Date | string, attendanceData: any) {
  const key = typeof date === "string" ? date : (date as Date).toISOString().split("T")[0]
  const ref = doc(db, "halaqaSessions", sessionId, "attendance", key)
  await setDoc(ref, {
    date: toTimestamp(date) ?? date,
    records: attendanceData,
    updatedAt: Timestamp.now(),
  })
}

export async function recordHomeworkSubmission(sessionId: string, submissionData: HomeworkSubmission) {
  const ref = collection(db, "halaqaSessions", sessionId, "homeworkSubmissions")
  const now = Timestamp.now()
  const docRef = await addDoc(ref, {
    ...submissionData,
    submittedAt: submissionData.submittedAt ? toTimestamp(submissionData.submittedAt) ?? submissionData.submittedAt : now,
    createdAt: now,
    updatedAt: now,
  })
  return docRef.id
}

export async function updateStudentProgress(sessionId: string, userId: string, progressData: ProgressData) {
  const ref = doc(db, "halaqaSessions", sessionId, "studentProgress", userId)
  const now = Timestamp.now()
  await setDoc(ref, { ...progressData, updatedAt: now }, { merge: true })
}

export async function issueCertificate(sessionId: string, certificateData: CertificateData) {
  const ref = collection(db, "halaqaSessions", sessionId, "certificates")
  const now = Timestamp.now()
  const docRef = await addDoc(ref, {
    ...certificateData,
    issue_date: certificateData.issue_date ? toTimestamp(certificateData.issue_date) ?? certificateData.issue_date : now,
    createdAt: now,
    updatedAt: now,
  })
  return docRef.id
}

// Placeholder helpers for features pending Firebase implementation
export async function fetchLearningPaths(filters: any = {}) {
  // TODO: implement learning paths collection
  return []
}

export async function createLearningPath(data: any) {
  // TODO: implement learning paths collection
  return { id: crypto.randomUUID?.() || String(Date.now()), ...data }
}

export async function updateLearningPath(id: string, data: any) {
  // TODO: implement learning paths collection update
  return { id, ...data }
}

export async function fetchHomework(sessionId: string) {
  // TODO: load homework subcollection
  return []
}

export async function updateHomework(homeworkId: string, data: any) {
  // TODO: update homework doc
  return { id: homeworkId, ...data }
}

export async function fetchCertificatesByUser(userId: string) {
  // TODO: query certificates by user
  return []
}

export async function fetchSessionTemplates(filters: any = {}) {
  // TODO: implement session templates collection
  return []
}

export async function createSessionTemplate(data: any) {
  // TODO: implement
  return { id: crypto.randomUUID?.() || String(Date.now()), ...data }
}

export async function updateSessionTemplate(id: string, data: any) {
  // TODO: implement
  return { id, ...data }
}
