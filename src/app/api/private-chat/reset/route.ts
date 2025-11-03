import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { user_id, access_code } = await req.json();
    if (!user_id || !access_code) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const { data: rooms, error } = await supabase
      .from("chat_rooms")
      .select("*")
      .gte("reset_expires_at", new Date().toISOString());

    if (error) throw error;

    const room = rooms.find(r => r.reset_code && bcrypt.compareSync(access_code, r.reset_code));
    if (!room) {
      return NextResponse.json({ error: "Invalid or expired reset key" }, { status: 400 });
    }

    return NextResponse.json({ room, key: access_code }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
