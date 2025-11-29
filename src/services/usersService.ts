import { onAuthStateChanged, signOut } from "firebase/auth"
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore"
import { auth, db, AppUser } from "@/firebase"

export function listenToCurrentUser(onUserChanged: (user: AppUser | null) => void) {
  const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      onUserChanged(null)
      return
    }

    const userRef = doc(db, "users", firebaseUser.uid)
    const snap = await getDoc(userRef)

    if (!snap.exists()) {
      const now = serverTimestamp()
      await setDoc(userRef, {
        email: firebaseUser.email || null,
        role: "user",
        preferred_language: "en",
        createdAt: now,
        updatedAt: now,
      })
    }

    const data = (await getDoc(userRef)).data() || {}
    const appUser: AppUser = {
      id: firebaseUser.uid,
      email: firebaseUser.email || null,
      ...data,
    }

    onUserChanged(appUser)
  })

  return unsubscribe
}

export async function updateCurrentUser(data: Partial<AppUser>) {
  const current = auth.currentUser
  if (!current) throw new Error("No authenticated user")

  const userRef = doc(db, "users", current.uid)
  await updateDoc(userRef, {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export function logout() {
  return signOut(auth)
}
