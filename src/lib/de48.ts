import { createDecipheriv, createHash } from "node:crypto";
export function openEdition(file: Buffer, key?: string) {
  if (!key || !/^[0-9a-f]{64}$/.test(key))
    throw Error("Missing 2027 attachment key");
  const a = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(key, "hex"),
    file.subarray(0, 12),
  );
  a.setAuthTag(file.subarray(12, 28));
  const pdf = Buffer.concat([a.update(file.subarray(28)), a.final()]);
  if (
    createHash("sha256").update(pdf).digest("hex") !==
    "f970466431924783dd7ec96cd886f7e1e65fedd74bb5a728c511aaef85f38312"
  )
    throw Error("Unexpected edition");
  return pdf;
}
