import { supabase } from "./supabaseClient";

// Save or update milestone
export async function saveMilestone(userId: string, friendId: string, count: number) {
  const { data, error } = await supabase
    .from("friendship_milestones")
    .upsert(
      {
        user_id: userId,
        friend_id: friendId,
        messages_count: count,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,friend_id" }
    )
    .select();

  if (error) {
    console.error("❌ Error saving milestone:", error.message);
    return null;
  }

  return data?.[0] ?? null;
}

// Fetch milestone
export async function getMilestone(userId: string, friendId: string) {
  const { data, error } = await supabase
    .from("friendship_milestones")
    .select("*")
    .eq("user_id", userId)
    .eq("friend_id", friendId)
    .maybeSingle();

  if (error) {
    console.error("❌ Error fetching milestone:", error.message);
    return null;
  }

  return data;
}

// Increment milestone
export async function incrementMilestone(userId: string, friendId: string) {
  const milestone = await getMilestone(userId, friendId);
  const newCount = milestone ? milestone.messages_count + 1 : 1;
  return await saveMilestone(userId, friendId, newCount);
}
