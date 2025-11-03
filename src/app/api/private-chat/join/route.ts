import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const { user_id, access_code } = await req.json();

    if (!user_id || !access_code) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // fetch all chat rooms where this user is a participant
    const { data: rooms, error } = await supabase
      .from("chat_rooms")
      .select("*")
      .or(`user1_id.eq.${user_id},user2_id.eq.${user_id}`);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!rooms || rooms.length === 0) {
      return NextResponse.json({ error: "No chat rooms found" }, { status: 404 });
    }

    // check if provided key matches
    for (const room of rooms) {
      const match = await bcrypt.compare(access_code, room.access_code);
      if (match) {
        // ✅ return raw key back so frontend can use it
        return NextResponse.json({ room, key: access_code }, { status: 200 });
      }
    }

    return NextResponse.json({ error: "Invalid key" }, { status: 401 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

