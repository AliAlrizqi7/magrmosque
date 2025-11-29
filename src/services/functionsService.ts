import { httpsCallable } from "firebase/functions"
import { functions } from "@/firebase"

type CallOptions = {
  name: string
  payload?: Record<string, any>
}

export async function callFunction<T = any>({ name, payload = {} }: CallOptions): Promise<T> {
  const callable = httpsCallable(functions, name)
  const res = await callable(payload)
  return res.data as T
}

export async function callLLM(prompt: string, extra: Record<string, any> = {}) {
  // Expects a callable Cloud Function named "invokeLLM" to be deployed.
  // Returns { text?: string, json?: any }
  return callFunction<{ text?: string; json?: any }>({
    name: "invokeLLM",
    payload: { prompt, ...extra },
  })
}
