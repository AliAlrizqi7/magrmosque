import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getCurrentUser } from "@/services/authService";
import { fetchPublicEvents } from "@/services/eventsService";

import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Clock, Search, Users, ExternalLink, Download, LayoutGrid, CalendarDays, Heart, CheckCircle, Mail, Star, User } from "lucide-react";
import { format } from "date-fns";
import EventCalendar from "@/components/events/EventCalendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EventFeedbackForm from "@/components/events/EventFeedbackForm";
import AddToCalendarMenu from "@/components/events/AddToCalendarMenu";
import { useToast } from "@/components/ui/use-toast";

export default function MemberEvents() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const navigate = useNavigate();
  const handleLoginClick = () => {
    navigate('/login');
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [viewMode, setViewMode] = useState("grid");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedEventDetails, setSelectedEventDetails] = useState(null);
  const [showRSVPDialog, setShowRSVPDialog] = useState(false);
  const [showVolunteerDialog, setShowVolunteerDialog] = useState(false);
  const [rsvpData, setRsvpData] = useState({ plus_one: 0, dietary_restrictions: "" });
  const [volunteerRole, setVolunteerRole] = useState(null);
  const [showMessageOrganizerDialog, setShowMessageOrganizerDialog] = useState(false);
  const [messageToOrganizer, setMessageToOrganizer] = useState("");
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [selectedEventForFeedback, setSelectedEventForFeedback] = useState(null);
  const [userTypeForFeedback, setUserTypeForFeedback] = useState("attendee");
  const [showGuestDialog, setShowGuestDialog] = useState(false);
  const { toast } = useToast();
  const rsvpEvent = async (eventId, rsvpInfo) => {
    // TODO: rsvpEvent(eventId)
    return { eventId, rsvpInfo };
  };

  const cancelRsvp = async (eventId) => {
    // TODO: cancelRsvp(eventId)
    return { eventId };
  };

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setLanguage(currentUser.preferred_language || "en");
      } catch (error) {
        setUser(null);
        const savedLang = localStorage.getItem('guest_language') || 'en';
        setLanguage(savedLang);
      }
    };
    fetchUser();

    const handleLanguageChange = () => {
      const newLang = localStorage.getItem('guest_language') || 'en';
      setLanguage(newLang);
    };
    window.addEventListener('languageChanged', handleLanguageChange);
    return () => window.removeEventListener('languageChanged', handleLanguageChange);
  }, []);

  const { data: events = [], isLoading, error: eventsError } = useQuery({
    queryKey: ['events'],
    queryFn: () => fetchPublicEvents(50),
  });

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;
  const audienceLabel = (aud) => {
    if (aud === "female") return t("Sisters only", "أخوات فقط");
    if (aud === "male") return t("Brothers only", "إخوة فقط");
    return t("Mixed / Everyone", "مختلط / للجميع");
  };

  const categories = [
    { value: "all", label: t("All Events", "جميع الفعاليات") },
    { value: "community", label: t("Community", "مجتمعي") },
    { value: "education", label: t("Education", "تعليمي") },
    { value: "youth", label: t("Youth", "شبابي") },
    { value: "ramadan", label: t("Ramadan", "رمضان") },
    { value: "eid", label: t("Eid", "عيد") },
    { value: "fundraising", label: t("Fundraising", "جمع التبرعات") },
  ];

  const filteredEvents = events.filter(event => {
    const matchesSearch = searchQuery === "" ||
      (language === "en" ? event.title_en : event.title_ar || event.title_en || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || event.category === selectedCategory;
    const genderRestriction = (event.gender_restriction || "mixed").toLowerCase();
    const userGender = (user?.gender || "").toLowerCase();
    const hideForMale = userGender === "male" && genderRestriction === "female";
    const hideForFemale = userGender === "female" && genderRestriction === "male";
    const hideForGuest = !userGender && genderRestriction !== "mixed" && genderRestriction !== "";
    if (hideForMale || hideForFemale || hideForGuest) return false;
    return matchesSearch && matchesCategory;
  });

  const categoryColors = {
    community: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    education: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
    youth: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    ramadan: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    eid: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
    fundraising: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
    social: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
    other: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  };

  // RSVP placeholder (no-op until Firestore RSVP model is defined)
  const rsvpMutation = useMutation({
    mutationFn: async ({ eventId, rsvpInfo }) => {
      return rsvpEvent(eventId, rsvpInfo);
    },
    onSuccess: () => {
      setShowRSVPDialog(false);
      setRsvpData({ plus_one: 0, dietary_restrictions: "" });
      toast({ title: t("RSVP recorded (placeholder).", "تم تسجيل الحجز (مؤقتاً)."), duration: 2500 });
    },
    onError: (error) => {
      console.error("RSVP error:", error);
      toast({ title: t("Failed to RSVP.", "فشل الحجز."), variant: "destructive", duration: 3500 });
    }
  });

  // Waitlist/volunteer placeholders
  const waitlistMutation = useMutation({
    mutationFn: async ({ eventId }) => {
      // TODO: implement waitlist update in Firestore
      return { eventId };
    },
    onSuccess: () => toast({ title: t("Added to waitlist (placeholder).", "تمت إضافتك إلى قائمة الانتظار (مؤقتاً)."), duration: 2500 }),
  });

  const volunteerApplyMutation = useMutation({
    mutationFn: async ({ eventId, role }) => {
      // TODO: implement volunteer application persistence in Firestore
      return { eventId, role };
    },
    onSuccess: () => {
      toast({ title: t("Volunteer interest recorded (placeholder).", "تم تسجيل الاهتمام بالتطوع (مؤقتاً)."), duration: 2500 });
      setShowVolunteerDialog(false);
    },
  });

  const messageOrganizerMutation = useMutation({
    mutationFn: async ({ eventId, message }) => {
      // TODO: send message via Firestore/Functions
      return { eventId, message };
    },
    onSuccess: () => {
      toast({ title: t("Message sent (placeholder).", "تم إرسال الرسالة (مؤقتاً)."), duration: 2500 });
      setShowMessageOrganizerDialog(false);
      setMessageToOrganizer("");
    },
  });

  const handleRSVP = (event) => {
    if (!user) {
      setShowGuestDialog(true);
      return;
    }
    setSelectedEvent(event);
    setShowRSVPDialog(true);
  };

  const handleCancelRsvp = () => {
    if (selectedEvent) {
      cancelRsvp(selectedEvent.id);
    }
    setShowRSVPDialog(false);
  };

  const handleWaitlist = (event) => {
    if (!user) {
      setShowGuestDialog(true);
      return;
    }
    waitlistMutation.mutate({ eventId: event.id });
  };

  const handleVolunteer = (event) => {
    if (!user) {
      setShowGuestDialog(true);
      return;
    }
    setSelectedEvent(event);
    setShowVolunteerDialog(true);
  };

  const handleMessageOrganizer = (event) => {
    if (!user) {
      setShowGuestDialog(true);
      return;
    }
    setSelectedEvent(event);
    setShowMessageOrganizerDialog(true);
  };

  const handleMarkInterested = (event) => {
    setSelectedEventDetails(event);
    setSelectedEvent(event);
  };

  const handleEventFeedback = (event) => {
    if (!user) {
      setShowGuestDialog(true);
      return;
    }
    setSelectedEventForFeedback(event);
    setShowFeedbackDialog(true);
  };

  const upcomingEvents = filteredEvents.filter(e => e.start_date && new Date(e.start_date) > new Date());
  const pastEvents = filteredEvents.filter(e => e.start_date && new Date(e.start_date) <= new Date());

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              {t("Events", "الفعاليات")}
            </h1>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1">
              {t("Discover and join upcoming community events", "اكتشف وانضم إلى الفعاليات القادمة للمجتمع")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant={viewMode === "grid" ? "default" : "outline"} onClick={() => setViewMode("grid")}>
              <LayoutGrid className="w-4 h-4" /> {t("Grid", "شبكة")}
            </Button>
            <Button variant={viewMode === "calendar" ? "default" : "outline"} onClick={() => setViewMode("calendar")}>
              <CalendarDays className="w-4 h-4" /> {t("Calendar", "التقويم")}
            </Button>
          </div>
        </div>

        {/* Search & Filters */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
                <Input
                  placeholder={t("Search events...", "ابحث عن الفعاليات...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`${isRTL ? 'pr-10' : 'pl-10'} dark:bg-gray-700 dark:text-white`}
                />
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full md:w-52 dark:bg-gray-700 dark:text-white dark:border-gray-600">
                  <SelectValue placeholder={t("All Categories", "كل الفئات")} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" className="flex items-center gap-2 dark:border-gray-700">
                <Download className="w-4 h-4" />
                {t("Export (coming soon)", "تصدير (قريباً)")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Calendar View */}
        {viewMode === "calendar" ? (
          <EventCalendar events={filteredEvents} language={language} />
        ) : (
          <>
            {/* Upcoming Events */}
            <div className="space-y-3">
              <h2 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500" />
                {t("Upcoming Events", "الفعاليات القادمة")}
              </h2>
              {eventsError ? (
                <div className="text-center text-red-600">{t("Failed to load events.", "فشل تحميل الفعاليات.")}</div>
              ) : isLoading ? (
                <div className="text-center text-gray-500">{t("Loading events...", "جاري تحميل الفعاليات...")}</div>
              ) : upcomingEvents.length === 0 ? (
                <div className="text-center text-gray-500">{t("No upcoming events", "لا توجد فعاليات قادمة")}</div>
              ) : (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {upcomingEvents.map(event => (
                    <Card key={event.id} className="dark:bg-gray-800 dark:border-gray-700 hover:shadow-lg transition-shadow">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                {language === "en" ? event.title_en : event.title_ar || event.title_en}
                              </h3>
                              {event.category && (
                                <Badge className={categoryColors[event.category] || categoryColors.other}>
                                  {event.category}
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-xs">
                                {audienceLabel(event.gender_restriction || "mixed")}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                              {language === "en" ? event.description_en : event.description_ar || event.description_en}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {event.status || "published"}
                          </Badge>
                        </div>
                        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>{event.start_date ? format(new Date(event.start_date), "MMM d, yyyy h:mma") : t("No date", "لا يوجد تاريخ")}</span>
                          </div>
                          {event.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4" />
                              <span>{event.location}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            <span>{t("Spots available (placeholder)", "الأماكن المتاحة (مؤقت)")}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={() => handleRSVP(event)}>
                            {t("RSVP", "حجز")}
                          </Button>
                          <Button variant="outline" className="flex-1" onClick={() => handleVolunteer(event)}>
                            <Heart className="w-4 h-4 mr-1" />
                            {t("Volunteer", "تطوع")}
                          </Button>
                          <AddToCalendarMenu event={event} language={language} />
                        </div>
                        <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
                          <button className="flex items-center gap-1" onClick={() => handleMessageOrganizer(event)}>
                            <Mail className="w-3 h-3" />
                            {t("Message organizer", "مراسلة المنظم")}
                          </button>
                          <button className="flex items-center gap-1" onClick={() => handleEventFeedback(event)}>
                            <CheckCircle className="w-3 h-3" />
                            {t("Share feedback", "شارك رأيك")}
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Past Events */}
            <div className="space-y-3">
              <h2 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-500" />
                {t("Past Events", "الفعاليات السابقة")}
              </h2>
              {eventsError ? (
                <div className="text-center text-red-600">{t("Failed to load events.", "فشل تحميل الفعاليات.")}</div>
              ) : isLoading ? (
                <div className="text-center text-gray-500">{t("Loading events...", "جاري تحميل الفعاليات...")}</div>
              ) : pastEvents.length === 0 ? (
                <div className="text-center text-gray-500">{t("No past events", "لا توجد فعاليات سابقة")}</div>
              ) : (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {pastEvents.map(event => (
                    <Card key={event.id} className="dark:bg-gray-800 dark:border-gray-700">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                {language === "en" ? event.title_en : event.title_ar || event.title_en}
                              </h3>
                              {event.category && (
                                <Badge className={categoryColors[event.category] || categoryColors.other}>
                                  {event.category}
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-xs">
                                {audienceLabel(event.gender_restriction || "mixed")}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                              {language === "en" ? event.description_en : event.description_ar || event.description_en}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {event.status || "completed"}
                          </Badge>
                        </div>
                        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>{event.start_date ? format(new Date(event.start_date), "MMM d, yyyy h:mma") : t("No date", "لا يوجد تاريخ")}</span>
                          </div>
                          {event.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4" />
                              <span>{event.location}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button variant="outline" className="flex-1" onClick={() => handleEventFeedback(event)}>
                            {t("Leave Feedback", "اترك ملاحظاتك")}
                          </Button>
                          <Button variant="outline" className="flex-1" onClick={() => handleMarkInterested(event)}>
                            {t("I'm interested", "أنا مهتم")}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* RSVP Dialog */}
        <Dialog open={showRSVPDialog} onOpenChange={setShowRSVPDialog}>
          <DialogContent className="max-w-md dark:bg-gray-900">
            <DialogHeader>
              <DialogTitle>{t("RSVP for event", "الحجز للفعالية")} {selectedEvent?.title_en}</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!selectedEvent) return;
              rsvpMutation.mutate({ eventId: selectedEvent.id, rsvpInfo: rsvpData });
            }} className="space-y-3">
              <div>
                <label className="block text-sm mb-1">{t("Plus ones", "عدد المرافقين")}</label>
                <Input type="number" min="0" value={rsvpData.plus_one} onChange={(e) => setRsvpData({ ...rsvpData, plus_one: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-sm mb-1">{t("Dietary restrictions", "قيود غذائية")}</label>
                <Textarea rows={3} value={rsvpData.dietary_restrictions} onChange={(e) => setRsvpData({ ...rsvpData, dietary_restrictions: e.target.value })} />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={handleCancelRsvp}>
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={rsvpMutation.isPending}>
                  {rsvpMutation.isPending ? t("Saving...", "جاري الحفظ...") : t("Confirm RSVP", "تأكيد الحجز")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Volunteer Dialog */}
        <Dialog open={showVolunteerDialog} onOpenChange={setShowVolunteerDialog}>
          <DialogContent className="max-w-md dark:bg-gray-900">
            <DialogHeader>
              <DialogTitle>{t("Volunteer for event", "التطوع للفعالية")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!selectedEvent) return;
              volunteerApplyMutation.mutate({ eventId: selectedEvent.id, role: volunteerRole });
            }} className="space-y-3">
              <div>
                <label className="block text-sm mb-1">{t("Preferred role", "الدور المفضل")}</label>
                <Input value={volunteerRole || ""} onChange={(e) => setVolunteerRole(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowVolunteerDialog(false)}>
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={volunteerApplyMutation.isPending}>
                  {volunteerApplyMutation.isPending ? t("Submitting...", "جاري الإرسال...") : t("Submit", "إرسال")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Message Organizer Dialog */}
        <Dialog open={showMessageOrganizerDialog} onOpenChange={setShowMessageOrganizerDialog}>
          <DialogContent className="max-w-md dark:bg-gray-900">
            <DialogHeader>
              <DialogTitle>{t("Message Organizer", "مراسلة المنظم")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!selectedEvent) return;
              messageOrganizerMutation.mutate({ eventId: selectedEvent.id, message: messageToOrganizer });
            }} className="space-y-3">
              <div>
                <label className="block text-sm mb-1">{t("Your message", "رسالتك")}</label>
                <Textarea rows={4} value={messageToOrganizer} onChange={(e) => setMessageToOrganizer(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowMessageOrganizerDialog(false)}>
                  {t("Cancel", "إلغاء")}
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={messageOrganizerMutation.isPending}>
                  {messageOrganizerMutation.isPending ? t("Sending...", "جاري الإرسال...") : t("Send", "إرسال")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Feedback Dialog */}
        <Dialog open={showFeedbackDialog} onOpenChange={setShowFeedbackDialog}>
          <DialogContent className="max-w-xl dark:bg-gray-900">
            <DialogHeader>
              <DialogTitle>{t("Event Feedback", "ملاحظات الفعالية")}</DialogTitle>
            </DialogHeader>
            {selectedEventForFeedback && (
              <EventFeedbackForm
                event={selectedEventForFeedback}
                onClose={() => {
                  setShowFeedbackDialog(false);
                  setSelectedEventForFeedback(null);
                }}
                userType={userTypeForFeedback}
                onSubmitted={() => {
                  setShowFeedbackDialog(false);
                  setSelectedEventForFeedback(null);
                }}
                language={language}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Guest Dialog */}
        <Dialog open={showGuestDialog} onOpenChange={setShowGuestDialog}>
          <DialogContent className="max-w-md dark:bg-gray-900">
            <DialogHeader>
              <DialogTitle>{t("Sign in required", "يتطلب تسجيل الدخول")}</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {t("Please sign in to RSVP, volunteer, or message organizers.", "يرجى تسجيل الدخول للحجز أو التطوع أو مراسلة المنظمين.")}

            </p>
            <div className="flex justify-end gap-2 pt-3">
              <Button variant="outline" onClick={() => setShowGuestDialog(false)}>
                {t("Cancel", "إلغاء")}
              </Button>
              <Button onClick={handleLoginClick}>
                {t("Sign In / Sign Up", "تسجيل الدخول / إنشاء حساب")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
