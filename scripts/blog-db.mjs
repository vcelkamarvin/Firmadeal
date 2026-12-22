import { createClient } from "@supabase/supabase-js";

async function checked(request) {
  const { data, error } = await request;
  if (error || data == null) throw new Error(error?.code === "23505" ? "write_conflict" : "database_error");
  return data;
}

export function blogStore() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw new Error("database_configuration");
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const all = async (table, fields, key) => {
    const rows = [];
    for (;;) {
      const { data, count, error } = await db
        .from(table)
        .select(fields, { count: "exact" })
        .order(key)
        .range(rows.length, rows.length + 499);
      if (
        error ||
        !data ||
        count == null ||
        rows.length + data.length > count ||
        (!data.length && count > rows.length)
      )
        throw new Error("database_error");
      rows.push(...data);
      if (rows.length === count) return rows;
    }
  };
  return {
    posts: () => all("blog_posts", "slug,title,published,published_at", "slug"),
    attempts: () =>
      all("blog_attempts", "day,slot,topic_id,state,run_url,metadata,slug,reason,repairs", "created_at"),
    get: (slug) =>
      checked(
        db
          .from("blog_posts")
          .select("slug,title,content,published_at,published")
          .eq("slug", slug)
          .eq("published", true)
          .single(),
      ),
    claim: (day, topic, run) => checked(db.rpc("blog_claim", { p_day: day, p_topic: topic, p_run: run })),
    update: (day, topic, patch) =>
      checked(
        db
          .from("blog_attempts")
          .update(patch)
          .eq("day", day)
          .eq("topic_id", topic)
          .eq("state", "started")
          .select("slot")
          .single(),
      ),
    publish: (day, topic, row, metadata) =>
      checked(db.rpc("blog_release", { p_day: day, p_topic: topic, p_post: row, p_metadata: metadata })),
  };
}
