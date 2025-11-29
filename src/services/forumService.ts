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
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore"
import { db } from "@/firebase"

type TopicInput = {
  title?: string
  title_en?: string
  title_ar?: string
  content?: string
  content_en?: string
  content_ar?: string
  category?: string
  status?: string
  gender_restriction?: string | null
  tags?: string[]
  author_id?: string
  author_name?: string
  [key: string]: any
}

type PostInput = {
  topic_id: string
  content: string
  author_id: string
  author_name?: string
  [key: string]: any
}

type ReportInput = {
  topic_id?: string
  post_id?: string
  reporter_id: string
  reason: string
  status?: string
  [key: string]: any
}

type ModerationLogInput = {
  topic_id?: string
  post_id?: string
  action: string
  performed_by: string
  notes?: string
  [key: string]: any
}

const topicsRef = collection(db, "forumTopics")
const reportsRef = collection(db, "forumReports")
const modLogsRef = collection(db, "forumModerationLogs")

const normalizeDate = (val: any) => (val?.toDate ? val.toDate() : val)

function mapDoc(docSnap: any) {
  const data = docSnap.data() || {}
  return {
    id: docSnap.id,
    ...data,
    createdAt: normalizeDate(data.createdAt),
    updatedAt: normalizeDate(data.updatedAt),
  }
}

export async function fetchForumTopics(filters: Record<string, any> = {}, limitCount = 100) {
  const constraints: any[] = [orderBy("createdAt", "desc")]
  if (filters.status) constraints.push(where("status", "==", filters.status))
  if (filters.gender_restriction) constraints.push(where("gender_restriction", "==", filters.gender_restriction))
  const q = query(topicsRef, ...constraints, limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function fetchForumTopicById(id: string) {
  const ref = doc(db, "forumTopics", id)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return mapDoc(snap)
}

export async function createForumTopic(data: TopicInput, authorId: string | null) {
  const now = Timestamp.now()
  const payload = {
    title: data.title || data.title_en || "",
    title_en: data.title_en || data.title || "",
    title_ar: data.title_ar || "",
    content: data.content || data.content_en || "",
    content_en: data.content_en || data.content || "",
    content_ar: data.content_ar || "",
    category: data.category || "general",
    status: data.status || "active",
    gender_restriction: data.gender_restriction || "mixed",
    tags: data.tags || [],
    author_id: data.author_id || authorId,
    author_name: data.author_name || "",
    createdAt: now,
    updatedAt: now,
    ...data,
  }
  const docRef = await addDoc(topicsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateForumTopic(id: string, data: Partial<TopicInput>) {
  const ref = doc(db, "forumTopics", id)
  await updateDoc(ref, {
    ...data,
    updatedAt: Timestamp.now(),
  })
}

export async function deleteForumTopic(id: string) {
  const ref = doc(db, "forumTopics", id)
  await deleteDoc(ref)
}

export async function fetchForumPosts(topicId: string) {
  const postsRef = collection(db, "forumTopics", topicId, "posts")
  const snapshot = await getDocs(query(postsRef, orderBy("createdAt", "asc")))
  return snapshot.docs.map(mapDoc)
}

export async function createForumPost(topicId: string, data: PostInput) {
  const postsRef = collection(db, "forumTopics", topicId, "posts")
  const now = Timestamp.now()
  const payload = {
    ...data,
    author_id: data.author_id,
    author_name: data.author_name || "",
    createdAt: now,
    updatedAt: now,
  }
  const docRef = await addDoc(postsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateForumPost(topicId: string, postId: string, data: Partial<PostInput>) {
  const ref = doc(db, "forumTopics", topicId, "posts", postId)
  await updateDoc(ref, { ...data, updatedAt: Timestamp.now() })
}

export async function reportForumItem(data: ReportInput) {
  const now = Timestamp.now()
  const payload = {
    status: data.status || "pending",
    ...data,
    createdAt: now,
    updatedAt: now,
  }
  const docRef = await addDoc(reportsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateForumReport(id: string, data: Partial<ReportInput>) {
  const ref = doc(db, "forumReports", id)
  await updateDoc(ref, { ...data, updatedAt: Timestamp.now() })
}

export async function fetchForumReports(filters: Record<string, any> = {}, limitCount = 100) {
  const constraints: any[] = [orderBy("createdAt", "desc")]
  if (filters.status) constraints.push(where("status", "==", filters.status))
  if (filters.topic_id) constraints.push(where("topic_id", "==", filters.topic_id))
  const q = query(reportsRef, ...constraints, limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function createModerationLog(data: ModerationLogInput) {
  const now = Timestamp.now()
  const payload = {
    ...data,
    createdAt: now,
  }
  const docRef = await addDoc(modLogsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function updateModerationLog(id: string, data: Partial<ModerationLogInput>) {
  const ref = doc(db, "forumModerationLogs", id)
  await updateDoc(ref, { ...data, updatedAt: Timestamp.now() })
}

export async function fetchModerationLogs(limitCount = 100) {
  const snapshot = await getDocs(query(modLogsRef, orderBy("createdAt", "desc"), limit(limitCount)))
  return snapshot.docs.map(mapDoc)
}

// TODO: notification fan-out and search indexing via Functions
