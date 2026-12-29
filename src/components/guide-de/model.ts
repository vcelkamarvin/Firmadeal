// Source snapshot, not transaction records: DUB KMU Multiples Q4/2026,
// published 21 December 2026, Micro-Cap (annual turnover < EUR 5m).
export const DUB_SOURCE = "https://www.dub.de/de/kmu-multiples/";
export const KFW_STUDY = "https://www.kfw.de/%C3%9Cber-die-KfW/Newsroom/Aktuelles/News-Details_876800.html";
export const KFW_FINANCE = "https://www.kfw.de/inlandsfoerderung/Unternehmen/Gr%C3%BCndung-und-Nachfolge/F%C3%B6rderprodukte/ERP-F%C3%B6rderkredit-Gr%C3%BCndung-und-Nachfolge-%28077%29/";
export const IHK_CHECKLIST = "https://www.ihk.de/halle/ihr-unternehmen-unsere-serviceangebote/nachfolge/checkliste-unternehmensuebergabe-5432930";

export const sectors = [
  { id: "automotive", label: "Fahrzeugbau / Automotive", low: 2.7, high: 4.2 },
  { id: "machinery", label: "Maschinen- und Anlagenbau", low: 3.5, high: 4.8 },
  { id: "construction", label: "Bau / Handwerk", low: 3.6, high: 4.9 },
  { id: "services", label: "Unternehmensnahe Dienstleistungen", low: 3.6, high: 5.2 },
  { id: "facility", label: "Immobiliendienstleistungen / Facility Management", low: 4.1, high: 5.2 },
  { id: "it", label: "IT-Services / Systemhäuser", low: 5.1, high: 6.6 },
] as const;

export function valueRange(ebitda: number, sector: (typeof sectors)[number]) {
  if (!Number.isFinite(ebitda) || ebitda < 0) throw new RangeError("EBITDA");
  return { low: Math.round(ebitda * sector.low), high: Math.round(ebitda * sector.high) };
}

// Simple, fully amortising loan with monthly payments; not a KfW loan quote.
export function annualDebtService(principal: number, ratePercent: number, years: number) {
  if (![principal, ratePercent, years].every(Number.isFinite) ||
      principal < 0 || ratePercent < 0 || years <= 0 || !Number.isInteger(years * 12)) {
    throw new RangeError("Financing assumptions");
  }
  const n = years * 12;
  const r = ratePercent / 1200;
  return r === 0 ? principal / years : (principal * r / (-Math.expm1(-n * Math.log1p(r)))) * 12;
}

export const financeAssumptions = { costsAndReserve: 50000, ratePercent: 6, years: 10, annualBuffer: 15000 } as const;

export function buyerModel(price: number, equity: number, cash: number) {
  if (![price, equity, cash].every(Number.isFinite) ||
      price < 0 || equity < 0 || equity > price + financeAssumptions.costsAndReserve || cash < 0) {
    throw new RangeError("Purchase assumptions");
  }
  const { costsAndReserve, ratePercent, years, annualBuffer } = financeAssumptions;
  const loan = price + costsAndReserve - equity;
  const service = annualDebtService(loan, ratePercent, years);
  const stressCash = cash * 0.8;
  const maxLoan = Math.max(0, cash - annualBuffer) / annualDebtService(1, ratePercent, years);
  // A positive cash-only price is not called sustainable if annual operating
  // cash itself fails the chosen buffer.
  const maxPrice = cash < annualBuffer ? null : Math.max(0, equity + maxLoan - costsAndReserve);
  return { loan, service, remaining: cash - service, stressRemaining: stressCash - service, maxPrice };
}
