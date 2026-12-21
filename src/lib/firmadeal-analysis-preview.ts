import { sectorOverview } from "@/lib/firmadeal-sectors";

export function previewListingAnalysis(category: string, description: string) {
  const sector = sectorOverview(category);
  return {
    summary: sector.text,
    businessModel: [] as string[],
    transferPoints: [sector.check],
    risks: [] as string[],
    questions: [description.trim().length < 40
      ? "Welche Leistungen bieten Sie an und welche davon bringen regelmäßig Einnahmen?"
      : "Welche Einnahmen kommen aus laufenden Verträgen oder wiederkehrenden Aufträgen?",
      "Welche Aufgaben übernimmt die bisherige Inhaberin oder der bisherige Inhaber persönlich?"],
  };
}
