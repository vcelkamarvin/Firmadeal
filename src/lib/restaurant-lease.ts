export function leaseImpact(current: string, proposed: string, earnings: string) {
  const rent = /^\d{1,7}$/;
  if (!rent.test(current) || !rent.test(proposed) || !/^-?\d{1,8}$/.test(earnings)) return null;
  const before = Number(current) * 12;
  const after = Number(proposed) * 12;
  const delta = before - after;
  return { before, after, delta, earnings: Number(earnings) + delta };
}
