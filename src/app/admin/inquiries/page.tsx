export const dynamic = "force-dynamic";

import { createClient } from "@supabase/supabase-js";
import { money } from "@/lib/firmadeal-format";

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export default async function AdminInquiries() {
  const supabase = adminClient();

  const { data: inquiries } = await supabase
    .from("inquiries")
    .select("id,sender_name,sender_email,sender_phone,offer_amount,offer_currency,message,created_at,listing_id,inquiry_type,listings(title,city)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Anfragen ({inquiries?.length ?? 0})</h1>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {(inquiries ?? []).map((inq) => (
          <div key={inq.id} style={{ background: "white", borderRadius: 10, border: "1px solid #e5e5e5", padding: "16px 20px" }}>
            <div className="admin-inq-header" style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>{inq.sender_name || "Anfrage zum Inserat"}</p>
                <p style={{ fontSize: 12, color: "#999", margin: "2px 0 0" }}>{inq.sender_email || inq.sender_phone}</p>
                {inq.sender_email && inq.sender_phone && <p style={{ fontSize: 12, margin: "2px 0 0" }}>{inq.sender_phone}</p>}
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: 12, color: "#2d5a3d", fontWeight: 600, margin: 0 }}>
                  {(inq.listings as any)?.title?.slice(0, 40)}
                </p>
                <p style={{ fontSize: 11, color: "#999", margin: "2px 0 0" }}>
                  {new Date(inq.created_at).toLocaleDateString("de-DE")} · {inq.inquiry_type==="archive_interest" ? "Archiv · Verfügbarkeit prüfen" : "Inseratsanfrage"}
                </p>
              </div>
            </div>
            {inq.offer_amount && <p style={{fontSize:13, fontWeight:600}}>Preisvorschlag {money(inq.offer_amount,inq.offer_currency??"EUR")}</p>}
            <p style={{ fontSize: 13, color: "#555", margin: 0, lineHeight: 1.5, whiteSpace:"pre-wrap", overflowWrap:"anywhere" }}>{inq.message}</p>
          </div>
        ))}
        {(!inquiries || inquiries.length === 0) && (
          <p style={{ color: "#999", textAlign: "center", padding: 40 }}>Noch keine Anfragen.</p>
        )}
      </div>
    </div>
  );
}
