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
    <div className="fixed max-h-[95dvh] overflow-y-auto bottom-0 left-0 right-0 z-50 p-4 sm:p-6">
      <div className="max-w-2xl mx-auto sm:mx-0 sm:max-w-xl bg-white border border-[var(--border)] rounded-2xl shadow-xl p-5 sm:p-6">
        <p className="font-sans text-[13px] text-[var(--ink)] leading-relaxed mb-4">
          Wir verwenden notwendige Cookies. Mit Ihrer Einwilligung messen wir Seitenaufrufe und erfolgreiche Anfragen über das Meta-Pixel. Erfolgreiche Anfragen können zusätzlich über die Conversions API unseres Servers an Meta gemeldet werden. Meta kann diese Daten Ihrem Konto zuordnen und in den USA verarbeiten. Sie können Ihre Wahl über die Cookie-Einstellungen jederzeit ändern. Mehr in
          unserer{" "}
          <Link href="/datenschutz" className="text-[var(--accent)] hover:underline">
            Datenschutzerklärung
          </Link>
          .
        </p>
        {/* Both buttons must be equally prominent — DSGVO-required reject parity */}
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={() => choose("no")}
            className="flex-1 border border-[var(--border)] text-[var(--ink)] font-sans font-semibold text-[13px] px-5 py-2.5 rounded-full hover:bg-[var(--surface2)] transition-colors"
          >
            Nur notwendige Cookies
          </button>
          <button
            onClick={() => choose("yes")}
            className="flex-1 bg-[var(--accent)] text-white font-sans font-semibold text-[13px] px-5 py-2.5 rounded-full hover:bg-[var(--accent-hover)] transition-colors"
          >
            Meta-Messung erlauben
          </button>
        </div>
      </div>
    </div>
  );
}
