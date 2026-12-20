import { parseSale, project, complete } from "@/lib/sale";
import { db, owner, reply, validOrigin } from "@/lib/sellerServer";

import { amount, testConfigured } from "@/lib/salePayment";
function quote() {
  return process.env.SELLER_CHECKOUT_MODE === "test-after-reconciliation" &&
    testConfigured()
    ? amount
    : null;
}
const cols = "id,revision,fields,state,retry_needed";
export async function GET() {
  const uid = await owner();
  if (!uid) return reply({}, 401);
  const { data, error } = await db()
    .from("seller_orders")
    .select(cols)
    .eq("owner", uid)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return error
    ? reply({}, 503)
    : reply({
        uid,
        order: data,
        testCents: data?.state === "checkout" ? quote() : null,
      });
}
export async function POST(req: Request) {
  if (!validOrigin(req)) return reply({}, 403);
  const uid = await owner();
  if (!uid) return reply({}, 401);
  const body = await req.json().catch(() => null);
  const fields = parseSale(body?.fields);
  if (!fields || body.uid !== uid) return reply({}, 400);
  const public_data = complete(fields) ? project(fields) : null;
  const table = db().from("seller_orders");
  const query = body.id
    ? table
        .update({ fields, public_data, revision: crypto.randomUUID() })
        .eq("owner", uid)
        .eq("state", "draft")
        .eq("id", body.id)
        .eq("revision", body.revision)
    : table.insert({ fields, public_data, owner: uid });
  const { data, error } = await query.select(cols).single();
  return error
    ? reply({}, 409)
    : reply({
        order: data,
        testCents: body.recap === true && public_data ? quote() : null,
      });
}
