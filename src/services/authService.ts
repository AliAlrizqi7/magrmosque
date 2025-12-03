import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  sendEmailVerification,
  User,
} from "firebase/auth"
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore"
import { auth, db, AppUser } from "@/firebase"

type ProfileInput = {
  email?: string | null
  full_name?: string | null
  name?: string | null
  phone?: string | null
  role?: "admin" | "imam" | "staff" | "fstaff" | "user"
  gender?: "male" | "female" | "other" | null
  preferred_language?: "en" | "ar"
  profilePictureUrl?: string | null
  userPoints?: number
  emailVerified?: boolean
  badges?: string[]
  notification_preferences?: Record<string, any>
  prayer_reminders?: Record<string, any>
  [key: string]: any
}

type DefaultArgs = {
  email: string | null
  displayName?: string | null
  preferred_language?: string | null
  extra?: Partial<ProfileInput>
}

const fallbackLang = () => (typeof window !== "undefined" ? localStorage.getItem("guest_language") || "en" : "en")

const clean = (obj: Record<string, any>) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined))

function defaultUserData({ email, displayName, preferred_language, extra }: DefaultArgs) {
  const nameFromEmail = email ? email.split("@")[0] : null
  const [firstNamePart, ...restName] = (displayName || nameFromEmail || "").split(" ")
  const lastNamePart = restName.join(" ") || null
  const base = {
    email: email || null,
    full_name: extra?.full_name ?? extra?.name ?? displayName ?? nameFromEmail ?? null,
    name: extra?.name ?? extra?.full_name ?? displayName ?? nameFromEmail ?? null,
    firstName: extra?.firstName ?? (firstNamePart || null),
    lastName: extra?.lastName ?? lastNamePart,
    phone: extra?.phone !== undefined ? extra.phone : undefined,
    role: extra?.role || "user",
    gender: extra?.gender ?? null,
    preferred_language: preferred_language || extra?.preferred_language || fallbackLang(),
    profilePictureUrl: extra?.profilePictureUrl ?? null,
    userPoints: extra?.userPoints ?? 0,
    badges: extra?.badges ?? [],
    emailVerified: extra?.emailVerified ?? false,
    notification_preferences: extra?.notification_preferences ?? {},
    prayer_reminders: extra?.prayer_reminders ?? {},
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  return clean(base)
}

function mapUser(uid: string, firebaseEmail: string | null, data: any): AppUser {
  const safe = data || {}
  return {
    id: uid,
    email: firebaseEmail,
    full_name: safe.full_name ?? safe.name ?? null,
    name: safe.name ?? safe.full_name ?? null,
    phone: safe.phone ?? null,
    role: safe.role || "member",
    gender: safe.gender ?? null,
    preferred_language: safe.preferred_language || "en",
    profilePictureUrl: safe.profilePictureUrl || null,
    userPoints: safe.userPoints ?? 0,
    badges: safe.badges ?? [],
    emailVerified: safe.emailVerified ?? false,
    ...clean(safe),
  }
}

export async function syncEmailVerificationStatus(): Promise<AppUser> {
  const current = auth.currentUser
  if (!current) throw new Error("No authenticated user")
  await current.reload()
  const data = await ensureUserDoc(current.uid, current.email, current.emailVerified)
  return mapUser(current.uid, current.email, data)
}

const getActionCodeSettings = () => {
  return {
    url: "https://magrmosque.web.app/verify-email",
    handleCodeInApp: false,
  }
}

export async function sendVerificationEmail(targetUser?: User | null) {
  const userToVerify = targetUser ?? auth.currentUser
  if (!userToVerify) throw new Error("No authenticated user to verify")
  const settings = getActionCodeSettings()
  return sendEmailVerification(userToVerify, settings)
}

export async function resendVerificationEmail() {
  const current = auth.currentUser
  if (!current) throw new Error("No authenticated user")
  return sendVerificationEmail(current)
}

async function ensureUserDoc(uid: string, email: string | null, emailVerified?: boolean) {
  try {
    const userRef = doc(db, "users", uid)
    let snap = await getDoc(userRef)
    if (!snap.exists()) {
      const defaults = defaultUserData({
        email,
        preferred_language: fallbackLang(),
        extra: { emailVerified, role: "member" },
      })
      await setDoc(userRef, defaults, { merge: true })
      snap = await getDoc(userRef)
      return snap.data() || {}
    }

    if (emailVerified !== undefined) {
      try {
        await updateDoc(userRef, clean({ emailVerified, lastLoginAt: serverTimestamp(), updatedAt: serverTimestamp() }))
        snap = await getDoc(userRef)
      } catch (error) {
        console.error("ensureUserDoc update error:", error)
      }
    }
    const data = snap.data() || {}
    data.role = data.role || "member"
    data.firstName = data.firstName ?? (data.full_name ? (data.full_name as string).split(" ")[0] : null)
    data.lastName =
      data.lastName ??
      (data.full_name && (data.full_name as string).split(" ").length > 1
        ? (data.full_name as string).split(" ").slice(1).join(" ")
        : null)
    if (emailVerified) data.emailVerified = true
    return data
  } catch (error) {
    console.error("ensureUserDoc error:", error)
    return {}
  }
}

export function listenToAuthChanges(onUser: (user: AppUser | null) => void) {
  const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
    try {
      if (!firebaseUser) {
        onUser(null)
        return
      }
      if (!firebaseUser.emailVerified) {
        try {
          await firebaseUser.reload()
        } catch (error) {
          console.error("Auth reload error:", error)
        }
      }
      let data = {}
      try {
        data = await ensureUserDoc(firebaseUser.uid, firebaseUser.email, firebaseUser.emailVerified)
      } catch (error) {
        console.error("Auth profile load error:", error)
      }
      onUser(mapUser(firebaseUser.uid, firebaseUser.email, data))
    } catch (error) {
      console.error("Auth listener error:", error)
      onUser(null)
    }
  })
  return unsubscribe
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const current = auth.currentUser
  if (!current) return null
  const data = await ensureUserDoc(current.uid, current.email, current.emailVerified)
  return mapUser(current.uid, current.email, data)
}

export async function loginWithEmail(email: string, password: string) {
  const result = await signInWithEmailAndPassword(auth, email, password)
  const data = await ensureUserDoc(result.user.uid, result.user.email, result.user.emailVerified)
  return mapUser(result.user.uid, result.user.email, data)
}

export async function signupWithEmail(email: string, password: string, extra: ProfileInput = {}) {
  const result = await createUserWithEmailAndPassword(auth, email, password)
  const userRef = doc(db, "users", result.user.uid)
  const defaults = defaultUserData({
    email: result.user.email || email,
    displayName: result.user.displayName,
    preferred_language: extra.preferred_language,
    extra: { ...extra, emailVerified: result.user.emailVerified },
  })
  await setDoc(userRef, defaults, { merge: true })
  try {
    await sendVerificationEmail(result.user)
  } catch (error) {
    console.error("Error sending verification email:", error)
  }
  const snap = await getDoc(userRef)
  return mapUser(result.user.uid, result.user.email, snap.data() || {})
}

export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider()
  const result = await signInWithPopup(auth, provider)
  const data = await ensureUserDoc(result.user.uid, result.user.email, result.user.emailVerified)
  return mapUser(result.user.uid, result.user.email, data)
}

export async function updateCurrentUserProfile(data: Partial<ProfileInput>) {
  const current = auth.currentUser
  if (!current) throw new Error("No authenticated user")
  const userRef = doc(db, "users", current.uid)
  await updateDoc(userRef, {
    ...clean(data),
    updatedAt: serverTimestamp(),
  })
  const snap = await getDoc(userRef)
  return mapUser(current.uid, current.email, snap.data() || {})
}

export function logout() {
  return signOut(auth)
}
