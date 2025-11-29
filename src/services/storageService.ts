import { getDownloadURL, ref, uploadBytes } from "firebase/storage"
import { storage } from "@/firebase"

export async function uploadPublicFile(file: File, pathPrefix = "uploads") {
  const fileRef = ref(storage, `${pathPrefix}/${Date.now()}_${file.name}`)
  const snapshot = await uploadBytes(fileRef, file)
  const url = await getDownloadURL(snapshot.ref)
  return url
}

// TODO: add private uploads/signed URLs if needed
