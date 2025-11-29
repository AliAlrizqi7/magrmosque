import { uploadPublicFile } from "@/services/storageService"
import { callLLM, callFunction } from "@/services/functionsService"

// Lightweight integration shims backed by Firebase
export const Core = {
  InvokeLLM: async ({ prompt, ...rest }) => {
    try {
      return await callLLM(prompt, rest)
    } catch (e) {
      console.error("InvokeLLM failed", e)
      throw e
    }
  },
  SendEmail: async (data) => {
    // Expects callable "sendEmail" to exist server-side
    return callFunction({ name: "sendEmail", payload: data })
  },
  UploadFile: async ({ file, pathPrefix }) => {
    const url = await uploadPublicFile(file, pathPrefix || "uploads")
    return { file_url: url }
  },
}

export const InvokeLLM = Core.InvokeLLM
export const SendEmail = Core.SendEmail
export const UploadFile = Core.UploadFile
export const GenerateImage = async () => {
  throw new Error("GenerateImage not implemented.")
}
export const ExtractDataFromUploadedFile = async () => {
  throw new Error("ExtractDataFromUploadedFile not implemented.")
}
export const CreateFileSignedUrl = async () => {
  throw new Error("CreateFileSignedUrl not implemented.")
}
export const UploadPrivateFile = async () => {
  throw new Error("UploadPrivateFile not implemented.")
}
