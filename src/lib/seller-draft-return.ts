export function isSellerDraftReturn(path: string): boolean {
  return /^\/sell(?:[?#]|$)/.test(path);
}
