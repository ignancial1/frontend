"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

interface Message {
  id: string;
  sender_id: string;
  room_id?: string;
  type: "text" | "image" | "video" | "file";
  content?: string | null;
  file_url?: string | null;
  created_at?: string;
}

interface ChatWindowProps {
  roomId?: string; // optional if you want rooms
}

export default function ChatWindow({ roomId }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);

  // Fetch existing messages
  const fetchMessages = async () => {
    let query = supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true });

    if (roomId) {
      query = query.eq("room_id", roomId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching messages:", error.message);
    } else {
      setMessages(data as Message[]);
    }
  };

  useEffect(() => {
    fetchMessages();

    // Subscribe to new messages in real-time
    const channel = supabase
      .channel("messages-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          ...(roomId ? { filter: `room_id=eq.${roomId}` } : {}),
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  return (
    <div className="flex flex-col gap-2 p-4 h-[500px] overflow-y-auto border rounded">
      {messages.map((msg) => (
        <div key={msg.id} className="p-2 bg-gray-100 rounded">
          {/* TEXT */}
          {msg.type === "text" && <p>{msg.content}</p>}

          {/* IMAGE */}
          {msg.type === "image" && (
            <img
              src={msg.file_url || ""}
              alt="uploaded"
              className="max-w-xs rounded"
            />
          )}

          {/* VIDEO */}
          {msg.type === "video" && (
            <video
              src={msg.file_url || ""}
              controls
              className="max-w-xs rounded"
            />
          )}

          {/* FILE */}
          {msg.type === "file" && (
            <a
              href={msg.file_url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline"
            >
              📎 Download File
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
