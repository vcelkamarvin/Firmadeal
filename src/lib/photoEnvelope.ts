export const maxBytes = 3 * 1024 * 1024;
export function dimensions(w: number, h: number) {
  if (Math.min(w, h) < 64 || Math.max(w, h) > 4096 || w * h > 12_000_000)
    throw Error();
}
export function envelope(b: Uint8Array, mime: string) {
  if (b.length > maxBytes || b.length < 24) throw Error();
  const v = new DataView(b.buffer, b.byteOffset, b.length);
  const tag = (i: number, t: string) =>
    Array.from(t).every((c, j) => b[i + j] === c.charCodeAt(0));
  if (
    mime === "image/jpeg" &&
    v.getUint16(0) === 0xffd8 &&
    b[2] === 255 &&
    v.getUint16(b.length - 2) === 0xffd9
  ) {
    for (let i = 2; i < b.length;) {
      if (b[i++] !== 255) throw Error();
      while (b[i] === 255) i++;
      const marker = b[i++];
      if ([192, 193, 194].includes(marker)) {
        dimensions(v.getUint16(i + 5), v.getUint16(i + 3));
        return "jpeg";
      }
      const length = v.getUint16(i);
      if (length < 2 || marker === 218) throw Error();
      i += length;
    }
  }
  if (mime === "image/png" && tag(0, "\x89PNG\r\n\x1a\n") && tag(12, "IHDR")) {
    dimensions(v.getUint32(16), v.getUint32(20));
    for (let i = 8; i < b.length;) {
      if (tag(i + 4, "acTL") || tag(i + 4, "fcTL") || tag(i + 4, "fdAT"))
        throw Error();
      if (tag(i + 4, "IEND") && i + 12 === b.length) return "png";
      i += v.getUint32(i) + 12;
    }
  }
  if (
    mime === "image/webp" &&
    tag(0, "RIFF") &&
    tag(8, "WEBP") &&
    v.getUint32(4, true) + 8 === b.length
  ) {
    let frames = 0,
      i = 12;
    while (i < b.length) {
      const n = v.getUint32(i + 4, true),
        p = i + 8;
      if (tag(i, "ANIM") || tag(i, "ANMF") || (tag(i, "VP8X") && b[p] & 2))
        throw Error();
      if (tag(i, "VP8X"))
        dimensions(
          (v.getUint32(p + 4, true) & 0xffffff) + 1,
          (v.getUint32(p + 7, true) & 0xffffff) + 1,
        );
      if (tag(i, "VP8 ")) {
        dimensions(
          v.getUint16(p + 6, true) & 16383,
          v.getUint16(p + 8, true) & 16383,
        );
        frames++;
      }
      if (tag(i, "VP8L")) {
        const bits = v.getUint32(p + 1, true);
        dimensions((bits & 16383) + 1, ((bits >>> 14) & 16383) + 1);
        frames++;
      }
      i += 8 + n + (n % 2);
    }
    if (i === b.length && frames === 1) return "webp";
  }
  throw Error();
}
