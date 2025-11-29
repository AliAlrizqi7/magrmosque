import {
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
  where,
} from "firebase/firestore"
import { db, toTimestamp } from "@/firebase"

type PrayerTimesInput = {
  fajr: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
  sunrise?: string | null
  jumaaKhutba?: string | null
  jumaaPrayer?: string | null
  // Optional adhan/iqama detail fields to keep current UI stable
  fajr_adhan?: string
  fajr_iqama?: string
  dhuhr_adhan?: string
  dhuhr_iqama?: string
  asr_adhan?: string
  asr_iqama?: string
  maghrib_adhan?: string
  maghrib_iqama?: string
  isha_adhan?: string
  isha_iqama?: string
  sunrise_time?: string
  [key: string]: any
}

const collectionRef = collection(db, "prayerTimes")

function getDateKey(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date
  return d.toISOString().split("T")[0]
}

function normalizeDateField(val: any) {
  return val?.toDate ? val.toDate() : val
}

function mapDoc(docSnap: any) {
  const data = docSnap.data() || {}
  return {
    id: docSnap.id,
    ...data,
    date: normalizeDateField(data.date),
    createdAt: normalizeDateField(data.createdAt),
    updatedAt: normalizeDateField(data.updatedAt),
  }
}

export async function fetchPrayerTimesByDate(date: Date | string) {
  const key = getDateKey(date)
  const ref = doc(collectionRef, key)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return mapDoc(snap)
}

export async function fetchPrayerTimesRange(from: Date, to: Date) {
  const start = toTimestamp(from) || Timestamp.fromDate(from)
  const end = toTimestamp(to) || Timestamp.fromDate(to)
  const snapshot = await getDocs(
    query(collectionRef, where("date", ">=", start), where("date", "<=", end), orderBy("date", "asc"))
  )
  return snapshot.docs.map(mapDoc)
}

export async function createOrUpdatePrayerTimes(
  date: Date | string,
  data: PrayerTimesInput,
  currentUserId: string | null
) {
  const key = getDateKey(date)
  const ref = doc(collectionRef, key)
  const existing = await getDoc(ref)
  const now = Timestamp.now()
  const payload = {
    date: toTimestamp(date) || Timestamp.fromDate(typeof date === "string" ? new Date(date) : date),
    fajr: data.fajr,
    dhuhr: data.dhuhr,
    asr: data.asr,
    maghrib: data.maghrib,
    isha: data.isha,
    sunrise: data.sunrise ?? null,
    jumaaKhutba: data.jumaaKhutba ?? null,
    jumaaPrayer: data.jumaaPrayer ?? null,
    // Preserve adhan/iqama detail fields for current UI
    fajr_adhan: data.fajr_adhan ?? data.fajr,
    fajr_iqama: data.fajr_iqama ?? data.fajr,
    dhuhr_adhan: data.dhuhr_adhan ?? data.dhuhr,
    dhuhr_iqama: data.dhuhr_iqama ?? data.dhuhr,
    asr_adhan: data.asr_adhan ?? data.asr,
    asr_iqama: data.asr_iqama ?? data.asr,
    maghrib_adhan: data.maghrib_adhan ?? data.maghrib,
    maghrib_iqama: data.maghrib_iqama ?? data.maghrib,
    isha_adhan: data.isha_adhan ?? data.isha,
    isha_iqama: data.isha_iqama ?? data.isha,
    sunrise_time: data.sunrise_time ?? data.sunrise ?? null,
    createdBy: currentUserId ?? null,
    updatedAt: now,
    ...(existing.exists() ? {} : { createdAt: now }),
  }
  await setDoc(ref, payload, { merge: true })
  const saved = await getDoc(ref)
  return mapDoc(saved)
}

export async function deletePrayerTimes(idOrDate: string) {
  const ref = doc(collectionRef, getDateKey(idOrDate))
  await deleteDoc(ref)
}
