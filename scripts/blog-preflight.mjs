import { ask, model } from "./blog-model.mjs";
import { createClient } from "@supabase/supabase-js";
import { google } from "googleapis";

const env = process.env;

const checks = {
  async database() {
    const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
    const { error, count } = await db
      .from("blog_posts")
      .select("slug", { count: "exact", head: true })
      .eq("published", true);
    if (error || count == null) throw new Error();
    return count + " published";
  },
  async model() {
    if (!(await ask('Gib {"ok":true} zurück.', 500))?.ok) throw new Error();
    return model;
  },
  async searchConsole() {
    const auth = new google.auth.GoogleAuth({
      credentials: JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON),
      scopes: ["https://www.googleapis.com/auth/webmasters"],
    });
    const sc = google.searchconsole({ version: "v1", auth });
    return (await sc.sites.get({ siteUrl: "sc-domain:firmadeal.de" })).data.permissionLevel;
  },
};
for (const [name, check] of Object.entries(checks)) {
  try {
    console.log(name, await check());
  } catch (e) {
    const status = Number(e.status || e.response?.status) || "configuration";
    console.log(name, status, /^model_[a-z0-9_]+$/.test(e.message) ? e.message : "unavailable");
    if (name !== "searchConsole") process.exitCode = 1;
  }
}
