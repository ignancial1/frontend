"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useRouter } from "next/navigation"

export default function UpdatePasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [message, setMessage] = useState("")

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()

    const { data, error } = await supabase.auth.updateUser({ password })
    if (error) {
      setMessage("❌ " + error.message)
    } else {
      setMessage("✅ Password updated! Redirecting to login...")
      setTimeout(() => router.push("/login"), 2000)
    }
  }

  return (
    <main className="flex items-center justify-center h-screen">
      <form
        onSubmit={handleUpdate}
        className="bg-white p-6 rounded shadow-md w-80"
      >
        <h1 className="text-xl font-bold mb-4">Update Password</h1>
        <input
          type="password"
          placeholder="New password"
          className="border p-2 w-full mb-3"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button className="bg-green-600 text-white px-4 py-2 w-full rounded mb-3">
          Update Password
        </button>
        {message && <p className="text-sm text-center">{message}</p>}
      </form>
    </main>
  )
}
