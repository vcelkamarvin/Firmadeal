import { createClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "./supabase-server";
export function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function owner() {
  const client = await createServerSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  return user?.role === "authenticated" &&
    user.email_confirmed_at &&
    !user.is_anonymous
    ? user.id
    : null;
}
export function reply(body: object = {}, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export function validOrigin(req: Request) {
  return (
    !!process.env.NEXT_PUBLIC_SITE_URL &&
    req.headers.get("origin") === process.env.NEXT_PUBLIC_SITE_URL &&
    req.headers.get("content-type") === "application/json"
  );
}
