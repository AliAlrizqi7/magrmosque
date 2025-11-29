import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
  Timestamp,
  limit,
} from "firebase/firestore"
import { db } from "@/firebase"

type AppointmentInput = {
  imam_id?: string | null
  member_id?: string | null
  topic?: string
  notes?: string
  requested_date?: string | Date
  status?: string
  [key: string]: any
}

const appointmentsRef = collection(db, "appointments")

const normalizeDate = (val: any) => (val?.toDate ? val.toDate() : val)

const mapDoc = (docSnap: any) => {
  const data = docSnap.data() || {}
  return {
    id: docSnap.id,
    ...data,
    createdAt: normalizeDate(data.createdAt),
    updatedAt: normalizeDate(data.updatedAt),
    requested_date: normalizeDate(data.requested_date),
  }
}

export async function fetchAppointments(filters: Record<string, any> = {}, limitCount = 200) {
  const constraints: any[] = [orderBy("requested_date", "desc")]
  if (filters.imam_id) constraints.push(where("imam_id", "==", filters.imam_id))
  if (filters.member_id) constraints.push(where("member_id", "==", filters.member_id))
  if (filters.status) constraints.push(where("status", "==", filters.status))
  const q = query(appointmentsRef, ...constraints, limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function createAppointment(data: AppointmentInput) {
  const now = Timestamp.now()
  const payload = {
    status: data.status || "pending",
    requested_date: data.requested_date ? Timestamp.fromDate(new Date(data.requested_date)) : now,
    createdAt: now,
    updatedAt: now,
    ...data,
  }
  const docRef = await addDoc(appointmentsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateAppointment(id: string, data: Partial<AppointmentInput>) {
  const ref = doc(db, "appointments", id)
  await updateDoc(ref, {
    ...data,
    ...(data.requested_date ? { requested_date: Timestamp.fromDate(new Date(data.requested_date)) } : {}),
    updatedAt: Timestamp.now(),
  })
}

export async function deleteAppointment(id: string) {
  const ref = doc(db, "appointments", id)
  await deleteDoc(ref)
}
