"use client"

import { useEffect, useRef, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useRouter } from "next/navigation"
import EmojiPicker, { EmojiClickData } from "emoji-picker-react"

// ⭐ milestone helper
import { incrementMilestone } from "@/lib/friendshipMilestones"

// 🎨 Gradient themes
const gradientThemes: Record<string, string> = {
  "blue-purple": "linear-gradient(to right, #3b82f6, #9333ea)",
  "teal-indigo": "linear-gradient(to right, #14b8a6, #6366f1)",
  "orange-red": "linear-gradient(to right, #f97316, #ef4444)",
  "green-cyan": "linear-gradient(to right, #22c55e, #06b6d4)",
  "pink-rose": "linear-gradient(to right, #ec4899, #f43f5e)",
  "yellow-orange": "linear-gradient(to right, #facc15, #f97316)",
  "indigo-pink": "linear-gradient(to right, #6366f1, #db2777)",
  "emerald-lime": "linear-gradient(to right, #10b981, #84cc16)",
}

function Avatar({ label, online }: { label: string; online?: boolean }) {
  const initials = label ? label.charAt(0).toUpperCase() : "?"
  return (
    <div className="relative">
      <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
        {initials}
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-black rounded-full" />
      )}
    </div>
  )
}

interface Message {
  id: string
  content: string | null
  created_at: string
  user_id: string
  type?: "text" | "generatedMeme" | "image" | "video" | "file"
  file_url?: string | null
}

interface Reaction {
  id: string
  message_id: string
  user_id: string
  emoji: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [userEmail, setUserEmail] = useState("")
  const [userId, setUserId] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [reactions, setReactions] = useState<Reaction[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [showPickerFor, setShowPickerFor] = useState<string | null>(null)

  // 🔹 private chat states
  const [friendId, setFriendId] = useState("")
  const [chatKey, setChatKey] = useState("")
  const [createdKey, setCreatedKey] = useState("")
  const [createdRoomId, setCreatedRoomId] = useState("")

  // 🔹 reset chat states
  const [resetKey, setResetKey] = useState("")
  const [generatedResetKey, setGeneratedResetKey] = useState("")

  // streak states
  const [streakCount, setStreakCount] = useState(1200)
  const [level, setLevel] = useState("Novice")
  const [progress, setProgress] = useState(0)

  // theme + wallpaper
  const [chatColor, setChatColor] = useState("from-blue-500 to-indigo-600")
  const [wallpaper, setWallpaper] = useState("")
  const [theme, setTheme] = useState("blue-purple")

  // typing + presence
  const [typingUser, setTypingUser] = useState<string | null>(null)
  const [onlineUsers, setOnlineUsers] = useState<string[]>([])

  // meme generator
  const [showMemeGen, setShowMemeGen] = useState(false)
  const [memeText, setMemeText] = useState("")
  const [memeUrl, setMemeUrl] = useState("")

  // ✅ Scroll handling
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const chatBoxRef = useRef<HTMLDivElement | null>(null)
  const [isAtBottom, setIsAtBottom] = useState(true)
  const [showNewMessageIndicator, setShowNewMessageIndicator] = useState(false)

  const handleScroll = () => {
    const chatBox = chatBoxRef.current
    if (!chatBox) return
    const atBottom =
      chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 5
    setIsAtBottom(atBottom)
    if (atBottom) setShowNewMessageIndicator(false)
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    setIsAtBottom(true)
    setShowNewMessageIndicator(false)
  }

  useEffect(() => {
    if (isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    } else {
      setShowNewMessageIndicator(true)
    }
  }, [messages, reactions, isAtBottom])

  // Level system
  const getLevel = (count: number) => {
    if (count <= 700) return "Novice"
    if (count <= 1500) return "Rookie"
    if (count <= 3000) return "Explorer"
    if (count <= 8000) return "Pro"
    if (count <= 12000) return "Master"
    if (count <= 24000) return "Champion"
    if (count <= 48000) return "Hero"
    return "Legend"
  }
  const getLevelMax = (count: number) => {
    if (count <= 700) return 700
    if (count <= 1500) return 1500
    if (count <= 3000) return 3000
    if (count <= 8000) return 8000
    if (count <= 12000) return 12000
    if (count <= 24000) return 24000
    if (count <= 48000) return 48000
    return 200000
  }

  // Polling
  useEffect(() => {
    const init = async () => {
      const { data: sessionData } = await supabase.auth.getSession()
      if (!sessionData?.session) {
        router.push("/login")
        return
      }
      const { data: userData } = await supabase.auth.getUser()
      if (!userData?.user) return
      setUserEmail(userData.user.email ?? "")
      setUserId(userData.user.id)

      const newLevel = getLevel(streakCount)
      setLevel(newLevel)
      setProgress(Math.min((streakCount / getLevelMax(streakCount)) * 100, 100))

      const fetchData = async () => {
        const { data: msgs } = await supabase.from("messages").select("*").order("created_at")
        if (msgs) setMessages(msgs as Message[])

        const { data: reacts } = await supabase.from("reactions").select("*")
        if (reacts) setReactions(reacts as Reaction[])

        const uniqueUsers = Array.from(new Set((msgs || []).map((m) => m.user_id)))
        setOnlineUsers(uniqueUsers)

        if (Math.random() > 0.9 && msgs?.length) {
          setTypingUser("Someone")
          setTimeout(() => setTypingUser(null), 2000)
        }
      }

      fetchData()
      const interval = setInterval(fetchData, 2000)
      return () => clearInterval(interval)
    }
    init()
  }, [router, streakCount])

  // 🔹 Create private chat
  const createChat = async () => {
    if (!friendId) {
      alert("Enter your friend's user ID")
      return
    }
    const res = await fetch("/api/private-chat/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user1_id: userId, user2_id: friendId }),
    })
    const data = await res.json()
    if (data.error) {
      alert("Error: " + data.error)
      return
    }
    setCreatedKey(data.key)
    setCreatedRoomId(data.room.room_id)
  }

  // 🔹 Join private chat
  const joinChat = async () => {
    if (!chatKey) {
      alert("Enter a chat key")
      return
    }
    const res = await fetch("/api/private-chat/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, access_code: chatKey }),
    })
    const data = await res.json()
    if (data.error) {
      alert("Error: " + data.error)
      return
    }
    router.push(`/chat?room_id=${data.room.room_id}&user_id=${userId}&key=${data.key}`)
  }

  // 🔹 Generate Reset Key
  const generateResetKey = async () => {
    if (!createdRoomId) {
      alert("You must be inside a chat to generate a reset key")
      return
    }
    const res = await fetch("/api/private-chat/generate-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room_id: createdRoomId, user_id: userId }),
    })
    const data = await res.json()
    if (data.error) {
      alert("Error: " + data.error)
      return
    }
    setGeneratedResetKey(data.key)
  }

  // 🔹 Use Reset Key
  const useResetKey = async () => {
    if (!resetKey) {
      alert("Enter a reset key")
      return
    }
    const res = await fetch("/api/private-chat/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, access_code: resetKey }),
    })
    const data = await res.json()
    if (data.error) {
      alert("Error: " + data.error)
      return
    }
    router.push(`/chat?room_id=${data.room.room_id}&user_id=${userId}&key=${data.key}`)
  }

  const sendMessage = async (e: React.FormEvent, type: "text" | "generatedMeme" = "text", content?: string) => {
    e.preventDefault()
    const finalContent = content ?? newMessage
    if (!finalContent.trim()) return
    const { error } = await supabase.from("messages").insert({ content: finalContent, user_id: userId, type })
    if (error) {
      console.error("❌ Error sending message:", error.message)
      return
    }
    await incrementMilestone(userId, "demo-friend-id")
    setNewMessage("")
    setMemeText("")
    setMemeUrl("")
    setShowMemeGen(false)
  }

  // ✅ File upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !userId) return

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

    await supabase.from("messages").insert({
      user_id: userId,
      type: file.type.startsWith("image")
        ? "image"
        : file.type.startsWith("video")
        ? "video"
        : "file",
      file_url: publicUrl,
      content: null,
    })
  }

  const addReaction = async (messageId: string, emoji: string) => {
    await supabase.from("reactions").insert({ message_id: messageId, user_id: userId, emoji })
  }

  const generateMeme = () => {
    if (!memeText.trim()) return
    const fakeUrl = `https://api.memegen.link/images/buzz/${encodeURIComponent(memeText)}.png`
    setMemeUrl(fakeUrl)
  }

  const logout = async () => {
    await supabase.auth.signOut()
    router.push("/login")
  }

  return (
    <div
      className="flex h-screen text-white"
      style={{
        background: wallpaper
          ? `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)), url(${wallpaper}) center/cover`
          : gradientThemes[theme],
      }}
    >
      {/* Sidebar */}
      <aside className="w-72 bg-zinc-900/80 border-r border-zinc-700 flex flex-col p-6 items-center backdrop-blur">
        <Avatar label={userEmail} online />
        <p className="mt-3 text-sm">{userEmail}</p>
        {/* Radar streak */}
        <div className="relative flex items-center justify-center my-8">
          <svg className="w-44 h-44 -rotate-90">
            <circle strokeWidth="12" className="text-zinc-700" stroke="currentColor" fill="transparent" r="80" cx="88" cy="88" />
            <circle
              strokeWidth="12"
              strokeLinecap="round"
              className="transition-all duration-700"
              stroke="url(#gradient)"
              fill="transparent"
              r="80"
              cx="88"
              cy="88"
              strokeDasharray={2 * Math.PI * 80}
              strokeDashoffset={2 * Math.PI * 80 * (1 - progress / 100)}
            />
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#a855f7" />
              </linearGradient>
            </defs>
          </svg>
          <span className="absolute text-lg font-bold">{level}</span>
        </div>
        <p className="text-md font-semibold text-green-400">🔥 {streakCount} interactions</p>
        {/* Online users */}
        <div className="mt-6 w-full">
          <h3 className="text-sm font-semibold text-gray-400 mb-2">Online</h3>
          <ul>
            {onlineUsers.map((u) => (
              <li key={u} className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span className="text-sm text-white">{u}</span>
              </li>
            ))}
          </ul>
        </div>
        {/* Buttons */}
        <button onClick={() => router.push("/settings")} className="mt-4 bg-zinc-700 px-4 py-2 rounded hover:bg-zinc-600 transition w-full">
          ⚙️ Settings
        </button>
        <button onClick={logout} className="mt-3 bg-red-600 px-4 py-2 rounded-lg shadow hover:bg-red-500 transition w-full">
          🚪 Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex flex-col flex-1">
        {/* 🔹 Private Chat section */}
        <div className="p-6 border-b border-zinc-700">
          <h2 className="text-xl font-bold mb-4">🔐 Private Chat</h2>
          {/* Create, Join, Reset UI (unchanged) */}
          {/* ... keep your existing private chat section exactly as before ... */}
        </div>

        {/* 🔹 Existing chat (public messages) */}
        <div
          ref={chatBoxRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-6 relative"
        >
          {messages.map((msg) => {
            const mine = msg.user_id === userId
            const msgReactions = reactions.filter((r) => r.message_id === msg.id)
            const grouped = msgReactions.reduce(
              (acc: Record<string, number>, r) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1
                return acc
              },
              {}
            )
            return (
              <div key={msg.id} className={`mb-6 flex ${mine ? "justify-end" : "justify-start"}`}>
                {!mine && <Avatar label={msg.user_id} />}
                <div className="ml-2 max-w-[70%]">
                  <div
                    className={`p-3 rounded-2xl shadow-md ${
                      mine ? `bg-gradient-to-r ${chatColor} text-white` : "bg-zinc-800 text-gray-100"
                    }`}
                  >
                    {msg.type === "text" && msg.content}
                    {msg.type === "generatedMeme" && (
                      <img src={msg.content ?? ""} alt="meme" className="rounded-lg max-w-full" />
                    )}
                    {msg.type === "image" && (
                      <img src={msg.file_url ?? ""} alt="uploaded" className="rounded-lg max-w-full" />
                    )}
                    {msg.type === "video" && (
                      <video src={msg.file_url ?? ""} controls className="rounded-lg max-w-full" />
                    )}
                    {msg.type === "file" && (
                      <a
                        href={msg.file_url ?? "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        📎 Download File
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2 mt-1">
                    {Object.entries(grouped).map(([emoji, count]) => (
                      <span key={emoji} className="bg-zinc-700 px-2 py-1 rounded-full text-sm">
                        {emoji} {count}
                      </span>
                    ))}
                  </div>
                  <div className="mt-1">
                    <button
                      onClick={() => setShowPickerFor(showPickerFor === msg.id ? null : msg.id)}
                      className="text-xs bg-zinc-700 px-2 py-1 rounded-full hover:bg-zinc-600"
                    >
                      😊 React
                    </button>
                    {showPickerFor === msg.id && (
                      <div className="mt-2">
                        <EmojiPicker
                          onEmojiClick={(emojiObject: EmojiClickData) => {
                            addReaction(msg.id, emojiObject.emoji)
                            setShowPickerFor(null)
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
                {mine && <Avatar label="You" online />}
              </div>
            )
          })}
          {typingUser && typingUser !== userEmail && (
            <p className="text-sm text-gray-400 italic">{typingUser} is typing...</p>
          )}
          <div ref={messagesEndRef} />

          {/* ↓ New Messages Indicator */}
          {showNewMessageIndicator && (
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2">
              <button
                onClick={scrollToBottom}
                className="bg-blue-600 px-4 py-2 rounded-full text-white shadow-lg animate-bounce"
              >
                ↓ New Messages
              </button>
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => sendMessage(e, "text")}
          className="flex items-center p-4 bg-zinc-900 border-t border-zinc-700 gap-2"
        >
          <input
            type="text"
            placeholder="Type a message..."
            className="flex-1 border rounded-l px-3 py-2 bg-black text-white border-zinc-600"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
          />

          {/* 📎 Attach button */}
          <input
            type="file"
            accept="image/*,video/*,.pdf,.docx,.zip"
            onChange={handleFileUpload}
            className="hidden"
            id="fileInputDashboard"
          />
          <label
            htmlFor="fileInputDashboard"
            className="cursor-pointer px-3 py-2 bg-gray-700 rounded"
          >
            📎
          </label>

          <button className="bg-blue-600 text-white px-4 py-2 rounded-r">Send</button>
          <button
            type="button"
            onClick={() => setShowMemeGen(true)}
            className="bg-purple-600 text-white px-3 py-2 rounded"
          >
            🎨 Meme
          </button>
        </form>

        {/* Meme Generator */}
        {showMemeGen && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-zinc-900 p-6 rounded-lg w-96">
              <h2 className="text-lg font-bold mb-3">Create a Meme</h2>
              <input
                type="text"
                value={memeText}
                onChange={(e) => setMemeText(e.target.value)}
                placeholder="Enter meme text..."
                className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-600 text-white mb-3"
              />
              <button onClick={generateMeme} className="bg-purple-600 px-4 py-2 rounded w-full">
                Generate Meme
              </button>
              {memeUrl && (
                <div className="mt-3">
                  <img src={memeUrl} alt="Meme preview" className="rounded-lg" />
                  <button
                    onClick={(e) => sendMessage(e, "generatedMeme", memeUrl)}
                    className="mt-2 bg-green-600 px-4 py-2 rounded w-full"
                  >
                    ✅ Send Meme
                  </button>
                </div>
              )}
              <button onClick={() => setShowMemeGen(false)} className="mt-3 w-full bg-red-600 px-4 py-2 rounded">
                ❌ Cancel
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}





































