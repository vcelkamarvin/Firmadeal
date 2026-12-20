export function listingPhotos(images: unknown): string[] {
  const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!Array.isArray(images) || !storage) return [];
  const prefix = new URL("/storage/v1/object/public/listing-images/", storage).href;
  const photos = new Set<string>();
  for (const image of images) {
    if (typeof image !== "string" || !image.startsWith(prefix)) continue;
    const filename = image.slice(prefix.length);
    if (/^[A-Za-z0-9._-]+\.(jpe?g|png|webp|gif)$/i.test(filename)) photos.add(image);
    if (photos.size === 12) break;
  }
  return [...photos];
}
