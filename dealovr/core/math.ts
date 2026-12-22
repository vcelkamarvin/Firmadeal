import { monthlyPayment } from "../shared/firmadeal-model.ts";

/** One working owner, fixed-rate loans and a full year of payments.
 * Money is rounded to cents at the input and individual payment boundaries. */
export function acquire(
  price: number,
  sde: number,
  down = price * 0.25,
  rate = 9,
  years = 10,
  seller = 0,
  sellerRate = 6,
  sellerYears = 5,
  costs = 0,
  capital = 0,
  salary = 0,
  capex = 0,
  otherDebtMonthly = 0,
  fees = 0,
) {
  const money = [
    price,
    sde,
    down,
    seller,
    costs,
    capital,
    salary,
    capex,
    otherDebtMonthly,
    fees,
  ];
  if (
    money.some((n) => !Number.isFinite(n) || n < 0 || n > 1e11) ||
    [rate, sellerRate].some((n) => !Number.isFinite(n) || n < 0 || n > 100) ||
    [years, sellerYears].some((n) => !Number.isInteger(n) || n < 1 || n > 100)
  )
    return null;
  const cents = (n: number) => Math.round(n * 100);
  const [
    purchase,
    earnings,
    deposit,
    note,
    expenses,
    working,
    manager,
    maintenance,
    other,
    financing,
  ] = money.map(cents);
  const borrowed = purchase - deposit - note;
  if (purchase === 0 || borrowed < 0) return null;
  const paymentCents =
    Math.round(monthlyPayment(borrowed, rate, years * 12)!) +
    Math.round(monthlyPayment(note, sellerRate, sellerYears * 12)!) +
    other;
  const initialCents = deposit + working + expenses + financing;
  const available = earnings - manager - maintenance;
  const annualCents = available - paymentCents * 12;
  return {
    bank: borrowed / 100,
    payment: paymentCents / 100,
    debt: (paymentCents * 12) / 100,
    initial: initialCents / 100,
    annual: annualCents / 100,
    monthly: annualCents / 1200,
    roi: initialCents ? (annualCents / initialCents) * 100 : null,
    dscr: paymentCents ? available / (paymentCents * 12) : null,
    payback:
      annualCents > 0 && initialCents ? initialCents / annualCents : null,
  };
}
export const benchmarks: Record<string, [number, number, number, string]> = {
  "Coffee shops": [1.5, 2, 2.55, "coffee-shops-cafes"],
  HVAC: [1.99, 2.58, 3.33, "hvac"],
  Cleaning: [1.57, 2.07, 2.66, "cleaning-janitorial"],
};
