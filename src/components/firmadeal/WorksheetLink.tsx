"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

export default function WorksheetLink({url}: {url: string}) {
  const [status, setStatus] = useState<"copied" | "manual">();
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }
  return <div className="fd-actions fd-print-hide">
    <button className="fd-text-link" type="button" onClick={copy}>
      <Copy size={16} aria-hidden="true"/> Link zum Arbeitsblatt kopieren
    </button>
    <small role="status">{status === "copied" ? "Link ohne Ihre Eingaben kopiert." : "Der Link öffnet die Beispielrechnung."}</small>
    {status === "manual" && <input readOnly aria-label="Link zum Kopieren" className="w-full border rounded p-2" value={url} onFocus={e => e.currentTarget.select()}/>}
  </div>;
}
