import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore"
import { db, toTimestamp } from "@/firebase"

type LectureInput = {
  title?: string
  description?: string
  title_en?: string
  title_ar?: string
  description_en?: string
  description_ar?: string
  speaker?: string
  category?: string
  scheduled_date?: any
  scheduledDate?: any
  duration_minutes?: number | null
  location?: string
  flyer_url?: string | null
  imageUrl?: string | null
  video_url?: string | null
  audio_url?: string | null
  transcript_url?: string | null
  series_id?: string | null
  series_order?: number | null
  resources?: any[]
  status?: string
  featured?: boolean
  isPublic?: boolean
  [key: string]: any
}

const lecturesRef = collection(db, "lectures")

function normalizeDate(val: any) {
  return val?.toDate ? val.toDate() : val
}

function mapDoc(docSnap: any) {
  const data = docSnap.data() || {}
  return {
    id: docSnap.id,
    ...data,
    scheduled_date: normalizeDate(data.scheduled_date) || normalizeDate(data.scheduledDate),
    createdAt: normalizeDate(data.createdAt),
    updatedAt: normalizeDate(data.updatedAt),
  }
}

function normalizeLectureData(data: LectureInput) {
  const { scheduled_date, scheduledDate, ...rest } = data || {}
  return {
    ...rest,
    ...(scheduled_date !== undefined ? { scheduled_date: toTimestamp(scheduled_date) ?? scheduled_date } : {}),
    ...(scheduledDate !== undefined ? { scheduled_date: toTimestamp(scheduledDate) ?? scheduledDate } : {}),
  }
}

export async function fetchPublicLectures(limitCount?: number) {
  const constraints: any[] = [where("isPublic", "==", true), orderBy("scheduled_date", "asc")]
  if (limitCount) constraints.push(limit(limitCount))
  try {
    const snapshot = await getDocs(query(lecturesRef, ...constraints))
    return snapshot.docs.map(mapDoc)
  } catch (error) {
    const base: any[] = [where("isPublic", "==", true)]
    if (limitCount) base.push(limit(limitCount))
    const fallbackSnapshot = await getDocs(query(lecturesRef, ...base))
    return fallbackSnapshot.docs.map(mapDoc)
  }
}

export async function fetchAllLectures(limitCount?: number) {
  const constraints: any[] = [orderBy("createdAt", "desc")]
  if (limitCount) constraints.push(limit(limitCount))
  const snapshot = await getDocs(query(lecturesRef, ...constraints))
  return snapshot.docs.map(mapDoc)
}

export async function createLecture(data: LectureInput, currentUserId: string) {
  const now = Timestamp.now()
  const payload = {
    title: data.title || data.title_en || "",
    description: data.description || data.description_en || "",
    speaker: data.speaker || "",
    category: data.category || "general",
    duration_minutes: data.duration_minutes ?? 60,
    location: data.location || "",
    flyer_url: data.flyer_url || data.imageUrl || null,
    video_url: data.video_url || null,
    audio_url: data.audio_url || null,
    transcript_url: data.transcript_url || null,
    series_id: data.series_id || null,
    series_order: data.series_order ?? null,
    resources: data.resources || [],
    status: data.status || "published",
    featured: data.featured ?? false,
    isPublic: data.isPublic !== undefined ? data.isPublic : true,
    createdBy: currentUserId,
    ...normalizeLectureData(data),
    createdAt: now,
    updatedAt: now,
  }
  const docRef = await addDoc(lecturesRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateLecture(id: string, data: Partial<LectureInput>) {
  const ref = doc(db, "lectures", id)
  await updateDoc(ref, {
    ...normalizeLectureData(data),
    ...(data.title !== undefined ? { title: data.title } : {}),
    ...(data.description !== undefined ? { description: data.description } : {}),
    ...(data.title_en !== undefined ? { title_en: data.title_en } : {}),
    ...(data.title_ar !== undefined ? { title_ar: data.title_ar } : {}),
    ...(data.description_en !== undefined ? { description_en: data.description_en } : {}),
    ...(data.description_ar !== undefined ? { description_ar: data.description_ar } : {}),
    ...(data.speaker !== undefined ? { speaker: data.speaker } : {}),
    ...(data.category !== undefined ? { category: data.category } : {}),
    ...(data.duration_minutes !== undefined ? { duration_minutes: data.duration_minutes } : {}),
    ...(data.location !== undefined ? { location: data.location } : {}),
    ...(data.flyer_url !== undefined ? { flyer_url: data.flyer_url } : {}),
    ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
    ...(data.video_url !== undefined ? { video_url: data.video_url } : {}),
    ...(data.audio_url !== undefined ? { audio_url: data.audio_url } : {}),
    ...(data.transcript_url !== undefined ? { transcript_url: data.transcript_url } : {}),
    ...(data.series_id !== undefined ? { series_id: data.series_id } : {}),
    ...(data.series_order !== undefined ? { series_order: data.series_order } : {}),
    ...(data.resources !== undefined ? { resources: data.resources } : {}),
    ...(data.status !== undefined ? { status: data.status } : {}),
    ...(data.featured !== undefined ? { featured: data.featured } : {}),
    ...(data.isPublic !== undefined ? { isPublic: data.isPublic } : {}),
    updatedAt: Timestamp.now(),
  })
}

export async function deleteLecture(id: string) {
  const ref = doc(db, "lectures", id)
  await deleteDoc(ref)
}
