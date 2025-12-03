import React, { useState, useEffect } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { loginWithEmail, signupWithEmail, loginWithGoogle } from "@/services/authService"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { getDashboardPath } from "@/utils"
import { useToast } from "@/components/ui/use-toast"

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const [mode, setMode] = useState(location.pathname.toLowerCase() === "/signup" ? "signup" : "login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
  const [gender, setGender] = useState("")
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [fieldErrors, setFieldErrors] = useState({ email: "", password: "", fullName: "", confirmPassword: "", gender: "" })
  const [loading, setLoading] = useState(false)
  const [language, setLanguage] = useState(() => localStorage.getItem("guest_language") || "en")
  const isRTL = language === "ar"
  const t = (en, ar) => (language === "en" ? en : ar)

  useEffect(() => {
    const handleLanguageChange = () => {
      const newLang = localStorage.getItem("guest_language") || "en"
      setLanguage(newLang)
    }
    window.addEventListener("languageChanged", handleLanguageChange)
    return () => window.removeEventListener("languageChanged", handleLanguageChange)
  }, [])

  useEffect(() => {
    const path = location.pathname.toLowerCase()
    if (path === "/signup") {
      setMode("signup")
    } else if (path === "/login") {
      setMode("login")
    }
  }, [location.pathname])

  const persistLanguage = (lang) => {
    localStorage.setItem("guest_language", lang)
    window.dispatchEvent(new Event("languageChanged"))
  }

  const validate = () => {
    const errs = { email: "", password: "", fullName: "", confirmPassword: "", gender: "" }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      errs.email = t("Please enter a valid email.", "يرجى إدخال بريد إلكتروني صالح.")
    }
    if (password.length < 8) {
      errs.password = t("Password must be at least 8 characters.", "يجب أن تكون كلمة المرور 8 أحرف على الأقل.")
    }
    if (mode === "signup") {
      if (!fullName.trim()) {
        errs.fullName = t("Full name is required.", "الاسم الكامل مطلوب.")
      }
      if (confirmPassword !== password) {
        errs.confirmPassword = t("Passwords do not match.", "كلمتا المرور غير متطابقتين.")
      }
      if (!gender) {
        errs.gender = t("Please select your gender.", "يرجى اختيار الجنس.")
      }
    }
    setFieldErrors(errs)
    return !errs.email && !errs.password && !errs.fullName && !errs.confirmPassword && !errs.gender
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setError("")
    setSuccessMessage("")
    setLoading(true)
    try {
      if (mode === "signup") {
        const trimmedPhone = phone.trim()
        const newUser = await signupWithEmail(email, password, {
          full_name: fullName.trim(),
          gender,
          phone: trimmedPhone || undefined,
          preferred_language: language,
          role: "user",
        })
        persistLanguage(language)
        toast({
          title: t("Verification email sent", "تم إرسال بريد التحقق"),
          description: `${email} — ${t("Please check your inbox and spam/junk.", "يرجى التحقق من البريد الوارد والرسائل غير المرغوب فيها.")}`
        })
        const nextPath = newUser.emailVerified ? getDashboardPath(newUser.role, newUser.gender) : "/verify-email"
        setTimeout(() => navigate(nextPath), 900)
      } else {
        const existingUser = await loginWithEmail(email, password)
        if (existingUser.preferred_language) {
          setLanguage(existingUser.preferred_language)
          persistLanguage(existingUser.preferred_language)
        }
        if (!existingUser.emailVerified) {
          setSuccessMessage(
            t(
              "Please verify your email. We just sent a verification link.",
              "يرجى التحقق من بريدك الإلكتروني. أرسلنا رابط التحقق الآن."
            )
          )
          navigate("/verify-email")
        } else {
          const redirect = getDashboardPath(existingUser.role, existingUser.gender)
          const from = new URLSearchParams(location.search).get("from")
          navigate(from || redirect)
        }
      }
    } catch (err) {
      setError(err.message || t("Authentication failed", "فشل التحقق"))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setError("")
    setSuccessMessage("")
    setLoading(true)
    try {
      const user = await loginWithGoogle()
      if (user.preferred_language) {
        setLanguage(user.preferred_language)
        persistLanguage(user.preferred_language)
      }
      if (!user.emailVerified) {
        setSuccessMessage(
          t(
            "Please verify your email. We sent a verification link.",
            "يرجى التحقق من بريدك الإلكتروني. أرسلنا رابط التحقق."
          )
        )
        navigate("/verify-email")
      } else {
        const redirect = getDashboardPath(user.role, user.gender)
        navigate(redirect)
      }
    } catch (err) {
      setError(err.message || t("Google sign-in failed", "فشل تسجيل الدخول عبر جوجل"))
    } finally {
      setLoading(false)
    }
  }

  const toggleMode = () => {
    const nextMode = mode === "login" ? "signup" : "login"
    setMode(nextMode)
    setError("")
    setSuccessMessage("")
    const targetPath = nextMode === "signup" ? "/signup" : "/login"
    navigate(targetPath)
  }

  return (
    <div className={`min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-gray-900 dark:to-gray-800 p-4 ${isRTL ? "rtl" : ""}`} dir={isRTL ? "rtl" : "ltr"}>
      <Card className="w-full max-w-xl dark:bg-gray-900 dark:border-gray-800">
        <CardHeader>
          <CardTitle className="text-center">
            {mode === "login" ? t("Login to MAGR Mosque", "تسجيل الدخول إلى مسجد ماجر") : t("Create your account", "إنشاء حسابك")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="fullName">{t("Full Name", "الاسم الكامل")}</label>
                  <Input id="fullName" name="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  {fieldErrors.fullName && <p className="text-red-600 text-xs mt-1">{fieldErrors.fullName}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="phone">{t("Phone (optional)", "رقم الهاتف (اختياري)")}</label>
                  <Input id="phone" name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 123-4567" />
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium mb-1" htmlFor="email">{t("Email", "البريد الإلكتروني")}</label>
              <Input id="email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              {fieldErrors.email && <p className="text-red-600 text-xs mt-1">{fieldErrors.email}</p>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="password">{t("Password", "كلمة المرور")}</label>
                <Input id="password" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                {fieldErrors.password && <p className="text-red-600 text-xs mt-1">{fieldErrors.password}</p>}
              </div>
              {mode === "signup" && (
                <div>
                  <label className="block text-sm font-medium mb-1" htmlFor="confirmPassword">{t("Confirm Password", "تأكيد كلمة المرور")}</label>
                  <Input id="confirmPassword" name="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                  {fieldErrors.confirmPassword && <p className="text-red-600 text-xs mt-1">{fieldErrors.confirmPassword}</p>}
                </div>
              )}
            </div>

            {mode === "signup" && (
              <div>
                <p className="text-sm font-medium mb-2">{t("Gender", "الجنس")}</p>
                <div className={`grid grid-cols-1 md:grid-cols-2 gap-3 ${isRTL ? "text-right" : ""}`}>
                  <label className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:border-emerald-400">
                    <input
                      type="radio"
                      name="gender"
                      value="male"
                      checked={gender === "male"}
                      onChange={() => setGender("male")}
                    />
                    <span>{t("Brother (male)", "أخ (ذكر)")}</span>
                  </label>
                  <label className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:border-emerald-400">
                    <input
                      type="radio"
                      name="gender"
                      value="female"
                      checked={gender === "female"}
                      onChange={() => setGender("female")}
                    />
                    <span>{t("Sister (female)", "أخت (أنثى)")}</span>
                  </label>
                </div>
                {fieldErrors.gender && <p className="text-red-600 text-xs mt-1">{fieldErrors.gender}</p>}
              </div>
            )}

            {error && <p className="text-red-600 text-sm">{error}</p>}
            {successMessage && <p className="text-emerald-700 text-sm font-semibold">{successMessage}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("Please wait...", "يرجى الانتظار...") : mode === "login" ? t("Login", "تسجيل الدخول") : t("Sign Up", "إنشاء حساب")}
            </Button>
          </form>
          <Button variant="outline" className="w-full mt-3" onClick={handleGoogle} disabled={loading}>
            {t("Continue with Google", "المتابعة باستخدام جوجل")}
          </Button>
          <p className="text-sm text-center mt-4">
            {mode === "login" ? t("Don't have an account?", "ليس لديك حساب؟") : t("Already have an account?", "هل لديك حساب بالفعل؟")}{" "}
            <button className="text-emerald-600" type="button" onClick={toggleMode}>
              {mode === "login" ? t("Sign up", "إنشاء حساب") : t("Login", "تسجيل الدخول")}
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
