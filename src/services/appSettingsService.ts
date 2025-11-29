import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore"
import { db } from "@/firebase"

const SETTINGS_DOC = doc(db, "appSettings", "config")

export async function getAppSettings() {
  const snap = await getDoc(SETTINGS_DOC)
  if (!snap.exists()) return null
  return snap.data()
}

export async function updateAppSettings(data: any) {
  await setDoc(
    SETTINGS_DOC,
    {
      ...data,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  )
}
