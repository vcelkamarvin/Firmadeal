import { uuid } from "@/lib/firmadeal-input";

export const sellerPhotoLimit = 12;
export const sellerPhotoInputLimit = 4_000_000;
export const sellerPhotoBucket = "listing-draft-photos";

export function sellerPhotoUrl(listing:string,image:string) {
  return `/api/listing-photos/${listing}/${image}`;
}

export function sellerPhotoId(src:string,listing?:string) {
  const match = /^\/api\/listing-photos\/([^/]+)\/([^/]+)$/.exec(src);
  return match && uuid.test(match[1]) && uuid.test(match[2]) && (!listing || listing === match[1]) ? match[2] : null;
}

export type SellerPhoto = { id:string; src:string } | { id:string; file:Blob; name:string };

export function sellerPhotoEntries(images: string[]) {
  return images.map(src => ({id:sellerPhotoId(src) ?? src,src}));
}
