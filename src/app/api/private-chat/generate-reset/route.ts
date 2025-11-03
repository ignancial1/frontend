import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { room_id, user_id } = await req.json();
    if (!room_id || !user_id) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const { data: room, error } = await supabase
      .from("chat_rooms")
      .select("*")
      .eq("room_id", room_id)
      .single();

    if (error || !room) throw new Error("Room not found");

    if (room.user1_id !== user_id && room.user2_id !== user_id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    const rawKey = randomBytes(6).toString("hex");
    const hashedKey = await bcrypt.hash(rawKey, 10);

    const { error: updateErr } = await supabase
      .from("chat_rooms")
      .update({
        reset_code: hashedKey,
        reset_expires_at: new Date(Date.now() + 10 * 60 * 1000),
      })
      .eq("room_id", room_id);

    if (updateErr) throw updateErr;

    return NextResponse.json({ key: rawKey }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

