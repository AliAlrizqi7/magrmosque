import {
  addDoc,
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
  Timestamp,
} from "firebase/firestore"
import { db } from "@/firebase"

type FeedbackInput = {
  user_id: string | null
  user_name?: string
  category?: string
  subject?: string
  message?: string
  status?: string
}

const feedbackRef = collection(db, "feedback")

const normalizeDate = (val: any) => (val?.toDate ? val.toDate() : val)

const mapDoc = (docSnap: any) => {
  const data = docSnap.data() || {}
  return {
    id: docSnap.id,
    ...data,
    createdAt: normalizeDate(data.createdAt),
    updatedAt: normalizeDate(data.updatedAt),
  }
}

export async function fetchFeedback(filters: Record<string, any> = {}, limitCount = 100) {
  const constraints: any[] = [orderBy("createdAt", "desc")]
  if (filters.user_id) constraints.push(where("user_id", "==", filters.user_id))
  if (filters.status) constraints.push(where("status", "==", filters.status))
  if (filters.category) constraints.push(where("category", "==", filters.category))
  const q = query(feedbackRef, ...constraints, limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function submitFeedback(data: FeedbackInput) {
  const now = Timestamp.now()
  const payload = {
    status: data.status || "new",
    createdAt: now,
    updatedAt: now,
    ...data,
  }
  const docRef = await addDoc(feedbackRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateFeedback(id: string, data: Partial<FeedbackInput>) {
  const ref = doc(db, "feedback", id)
  await updateDoc(ref, {
    ...data,
    updatedAt: Timestamp.now(),
  })
}
