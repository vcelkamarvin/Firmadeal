// Article paths stay stable. Fragment links point straight to each worksheet.
export const blogTools = [
  {
    slug: "restaurant-verkaufen-gastronomie-bewertung-ablauf",
    id: "pacht-check",
    label: "Restaurant · Pacht-Check",
    title: "Restaurant verkaufen – Wert ermitteln und Pacht prüfen",
    description: "Wie verändert eine neue Pacht den Ertrag Ihres Restaurants? Vergleichen Sie zwei Beträge und drucken Sie die Fragen für das Übergabegespräch aus.",
    sellerCategory: "Gastronomie",
  },
  {
    slug: "fitnessstudio-verkaufen-bewertung-ablauf",
    id: "mitglieder-check",
    label: "Fitnessstudio · Mitglieder-Check",
    title: "Fitnessstudio verkaufen – Mitglieder und Beiträge prüfen",
    description: "Berechnen Sie, wie sich auslaufende Verträge auf die Monatsbeiträge auswirken. So bereiten Sie die Zahlen für den Studioverkauf vor.",
    sellerCategory: "Dienstleistungen",
  },
  {
    slug: "physiotherapie-praxis-verkaufen-nachfolge-ohne-makler",
    id: "praxis-check",
    label: "Physiotherapie · Praxis-Check",
    title: "Physiotherapie-Praxis verkaufen – Übergabe ohne Makler",
    description: "Wie viele Behandlungsstunden bleiben nach der Praxisübergabe? Prüfen Sie die Kapazität pro Woche und drucken Sie Ihre Fragen für die Nachfolge aus.",
    sellerCategory: "Gesundheit",
  },
] as const;

export const blogToolFor = (slug: string) => blogTools.find(tool => tool.slug === slug);
export const blogToolsUpdated = "2026-12-30";
