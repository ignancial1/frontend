"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";

interface ChatInputProps {
  userId: string;
  roomId?: string; // optional if you support multiple rooms
}

export default function ChatInput({ userId, roomId }: ChatInputProps) {
  const [message, setMessage] = useState("");

  // send text message
  const handleSendText = async () => {
    if (!message.trim()) return;

    const { error } = await supabase.from("messages").insert({
      sender_id: userId,
      room_id: roomId ?? null,
      type: "text",
      content: message,
    });

    if (error) {
      console.error("Error sending message:", error.message);
      return;
    }

    setMessage(""); // clear input
  };

  // send file (image, video, pdf, etc.)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Upload to Supabase Storage (bucket: chat-uploads)
    const { data, error } = await supabase.storage
      .from("chat-uploads")
      .upload(`${Date.now()}-${file.name}`, file);

    if (error) {
      console.error("Upload failed:", error.message);
      return;
    }

    // 2. Get public URL
    const { data: publicData } = supabase.storage
      .from("chat-uploads")
      .getPublicUrl(data.path);

    const publicUrl = publicData.publicUrl;

    // 3. Save message with file reference
    const { error: insertError } = await supabase.from("messages").insert({
      sender_id: userId,
      room_id: roomId ?? null,
      type: file.type.startsWith("image")
        ? "image"
        : file.type.startsWith("video")
        ? "video"
        : "file",
      file_url: publicUrl,
      content: null,
    });

    if (insertError) {
      console.error("Error saving file message:", insertError.message);
    }
  };

  return (
    <div className="flex items-center gap-2 p-2 border-t">
      {/* Text input */}
      <input
        type="text"
        className="flex-1 border rounded px-3 py-2"
        placeholder="Type a message..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />

      {/* Send button */}
      <button
        onClick={handleSendText}
        className="px-4 py-2 bg-blue-500 text-white rounded"
      >
        Send
      </button>

      {/* File picker */}
      <input
        type="file"
        accept="image/*,video/*,.pdf,.docx,.zip"
        onChange={handleFileUpload}
        className="hidden"
        id="fileInput"
      />
      <label
        htmlFor="fileInput"
        className="cursor-pointer px-3 py-2 bg-gray-200 rounded"
      >
        📎
      </label>
    </div>
  );
}
