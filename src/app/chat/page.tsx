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
  const rawKey = searchParams.get("key")

  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [chatKey, setChatKey] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [resetCode, setResetCode] = useState<string | null>(null)

  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!roomId || !userId) {
      router.push("/dashboard")
      return
    }

    const fetchRoom = async () => {
      const { data: roomData, error } = await supabase
        .from("chat_rooms")
        .select("room_id, user1_id, user2_id")
        .eq("room_id", roomId)
        .single()

      if (error || !roomData) {
        console.error("❌ Error fetching room:", error?.message)
        router.push("/dashboard")
        return
      }

      const { data: msgs } = await supabase
        .from("private_messages")
        .select("*")
        .eq("room_id", roomId)
        .order("created_at")

      if (msgs) setMessages(msgs as Message[])

      setChatKey(rawKey || "This chat was unlocked with your secret key 🔑")
    }

    fetchRoom()
  }, [roomId, userId, router, rawKey])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // send TEXT message
  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || !roomId || !userId) return

    const { error } = await supabase
      .from("private_messages")
      .insert({ content: newMessage, room_id: roomId, user_id: userId, type: "text" })

    if (error) {
      console.error("❌ Error sending message:", error.message)
      return
    }

    setNewMessage("")

    const { data: msgs } = await supabase
      .from("private_messages")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at")

    if (msgs) setMessages(msgs as Message[])
  }

  // send FILE (image, video, doc)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !roomId || !userId) return

    // 1. Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from("chat-uploads")
      .upload(`${Date.now()}-${file.name}`, file)

    if (error) {
      console.error("❌ Upload failed:", error.message)
      return
    }

    // 2. Get public URL
    const { data: publicData } = supabase.storage
      .from("chat-uploads")
      .getPublicUrl(data.path)

    const publicUrl = publicData.publicUrl

    // 3. Insert into private_messages
    const { error: insertError } = await supabase.from("private_messages").insert({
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

    if (insertError) {
      console.error("❌ Error saving file message:", insertError.message)
      return
    }

    // 4. Refresh messages
    const { data: msgs } = await supabase
      .from("private_messages")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at")

    if (msgs) setMessages(msgs as Message[])
  }

  const copyKey = () => {
    if (!chatKey) return
    navigator.clipboard.writeText(chatKey)
    setCopiedKey(true)
    setTimeout(() => setCopiedKey(false), 2000)
  }

  const copyLink = () => {
    if (!roomId || !userId || !rawKey) return
    const url = `${window.location.origin}/chat?room_id=${roomId}&user_id=${userId}&key=${rawKey}`
    navigator.clipboard.writeText(url)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const generateReset = async () => {
    if (!roomId || !userId) return
    const res = await fetch("/api/private-chat/generate-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room_id: roomId, user_id: userId }),
    })
    const data = await res.json()
    if (data.error) {
      alert("Error: " + data.error)
      return
    }
    setResetCode(data.reset_code)
  }

  return (
    <div className="flex flex-col h-screen bg-zinc-900 text-white">
      {/* Chat Header */}
      <div className="p-4 border-b border-zinc-700 flex justify-between items-center">
        <h2 className="text-xl font-bold">🔐 Private Chat</h2>
        {chatKey && (
          <div className="flex items-center gap-2">
            <span className="bg-zinc-800 px-3 py-1 rounded text-sm">
              {chatKey}
            </span>
            <button onClick={copyKey} className="bg-blue-600 px-3 py-1 rounded text-sm hover:bg-blue-500">
              {copiedKey ? "✅ Key Copied" : "📋 Copy Key"}
            </button>
            <button onClick={copyLink} className="bg-purple-600 px-3 py-1 rounded text-sm hover:bg-purple-500">
              {copiedLink ? "✅ Link Copied" : "🔗 Copy Link"}
            </button>
            <button onClick={generateReset} className="bg-red-600 px-3 py-1 rounded text-sm hover:bg-red-500">
              🔑 Generate Reset Code
            </button>
          </div>
        )}
      </div>

      {/* Show reset code */}
      {resetCode && (
        <div className="p-4 bg-zinc-800 text-green-400 text-sm">
          ✅ Temporary Reset Code (share with your friend):{" "}
          <span className="font-mono bg-zinc-900 px-2 py-1 rounded">{resetCode}</span>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`mb-4 flex ${msg.user_id === userId ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`px-4 py-2 rounded-lg max-w-xs ${
                msg.user_id === userId ? "bg-blue-600" : "bg-zinc-700"
              }`}
            >
              {/* TEXT */}
              {msg.type === "text" && msg.content}

              {/* IMAGE */}
              {msg.type === "image" && (
                <img src={msg.file_url || ""} alt="uploaded" className="rounded max-w-full" />
              )}

              {/* VIDEO */}
              {msg.type === "video" && (
                <video src={msg.file_url || ""} controls className="rounded max-w-full" />
              )}

              {/* FILE */}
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

      {/* Input */}
      <form onSubmit={sendMessage} className="p-4 border-t border-zinc-700 flex gap-2">
        <input
          type="text"
          className="flex-1 px-3 py-2 rounded bg-zinc-800 border border-zinc-600"
          placeholder="Type a message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
        />
        <button type="submit" className="bg-blue-600 px-4 py-2 rounded text-white">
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
          className="cursor-pointer px-3 py-2 bg-gray-700 rounded"
        >
          📎
        </label>
      </form>
    </div>
  )
}








