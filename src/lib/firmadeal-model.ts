export type ValuationYear = {ebitda:number;expense:number;income:number;ownerPaid:number;ownerMarket:number;rentPaid:number;rentMarket:number};

export function normalizedEbitda(year: ValuationYear) {
  return year.ebitda + year.expense - year.income + year.ownerPaid - year.ownerMarket + year.rentPaid - year.rentMarket;
}

export function median(values:number[]) {
  const sorted = [...values].sort((a,b) => a-b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length/2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2;
}

export function valuation(ebitda:number, low:number, high:number, debt:number|null, cash:number|null, assets:number) {
  if (!Number.isFinite(ebitda) || ebitda <= 0 || !Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high < low) return null;
  const multiples = [low,(low+high)/2,high];
  const enterprise = [ebitda*low,ebitda*high];
  const equity = debt === null || cash === null ? null : enterprise.map(value => value-debt+cash+assets);
  return {multiples,enterprise,equity,sensitivity:[.85,1,1.15].map(factor => multiples.map(m => ebitda*factor*m))};
}

export function monthlyPayment(amount:number, annualRate:number, months:number) {
  if (months < 1 || amount < 0 || annualRate < 0) return null;
  const rate = annualRate/1200;
  return rate ? amount*rate / -Math.expm1(-months*Math.log1p(rate)) : amount/months;
}

export function commission(price:number, percent:number, floor:number, fixed:number, vat:number) {
  return (Math.max(price * percent/100,floor)+fixed)*(1+vat/100);
}
