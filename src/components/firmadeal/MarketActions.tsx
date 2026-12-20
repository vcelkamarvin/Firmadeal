"use client";

import { Children, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import type { Business } from "@/lib/firmadeal-catalog";
import { money } from "@/lib/firmadeal-format";

export function SaveSearch({ href }: {href: string}) {
  const [status, set] = useState("");
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    try {
      const result = await fetch("/api/nachfolge/suchen", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ href })});
      if (result.status === 401) {
        window.location.assign(`/login?redirect=${encodeURIComponent(href)}`);
        return;
      }
      set(result.ok ? "Suche gespeichert." : "Die Suche konnte nicht gespeichert werden.");
    } catch { set("Die Suche konnte nicht gespeichert werden."); }
    finally { setPending(false); }
  }

  return <div><button className="fd-button fd-button-outline" type="button" onClick={save} disabled={pending}><Bookmark size={16}/>Suche speichern</button>
    {status && <small role="status">{status}</small>}</div>;
}

export function CompareBusinesses({ rows, children }: {rows: Business[]; children: ReactNode}) {
  const [selected, set] = useState<string[]>([]);
  const picks = rows.filter((item) => selected.includes(item.id));
  return <><div className="fd-results">{Children.toArray(children).map((child, i) => <div key={rows[i].id}>{child}
    <label className="fd-compare-choice"><input type="checkbox" checked={selected.includes(rows[i].id)}
      disabled={selected.length >= 3 && !selected.includes(rows[i].id)}
      onChange={(e) => set(e.target.checked ? [...selected, rows[i].id] : selected.filter((id) => id !== rows[i].id))}/> Vergleichen</label>
    </div>)}</div>
    {!!picks.length && <section className="fd-card fd-table-wrap"><h3>Unternehmen vergleichen</h3><table className="fd-table"><thead><tr><th>Merkmal</th>
      {picks.map((item) => <th key={item.id}><Link href={`/listings/${item.id}`}>{item.title}</Link></th>)}</tr></thead><tbody>
      <tr><th>Region</th>{picks.map((item) => <td key={item.id}>{item.region || item.country}</td>)}</tr>
      <tr><th>Branche</th>{picks.map((item) => <td key={item.id}>{item.category}</td>)}</tr>
      <tr><th>Beschäftigte</th>{picks.map((item) => <td key={item.id}>{item.employees ?? "Keine Angabe"}</td>)}</tr>
      <tr><th>Kaufpreis</th>{picks.map((item) => <td key={item.id}>{item.asking_price === null ? "Auf Anfrage" : money(item.asking_price,item.country === "CH" ? "CHF" : "EUR")}</td>)}</tr>
      </tbody></table></section>}</>;
}
