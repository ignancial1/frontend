"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabaseClient"

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: "http://localhost:3000/update-password",
    })

    if (error) {
      setMessage("❌ " + error.message)
    } else {
      setMessage("✅ Reset link sent! Check your email.")
    }
  }

  return (
    <main className="flex items-center justify-center h-screen">
      <form
        onSubmit={handleReset}
        className="bg-white p-6 rounded shadow-md w-80"
      >
        <h1 className="text-xl font-bold mb-4">Reset Password</h1>
        <input
          type="email"
          placeholder="Enter your email"
          className="border p-2 w-full mb-3"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button className="bg-blue-600 text-white px-4 py-2 w-full rounded mb-3">
          Send Reset Link
        </button>
        {message && <p className="text-sm text-center">{message}</p>}
      </form>
    </main>
  )
}
