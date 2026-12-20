import { createClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase-server";

function database(key: string | undefined) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return url && key ? createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  }) : null;
}

export function publicDatabase() {
  return database(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function privateDatabase() {
  if (process.env.VERCEL_ENV === "preview") return null;
  return database(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function confirmedUser() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user?.email_confirmed_at && !user.is_anonymous ? user : null;
}
