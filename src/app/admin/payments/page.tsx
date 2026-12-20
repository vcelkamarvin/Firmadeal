export const dynamic = "force-dynamic";

import { requireAdmin } from "@/lib/adminAuth";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

export default async function AdminPayments({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  if (!(await requireAdmin()).ok) notFound();
  const page = Math.max(
    0,
    Math.min(10000, parseInt((await searchParams).page || "0", 10) || 0),
  );

  const supabase = adminClient();

  const [receipts, review] = await Promise.all([
    supabase
      .from("seller_receipts")
      .select(
        "order_id,session_id,amount_cents,currency,settled_at,test_mode",
        { count: "exact" },
      )
      .order("settled_at", { ascending: false })
      .order("order_id")
      .range(page * 25, page * 25 + 24),
    supabase
      .from("checkout_review")
      .select(
        "event_id,session_id,kind,live,payment_status,amount_total,currency,received_at",
        { count: "exact" },
      )
      .is("resolved_at", null)
      .order("received_at", { ascending: false })
      .order("event_id")
      .range(page * 25, page * 25 + 24),
  ]);
  const { data: payments } = await supabase
    .from("payments")
    .select(
      "id,user_id,listing_id,plan,amount,created_at,stripe_session_id,listings(title)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const total = (payments ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);

  return (
    <div>
      <section className="mb-8 space-y-4 [overflow-wrap:anywhere]">
        <h1 className="text-2xl font-bold">Inserate · Testbetrieb</h1>
        {receipts.error || review.error ? (
          <p role="alert">Abgleich nicht verfügbar. Kasse gesperrt lassen.</p>
        ) : (
          <>
            <h2 className="font-semibold">
              Einmalig bestätigte Inserate im Test · {receipts.count}
            </h2>
            {receipts.data.map((r) => (
              <p key={r.order_id}>
                {r.settled_at} · {r.amount_cents / 100} {r.currency} ·{" "}
                {r.order_id} · {r.session_id}
              </p>
            ))}
            <h2 className="font-semibold">
              Alte Ereignisse zur Prüfung · {review.count}
            </h2>
            <p>
              Mehrere Ereignisse können dieselbe Zahlung betreffen. Keine
              automatische Freischaltung.
            </p>
            {review.data.map((r) => (
              <p key={r.event_id}>
                {r.received_at} · {r.live ? "Live" : "Test"} · {r.kind} ·{" "}
                {r.payment_status} · {r.amount_total ?? "–"} ({r.currency} in
                kleinster Einheit) · {r.event_id} · {r.session_id}
              </p>
            ))}
            <div className="flex gap-5">
              {page > 0 && <a href={"?page=" + (page - 1)}>Zurück</a>}
              {Math.max(receipts.count ?? 0, review.count ?? 0) >
                (page + 1) * 25 && <a href={"?page=" + (page + 1)}>Weiter</a>}
            </div>
          </>
        )}
      </section>
      <div
        className="admin-page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>
          Zahlungen ({payments?.length ?? 0})
        </h1>
        <div
          style={{
            background: "white",
            borderRadius: 8,
            padding: "10px 20px",
            border: "1px solid #e5e5e5",
          }}
        >
          <p style={{ fontSize: 12, color: "#999", margin: 0 }}>
            Summe der angezeigten Altzahlungen
          </p>
          <p
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "#1a3329",
              margin: 0,
            }}
          >
            €
            {(total / 100).toLocaleString("de-DE", {
              minimumFractionDigits: 2,
            })}
          </p>
        </div>
      </div>

      <div
        className="admin-table-scroll"
        style={{
          background: "white",
          borderRadius: 10,
          border: "1px solid #e5e5e5",
          overflow: "hidden",
        }}
      >
        {!payments || payments.length === 0 ? (
          <p style={{ padding: 40, textAlign: "center", color: "#999" }}>
            Noch keine Zahlungen.
          </p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "#f9f9f9",
                  borderBottom: "1px solid #e5e5e5",
                }}
              >
                {["Inserat", "Plan", "Betrag", "Datum", "Stripe Session"].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 16px",
                        textAlign: "left",
                        fontSize: 11,
                        color: "#666",
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} style={{ borderBottom: "1px solid #f5f5f5" }}>
                  <td style={{ padding: "12px 16px", fontSize: 13 }}>
                    {(p.listings as any)?.title?.slice(0, 40) ||
                      p.listing_id?.slice(0, 8)}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: "3px 8px",
                        borderRadius: 100,
                        background:
                          p.plan === "premium"
                            ? "#fef3cd"
                            : p.plan === "advanced"
                              ? "#e8f5ed"
                              : "#f5f5f5",
                        color:
                          p.plan === "premium"
                            ? "#92600a"
                            : p.plan === "advanced"
                              ? "#2d5a3d"
                              : "#666",
                      }}
                    >
                      {p.plan}
                    </span>
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      fontSize: 13,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    €
                    {((p.amount ?? 0) / 100).toLocaleString("de-DE", {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      fontSize: 13,
                      color: "#999",
                    }}
                  >
                    {new Date(p.created_at).toLocaleDateString("de-DE")}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      fontSize: 11,
                      color: "#999",
                      fontFamily: "monospace",
                    }}
                  >
                    {p.stripe_session_id?.slice(0, 20)}…
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
