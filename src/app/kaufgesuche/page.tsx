import Directory from "./Directory";
import { headers } from "next/headers";
import { allowExamples } from "@/lib/demoGate";
import type { Example } from "@/lib/successors";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Nachfolger finden und Kaufgesuche filtern",
  description:
    "Kaufgesuche nach Branche, Region, Investitionsbudget und geplanter Übernahme durchsuchen. Ein eigenes Suchprofil erst nach Zustimmung veröffentlichen.",
  alternates: { canonical: "https://www.firmadeal.de/kaufgesuche" },
  ...(process.env.NODE_ENV !== "production"
    ? { robots: { index: false, follow: false, nosnippet: true } }
    : {}),
};
export default async function Page() {
  const h = await headers();
  let examples: Example[] = [];
  if (
    allowExamples(
      process.env.NODE_ENV,
      h.get("host"),
      process.env.NEXT_PUBLIC_SITE_URL,
      process.env.FD_LOCAL_DEMO,
      process.env.VERCEL,
    ) &&
    !h.has("forwarded") &&
    !h.has("x-vercel-id") &&
    (!h.has("x-forwarded-host") || h.get("x-forwarded-host") === h.get("host"))
  ) {
    const rows = JSON.parse(process.env.FD_EXAMPLES || "[]") as (Example & {
      id: string;
    })[];
    if (
      rows.length === 10 &&
      rows.every(
        (row, i) => row.id === "demo-" + String(i + 1).padStart(2, "0"),
      )
    )
      examples = rows.map((row) => {
        const copy = { ...row } as Example & { id?: string };
        delete copy.id;
        return copy;
      });
  }
  return <Directory examples={examples} />;
}
