const sectorNotes:Record<string,{text:string;check:string}> = {
  "Handwerk":{text:"Aufträge, wiederkehrender Service und die Auslastung des Teams bestimmen den Betriebsalltag.",check:"Prüfen Sie Auftragsbestand, Teamstruktur, Werkzeuge und welche Aufgaben der bisherige Inhaber übernimmt."},
  "Produktion":{text:"Materialfluss, Maschinenauslastung und Liefertermine prägen einen Fertigungsbetrieb.",check:"Prüfen Sie den Zustand der Anlagen, Investitionsbedarf, Rahmenaufträge und die Abhängigkeit von einzelnen Kunden."},
  "Dienstleistungen":{text:"Bei Dienstleistern hängen laufende Aufträge oft an Kundenverträgen und eingespielten Teams.",check:"Prüfen Sie Vertragslaufzeiten, wiederkehrende Umsätze, Auslastung und die Übergabe der Ansprechpartner."},
  "Einzelhandel":{text:"Das Geschäft wird von Standort, Sortiment und Warenumschlag geprägt.",check:"Prüfen Sie Mietvertrag, Lagerbestand, saisonale Umsätze und die Lieferantenbeziehungen."},
  "Gastronomie":{text:"In Küche und Service greifen Einkauf, Personalplanung und tägliche Auslastung ineinander.",check:"Prüfen Sie Lage, Mietdauer, Ausstattung und saisonalen Verlauf, bevor Sie die Zahlen vergleichen."},
  "IT & Tech":{text:"Der laufende Betrieb hängt von technischen Zugängen, dokumentiertem Wissen und zuverlässiger Kundenbetreuung ab.",check:"Prüfen Sie Wartungsverträge, Lizenzrechte, die technische Dokumentation und Schlüsselrollen im Team."},
  "Gesundheit":{text:"Der Betrieb stützt sich auf qualifiziertes Personal, feste Abläufe und regelmäßige Betreuung.",check:"Prüfen Sie Personalstruktur, Räumlichkeiten, Auslastung und welche Aufgaben beim bisherigen Inhaber liegen."},
  "Immobilien":{text:"Verwaltung und Dienstleistungen stützen sich häufig auf laufende Mandate und klar dokumentierte Abläufe.",check:"Prüfen Sie Bestand, Vertragslaufzeiten und die Abhängigkeit von einzelnen Mandaten."},
  "E-Commerce":{text:"Sortiment, Liefersicherheit und die Kosten der Kundengewinnung wirken sich direkt auf den Betrieb aus.",check:"Prüfen Sie Verkaufsplattformen, Retouren, Lagerbestand, Lieferanten sowie eigenes und bezahltes Marketing."},
  "Bildung":{text:"Ein Bildungsbetrieb bündelt Angebot, Lehrkräfte und die Organisation von Kursen.",check:"Prüfen Sie Kursauslastung, Vertragslaufzeiten, Standort und die Verfügbarkeit der Lehrkräfte."},
  "Transport & Logistik":{text:"Tourenplanung, Fahrzeugauslastung und wiederkehrende Aufträge bestimmen den täglichen Betrieb.",check:"Prüfen Sie Flottenzustand, Leasingverträge, Kundenkonzentration und den Einsatzplan."},
  "Finanzen & Versicherung":{text:"Kundenbeziehungen und wiederkehrende Bestandsbetreuung bilden oft die Grundlage des Betriebs.",check:"Prüfen Sie Vertragsbestand, Bindung der Kunden an den bisherigen Inhaber und die Übergabe der Betreuung."},
  "Medien & Marketing":{text:"Projektgeschäft und laufende Kundenbetreuung erfordern unterschiedliche Kapazitäten.",check:"Prüfen Sie laufende Verträge, Projektmargen, Nutzungsrechte und die Rolle wichtiger Mitarbeitender."},
  "Landwirtschaft":{text:"Flächen, Maschinen und jahreszeitliche Abläufe prägen die Planung.",check:"Prüfen Sie Flächenzugang, Maschinenzustand, Absatzverträge und den Kapitalbedarf über die Saison."},
  "Energie":{text:"Der Betrieb hängt von technischer Verfügbarkeit, Instandhaltung und laufenden Vereinbarungen ab.",check:"Prüfen Sie Anlagenzustand, Servicevereinbarungen, geplante Investitionen und die Einsatzplanung."},
};

export function sectorOverview(name:string) {
  return sectorNotes[name] ?? {
    text:"Für eine Übernahme sind die laufenden Abläufe, Kundenbeziehungen und die Aufgaben des Inhabers entscheidend.",
    check:"Klären Sie wiederkehrende Einnahmen, Schlüsselrollen im Team und anstehende Investitionen.",
  };
}
