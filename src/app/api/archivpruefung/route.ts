import { NextResponse } from "next/server";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request: Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error: "Bitte melden Sie sich mit bestätigter E-Mail-Adresse an."}, {status: 401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error: "Vorübergehend nicht verfügbar."}, {status: 503});
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !uuid.test(body.id) || typeof body.version !== "string" ||
      !Number.isFinite(Date.parse(body.version)) || body.available !== true || body.rights !== true) {
    return NextResponse.json({error: "Bitte bestätigen Sie Verfügbarkeit und Veröffentlichungsrechte."}, {status: 400});
  }
  const { data, error } = await db.rpc("firmadeal_confirm_archive", {p_listing: body.id, p_owner: user.id, p_version: body.version});
  if (error) return NextResponse.json({error: "Die Bestätigung konnte nicht gespeichert werden."}, {status: 503});
  if (data !== "confirmed") return NextResponse.json({error: "Dieser Stand kann nicht bestätigt werden. Bitte laden Sie die Seite neu."}, {status: 409});
  return NextResponse.json({ok: true});
}
