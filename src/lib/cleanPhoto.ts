import sharp from "sharp";
import { dimensions, envelope } from "./photoEnvelope";
export async function cleanPhoto(raw: Buffer, mime: string) {
  const format = envelope(raw, mime);
  const image = sharp(raw, { limitInputPixels: 12000000, failOn: "warning" });
  const info = await image.metadata();
  dimensions(info.width, info.height);
  if (info.format !== format || (info.pages ?? 1) !== 1) throw Error();
  return image
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp()
    .toBuffer();
}
