const atlas = "https://www.ifm-bonn.org/fileadmin/data/redaktion/publikationen/daten_und_fakten/dokumente/Daten-und-Fakten-37_2025.pdf";
const businessValue = "https://www.ihk.de/kassel-marburg/hauptnavigation/unternehmensnachfolge/uebergabe/unternehmenswert-4075912";
const trade = "https://www.handwerkskammer.de/";
const sources = {analytics:["IfM Bonn · Unternehmensnachfolgen 2026–2030",atlas], chamber:["Handwerkskammer · Zuständige Kammer finden",trade], company:["IHK · Methoden zur Unternehmensbewertung",businessValue]} satisfies Record<string,[string,string]>;

type Guide = {
  title:string;intro:string; focus:string; example:string; materials:string[];
  sources:[string,string][]; region?:string; sector?:string; atlasCode?:string;
};

export const guideEditedOn = "2026-12-20";

export const guides:Record<string,Guide> = {
  "elektro-shk": {
    title:"Elektro- oder SHK-Betrieb übergeben",sector:"Handwerk",
    intro:"Ein Nachfolger muss neben laufenden Baustellen auch Kundendienst, Qualifikationen und die Einsatzplanung übernehmen können.",
    focus:"Klären Sie früh mit der zuständigen Handwerkskammer, wie die fachliche Betriebsleitung nach der Übergabe organisiert wird. Trennen Sie Wartungsverträge von einmaligen Projektumsätzen und dokumentieren Sie offene Nachträge und Gewährleistungsfälle.",
    example:"Ein SHK-Betrieb übergibt gleichzeitig ein Wartungsportfolio und drei laufende Baustellen. Der Nachfolger erhält je Baustelle einen Stand zu Material, Abschlägen, Nachträgen und Ansprechpersonen. Für das erste Quartal läuft die Einsatzplanung gemeinsam.",
    materials:["Projektliste mit Leistungsstand, offenen Nachträgen und Bürgschaften", "Übersicht der Wartungsverträge, Laufzeiten und Einsatzgebiete", "Qualifikationen und Vertretung in der Betriebsleitung", "Einsatzplanung und Bestand an Fahrzeugen und Werkzeugen"],
    sources:[sources.chamber,sources.company],
  },
  "reinigungsfirma": {
    title:"Reinigungsfirma verkaufen",sector:"Dienstleistungen",
    intro:"Bei der Übergabe zählt, wie dauerhaft Kundenverträge, Objektleitungen und Personalbesetzung gesichert sind.",
    focus:"Trennen Sie Umsatz aus laufender Unterhaltsreinigung von Sonderaufträgen. Listen Sie Vertragslaufzeiten und Kündigungsfristen pro Objekt. Stimmen Sie mit den Objektleitungen ab, wie Schlüssel, Qualitätssicherung und Vertretung übergeben werden.",
    example:"Bringt ein Objekt 28 % des Umsatzes, sollte die Mappe dessen Restlaufzeit und Verlängerungsmechanismus zeigen. Eine zweite Übersicht nennt den Einarbeitungsbedarf und das Risiko einer gleichzeitigen Neuausschreibung mehrerer Objekte.",
    materials:["Umsatz und Deckungsbeitrag pro Objekt", "Vertragslaufzeiten und anstehende Ausschreibungen", "Objektleitungen, Schichtpläne und Vertretungen", "Materialkosten, Geräte, Schlüssel- und Zutrittsverwaltung"],
    sources:[sources.company],
  },
  "kfz-werkstatt": {
    title:"Kfz-Werkstatt übergeben und bewerten",sector:"Handwerk",
    intro:"Werkstattausstattung, Mitarbeitende und der Standort beeinflussen, welcher Betrieb nach der Übergabe fortgeführt werden kann.",
    focus:"Prüfen Sie, wie lange Hebebühnen, Prüfgeräte und Diagnosesoftware weiter genutzt werden können. Trennen Sie die Wirtschaftlichkeit der Werkstatt von der Immobilie. Stellen Sie wiederkehrende Kunden und Flottenverträge gesondert dar.",
    example:"Bei getrenntem Immobilienverkauf ersetzt die Kalkulation eine bisher niedrige interne Miete durch einen marktgerechten Mietansatz. Investitionen in zwei ältere Hebebühnen werden im Finanzierungsszenario separat berücksichtigt.",
    materials:["Anlagenliste mit Alter, Wartung und Ersatzbedarf", "Mietvertrag und geplante Konditionen nach Übergabe", "Auftragsmix nach Inspektion, Reparatur und Flotte", "Mitarbeiterqualifikationen und Übergabe des Kundenstamms"],
    sources:[sources.chamber,sources.company],
  },
  "maschinenbau": {
    title:"Maschinenbaubetrieb zur Nachfolge vorbereiten",sector:"Produktion",
    intro:"Auftragsbestand, Maschinenverfügbarkeit und das Wissen der Schlüsselpersonen gehören früh in die Prüfung.",
    focus:"Teilen Sie Aufträge in bestätigte Bestellungen, Rahmenverträge und unverbindliche Anfragen. Dokumentieren Sie, welche Anlagen Engpässe verursachen und welche Zeichnungen, Programme und Prüfprozesse übergeben werden dürfen.",
    example:"Ein Fertiger mit einem großen Serienkunden stellt die verbleibende Abrufplanung, Rüstzeiten und Ausschusswerte getrennt dar. Die Einarbeitung sieht einen gemeinsamen Kundenbesuch sowie die Übergabe der Freigabe- und Prüfprozesse vor.",
    materials:["Auftragsbestand mit Materialbindung und Liefermeilensteinen","Maschinenliste und geplante Ersatzinvestitionen","Kundenkonzentration und Abnahmebedingungen","Prozessdokumentation, Prüfmittel und Zugriffsrechte"],
    sources:[sources.company],
  },
  "baeckerei": {
    title:"Bäckerei und Filialen übergeben",sector:"Handwerk",
    intro:"Planen Sie die Übergabe von Produktion, Filialbetrieb und Team getrennt und führen Sie sie im Zeitplan zusammen.",
    focus:"Stellen Sie Filialergebnisse, Backstubenleistung und Lieferwege getrennt dar. Ordnen Sie die Verkaufsstellen nach Mietlaufzeit, Personalsituation und Warenverlust. Besprechen Sie mit dem Nachfolger, wer Rezepturen, Bestellungen und Produktionsplanung übergibt.",
    example:"Eine Backstube beliefert drei Filialen. Eine vierwöchige Übergabe zeigt, wie Bestellmengen, Retouren und Personaleinsatz pro Verkaufsstelle zusammenhängen. Für einen Ofen mit absehbarem Ersatzbedarf wird eine Investitionsposition eingeplant.",
    materials:["Filialübersicht mit Mietfristen und Tagesumsätzen","Backstuben- und Ofenkapazitäten","Lieferwege, Retouren und Personalplanung","Rezepturen, Einkaufskonditionen und Dokumentation der Abläufe"],
    sources:[sources.chamber,sources.company],
  },
  "nordrhein-westfalen": {
    title:"Unternehmensnachfolge in Nordrhein-Westfalen",region:"Nordrhein-Westfalen",atlasCode:"05",
    intro:"Das IfM Bonn erwartet für Nordrhein-Westfalen rund 38.300 Übergaben von Familienunternehmen zwischen 2026 und 2030. Das entspricht 53 je 1.000 Unternehmen nach der Methodik der Studie.",
    focus:"Ein örtlicher Servicebetrieb und ein Fertiger mit Aufträgen aus mehreren Regierungsbezirken brauchen andere Suchradien. Legen Sie fest, wo Kundendienst, Personal und Betriebsstätte tatsächlich gebunden sind. Prüfen Sie Kaufgesuche aus dem angrenzenden Gebiet, wenn eine längere Einarbeitung möglich ist.",
    example:"Ein Gebäudedienstleister im Ruhrgebiet beschreibt die Einsatzregion durch Fahrzeiten und Objektstandorte in einer vertraulichen Liste. Die öffentliche Karte zeigt zunächst nur das Bundesland und die Branche.",
    materials:["Einzugsgebiet nach Anfahrtszeit","Verträge und Einsatzplanung nach Niederlassung","Erforderliche Qualifikationen und Übergabezeit","Übersicht über regional gebundene Mitarbeitende und Standorte"],
    sources:[sources.analytics,sources.chamber],
  },
  "bayern": {
    title:"Unternehmensnachfolge in Bayern",region:"Bayern",atlasCode:"09",
    intro:"Für Bayern schätzt das IfM Bonn etwa 34.500 Übergaben zwischen 2026 und 2030. Die relative Größe beträgt 51 je 1.000 Unternehmen.",
    focus:"Klären Sie bei einer Fertigung zuerst, ob Halle, Maschinen und Auftragsbestand im selben Kaufumfang liegen. Wenn der Standort unverzichtbar ist, fragen Sie operative Nachfolger früh nach Präsenz und Einarbeitungszeit.",
    example:"Ein Metallbetrieb in Bayern sucht eine Person, die die Leitung selbst übernimmt. Vor der ersten Nachricht definiert der Eigentümer Teamgröße, Schichtmodell, Kaufumfang und die Monate, in denen er für die Einarbeitung verfügbar bleibt.",
    materials:["Liste der übertragbaren Maschinen und Flächen","Miet- oder Eigentumskonzept für Halle und Büro","Schicht- und Einarbeitungsplan","Mindestqualifikation der künftigen Betriebsleitung"],
    sources:[sources.analytics,sources.company],
  },
  "baden-wuerttemberg": {
    title:"Unternehmensnachfolge in Baden-Württemberg",region:"Baden-Württemberg",atlasCode:"08",
    intro:"Für Baden-Württemberg schätzt das IfM Bonn rund 26.200 Übergaben in den Jahren 2026 bis 2030. Das entspricht 54 je 1.000 Unternehmen.",
    focus:"Bei spezialisierten Zulieferern hängt die Übergabe häufig daran, wie Kundenfreigaben, Prozesswissen und Schlüsselkontakte weitergeführt werden. Bereiten Sie eine Übersicht über kundenspezifische Anforderungen vor und legen Sie einen Plan für die ersten Kundenbesuche fest.",
    example:"Ein Zulieferer mit zwei großen Rahmenverträgen trennt den vertraglichen Abrufhorizont von den eigenen Absatzprognosen. Der Inhaber begleitet Termine mit Kunden und Fachpersonal, der Nachfolger verantwortet täglich die Produktion.",
    materials:["Rahmenverträge, Abrufe und Erwartungswerte getrennt","Prüf- und Freigabeunterlagen","Nachfolgeplan für Schlüsselpersonen","Anstehende Zertifizierungen und technische Investitionen"],
    sources:[sources.analytics,sources.company],
  },
};
