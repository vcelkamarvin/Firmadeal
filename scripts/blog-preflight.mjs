import { ask, model } from "./blog-model.mjs";
import { createClient } from "@supabase/supabase-js";
import { google } from "googleapis";

const env = process.env;

const checks = {
  async database() {
    const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
    const { error, count } = await db.from("blog_posts").select("slug", { count: "exact", head: true }).eq("published",true);
    if (error || count == null) throw new Error();
    return count + " published";
  },
  async model() {
    if (!(await ask('Gib {"ok":true} zurück.',500))?.ok) throw new Error();
    return model;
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
    console.log(name, status, /^model_[a-z0-9_]+$/.test(e.message) ? e.message : "unavailable");
    if (name !== "searchConsole") process.exitCode = 1;
  }
}
if (process.env.BLOG_AI_GATEWAY_KEY && process.exitCode) {
  for (const id of [model,"openai/gpt-4.1-mini","google/gemini-3-flash","openai/gpt-5-mini"]) {
    const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions",{method:"POST",
      headers:{Authorization:"Bearer "+env.BLOG_AI_GATEWAY_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({model:id,messages:[{role:"user",content:"Say OK"}],max_tokens:25})});
    const message = JSON.stringify(await r.json());
    console.log(id,r.status, message.match(/customer_verification_required|verification required|payment method|free tier|free_tier|insufficient_funds|quota_for_entity_exceeded|forbidden|credit balance|not available|not allowed|restricted/gi)?.slice(0,4));
    if (r.ok) break;
  }
}
