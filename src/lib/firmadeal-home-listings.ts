const homeListingLimit = 8;

export function selectHomeListings<T extends { id: string; archived?: boolean }>(
  active: readonly T[],
  archive: readonly T[],
): T[] {
  const featured = new Map<string, T>();
  for (const row of [...active, ...archive]) {
    if (featured.has(row.id)) continue;
    featured.set(row.id, row);
    if (featured.size === homeListingLimit) break;
  }
  return [...featured.values()];
}
