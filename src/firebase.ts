import { initializeApp, getApp, getApps } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getFirestore, Timestamp } from "firebase/firestore"
import { getFunctions } from "firebase/functions"
import { getStorage } from "firebase/storage"

const firebaseConfig = {
  apiKey: "AIzaSyB1PJd3SCxsyQrCS8yuVE8-jGOO5SE3CA8",
  authDomain: "magrmosque.firebaseapp.com",
  projectId: "magrmosque",
  storageBucket: "magrmosque.firebasestorage.app",
  messagingSenderId: "645529289982",
  appId: "1:645529289982:web:b629f30b159a5f011d51af",
}

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)
export const functions = getFunctions(app)

export type AppUser = {
  id: string
  email: string | null
  name?: string | null
  full_name?: string | null
  role: "admin" | "imam" | "staff" | "fstaff" | "user"
  gender?: "male" | "female" | "other" | null
  preferred_language?: "en" | "ar"
  profilePictureUrl?: string | null
  userPoints?: number
  [key: string]: any
}

export function toTimestamp(value: any) {
  if (!value) return null
  if (value instanceof Date) return Timestamp.fromDate(value)
  if (typeof value === "string") {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) {
      return Timestamp.fromDate(date)
    }
  }
  return value
}
