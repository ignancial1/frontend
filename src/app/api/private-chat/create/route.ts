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
    const { user1_id, user2_id } = await req.json();
    if (!user1_id || !user2_id) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const rawKey = randomBytes(6).toString("hex"); // e.g. "a1b2c3d4e5f6"
    const hashedKey = await bcrypt.hash(rawKey, 10);

    const { data, error } = await supabase
      .from("chat_rooms")
      .insert([
        { user1_id, user2_id, access_code: hashedKey, expires_at: new Date(Date.now() + 10 * 60 * 1000) }
      ])
      .select();

    if (error) throw error;

    return NextResponse.json({ room: data[0], key: rawKey }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
