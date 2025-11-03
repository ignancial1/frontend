import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const { room_id } = await req.json();

    if (!room_id) {
      return NextResponse.json({ error: "Missing room_id" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("private_messages")
      .select("*")
      .eq("room_id", room_id)
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ messages: data }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
