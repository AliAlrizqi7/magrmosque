import { collection, doc, getDocs, orderBy, query, updateDoc, where, addDoc } from "firebase/firestore"
import { auth, db, toTimestamp } from "@/firebase"

export async function fetchUnreadNotifications() {
  const currentUser = auth.currentUser
  if (!currentUser) return []

  const notificationsRef = collection(db, "users", currentUser.uid, "notifications")
  const q = query(notificationsRef, where("read", "==", false), orderBy("timestamp", "desc"))
  const snapshot = await getDocs(q)
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
}

export async function markNotificationRead(notificationId: string) {
  const currentUser = auth.currentUser
  if (!currentUser) return

  const notifRef = doc(db, "users", currentUser.uid, "notifications", notificationId)
  await updateDoc(notifRef, { read: true })
}

export async function createNotificationForUser(
  userId: string,
  data: { type: string; message: string; linkTo?: string | null }
) {
  const notificationsRef = collection(db, "users", userId, "notifications")
  await addDoc(notificationsRef, {
    ...data,
    read: false,
    timestamp: toTimestamp(new Date()),
  })
}
