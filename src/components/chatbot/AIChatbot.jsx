import React, { useState, useRef, useEffect } from "react";
import { fetchPublicAnnouncements } from "@/services/announcementsService"
import { fetchPublicEvents, updateEvent } from "@/services/eventsService";
import { fetchPublicLectures } from "@/services/lecturesService";
import { fetchPrayerTimesByDate } from "@/services/prayerTimesService";
import { fetchAllHalaqaSessions } from "@/services/halaqaService";
import { fetchVolunteerOpportunities } from "@/services/volunteeringService";
import { sendMessage } from "@/services/messagingService";
import { db } from "@/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Send, X, Bot, AlertCircle, Calendar, BookOpen, Clock, MapPin, Users } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function AIChatbot({ user, language, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  // Fetch comprehensive data
  const { data: events = [] } = useQuery({
    queryKey: ['chatbotEvents'],
    queryFn: () => fetchPublicEvents(50),
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ['chatbotAnnouncements'],
    queryFn: () => fetchPublicAnnouncements(20),
  });

  const { data: lectures = [] } = useQuery({
    queryKey: ['chatbotLectures'],
    queryFn: () => fetchPublicLectures(30),
  });

  const { data: prayerTimes = [] } = useQuery({
    queryKey: ['chatbotPrayerTimes'],
    queryFn: async () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const pt = await fetchPrayerTimesByDate(today);
      return pt ? [pt] : [];
    },
  });

  const { data: halaqaSessions = [] } = useQuery({
    queryKey: ['chatbotHalaqa'],
    queryFn: () => fetchAllHalaqaSessions({ status: 'scheduled' }),
  });

  const { data: volunteerOpportunities = [] } = useQuery({
    queryKey: ['chatbotVolunteer'],
    queryFn: () => fetchVolunteerOpportunities({ status: 'open' }, 20),
  });

  // Initialize with welcome message
  useEffect(() => {
    const welcomeMessage = {
      role: "assistant",
      content: t(
        "🌙 Assalamu Alaikum! I'm your MAGR Masjid AI Assistant.\n\nI can help you with:\n• 📅 View and RSVP to events\n• 📖 Find lectures and classes\n• 🕌 Check prayer times\n• 📚 Join Halaqa sessions\n• 🤝 Volunteer opportunities\n• 📢 Latest announcements\n• 🧭 Navigate the app\n• 📞 Contact information\n\n⚠️ For religious questions, I'll connect you with our imam.\n\nHow can I assist you today?",
        "🌙 السلام عليكم! أنا مساعد الذكاء الاصطناعي لمسجد ماجر.\n\nيمكنني مساعدتك في:\n• 📅 عرض الفعاليات وتأكيد الحضور\n• 📖 العثور على المحاضرات والدروس\n• 🕌 التحقق من أوقات الصلاة\n• 📚 الانضمام لحلقات التحفيظ\n• 🤝 فرص التطوع\n• 📢 آخر الإعلانات\n• 🧭 التنقل في التطبيق\n• 📞 معلومات الاتصال\n\n⚠️ للأسئلة الدينية، سأوصلك بإمامنا.\n\nكيف يمكنني مساعدتك اليوم؟"
      ),
      timestamp: new Date().toISOString()
    };
    setMessages([welcomeMessage]);
  }, [language]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const forwardToImamMutation = useMutation({
    mutationFn: async (question) => {
      const snap = await getDocs(query(collection(db, "users"), where("role", "==", "imam")));
      const imams = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const firstImam = imams[0];
      
      if (!firstImam) {
        throw new Error("No imam available");
      }

      return await sendMessage({
        sender_id: user.id,
        sender_name: user.full_name,
        recipient_id: firstImam.id,
        recipient_name: firstImam.full_name,
        subject: t("Religious Question from AI Assistant", "سؤال ديني من المساعد الذكي"),
        content: question,
        status: "sent"
      });
    },
    onSuccess: () => {
      const confirmMessage = {
        role: "assistant",
        content: t(
          "✅ Your question has been forwarded to the imam. They will respond via your inbox.",
          "✅ تم إرسال سؤالك إلى الإمام. سيقوم بالرد عليك عبر صندوق الرسائل."
        ),
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, confirmMessage]);
    },
  });

  const rsvpToEventMutation = useMutation({
    mutationFn: async (eventId) => {
      const event = events.find(e => e.id === eventId);
      if (!event) return { success: false, action: 'not_found' };
      const existingRSVPs = event.rsvp_list || [];
      const hasRSVPed = existingRSVPs.some(r => r.user_id === user.id);

      if (!hasRSVPed) {
        const newRSVP = {
          user_id: user.id,
          user_name: user.full_name,
          user_email: user.email,
          rsvp_date: new Date().toISOString(),
          plus_one: 0,
          dietary_restrictions: ""
        };
        await updateEvent(eventId, {
          rsvp_list: [...existingRSVPs, newRSVP],
          rsvp_count: existingRSVPs.length + 1
        });
        return { success: true, action: 'added' };
      }
      return { success: true, action: 'already_rsvped' };
    },
  });

  const buildContext = () => {
    const todaysPrayers = prayerTimes[0];
    
    let context = `You are an AI assistant for MAGR Masjid app. You help users with app features, events, lectures, prayer times, halaqa sessions, volunteering, and general mosque information.

IMPORTANT RULES:
- Answer in ${language === 'en' ? 'English' : 'Arabic'}
- Keep responses concise and friendly
- For religious questions, politely redirect to the imam
- Provide specific information when available
- Help users navigate the app and sign up for activities

CURRENT DATA:
`;

    // Prayer times
    if (todaysPrayers) {
      context += `\nToday's Prayer Times (${format(new Date(todaysPrayers.date), 'MMM d, yyyy')}):\n`;
      context += `- Fajr: Adhan ${todaysPrayers.fajr_adhan}, Iqama ${todaysPrayers.fajr_iqama}\n`;
      context += `- Dhuhr: Adhan ${todaysPrayers.dhuhr_adhan}, Iqama ${todaysPrayers.dhuhr_iqama}\n`;
      context += `- Asr: Adhan ${todaysPrayers.asr_adhan}, Iqama ${todaysPrayers.asr_iqama}\n`;
      context += `- Maghrib: Adhan ${todaysPrayers.maghrib_adhan}, Iqama ${todaysPrayers.maghrib_iqama}\n`;
      context += `- Isha: Adhan ${todaysPrayers.isha_adhan}, Iqama ${todaysPrayers.isha_iqama}\n`;
      context += `- Sunrise: ${todaysPrayers.sunrise}\n`;
      if (todaysPrayers.jummah1) {
        context += `- Jummah: ${todaysPrayers.jummah1}${todaysPrayers.jummah2 ? `, ${todaysPrayers.jummah2}` : ''}\n`;
      }
    }

    // Upcoming events
    const upcomingEvents = events.filter(e => new Date(e.start_date) > new Date()).slice(0, 10);
    if (upcomingEvents.length > 0) {
      context += `\nUpcoming Events (${upcomingEvents.length} total):\n`;
      upcomingEvents.forEach(event => {
        const title = language === 'en' ? event.title_en : (event.title_ar || event.title_en);
        context += `- "${title}" on ${format(new Date(event.start_date), 'MMM d, yyyy h:mm a')}`;
        if (event.location) context += ` at ${event.location}`;
        if (event.rsvp_enabled) context += ` [RSVP enabled, ${event.rsvp_count || 0} attending]`;
        context += ` (Event ID: ${event.id})\n`;
      });
    }

    // Lectures
    const upcomingLectures = lectures.filter(l => l.scheduled_date && new Date(l.scheduled_date) > new Date()).slice(0, 5);
    if (upcomingLectures.length > 0) {
      context += `\nUpcoming Lectures:\n`;
      upcomingLectures.forEach(lecture => {
        const title = language === 'en' ? lecture.title_en : (lecture.title_ar || lecture.title_en);
        context += `- "${title}" by ${lecture.speaker} on ${format(new Date(lecture.scheduled_date), 'MMM d, yyyy')}\n`;
      });
    }

    // Halaqa sessions
    const upcomingHalaqa = halaqaSessions.filter(h => new Date(h.scheduled_date) > new Date()).slice(0, 5);
    if (upcomingHalaqa.length > 0) {
      context += `\nUpcoming Halaqa Sessions:\n`;
      upcomingHalaqa.forEach(session => {
        context += `- ${session.session_type} session on ${format(new Date(session.scheduled_date), 'MMM d, yyyy h:mm a')}\n`;
      });
    }

    // Volunteer opportunities
    if (volunteerOpportunities.length > 0) {
      context += `\nVolunteer Opportunities (${volunteerOpportunities.length} open):\n`;
      volunteerOpportunities.slice(0, 5).forEach(opp => {
        const title = language === 'en' ? opp.title_en : (opp.title_ar || opp.title_en);
        context += `- "${title}" - ${opp.slots_available - opp.slots_filled} spots left\n`;
      });
    }

    // Recent announcements
    if (announcements.length > 0) {
      context += `\nRecent Announcements:\n`;
      announcements.slice(0, 5).forEach(ann => {
        const title = language === 'en' ? ann.title_en : (ann.title_ar || ann.title_en);
        context += `- ${title}${ann.priority === 'urgent' ? ' [URGENT]' : ''}\n`;
      });
    }

    context += `\nContact Information:
- Address: 5921 Darlene Drive, Rockford, IL 61109
- Phone: (815) 397-3311
- Email: info@magr.org
- Imam Email: imam@magr.org
- Imam Phone: (361) 232-1485
- IQRA School Phone: (815) 397-6899
- Office Hours: Mon-Fri 8AM-4PM

When users ask about events, provide details and mention they can RSVP through the app.
When users ask about prayer times, provide the full schedule.
When users want to volunteer or join halaqa, guide them to the relevant sections.`;

    return context;
  };

  const checkIfReligiousQuestion = async (question) => {
    const religiousKeywords = [
      'halal', 'haram', 'prayer', 'salah', 'quran', 'hadith', 'fatwa', 
      'islamic', 'fiqh', 'sunnah', 'shirk', 'zakah', 'zakat', 'ramadan', 'sawm', 'hajj',
      'wudu', 'ghusl', 'najis', 'tahir', 'scholar', 'sheikh', 'imam ruling',
      'حلال', 'حرام', 'صلاة', 'قرآن', 'حديث', 'فتوى', 'إسلامي', 'فقه', 'سنة', 'شرك', 'زكاة', 'رمضان', 'صوم', 'حج', 'وضوء'
    ];
    
    const lowerQuestion = question.toLowerCase();
    const hasReligiousKeyword = religiousKeywords.some(keyword => 
      lowerQuestion.includes(keyword.toLowerCase())
    );
    
    if (hasReligiousKeyword) {
      return true;
    }

    return false;
  };

  const getAIResponse = async (question, context) => {
    // TODO: Replace with Firebase Function call: functions.httpsCallable("ai_chatbot")
    const response = await InvokeLLM({
      prompt: `${context}\n\nUser question: ${question}\nRespond in ${language === 'en' ? 'English' : 'Arabic'}.`,
      add_context_from_internet: false,
    }).catch(() => null);

    return response?.text || (language === "en"
      ? "AI feature to be implemented."
      : "ميزة الذكاء الاصطناعي سيتم تنفيذها لاحقاً.");
  };

  const analyzeAndRespond = async (userQuestion) => {
    setIsLoading(true);
    
    try {
      const isReligious = await checkIfReligiousQuestion(userQuestion);
      
      if (isReligious) {
        const response = {
          role: "assistant",
          content: t(
            "🕌 I've detected that this is a religious question. I cannot provide religious guidance, but I can help you send this question to our imam.\n\nWould you like me to forward your question to the imam's inbox?",
            "🕌 لقد اكتشفت أن هذا سؤال ديني. لا يمكنني تقديم إرشادات دينية، لكن يمكنني مساعدتك في إرسال هذا السؤال إلى إمامنا.\n\nهل تريد مني إرسال سؤالك إلى صندوق رسائل الإمام؟"
          ),
          timestamp: new Date().toISOString(),
          was_religious_question: true,
          question_to_forward: userQuestion
        };
        setMessages(prev => [...prev, response]);
      } else {
        const context = buildContext();
        const aiResponse = await getAIResponse(userQuestion, context);
        
        const response = {
          role: "assistant",
          content: aiResponse,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, response]);
        
        // Check if user wants to RSVP to an event
        const lowerQuestion = userQuestion.toLowerCase();
        if ((lowerQuestion.includes('rsvp') || lowerQuestion.includes('sign up') || lowerQuestion.includes('register')) && 
            (lowerQuestion.includes('event') || lowerQuestion.includes('activity'))) {
          const upcomingEvents = events.filter(e => new Date(e.start_date) > new Date() && e.rsvp_enabled).slice(0, 5);
          if (upcomingEvents.length > 0) {
            const eventButtons = {
              role: "assistant",
              content: t("Here are some upcoming events you can RSVP to:", "إليك بعض الفعاليات القادمة التي يمكنك تأكيد الحضور لها:"),
              timestamp: new Date().toISOString(),
              show_event_actions: true,
              events: upcomingEvents
            };
            setMessages(prev => [...prev, eventButtons]);
          }
        }
      }
    } catch (error) {
      console.error("Error processing question:", error);
      const errorResponse = {
        role: "assistant",
        content: t(
          "I apologize, but I encountered an error. Please try again or contact support.",
          "أعتذر، لكنني واجهت خطأ. يرجى المحاولة مرة أخرى أو الاتصال بالدعم."
        ),
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = {
      role: "user",
      content: input.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");

    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.was_religious_question && 
        (input.toLowerCase().includes('yes') || input.toLowerCase().includes('نعم'))) {
      await forwardToImamMutation.mutateAsync(lastMessage.question_to_forward);
      return;
    }

    await analyzeAndRespond(userMessage.content);
  };

  const handleEventRSVP = async (eventId) => {
    setIsLoading(true);
    try {
      const result = await rsvpToEventMutation.mutateAsync(eventId);
      const event = events.find(e => e.id === eventId);
      const eventTitle = language === 'en' ? event.title_en : (event.title_ar || event.title_en);
      
      const response = {
        role: "assistant",
        content: result.action === 'already_rsvped' 
          ? t(`You've already RSVP'd to "${eventTitle}"! Looking forward to seeing you there! 🎉`, `لقد قمت بالفعل بتأكيد حضورك لـ "${eventTitle}"! نتطلع لرؤيتك هناك! 🎉`)
          : t(`✅ Great! You've successfully RSVP'd to "${eventTitle}"! Check your calendar and see you there! 🎉`, `✅ رائع! لقد قمت بتأكيد حضورك لـ "${eventTitle}" بنجاح! تحقق من التقويم ونراك هناك! 🎉`),
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, response]);
    } catch (error) {
      const errorResponse = {
        role: "assistant",
        content: t("Sorry, I couldn't complete the RSVP. Please try using the Events page.", "عذراً، لم أتمكن من إكمال التأكيد. يرجى المحاولة باستخدام صفحة الفعاليات."),
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`fixed ${isRTL ? 'left-0' : 'right-0'} top-0 h-full w-full sm:w-96 bg-white dark:bg-gray-900 shadow-2xl z-50 flex flex-col border-l border-gray-200 dark:border-gray-700`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 dark:from-purple-700 dark:to-indigo-700 p-3 md:p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 md:gap-3">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-white/20 rounded-full flex items-center justify-center">
            <Bot className="w-4 h-4 md:w-5 md:h-5 text-white" />
          </div>
          <div>
            <h3 className="text-white font-bold text-sm md:text-base">
              {t("AI Assistant", "المساعد الذكي")}
            </h3>
            <p className="text-xs text-purple-100">
              {t("Here to help", "هنا للمساعدة")}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-white hover:bg-white/20 h-8 w-8 md:h-10 md:w-10"
        >
          <X className="w-4 h-4 md:w-5 md:h-5" />
        </Button>
      </div>

      {/* Warning Banner */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800 p-2 md:p-3">
        <p className="text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
          <AlertCircle className="w-3 h-3 md:w-4 md:h-4 flex-shrink-0 mt-0.5" />
          <span>
            {t(
              "This assistant cannot answer religious questions. For Islamic guidance, please contact the imam directly.",
              "لا يمكن لهذا المساعد الإجابة على الأسئلة الدينية. للحصول على إرشادات إسلامية، يرجى الاتصال بالإمام مباشرة."
            )}
          </span>
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 md:space-y-4 bg-gray-50 dark:bg-gray-800">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[85%] ${msg.role === 'user' ? 'order-2' : 'order-1'}`}>
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-2 mb-1">
                  <Bot className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {t("AI Assistant", "المساعد الذكي")}
                  </span>
                </div>
              )}
              <div
                className={`rounded-2xl px-4 py-2 ${
                  msg.role === 'user'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
                }`}
              >
                <p className="text-sm break-words whitespace-pre-line">{msg.content}</p>
                
                {msg.was_religious_question && (
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs bg-white dark:bg-gray-600"
                      onClick={() => {
                        setInput(t("Yes, please forward", "نعم، أرسل من فضلك"));
                      }}
                    >
                      {t("Yes, forward", "نعم، أرسل")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs bg-white dark:bg-gray-600"
                      onClick={() => {
                        setInput(t("No, thank you", "لا، شكراً"));
                      }}
                    >
                      {t("No", "لا")}
                    </Button>
                  </div>
                )}

                {msg.show_event_actions && msg.events && (
                  <div className="mt-3 space-y-2">
                    {msg.events.map(event => (
                      <div key={event.id} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-gray-900 dark:text-white line-clamp-1">
                              {language === 'en' ? event.title_en : (event.title_ar || event.title_en)}
                            </p>
                            <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400 mt-1">
                              <Calendar className="w-3 h-3" />
                              <span>{format(new Date(event.start_date), 'MMM d')}</span>
                            </div>
                          </div>
                          {event.rsvp_count > 0 && (
                            <Badge variant="outline" className="text-xs">
                              <Users className="w-3 h-3 mr-1" />
                              {event.rsvp_count}
                            </Badge>
                          )}
                        </div>
                        <Button
                          size="sm"
                          className="w-full text-xs bg-purple-600 hover:bg-purple-700"
                          onClick={() => handleEventRSVP(event.id)}
                          disabled={isLoading}
                        >
                          {t("RSVP Now", "تأكيد الحضور الآن")}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <p className={`text-xs text-gray-500 dark:text-gray-400 mt-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                {format(new Date(msg.timestamp), "h:mm a")}
              </p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-gray-700 rounded-2xl px-4 py-2 shadow-sm">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-3 md:p-4 bg-white dark:bg-gray-900">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("Type your message...", "اكتب رسالتك...")}
            className="flex-1 px-3 md:px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm md:text-base"
            disabled={isLoading}
            dir={isRTL ? "rtl" : "ltr"}
          />
          <Button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="bg-purple-600 hover:bg-purple-700 px-3 md:px-4"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
