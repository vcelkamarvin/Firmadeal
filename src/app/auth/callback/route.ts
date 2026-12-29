import { createServerClient } from "@supabase/ssr";
import { isSellerDraftReturn } from "@/lib/seller-draft-return";
import { safeReturn } from "@/lib/firmadeal-input";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeReturn(searchParams.get("next"));

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet: any) {
            cookiesToSet.forEach(({ name, value, options }: any) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );
    const { error } = await supabase.auth.exchangeCodeForSession(code).catch(() => ({error:true}));
    if (!error) {
      return new Response(null,{status:303,headers:{Location:next}});
    }
  }

  const retry = new URL("/login?error=auth_callback_failed", "https://www.firmadeal.de");
  if (isSellerDraftReturn(next)) retry.searchParams.set("redirect", next);
  return new Response(null,{status:303,headers:{Location:retry.pathname+retry.search}});
}
