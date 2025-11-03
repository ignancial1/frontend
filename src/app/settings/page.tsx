"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

// 🎨 Background gradient themes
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

// 🎨 Chat bubble colors
const bubbleColors: Record<string, string> = {
  "blue-indigo": "from-blue-500 to-indigo-600",
  "purple-pink": "from-purple-500 to-pink-500",
  "green-lime": "from-green-500 to-lime-500",
  "cyan-sky": "from-cyan-500 to-sky-500",
  "orange-red": "from-orange-500 to-red-600",
  "rose-fuchsia": "from-rose-500 to-fuchsia-600",
}

export default function SettingsPage() {
  const [theme, setTheme] = useState("blue-purple")
  const [chatColor, setChatColor] = useState("from-blue-500 to-indigo-600")
  const [wallpaper, setWallpaper] = useState("")
  const [typingText, setTypingText] = useState("")
  const [typingSpeed, setTypingSpeed] = useState(0)
  const [messageCount, setMessageCount] = useState(0)

  useEffect(() => {
    setTheme(localStorage.getItem("theme") || "blue-purple")
    setChatColor(localStorage.getItem("chatColor") || "from-blue-500 to-indigo-600")
    setWallpaper(localStorage.getItem("wallpaper") || "")
    setMessageCount(Number(localStorage.getItem("messageCount") || 0))
  }, [])

  const changeTheme = (newTheme: string) => {
    setTheme(newTheme)
    localStorage.setItem("theme", newTheme)
  }

  const changeChatColor = (newColor: string) => {
    setChatColor(newColor)
    localStorage.setItem("chatColor", newColor)
  }

  const saveWallpaper = () => {
    localStorage.setItem("wallpaper", wallpaper)
  }

  // Typing speed tracker
  useEffect(() => {
    if (!typingText) {
      setTypingSpeed(0)
      return
    }
    const words = typingText.trim().split(/\s+/).length
    const minutes = typingText.length / 5 / 60 // rough estimate
    setTypingSpeed(Math.round(words / (minutes || 1)))
  }, [typingText])

  return (
    <div className="min-h-screen bg-zinc-900 text-white p-6">
      <h1 className="text-2xl font-bold mb-6">⚙️ Settings</h1>

      {/* BACKGROUND THEME */}
      <h2 className="text-lg mb-4">🎨 Choose Background Theme</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
        {Object.keys(gradientThemes).map((key) => (
          <button
            key={key}
            onClick={() => changeTheme(key)}
            className={`p-6 rounded-lg font-semibold text-sm transition transform hover:scale-105 ${
              theme === key ? "ring-4 ring-yellow-400" : ""
            }`}
            style={{ background: gradientThemes[key] }}
          >
            {key}
          </button>
        ))}
      </div>

      {/* CHAT BUBBLE COLORS */}
      <h2 className="text-lg mb-4">💬 Choose Chat Bubble Color</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
        {Object.keys(bubbleColors).map((key) => (
          <button
            key={key}
            onClick={() => changeChatColor(bubbleColors[key])}
            className={`p-6 rounded-lg font-semibold text-sm text-center transition transform hover:scale-105 ${
              chatColor === bubbleColors[key] ? "ring-4 ring-green-400" : ""
            } bg-gradient-to-r ${bubbleColors[key]}`}
          >
            {key}
          </button>
        ))}
      </div>

      {/* WALLPAPER INPUT */}
      <h2 className="text-lg mb-2">🖼️ Wallpaper (Image URL)</h2>
      <div className="flex gap-2 mb-10">
        <input
          type="text"
          placeholder="https://example.com/wall.jpg"
          value={wallpaper}
          onChange={(e) => setWallpaper(e.target.value)}
          className="flex-1 px-3 py-2 rounded bg-zinc-800 border border-zinc-600 text-white"
        />
        <button
          onClick={saveWallpaper}
          className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-500 transition"
        >
          Save Wallpaper
        </button>
      </div>

      {/* TYPING SPEED TRACKER */}
      <h2 className="text-lg mb-2">⌨️ Typing Speed Tracker</h2>
      <input
        type="text"
        placeholder="Start typing here..."
        value={typingText}
        onChange={(e) => setTypingText(e.target.value)}
        className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-600 text-white mb-2"
      />
      <p className="text-sm text-gray-400 mb-10">Speed: {typingSpeed} WPM</p>

      {/* FRIENDSHIP LEVEL */}
      <h2 className="text-lg mb-2">🤝 Friendship Level</h2>
      <p className="text-gray-300 mb-6">Total messages: {messageCount}</p>

      {/* BACK TO DASHBOARD */}
      <Link href="/dashboard">
        <button className="bg-purple-600 px-4 py-2 rounded hover:bg-purple-500 transition">
          ⬅️ Back to Dashboard
        </button>
      </Link>
    </div>
  )
}






