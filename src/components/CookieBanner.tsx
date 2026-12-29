"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const cookieSettings = "firmadeal:cookie-settings";

export function CookieSettingsButton() {
  return <button type="button" onClick={()=>window.dispatchEvent(new Event(cookieSettings))}>Cookie-Einstellungen</button>;
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const us = usePathname()?.startsWith("/us/");

  useEffect(() => {
    if (!localStorage.getItem("cookie_consent")) {
      setVisible(true);
    }
    const show = () => setVisible(true);
    window.addEventListener(cookieSettings,show);
    return () => window.removeEventListener(cookieSettings,show);
  }, []);

  const accept = () => {
    localStorage.setItem("cookie_consent", "all");
    window.dispatchEvent(new StorageEvent("storage", { key: "cookie_consent", newValue: "all" }));
    setVisible(false);
  };

  const decline = () => {
    localStorage.setItem("cookie_consent", "necessary");
    window.dispatchEvent(new StorageEvent("storage", { key: "cookie_consent", newValue: "necessary" }));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 sm:p-6">
      <div className="max-w-2xl mx-auto sm:mx-0 sm:max-w-xl bg-white border border-[var(--border)] rounded-2xl shadow-xl p-5 sm:p-6">
        <p className="font-sans text-[13px] text-[var(--ink)] leading-relaxed mb-4">
          {us ? "We use cookies to provide a better experience. Read our " : "Wir verwenden Cookies, um Ihnen die beste Erfahrung zu bieten. Weitere Informationen in unserer "}
          <Link href="/datenschutz" className="text-[var(--accent)] hover:underline">
            {us ? "Privacy Policy" : "Datenschutzerklärung"}
          </Link>
          .
        </p>
        {/* Both buttons must be equally prominent — DSGVO-required reject parity */}
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={decline}
            className="flex-1 border border-[var(--border)] text-[var(--ink)] font-sans font-semibold text-[13px] px-5 py-2.5 rounded-full hover:bg-[var(--surface2)] transition-colors"
          >
            {us ? "Necessary only" : "Nur notwendige"}
          </button>
          <button
            onClick={accept}
            className="flex-1 bg-[var(--accent)] text-white font-sans font-semibold text-[13px] px-5 py-2.5 rounded-full hover:bg-[var(--accent-hover)] transition-colors"
          >
            {us ? "Accept all" : "Alle akzeptieren"}
          </button>
        </div>
      </div>
    </div>
  );
}
