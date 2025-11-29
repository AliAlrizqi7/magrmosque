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
} from "firebase/firestore"
import { db } from "@/firebase"

type AssessmentInput = {
  title?: string
  description?: string
  status?: string
  created_by_id?: string | null
  created_by_name?: string
  [key: string]: any
}

const assessmentsRef = collection(db, "communityAssessments")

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

export async function fetchAssessments(limitCount = 100) {
  const snapshot = await getDocs(query(assessmentsRef, orderBy("createdAt", "desc"), limit(limitCount)))
  return snapshot.docs.map(mapDoc)
}

export async function createAssessment(data: AssessmentInput) {
  const now = Timestamp.now()
  const payload = {
    status: data.status || "active",
    createdAt: now,
    updatedAt: now,
    ...data,
  }
  const docRef = await addDoc(assessmentsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateAssessment(id: string, data: Partial<AssessmentInput>) {
  const ref = doc(db, "communityAssessments", id)
  await updateDoc(ref, {
    ...data,
    updatedAt: Timestamp.now(),
  })
}

export async function deleteAssessment(id: string) {
  const ref = doc(db, "communityAssessments", id)
  await deleteDoc(ref)
}
