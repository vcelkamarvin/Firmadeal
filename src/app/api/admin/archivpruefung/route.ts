import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return NextResponse.json({error: "Kein Zugriff."}, {status: admin.status});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error: "Vorübergehend nicht verfügbar."}, {status: 503});
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !uuid.test(body.id) || typeof body.confirmedAt !== "string" ||
      !Number.isFinite(Date.parse(body.confirmedAt)) || body.rights !== true || body.recipient !== true) {
    return NextResponse.json({error: "Die Prüfbestätigungen fehlen."}, {status: 400});
  }
  const { data, error } = await db.rpc("firmadeal_activate_archive", {p_listing: body.id, p_admin: admin.user.id, p_confirmed_at: body.confirmedAt});
  if (error) return NextResponse.json({error: "Die Freigabe konnte nicht gespeichert werden."}, {status: 503});
  if (data === "activated") return NextResponse.json({ok: true});
  const reason = data === "entitlement" ? "Für das Inserat ist keine gültige Zahlung hinterlegt."
    : data === "operation" ? "Die Art der Übergabe muss zunächst geprüft werden."
    : "Die Bestätigung ist unvollständig, abgelaufen oder gehört zu einer anderen Version.";
  return NextResponse.json({error: reason}, {status: 409});
}
