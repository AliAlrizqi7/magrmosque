import React, { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { auth } from "@/firebase"
import { getDashboardPath } from "@/utils"
import { getCurrentUser, resendVerificationEmail, syncEmailVerificationStatus, logout } from "@/services/authService"
import { useToast } from "@/components/ui/use-toast"

export default function VerifyEmail() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [language, setLanguage] = useState(() => localStorage.getItem("guest_language") || "en")
  const [status, setStatus] = useState("")
  const [sending, setSending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [userEmail, setUserEmail] = useState("")
  const [role, setRole] = useState("user")
  const [gender, setGender] = useState(null)
  const [error, setError] = useState("")

  const isRTL = language === "ar"
  const t = (en, ar) => (language === "en" ? en : ar)

  const loadUser = async () => {
    const u = await getCurrentUser()
    if (!u) {
      setError(t("Session expired. Please sign in again.", "انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى."))
      return
    }
    if (u.emailVerified) {
      navigate(getDashboardPath(u.role, u.gender))
      return
    }
    setUserEmail(u.email || "")
    setRole(u.role || "user")
    setGender(u.gender || null)
  }

  useEffect(() => {
    loadUser()
    const onLangChange = () => setLanguage(localStorage.getItem("guest_language") || "en")
    window.addEventListener("languageChanged", onLangChange)
    return () => window.removeEventListener("languageChanged", onLangChange)
  }, [])

  const handleResend = async () => {
    setSending(true)
    setStatus("")
    setError("")
    try {
      await resendVerificationEmail()
      toast({
        title: t("Verification email sent", "تم إرسال بريد التحقق"),
        description: t("Please check your inbox and spam folder.", "يرجى التحقق من البريد الوارد والرسائل غير المرغوب فيها.")
      })
      setStatus(t("Verification email sent. Please check your inbox and spam folder.", "تم إرسال بريد التحقق. يرجى التحقق من البريد الوارد والرسائل غير المرغوب فيها."))
    } catch (error) {
      setError(error.message || t("Could not send verification email. Please sign in again and retry.", "تعذر إرسال بريد التحقق. يرجى تسجيل الدخول مجدداً ثم المحاولة."))
    } finally {
      setSending(false)
    }
  }

  const handleCheck = async () => {
    setChecking(true)
    setStatus("")
    setError("")
    try {
      if (auth.currentUser && !auth.currentUser.emailVerified) {
        await auth.currentUser.reload()
      }
      const refreshed = await syncEmailVerificationStatus()
      if (refreshed?.emailVerified) {
        toast({
          title: t("Email verified", "تم التحقق من البريد"),
          description: t("Redirecting you to your dashboard...", "جاري تحويلك إلى لوحتك...")
        })
        navigate(getDashboardPath(refreshed.role, refreshed.gender))
        return
      }
      setStatus(t("Still not verified yet. Please click the link in your email.", "لم يتم التحقق بعد. يرجى النقر على الرابط في بريدك الإلكتروني."))
    } catch (error) {
      setError(error.message || t("Could not refresh status.", "تعذر تحديث الحالة."))
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-gray-900 dark:to-gray-800 p-4 ${isRTL ? "rtl" : ""}`} dir={isRTL ? "rtl" : "ltr"}>
      <Card className="w-full max-w-xl dark:bg-gray-900 dark:border-gray-800">
        <CardHeader>
          <CardTitle className="text-center">
            {t("Verify your email", "تحقق من بريدك الإلكتروني")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-700 dark:text-gray-300 text-center">
            {t(
              "We sent you a verification link. Please check your inbox and spam folder, then click the link to continue.",
              "أرسلنا لك رابط التحقق. يرجى التحقق من البريد الوارد والرسائل غير المرغوب فيها ثم الضغط على الرابط للمتابعة."
            )}
          </p>
          {userEmail && (
            <p className="text-center text-sm font-medium text-emerald-700 dark:text-emerald-400">
              {t("Email", "البريد الإلكتروني")}: {userEmail}
            </p>
          )}
          {error && <p className="text-center text-sm text-red-600 dark:text-red-400">{error}</p>}
          {status && <p className="text-center text-sm text-emerald-700 dark:text-emerald-400">{status}</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Button onClick={handleResend} disabled={sending}>
              {sending ? t("Sending...", "جارٍ الإرسال...") : t("Resend email", "إعادة إرسال البريد")}
            </Button>
            <Button variant="outline" onClick={handleCheck} disabled={checking}>
              {checking ? t("Checking...", "جارٍ التحقق...") : t("I verified my email", "لقد تحققت من بريدي")}
            </Button>
          </div>
          <p className="text-xs text-center text-gray-500 dark:text-gray-400">
            {t("Tip: If you still don't see it, search for 'MAGR Masjid' in your email or try resending.", "تلميح: إذا لم تجده، ابحث عن \"MAGR Masjid\" في بريدك أو حاول إعادة الإرسال.")}
          </p>
          <div className="text-center">
            <Button variant="ghost" onClick={() => navigate("/login")}>
              {t("Back to login", "العودة لتسجيل الدخول")}
            </Button>
            <Button variant="ghost" onClick={logout} className="mt-2 text-red-600">
              {t("Sign out", "تسجيل الخروج")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
