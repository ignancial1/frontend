"use client"

import { useEffect, useState, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"

interface Message {
  id: string
  content: string | null
  created_at: string
  user_id: string
  type: "text" | "image" | "video" | "file"
  file_url?: string | null
}

export default function ChatPage() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const roomId = searchParams.get("room_id")
  const userId = searchParams.get("user_id")

  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")

  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const chatBoxRef = useRef<HTMLDivElement | null>(null)

  // ✅ Load messages
  useEffect(() => {
    if (!roomId || !userId) {
      router.push("/dashboard")
      return
    }

    const loadMessages = async () => {
      const { data: msgs } = await supabase
        .from("private_messages")
        .select("*")
        .eq("room_id", roomId)
        .order("created_at")

      if (msgs) setMessages(msgs as Message[])
    }

    loadMessages()
  }, [roomId, userId, router])

  // --- Send TEXT message ---
  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || !roomId || !userId) return

    await supabase.from("private_messages").insert({
      content: newMessage,
      room_id: roomId,
      user_id: userId,
      type: "text",
    })

    setNewMessage("")
    // Re-fetch
    const { data: msgs } = await supabase
      .from("private_messages")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at")

    if (msgs) setMessages(msgs as Message[])
  }

  // --- Send FILE message ---
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !roomId || !userId) return

    const { data, error } = await supabase.storage
      .from("chat-uploads")
      .upload(`${Date.now()}-${file.name}`, file)

    if (error) {
      console.error("❌ Upload failed:", error.message)
      return
    }

    const { data: publicData } = supabase.storage
      .from("chat-uploads")
      .getPublicUrl(data.path)

    const publicUrl = publicData.publicUrl

    await supabase.from("private_messages").insert({
      room_id: roomId,
      user_id: userId,
      type: file.type.startsWith("image")
        ? "image"
        : file.type.startsWith("video")
        ? "video"
        : "file",
      file_url: publicUrl,
      content: null,
    })

    // Re-fetch
    const { data: msgs } = await supabase
      .from("private_messages")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at")

    if (msgs) setMessages(msgs as Message[])
  }

  return (
    <div className="flex flex-col h-screen bg-zinc-900 text-white">
      {/* Chat Header */}
      <div className="p-4 border-b border-zinc-700">
        <h2 className="text-xl font-bold">🔐 Private Chat</h2>
      </div>

      {/* Messages */}
      <div
        ref={chatBoxRef}
        className="flex-1 overflow-y-auto p-6 relative"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`mb-4 flex ${
              msg.user_id === userId ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`px-4 py-2 rounded-lg max-w-xs ${
                msg.user_id === userId ? "bg-blue-600" : "bg-zinc-700"
              }`}
            >
              {msg.type === "text" && msg.content}
              {msg.type === "image" && (
                <img
                  src={msg.file_url || ""}
                  alt="uploaded"
                  className="rounded max-w-full"
                />
              )}
              {msg.type === "video" && (
                <video
                  src={msg.file_url || ""}
                  controls
                  className="rounded max-w-full"
                />
              )}
              {msg.type === "file" && (
                <a
                  href={msg.file_url || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  📎 Download File
                </a>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input + 📎 Attach */}
      <form
        onSubmit={sendMessage}
        className="p-4 border-t border-zinc-700 flex gap-2 items-center"
      >
        <input
          type="text"
          className="flex-1 px-3 py-2 rounded bg-zinc-800 border border-zinc-600"
          placeholder="Type a message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
        />

        {/* 📎 Attach button */}
        <input
          type="file"
          accept="image/*,video/*,.pdf,.docx,.zip"
          onChange={handleFileUpload}
          className="hidden"
          id="fileInput"
        />
        <label
          htmlFor="fileInput"
          className="cursor-pointer px-3 py-2 bg-gray-700 rounded"
        >
          📎
        </label>

        <button
          type="submit"
          className="bg-blue-600 px-4 py-2 rounded text-white"
        >
          Send
        </button>
      </form>
    </div>
  )
}




