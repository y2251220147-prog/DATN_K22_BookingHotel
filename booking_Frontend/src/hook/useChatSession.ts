"use client";
import { useState, useEffect } from "react";
import { useUserStore } from "@/hook/useUserStore";

export const useChatSession = () => {
  const [sessionId, setSessionId] = useState<string>("");
  const { user } = useUserStore();
  const owner = user?.id ?? "guest";

  useEffect(() => {
    const key = `dauhotel:chat-session:v2:${owner}`;
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    let id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    try {
      const saved = sessionStorage.getItem(key);
      if (saved && /^[a-f0-9]{32}$/.test(saved)) id = saved;
      else sessionStorage.setItem(key, id);
    } catch {
      // Vẫn chat được khi trình duyệt chặn bộ nhớ phiên.
    }
    setSessionId(id);
  }, [owner]);

  return sessionId;
};
