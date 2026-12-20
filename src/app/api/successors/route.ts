import { normalize } from "@/lib/successors";
import { db, owner, reply, validOrigin } from "@/lib/sellerServer";

const cols =
  "id,revision,state,sector,country,region,lo,hi,experience,horizon,intent,preserve,management";
export async function GET() {
  const uid = await owner();
  if (!uid) return reply({}, 401);
  const { data, error } = await db()
    .from("successors")
    .select(cols)
    .eq("owner", uid)
    .maybeSingle();
  return error ? reply({}, 503) : reply({ profile: data });
}
export async function POST(req: Request) {
  if (!validOrigin(req)) return reply({}, 403);
  const b = await req.json().catch(() => null);
  if (!b) return reply({}, 400);
  if (b.action === "search") {
    try {
      const f = normalize(b.filter, true);
      if (!Number.isInteger(b.page) || b.page < 0 || b.page > 10000)
        return reply({}, 400);
      const advanced = !!(f.horizon || f.intent || f.management);
      const { data, error } = await db().rpc(
        advanced ? "filter_successors" : "find_successors",
        {
          ...(advanced
            ? {
                timing: f.horizon,
                plan_type: f.intent,
                leadership: f.management,
              }
            : {}),
          s: f.sector,
          c: f.country,
          r: f.region,
          low_eur: f.lo,
          high_eur: f.hi,
          unknown_ok: b.unknown === true,
          pg: b.page,
        },
      );
      return error
        ? reply({}, 503)
        : reply({ items: data.slice(0, 12), more: data.length > 12 });
    } catch {
      return reply({}, 400);
    }
  }
  if (typeof b.id === "string" && b.id.startsWith("demo-"))
    return reply({}, 400);
  const uid = await owner();
  if (!uid) return reply({}, 401);
  const client = db();
  if (b.action === "inbox") {
    if (!Number.isInteger(b.page) || b.page < 0 || b.page > 10000)
      return reply({}, 400);
    const { data, error } = await client.rpc("contact_box", {
      actor: uid,
      pg: b.page,
    });
    return error
      ? reply({}, 503)
      : reply({ items: data.slice(0, 20), more: data.length > 20 });
  }
  if (
    ["accepted", "declined", "withdraw"].includes(b.action) &&
    typeof b.ticket === "string"
  ) {
    const { data, error } = await client.rpc("decide_contact", {
      actor: uid,
      request_id: b.ticket,
      answer: b.action,
    });
    return data && !error ? reply({ ok: true }) : reply({}, 409);
  }
  if (b.action === "contact" && b.consent === true && b.inboxConsent === true) {
    const { data, error } = await client.rpc("request_contact", {
      who: uid,
      profile: b.id,
    });
    return data && !error ? reply({ ok: true }) : reply({}, 409);
  }
  if (b.action === "cancel") {
    const { error } = await client
      .from("contact_intents")
      .delete()
      .eq("requester", uid)
      .eq("target", b.id);
    return reply({}, error ? 409 : 200);
  }
  const table = client.from("successors");
  const rev = crypto.randomUUID();
  const scope = { owner: uid, revision: b.revision };
  if (b.action === "revoke" && b.revision) {
    const { error } = await table.delete().match(scope).select("id").single();
    return reply({ profile: null }, error ? 409 : 200);
  }
  if (b.action === "hide" && b.revision) {
    const { data, error } = await table
      .update({ state: "hidden", consent_at: null, revision: rev })
      .match(scope)
      .select(cols)
      .single();
    return error ? reply({}, 409) : reply({ profile: data });
  }
  if (b.action === "publish" && b.consent === true && b.revision) {
    const { data, error } = await table
      .update({
        state: "published",
        consent_at: new Date().toISOString(),
        revision: rev,
      })
      .match(scope)
      .eq("state", "draft")
      .select(cols)
      .single();
    return error ? reply({}, 409) : reply({ profile: data });
  }
  if (b.action !== "save") return reply({}, 400);
  try {
    const fields = {
      ...normalize(b.fields),
      state: "draft",
      consent_at: null,
      revision: rev,
    };
    const q = b.revision
      ? table.update(fields).match(scope)
      : table.insert({ ...fields, owner: uid });
    const { data, error } = await q.select(cols).single();
    return error ? reply({}, 409) : reply({ profile: data });
  } catch {
    return reply({}, 400);
  }
}
