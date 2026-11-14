import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const anonymous = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
);

describe("private access rules against the hosted app", () => {
  it.each(["profiles", "game_sessions", "game_teams", "team_members", "session_answers"])(
    "does not expose %s to a signed-out caller",
    async (table) => {
      const { data } = await anonymous.from(table).select("*").limit(1);
      expect(data ?? []).toEqual([]);
    },
  );

  it("requires a real account before accepting a room code", async () => {
    const { data, error } = await anonymous.rpc("join_game_session_by_code", { _code: "TEST00" });
    expect(data).toBeNull();
    expect(error?.code).toBe("42501");
  });

  it.each(["course-materials", "hero-images"])("blocks anonymous file listing in %s", async (bucket) => {
    const { data } = await anonymous.storage.from(bucket).list();
    expect(data ?? []).toEqual([]);
  });
});