import { supabase } from "@/lib/supabase";

export interface FollowUser {
  id: string;
  display_name: string;
  username: string;
  avatar_url?: string | null;
  is_following?: boolean;
}

export async function followUser(followingId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  return supabase.from("followers").insert({
    follower_id: user.id,
    following_id: followingId,
  });
}

export async function unfollowUser(followingId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  return supabase
    .from("followers")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", followingId);
}

export async function isFollowing(followingId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return false;

  const { data } = await supabase
    .from("followers")
    .select("id")
    .eq("follower_id", user.id)
    .eq("following_id", followingId)
    .maybeSingle();

  return !!data;
}

export async function getFollowerCount(userId: string) {
  const { count } = await supabase
    .from("followers")
    .select("*", { count: "exact", head: true })
    .eq("following_id", userId);

  return count ?? 0;
}

export async function getFollowingCount(userId: string) {
  const { count } = await supabase
    .from("followers")
    .select("*", { count: "exact", head: true })
    .eq("follower_id", userId);

  return count ?? 0;
}

export async function getFollowers(userId: string, currentUserId?: string): Promise<FollowUser[]> {
  try {
    const { data: followData, error } = await supabase
      .from("followers")
      .select("follower_id")
      .eq("following_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error || !followData || followData.length === 0) return [];

    const followerIds = followData.map((row) => row.follower_id);

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, display_name, username, avatar_url")
      .in("id", followerIds);

    if (!profiles) return [];

    const profileMap = new Map(profiles.map((p) => [p.id, p]));

    // Cek status follow untuk current user
    let followingSet = new Set<string>();
    if (currentUserId) {
      const { data: myFollows } = await supabase
        .from("followers")
        .select("following_id")
        .eq("follower_id", currentUserId)
        .in("following_id", followerIds);

      if (myFollows) {
        followingSet = new Set(myFollows.map((f) => f.following_id));
      }
    }

    return followerIds
      .map((id) => {
        const profile = profileMap.get(id);
        return {
          id: id,
          display_name: profile?.display_name || "User",
          username: profile?.username || `user_${id.slice(0, 8)}`,
          avatar_url: profile?.avatar_url ?? null,
          is_following: followingSet.has(id),
        };
      });
  } catch (err) {
    console.error("getFollowers error:", err);
    return [];
  }
}

export async function getFollowing(userId: string): Promise<FollowUser[]> {
  try {
    const { data: followData, error } = await supabase
      .from("followers")
      .select("following_id")
      .eq("follower_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error || !followData || followData.length === 0) return [];

    const followingIds = followData.map((row) => row.following_id);

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, display_name, username, avatar_url")
      .in("id", followingIds);

    if (!profiles) return [];

    const profileMap = new Map(profiles.map((p) => [p.id, p]));

    return followingIds
      .map((id) => {
        const profile = profileMap.get(id);
        return {
          id: id,
          display_name: profile?.display_name || "User",
          username: profile?.username || `user_${id.slice(0, 8)}`,
          avatar_url: profile?.avatar_url ?? null,
          is_following: true, // Di following list pasti sudah follow
        };
      });
  } catch (err) {
    console.error("getFollowing error:", err);
    return [];
  }
}