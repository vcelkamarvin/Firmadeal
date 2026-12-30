"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { choice, consentKey, revokePixel, syncPixel } from "@/lib/firmadeal-pixel";

const cookieSettings = "firmadeal:cookie-settings";

export function CookieSettingsButton() {
  return <button type="button" onClick={()=>window.dispatchEvent(new Event(cookieSettings))}>Cookie-Einstellungen</button>;
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  const pathname = usePathname();
  useEffect(() => {
    if (!choice()) setVisible(true);
    const show = () => setVisible(true);
    const storage = (e: StorageEvent) => {
      if (e.key !== consentKey && e.key !== null) return;
      if (choice() === "yes") syncPixel(true);
      else revokePixel();
      setVisible(!choice());
    };
    window.addEventListener(cookieSettings,show);
    window.addEventListener("storage",storage);
    window.addEventListener("pageshow",storageRestore);
    function storageRestore() {
      if (choice() === "yes") syncPixel(true);
      else revokePixel();
    }
    return () => {
      window.removeEventListener(cookieSettings,show);
      window.removeEventListener("storage",storage);
      window.removeEventListener("pageshow",storageRestore);
    };
  }, []);
  useEffect(() => { syncPixel(); }, [pathname]);

  const choose = (value: "yes" | "no") => {
    try {
      localStorage.setItem(consentKey,value);
      if (value === "yes") syncPixel(true);
      else revokePixel();
    } catch {
      revokePixel();
      try { localStorage.removeItem(consentKey); } catch { /* unavailable */ }
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside className="fd-cookie-choice" aria-label="Cookie-Einstellungen">
      <p>
        Wir nutzen notwendige Cookies. Mit Ihrer Zustimmung messen wir Seitenaufrufe und Anfragen über das Meta-Pixel und melden erfolgreiche Anfragen auch per Conversions API. Meta kann Daten Ihrem Konto zuordnen und in den USA verarbeiten. Ihre Wahl können Sie jederzeit unten ändern.{" "}
        <Link href="/datenschutz">Datenschutz</Link>
      </p>
      <div>
        <button type="button" onClick={() => choose("no")}>Nur notwendige Cookies</button>
        <button type="button" onClick={() => choose("yes")}>Meta-Messung erlauben</button>
      </div>
    </aside>
  );
}
