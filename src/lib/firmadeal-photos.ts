import { sellerPhotoId } from "./seller-media";

export function listingPhotos(images: unknown, archived=false): string[] {
  const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!Array.isArray(images)) return [];
  const prefix = storage ? new URL("/storage/v1/object/public/listing-images/", storage).href : null;
  const photos = new Set<string>();
  for (const image of images) {
    if (typeof image !== "string") continue;
    if (!archived && sellerPhotoId(image)) photos.add(image);
    else if (prefix && image.startsWith(prefix) && /^[A-Za-z0-9._-]+\.(jpe?g|png|webp|gif)$/i.test(image.slice(prefix.length))) photos.add(image);
    else if (archived && /^https:\/\/images\.unsplash\.com\/photo-[a-z0-9-]+(?:\?[^#]*)?$/i.test(image)) photos.add(image);
    if (photos.size === 12) break;
  }
  return [...photos];
}
