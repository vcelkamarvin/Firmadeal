export const SITE = "https://www.firmadeal.de";
export const BANNED_PHRASES = [
  "Deutschlands #1",
  "führender Marktplatz",
  "garantiert",
  "100% sicher",
  "in nur wenigen Klicks",
  "revolutionär",
  "16.000",
  "€2,3 Mrd",
];
export const sources = [
  "https://www.ihk.de/schleswig-holstein/starthilfe/unternehmensnachfolge/berechnung-untwert-1359522",
  "https://www.ihk.de/berlin/service-und-beratung/unternehmensnachfolge/unternehmenswert-2264536",
  "https://www.ihk.de/heilbronn-franken/produktmarken/gruendung-foerderung/unternehmensnachfolge/unternehmensbewertung-5887208",
  "https://www.ihk.de/meo/produktmarken/unternehmensfoerderung/nachfolge/unternehmenswertermittlung-6402118",
  "https://www.frankfurt-main.ihk.de/hauptnavigation/gruendung-und-foerderung/unternehmensnachfolge/wirtschaftliche-vorbereitung-5193506",
];

export function brief(topic, evidence) {
  return `Schreibe einen eigenständigen deutschen Fachbeitrag für Inhaber kleiner Betriebe vor dem Verkauf in Deutschland.
Thema und Suchabsicht: ${JSON.stringify(topic)}
Siezen, klar und präzise. Schreiben Sie idiomatische vollständige Sätze. Beginnen Sie den Markdown mit einem konkreten Absatz, vor der ersten Überschrift. Keine pauschalen Aussagen über typische Betriebe oder den Verhandlungserfolg. Prüfen Sie beim Rechenbeispiel auch eine abweichende Annahme aus Käufersicht. Beantworte die konkrete Frage in den ersten zwei Sätzen. Zeige einen praktischen Ablauf mit echten Arbeitsschritten, einer Vorlage oder Prüfliste, einer typischen Fehlentscheidung und einer konkreten Alternative. Mindestens 60 Prozent branchenspezifisch. Keine Wiederholungen, Werbesprache oder abstrakten Ratschläge.
Ziel 1500 deutsche Wörter. Schreibe vollständiges Markdown, kein H1 oder HTML. Nach dem Einstieg ## Das Wichtigste in Kürze mit 3–5 Punkten, danach Zwischenüberschriften. Ein Abschnitt ## Rechenbeispiel mit klar fiktiven Annahmen und nachvollziehbaren Rechenschritten, kein Branchenrichtwert. Ende mit ## Häufige Fragen und 4–6 Fragen als ### Frage? jeweils mit einer konkreten Antwort.
Verlinke im passenden Kontext unbedingt [einen vertraulichen Entwurf erstellen](/sell) und [veröffentlichte Angebote vergleichen](/listings) sowie bei Bewertung [Unternehmenswert einschätzen](/unternehmenswert). Ankertext darf variieren.
Nenne Deutschland. Keine Rechts- oder Steuerberatung, Statistiken, Multiplikatoren, Verkaufsversprechen, Preise von Firmadeal, Namen oder Kontaktdaten. Verboten: ${BANNED_PHRASES.join(", ")}.
Verwende mindestens zwei der folgenden IHK-Quellen mit exakten URLs direkt bei den belegten Aussagen als Markdown-Links. Nutze nur Tatsachen, die im Auszug stehen. Eigene Schritte als Empfehlung und Beispiel kennzeichnen. Keine erfundenen Quellen, keine langen Zitate.
${JSON.stringify(evidence)}
Antwort als JSON {"title":"bis 75 Zeichen","slug":"klein-nur-ascii-mit-bindestrichen","excerpt":"bis 160 Zeichen","content":"vollständiger Markdown","summary_cs":"jedna gramaticky správná česká věta k obsahu, do 16 slov","seller_takeaway_cs":"jedna konkrétní česká rada prodejci s příkladem podkladu, do 16 slov","reason_cs":"stručně česky proč je otázka důležitá pro prodejce"}. Keine persönlichen Daten.`;
}
