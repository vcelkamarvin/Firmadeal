// Fixed historical snapshot, not asking prices or a forecast.
// BizBuySell, 2025 Insight Report, full-year closed transactions by subsector.
export const REPORT_URL =
  "https://www.bizbuysell.com/news/bizbuysell-2025-fourth-quarter-insight-report/";
export const SDE_URL =
  "https://www.bizbuysell.com/learning-center/guide/value-business/";
export const MARKET_PERIOD = "January–December 2025";
export const industries = [
  { id: "cleaning", label: "Cleaning businesses", sales: 154, price: 325000, revenue: 424088, cashFlow: 135017, multiple: 2.30 },
  { id: "auto", label: "Auto repair shops", sales: 247, price: 399000, revenue: 894227, cashFlow: 185970, multiple: 2.70 },
  { id: "landscaping", label: "Landscaping services", sales: 211, price: 480000, revenue: 755359, cashFlow: 201392, multiple: 2.56 },
  { id: "restaurant", label: "Restaurants", sales: 1774, price: 225000, revenue: 773498, cashFlow: 126500, multiple: 2.26 },
  { id: "hvac", label: "HVAC businesses", sales: 123, price: 800000, revenue: 1271681, cashFlow: 315225, multiple: 2.80 },
  { id: "it", label: "IT and software services", sales: 44, price: 775000, revenue: 818658, cashFlow: 309062, multiple: 2.99 },
] as const;

export const usd = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.round(value));
export const multiple = (value: number) => value.toFixed(2) + "×";

// Controls clamp bounded user inputs. Clearing a numeric field temporarily
// uses zero, avoiding NaN/Infinity and keeping the calculation transparent.
export function bounded(value: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : 0;
}

export function sellerValue(sde: number, earningsMultiple: number) {
  return sde * earningsMultiple;
}

export function annualPayment(principal: number, annualRate: number, years: number) {
  const months = years * 12;
  const r = annualRate / 1200;
  if (principal <= 0) return 0;
  if (r === 0) return principal / years;
  // expm1/log1p keep the denominator stable when the interest rate is small.
  return (principal * r / -Math.expm1(-months * Math.log1p(r))) * 12;
}

export const buyerDefaults = {
  sde: 220000,
  price: 600000,
  equity: 132000,
  closingUses: 60000,
  annualReserve: 35000,
  ownerPay: 70000,
  buffer: 15000,
  bankRate: 10,
  split: true,
};

export type BuyerInputs = typeof buyerDefaults;

// The guide's illustrative capital stack: 7/8 of financed uses at the
// senior bank terms and 1/8 at seller-note terms, not an SBA policy.
export function buyerModel(input: BuyerInputs) {
  const debt = Math.max(0, input.price + input.closingUses - input.equity);
  const sellerShare = input.split ? 0.125 : 0;
  const bankPrincipal = debt * (1 - sellerShare);
  const sellerPrincipal = debt * sellerShare;
  const bankPayment = annualPayment(bankPrincipal, input.bankRate, 10);
  const sellerPayment = annualPayment(sellerPrincipal, 7, 5);
  const debtService = bankPayment + sellerPayment;
  const baseResidual = input.sde - input.annualReserve - input.ownerPay - debtService;
  const stressResidual = input.sde * 0.8 - input.annualReserve - input.ownerPay - debtService;
  const stressBudget = input.sde * 0.8 - input.annualReserve - input.ownerPay - input.buffer;
  const annualPerDollar =
    annualPayment(1 - sellerShare, input.bankRate, 10) +
    annualPayment(sellerShare, 7, 5);
  const maxDebt = Math.max(0, stressBudget) / annualPerDollar;
  const priceCeiling = Math.max(0, input.equity + maxDebt - input.closingUses);
  return { debt, bankPrincipal, sellerPrincipal, bankPayment, sellerPayment, debtService, baseResidual, stressResidual, priceCeiling, canMeetBufferWithoutDebt: stressBudget >= 0 };
}
