"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hasCookieChoice, setMarketingConsent } from "@/lib/meta/client";
import { guidePath } from "@/lib/meta/guide";

const cookieSettings = "firmadeal:cookie-settings";

export function CookieSettingsButton() {
  const us = usePathname()?.startsWith("/us/");
  return <button type="button" onClick={()=>window.dispatchEvent(new Event(cookieSettings))}>{us ? "Cookie settings" : "Cookie-Einstellungen"}</button>;
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();
  const us = pathname?.startsWith("/us/");

  useEffect(() => {
    if (!hasCookieChoice()) {
      setVisible(true);
    }
    const show = () => setVisible(true);
    window.addEventListener(cookieSettings,show);
    return () => window.removeEventListener(cookieSettings,show);
  }, []);

  const accept = () => {
    setMarketingConsent(true);
    setVisible(false);
  };

  const decline = () => {
    setMarketingConsent(false);
    setVisible(false);
  };

  if (!visible) {
    // All eight landing pages hide the marketplace footer in CSS.
    // Keep an accessible withdrawal/review control outside that hidden footer.
    return guidePath(pathname || "") ? (
      <div className="px-5 py-3 text-right text-xs underline text-[var(--ink)]">
        <CookieSettingsButton />
      </div>
    ) : null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 sm:p-6">
      <div className="max-w-2xl mx-auto sm:mx-0 sm:max-w-xl bg-white border border-[var(--border)] rounded-2xl shadow-xl p-5 sm:p-6">
        <p className="font-sans text-[13px] text-[var(--ink)] leading-relaxed mb-4">
          {us ? "Necessary cookies keep the website working. With your permission, optional marketing cookies and Meta (Pixel and Conversions API) measure guide visits, requests and test checkouts. You can withdraw consent at any time in Cookie settings. Your guide is available without consent. Read our " : "Notwendige Cookies sichern die Website-Funktion. Mit Ihrer Einwilligung messen optionale Marketing-Cookies und Meta (Pixel und Conversions API) Ratgeberbesuche, Anfragen und Test-Checkouts. Sie können jederzeit in den Cookie-Einstellungen widerrufen. Der Ratgeber ist auch ohne Einwilligung verfügbar. Weitere Informationen in unserer "}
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
            className="flex-1 border border-[var(--border)] text-[var(--ink)] font-sans font-semibold text-[13px] px-5 py-2.5 rounded-full hover:bg-[var(--surface2)] transition-colors"
          >
            {us ? "Allow marketing" : "Marketing erlauben"}
          </button>
        </div>
      </div>
    </div>
  );
}
