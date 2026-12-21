import archive from "@/data/firmadeal/archive-analysis-v2.json";
import type { Business } from "@/lib/firmadeal-catalog";
import { previewListingAnalysis } from "@/lib/firmadeal-analysis-preview";
export { previewListingAnalysis };

export type ListingChart = {
  id: string;
  label: string;
  geography: string;
  geoCode: string;
  unit: string;
  format: "count" | "percent";
  points: { label: string; value: number }[];
  source: string;
  sourceUrl: string;
  context: string;
  notes?: string;
};

type ListingAnalysis = ReturnType<typeof previewListingAnalysis> & {
  shortTitle?: string;
  charts: ListingChart[];
  warnings: string[];
  sources: { label: string; url: string }[];
  asOf: string;
  kind: "reviewed" | "availability" | "owner-approved";
};

const bremenId = "dad2c5f0-a2cc-4d29-81eb-5423389a239d";
const erfurtId = "8b8c23db-29e5-45cb-aca7-1ca7348d6896";
const logisticsId = "47c7ca9c-251b-4003-83e1-07cbb2c57a28";

const pilotCharts: Record<string, ListingChart[]> = {
  [bremenId]: [{
    id: "bremen-arbeitslosenquoten",
    label: "Arbeitslosenquote im November 2026",
    geography: "Stadt und Land Bremen",
    geoCode: "DE-HB",
    unit: "%",
    format: "percent",
    points: [{ label: "Stadt Bremen", value: 10.4 }, { label: "Land Bremen", value: 10.9 }],
    source: "Statistik der Bundesagentur für Arbeit, Arbeitsmarktreport, Seite 17",
    sourceUrl: "https://www.arbeitsagentur.de/vor-ort/datei/arbeitsmarktreport_bl_bremen_ba289545.pdf#page=17",
    context: "Für die Übergabe des Salons ist entscheidend, ob das bestehende Team bleibt und ob sich offene Stellen mit passender Qualifikation besetzen lassen.",
    notes: "Die Quote bezieht sich auf alle zivilen Erwerbspersonen. Die Statistik weist an dieser Stelle keine Zahlen für das Friseurhandwerk in Schwachhausen aus.",
  }],
  [erfurtId]: [{
    id: "erfurt-uebernachtungen",
    label: "Gästeübernachtungen in Erfurt",
    geography: "Stadt Erfurt",
    geoCode: "16051",
    unit: "Übernachtungen",
    format: "count",
    points: [{ label: "2023", value: 992481 }, { label: "2024", value: 1081333 }, { label: "2025", value: 1135646 }],
    source: "Thüringer Landesamt für Statistik, Beherbergung in der Stadt Erfurt",
    sourceUrl: "https://statistik.thueringen.de/DatenBank/portrait.asp?TabelleID=kr000803&auswahl=krf&nr=51",
    context: "2025 wurden rund 5 % mehr Übernachtungen gezählt als 2024. Für das Geschäft an der Krämerbrücke lohnt es sich, Monatserlöse und den Anteil von Laufkundschaft beim Warenverkauf zu prüfen. Der Reparaturservice kann einen anderen Kundenkreis haben.",
    notes: "Amtliche Beherbergungsstatistik für das Stadtgebiet. Tagesgäste und Umsätze einzelner Geschäfte werden hier nicht erfasst.",
  }],
  [logisticsId]: [{
    id: "sh-wanderungssaldo",
    label: "Wanderungssaldo über die Landesgrenze",
    geography: "Schleswig-Holstein",
    geoCode: "DE-SH",
    unit: "Personen",
    format: "count",
    points: [{ label: "2024", value: 23578 }, { label: "2025", value: 17807 }],
    source: "Statistikamt Nord, Wanderungen in Schleswig-Holstein 2025, Seite 5",
    sourceUrl: "https://www.statistik-nord.de/fileadmin/Dokumente/A_III_1_j_25_SH.pdf#page=5",
    context: "2025 blieb der Saldo positiv und sank gegenüber 2024. Für den Umzugsbetrieb sind tatsächliche Anfragen nach Gebiet, Auftragsgröße und Auslastung der Fahrzeuge aussagekräftiger.",
    notes: "Der Saldo ist die Differenz zwischen Zu- und Fortzügen über die Landesgrenze. Gewerbliche Umzugsaufträge und Umzüge innerhalb des Landes werden damit nicht gemessen.",
  }],
};

const archiveNotes = new Map(archive.map(note => [note.id, note]));
const dataAsOf = "2026-12-21";

export function archiveReviewNotes(id: string, version: string) {
  const note = archiveNotes.get(id);
  return note && Date.parse(note.version) === Date.parse(version) ? note : null;
}

export function getListingAnalysis(item: Business): ListingAnalysis {
  const note = item.archived ? archiveReviewNotes(item.id, item.updated_at) : null;
  if (!note) {
    const preview = previewListingAnalysis(item.category, item.description ?? "");
    const sections = !item.archived && Array.isArray(item.analysis_sections) ? item.analysis_sections : [];
    return {
      ...preview,
      summary: sections.includes("summary") ? preview.summary : "",
      transferPoints: sections.includes("transferPoints") ? preview.transferPoints : [],
      questions: !sections.length || sections.includes("questions") ? preview.questions : [],
      charts: [],
      warnings: sections.length ? [] : ["Für den konkreten Betrieb liegt hier noch keine individuelle Analyse vor."],
      sources: [],
      asOf: dataAsOf,
      kind: sections.length ? "owner-approved" : "availability",
    };
  }

  const charts = pilotCharts[item.id] ?? [];
  const warnings = ["Die Einordnung bezieht sich auf das frühere Inserat. Die heutige Verfügbarkeit ist unbestätigt."];
  if (!item.revenue_range) warnings.push("Ein belastbarer Jahresumsatz ist im öffentlich sichtbaren Inserat nicht angegeben.");
  if (!charts.length) warnings.push("Für diese Einordnung wurde keine passende lokale Zeitreihe verifiziert.");
  const sources = [{ label: "Ursprüngliches Inserat", url: `/listings/${item.id}#originalbeschreibung` }];
  for (const chart of charts) sources.push({ label: chart.source, url: chart.sourceUrl });
  return {
    shortTitle: note.shortTitle,
    summary: note.summary,
    businessModel: [note.model],
    transferPoints: [note.risk],
    risks: [note.risk],
    questions: note.questions,
    charts, warnings, sources,
    asOf: dataAsOf,
    kind: "reviewed",
  };
}
