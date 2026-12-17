import { useState, useCallback } from "react";
import axiosInstance from "../../../api/axiosInstance.js";
import { getSocketIdentity } from "../../../socket/socketIdentity.js";

export const useChat = (user) => {
  const [messages, setMessages] = useState([
    {
      author: "AI_Agent",
      message:
        "Welcome to 11Jersey.com! How can I help you today? Browse products, track an order, or ask for support.",
      type: "text",
      time: Date.now(),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);

  const sendMessage = useCallback(
    async (text) => {
      if (!text.trim()) return;

      const { userId } = getSocketIdentity(user);
      setIsTyping(true);

      const messageData = {
        userId: user?._id,
        author: user?.username,
        message: text,
        time: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, messageData]);

      try {
        const { data } = await axiosInstance.post(
          "/chat",
          { message: text, sessionId: userId },
          { timeout: 45000 }
        );

        setMessages((prev) => [
          ...prev,
          {
            author: "AI_Agent",
            message:
              data?.response ||
              "I'm having a little trouble connecting right now. Please try again.",
            type: data?.type || "text",
            data: data?.data || null,
            time: new Date().toISOString(),
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            author: "AI_Agent",
            message:
              "I'm having a little trouble connecting right now. Please try again.",
            type: "text",
            time: new Date().toISOString(),
          },
        ]);
      } finally {
        setIsTyping(false);
      }
    },
    [user]
  );

  const sendTyping = useCallback(() => {}, []);

  return { messages, sendMessage, isConnected: true, isTyping, sendTyping };
};
