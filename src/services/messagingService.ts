import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/firebase"

type MessageInput = {
  sender_id: string | null
  sender_name?: string
  recipient_id: string
  recipient_name?: string
  subject?: string
  content: string
  status?: string
}

type ChatRoomInput = {
  title?: string
  type?: string
  participants?: string[]
  [key: string]: any
}

type ChatMessageInput = {
  sender_id: string | null
  sender_name?: string
  content: string
  [key: string]: any
}

const messagesRef = collection(db, "messages")
const chatRoomsRef = collection(db, "chatRooms")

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

export async function fetchReceivedMessages(userId: string, limitCount = 50) {
  const q = query(messagesRef, where("recipient_id", "==", userId), orderBy("createdAt", "desc"), limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function fetchSentMessages(userId: string, limitCount = 50) {
  const q = query(messagesRef, where("sender_id", "==", userId), orderBy("createdAt", "desc"), limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function sendMessage(data: MessageInput) {
  const now = Timestamp.now()
  const payload = {
    subject: data.subject || "",
    status: data.status || "sent",
    read: false,
    createdAt: now,
    updatedAt: now,
    ...data,
  }
  const docRef = await addDoc(messagesRef, payload)
  return { id: docRef.id, ...payload }
}

export async function markMessageRead(messageId: string) {
  const ref = doc(db, "messages", messageId)
  await updateDoc(ref, {
    read: true,
    status: "read",
    updatedAt: Timestamp.now(),
  })
}

export async function createChatRoom(data: ChatRoomInput) {
  const now = Timestamp.now()
  const payload = {
    title: data.title || "Chat Room",
    type: data.type || "direct",
    participants: data.participants || [],
    createdAt: now,
    updatedAt: now,
    ...data,
  }
  const docRef = await addDoc(chatRoomsRef, payload)
  return { id: docRef.id, ...payload }
}

export async function getOrCreateCommunityRoom() {
  const q = query(chatRoomsRef, where("type", "==", "community"), limit(1))
  const snapshot = await getDocs(q)
  if (!snapshot.empty) {
    return mapDoc(snapshot.docs[0])
  }

  return createChatRoom({
    title: "Community Chat",
    type: "community",
  })
}

export async function fetchChatRoomById(id: string) {
  const ref = doc(db, "chatRooms", id)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return mapDoc(snap)
}

export async function fetchChatMessages(roomId: string, limitCount = 100) {
  const msgsRef = collection(db, "chatRooms", roomId, "messages")
  const q = query(msgsRef, orderBy("createdAt", "asc"), limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(mapDoc)
}

export async function sendChatMessage(roomId: string, data: ChatMessageInput) {
  const msgsRef = collection(db, "chatRooms", roomId, "messages")
  const now = Timestamp.now()
  const payload = {
    content: data.content,
    sender_id: data.sender_id,
    sender_name: data.sender_name || "",
    createdAt: now,
    updatedAt: now,
    ...data,
  }
  const docRef = await addDoc(msgsRef, payload)
  return { id: docRef.id, ...payload }
}

// TODO: add typing indicators, attachments, and notification fan-out via Cloud Functions
