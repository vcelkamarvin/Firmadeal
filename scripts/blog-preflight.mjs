import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { google } from "googleapis";

const env = process.env;
const model = env.MODEL || "claude-sonnet-4-6";
const checks = {
  async database() {
    const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
    const { error, count } = await db.from("blog_posts").select("slug", { count: "exact", head: true }).eq("published",true);
    if (error || count == null) throw new Error();
    return count + " published";
  },
  async model() {
    const client = new Anthropic({maxRetries: 0});
    const result = await client.messages.create({model,max_tokens: 4,messages:[{role:"user",content:"Say OK"}]});
    return result.model;
  },
  async searchConsole() {
    const auth = new google.auth.GoogleAuth({credentials: JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON),scopes:["https://www.googleapis.com/auth/webmasters"]});
    const sc = google.searchconsole({version:"v1",auth});
    return (await sc.sites.get({siteUrl:"sc-domain:firmadeal.de"})).data.permissionLevel;
  }
};
for (const [name,check] of Object.entries(checks)) {
  try {
    console.log(name, await check());
  } catch (e) {
    const status = Number(e.status || e.response?.status) || "configuration";
    console.log(name, status, /credit balance/i.test(e.message) ? "insufficient_balance" : "unavailable");
    if (name !== "searchConsole") process.exitCode = 1;
  }
}
