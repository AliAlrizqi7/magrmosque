import React, { useState, useEffect } from "react";
import { getCurrentUser } from "@/services/authService";
import { useQuery } from "@tanstack/react-query";
import { getOrCreateCommunityRoom } from "@/services/messagingService";
import ChatBox from "../components/chat/ChatBox";

export default function CommunityChat() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [communityRoomId, setCommunityRoomId] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setLanguage(currentUser?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const { data: communityRoom } = useQuery({
    queryKey: ['communityRoom'],
    queryFn: async () => {
      return await getOrCreateCommunityRoom();
    },
  });

  useEffect(() => {
    if (communityRoom) {
      setCommunityRoomId(communityRoom.id);
    }
  }, [communityRoom]);

  const isRTL = language === "ar";
  const t = (en, ar) => language === "en" ? en : ar;

  if (!user || !communityRoomId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isRTL ? 'rtl' : ''}`} dir={isRTL ? "rtl" : "ltr"}>
      <div className="max-w-5xl mx-auto h-[calc(100vh-8rem)]">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t("محادثة المجتمع", "Community Chat")}
          </h1>
          <p className="text-gray-600">
            {t("تواصل مع أعضاء المجتمع", "Connect with community members")}
          </p>
        </div>

        <div className="h-[calc(100%-5rem)]">
          <ChatBox
            roomId={communityRoomId}
            user={user}
            language={language}
            title={t("محادثة المجتمع", "Community Chat")}
          />
        </div>
      </div>
    </div>
  );
}
