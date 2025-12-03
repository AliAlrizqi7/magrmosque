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
import { db } from "@/firebase"

type AnnouncementInput = {
  title: string
  body: string
  pinned?: boolean
  imageUrl?: string | null
  targetAudience?: string[]
  isPublic?: boolean
  [key: string]: any
}

const announcementsRef = collection(db, "announcements")

function mapDoc(docSnap: any) {
  const data = docSnap.data() || {}
  const normalizeDate = (val: any) => (val?.toDate ? val.toDate() : val)
  return {
    id: docSnap.id,
    ...data,
    timestamp: normalizeDate(data.timestamp),
  }
}

export async function fetchPublicAnnouncements(limitCount?: number) {
  const constraints = [where("isPublic", "==", true), orderBy("timestamp", "desc")]
  if (limitCount) constraints.push(limit(limitCount))
  try {
    const snapshot = await getDocs(query(announcementsRef, ...constraints))
    return snapshot.docs.map(mapDoc)
  } catch (error) {
    // Fallback without orderBy to avoid index issues
    const fallbackSnapshot = await getDocs(
      limitCount
        ? query(announcementsRef, where("isPublic", "==", true), limit(limitCount))
        : query(announcementsRef, where("isPublic", "==", true))
    )
    return fallbackSnapshot.docs.map(mapDoc)
  }
}

export async function fetchAllAnnouncements(limitCount?: number) {
  const constraints = [orderBy("timestamp", "desc")]
  if (limitCount) constraints.push(limit(limitCount))
  const snapshot = await getDocs(query(announcementsRef, ...constraints))
  return snapshot.docs.map(mapDoc)
}

export async function createAnnouncement(data: AnnouncementInput, currentUserId: string) {
  const { title, body, pinned, imageUrl, targetAudience, isPublic, ...rest } = data || {}
  const now = Timestamp.now()
  const payload = {
    title,
    body,
    pinned: pinned ?? false,
    imageUrl: imageUrl ?? null,
    targetAudience: targetAudience ?? [],
    isPublic: isPublic ?? true,
    createdBy: currentUserId,
    timestamp: now,
    createdAt: now,
    updatedAt: now,
    ...rest,
  }
  const docRef = await addDoc(announcementsRef, payload)
  return docRef.id
}

export async function updateAnnouncement(id: string, data: Partial<AnnouncementInput>) {
  const ref = doc(db, "announcements", id)
  await updateDoc(ref, {
    ...data,
    updatedAt: Timestamp.now(),
  })
}

export async function deleteAnnouncement(id: string) {
  const ref = doc(db, "announcements", id)
  await deleteDoc(ref)
}
