import {
  addDoc,
  collection,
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

type OpportunityInput = {
  title?: string
  title_en?: string
  title_ar?: string
  description?: string
  description_en?: string
  description_ar?: string
  status?: string
  gender_restriction?: string | null
  category?: string
  start_date?: any
  end_date?: any
  location?: string
  coordinator_id?: string | null
  coordinator_name?: string | null
  slots?: number | null
  slots_filled?: number | null
  required_skills?: string[]
  [key: string]: any
}

type ApplicationInput = {
  volunteer_id: string
  volunteer_name?: string
  opportunity_id: string
  status?: string
  notes?: string
  hours_logged?: number
  [key: string]: any
}

type ShiftInput = {
  volunteer_id: string
  volunteer_name?: string
  opportunity_id: string
  shift_date?: any
  hours?: number
  status?: string
  notes?: string
  [key: string]: any
}

const oppRef = collection(db, "volunteerOpportunities")
const appRef = collection(db, "volunteerApplications")
const shiftRef = collection(db, "volunteerShifts")

const normalizeDate = (val: any) => (val?.toDate ? val.toDate() : val)

function mapDoc(docSnap: any) {
  const data = docSnap.data() || {}
  return {
    id: docSnap.id,
    ...data,
    start_date: normalizeDate(data.start_date),
    end_date: normalizeDate(data.end_date),
    shift_date: normalizeDate(data.shift_date),
    createdAt: normalizeDate(data.createdAt),
    updatedAt: normalizeDate(data.updatedAt),
  }
}

export async function fetchVolunteerOpportunities(filters: Record<string, any> = {}, limitCount = 100) {
  const constraints: any[] = [orderBy("createdAt", "desc")]
  if (filters.status) constraints.push(where("status", "==", filters.status))
  if (filters.gender_restriction) constraints.push(where("gender_restriction", "==", filters.gender_restriction))
  try {
    const q = constraints.length ? query(oppRef, ...constraints, limit(limitCount)) : query(oppRef, limit(limitCount))
    const snapshot = await getDocs(q)
    return snapshot.docs.map(mapDoc)
  } catch (error) {
    // Fallback without orderBy to avoid index issues
    const base: any[] = []
    if (filters.status) base.push(where("status", "==", filters.status))
    if (filters.gender_restriction) base.push(where("gender_restriction", "==", filters.gender_restriction))
    const q = base.length ? query(oppRef, ...base, limit(limitCount)) : query(oppRef, limit(limitCount))
    const snapshot = await getDocs(q)
    return snapshot.docs.map(mapDoc)
  }
}

export async function fetchVolunteerOpportunity(id: string) {
  const ref = doc(db, "volunteerOpportunities", id)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return mapDoc(snap)
}

export async function createVolunteerOpportunity(data: OpportunityInput, userId: string | null) {
  const now = Timestamp.now()
  const payload = {
    title: data.title || data.title_en || "",
    title_en: data.title_en || data.title || "",
    title_ar: data.title_ar || "",
    description: data.description || data.description_en || "",
    description_en: data.description_en || data.description || "",
    description_ar: data.description_ar || "",
    status: data.status || "open",
    gender_restriction: data.gender_restriction || "mixed",
    category: data.category || "general",
    start_date: data.start_date ? toTimestamp(data.start_date) ?? data.start_date : null,
    end_date: data.end_date ? toTimestamp(data.end_date) ?? data.end_date : null,
    location: data.location || "",
    coordinator_id: data.coordinator_id || userId || null,
    coordinator_name: data.coordinator_name || "",
    slots: data.slots ?? null,
    slots_filled: data.slots_filled ?? 0,
    required_skills: data.required_skills || [],
    createdBy: userId,
    createdAt: now,
    updatedAt: now,
    ...data,
  }
  const docRef = await addDoc(oppRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateVolunteerOpportunity(id: string, data: Partial<OpportunityInput>) {
  const ref = doc(db, "volunteerOpportunities", id)
  await updateDoc(ref, {
    ...data,
    ...(data.start_date !== undefined ? { start_date: toTimestamp(data.start_date) ?? data.start_date } : {}),
    ...(data.end_date !== undefined ? { end_date: toTimestamp(data.end_date) ?? data.end_date } : {}),
    updatedAt: Timestamp.now(),
  })
}

export async function deleteVolunteerOpportunity(id: string) {
  const ref = doc(db, "volunteerOpportunities", id)
  await deleteDoc(ref)
}

export async function fetchVolunteerApplications(filters: Record<string, any> = {}, limitCount = 200) {
  const constraints: any[] = [orderBy("createdAt", "desc")]
  if (filters.volunteer_id) constraints.push(where("volunteer_id", "==", filters.volunteer_id))
  if (filters.opportunity_id) constraints.push(where("opportunity_id", "==", filters.opportunity_id))
  if (filters.status) constraints.push(where("status", "==", filters.status))
  const q = query(appRef, ...constraints, limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function createVolunteerApplication(data: ApplicationInput) {
  const now = Timestamp.now()
  const payload = {
    status: data.status || "pending",
    ...data,
    createdAt: now,
    updatedAt: now,
  }
  const docRef = await addDoc(appRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateVolunteerApplication(id: string, data: Partial<ApplicationInput>) {
  const ref = doc(db, "volunteerApplications", id)
  await updateDoc(ref, {
    ...data,
    updatedAt: Timestamp.now(),
  })
}

export async function deleteVolunteerApplication(id: string) {
  await deleteDoc(doc(db, "volunteerApplications", id))
}

export async function fetchVolunteerShifts(filters: Record<string, any> = {}, limitCount = 100) {
  const constraints: any[] = [orderBy("shift_date", "desc")]
  if (filters.volunteer_id) constraints.push(where("volunteer_id", "==", filters.volunteer_id))
  if (filters.opportunity_id) constraints.push(where("opportunity_id", "==", filters.opportunity_id))
  const q = query(shiftRef, ...constraints, limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function createVolunteerShift(data: ShiftInput) {
  const now = Timestamp.now()
  const payload = {
    ...data,
    shift_date: data.shift_date ? toTimestamp(data.shift_date) ?? data.shift_date : null,
    status: data.status || "scheduled",
    createdAt: now,
    updatedAt: now,
  }
  const docRef = await addDoc(shiftRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateVolunteerShift(id: string, data: Partial<ShiftInput>) {
  const ref = doc(db, "volunteerShifts", id)
  await updateDoc(ref, {
    ...data,
    ...(data.shift_date !== undefined ? { shift_date: toTimestamp(data.shift_date) ?? data.shift_date } : {}),
    updatedAt: Timestamp.now(),
  })
}

export async function deleteVolunteerShift(id: string) {
  await deleteDoc(doc(db, "volunteerShifts", id))
}

// TODO: notification fan-out, badge awards, and coordinator dashboards via Functions
