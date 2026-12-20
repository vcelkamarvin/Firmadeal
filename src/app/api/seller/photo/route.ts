import { db, owner, reply } from "@/lib/sellerServer";
import { cleanPhoto } from "@/lib/cleanPhoto";
import { maxBytes } from "@/lib/photoEnvelope";
export async function POST(req: Request) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL;
  if (
    process.env.VERCEL ||
    process.env.NEXT_PUBLIC_FD_PHOTO_DEMO !== "local" ||
    !origin ||
    !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin) ||
    req.headers.get("host") !== new URL(origin).host
  )
    return reply({}, 404);
  if (req.headers.get("origin") !== origin) return reply({}, 403);
  const uid = await owner();
  if (!uid) return reply({}, 401);
  const id = req.headers.get("x-draft"),
    rev = req.headers.get("x-revision");
  const size = Number(req.headers.get("content-length"));
  if (!req.body || !Number.isSafeInteger(size) || size < 24 || size > maxBytes)
    return reply({}, 413);
  if (!id || !rev) return reply({}, 400);
  const { data, error } = await db()
    .from("seller_orders")
    .select("id")
    .eq("owner", uid)
    .eq("id", id)
    .eq("revision", rev)
    .eq("state", "draft")
    .maybeSingle();
  if (error || !data) return reply({}, 409);
  const reader = req.body.getReader();
  const raw = Buffer.alloc(size);
  try {
    let offset = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.length > size) {
        await reader.cancel();
        return reply({}, 413);
      }
      raw.set(value, offset);
      offset += value.length;
    }
    if (offset !== size) return reply({}, 400);
    const clean = await cleanPhoto(raw, req.headers.get("content-type") ?? "");
    clean.fill(0);
    // A random receipt for this check only. No object store or retrieval route.
    return reply({ checkId: crypto.randomUUID() });
  } catch {
    return reply({}, 422);
  } finally {
    raw.fill(0);
  }
}
