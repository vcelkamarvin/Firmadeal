"use client";
import { createClient } from "@/lib/supabase";

export default function SignOut() {
  return <button type="button" className="fd-button fd-button-outline" onClick={async () => {
    await createClient().auth.signOut();
    window.location.assign("/");
  }}>Abmelden</button>;
}
