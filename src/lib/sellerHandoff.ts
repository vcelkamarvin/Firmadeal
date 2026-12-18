import { CATEGORIES } from "./types";

export const categoryBySlug: Record<string, string> = {
  pflegedienst: "Gesundheit", arztpraxis: "Gesundheit", physiotherapie: "Gesundheit",
  steuerkanzlei: "Dienstleistungen", hotel: "Dienstleistungen", reinigungsfirma: "Dienstleistungen",
  "kfz-werkstatt": "Handwerk", friseursalon: "Handwerk", "elektro-handwerk": "Handwerk",
  baeckerei: "Gastronomie", restaurant: "Gastronomie", "online-shop": "E-Commerce",
  "it-dienstleister": "IT & Tech", logistik: "Transport & Logistik", produktion: "Produktion",
};

// Single use on a client-side navigation. No storage, URL or financial data.
let pending: { category: string; until: number } | undefined;

export function prepareCategory(category?: string) {
  pending = category && CATEGORIES.includes(category)
    ? { category, until: Date.now() + 30_000 }
    : undefined;
}

export function takeCategory() {
  const value = pending;
  pending = undefined;
  return value && value.until > Date.now() ? value.category : undefined;
}
