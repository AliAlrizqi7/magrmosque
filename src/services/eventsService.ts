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

type EventInput = {
  title?: string
  description?: string
  date?: any
  location?: string
  category?: string
  status?: string
  imageUrl?: string | null
  isPublic?: boolean
  capacity?: number
  start_date?: any
  end_date?: any
  startDate?: any
  endDate?: any
  recurringOptions?: any
  featured?: boolean
  gender_restriction?: string
  [key: string]: any
}

const eventsRef = collection(db, "events")

function mapDoc(docSnap: any) {
  const data = docSnap.data() || {}
  const normalizeDate = (val: any) => (val?.toDate ? val.toDate() : val)
  return {
    id: docSnap.id,
    ...data,
    date: normalizeDate(data.date),
    start_date: normalizeDate(data.start_date) || normalizeDate(data.startDate),
    end_date: normalizeDate(data.end_date) || normalizeDate(data.endDate),
    createdAt: normalizeDate(data.createdAt),
    updatedAt: normalizeDate(data.updatedAt),
  }
}

function normalizeEventData(data: EventInput) {
  const {
    date,
    start_date,
    end_date,
    startDate,
    endDate,
    ...rest
  } = data || {}
  return {
    ...rest,
    ...(date !== undefined ? { date: toTimestamp(date) ?? date } : {}),
    ...(start_date !== undefined ? { start_date: toTimestamp(start_date) ?? start_date } : {}),
    ...(end_date !== undefined ? { end_date: toTimestamp(end_date) ?? end_date } : {}),
    ...(startDate !== undefined ? { start_date: toTimestamp(startDate) ?? startDate } : {}),
    ...(endDate !== undefined ? { end_date: toTimestamp(endDate) ?? endDate } : {}),
  }
}

export async function fetchPublicEvents(limitCount?: number) {
  const constraints: any[] = [where("isPublic", "==", true), where("status", "==", "published"), orderBy("start_date", "asc")]
  if (limitCount) constraints.push(limit(limitCount))
  try {
    const snapshot = await getDocs(query(eventsRef, ...constraints))
    return snapshot.docs.map(mapDoc)
  } catch (error) {
    const base = [where("isPublic", "==", true)]
    base.push(where("status", "==", "published"))
    if (limitCount) base.push(limit(limitCount))
    const fallbackSnapshot = await getDocs(query(eventsRef, ...base))
    return fallbackSnapshot.docs.map(mapDoc)
  }
}

export async function fetchAllEvents(limitCount?: number) {
  const constraints: any[] = [orderBy("createdAt", "desc")]
  if (limitCount) constraints.push(limit(limitCount))
  const snapshot = await getDocs(query(eventsRef, ...constraints))
  return snapshot.docs.map(mapDoc)
}

export async function createEvent(data: EventInput, currentUserId: string) {
  const now = Timestamp.now()
  const payload = {
    title: data.title || "",
    description: data.description || "",
    location: data.location || "",
    category: data.category || "general",
    status: data.status || "published",
    imageUrl: data.imageUrl || data.flyer_url || null,
    isPublic: data.isPublic !== undefined ? data.isPublic : (data.status || "published") === "published",
    recurringOptions: data.recurringOptions ?? null,
    capacity: data.capacity ?? null,
    gender_restriction: data.gender_restriction || "mixed",
    createdBy: currentUserId,
    featured: data.featured ?? false,
    ...normalizeEventData(data),
    createdAt: now,
    updatedAt: now,
  }
  const docRef = await addDoc(eventsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateEvent(id: string, data: Partial<EventInput>) {
  const ref = doc(db, "events", id)
  await updateDoc(ref, {
    ...normalizeEventData(data),
    ...(data.title !== undefined ? { title: data.title } : {}),
    ...(data.description !== undefined ? { description: data.description } : {}),
    ...(data.location !== undefined ? { location: data.location } : {}),
    ...(data.category !== undefined ? { category: data.category } : {}),
    ...(data.status !== undefined ? { status: data.status } : {}),
    ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
    ...(data.isPublic !== undefined ? { isPublic: data.isPublic } : {}),
    ...(data.capacity !== undefined ? { capacity: data.capacity } : {}),
    ...(data.gender_restriction !== undefined ? { gender_restriction: data.gender_restriction } : {}),
    ...(data.featured !== undefined ? { featured: data.featured } : {}),
    updatedAt: Timestamp.now(),
  })
}

export async function deleteEvent(id: string) {
  const ref = doc(db, "events", id)
  await deleteDoc(ref)
}
