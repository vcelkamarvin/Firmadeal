type BlogRevision={
  answer:string;example:string;checklist:string[];sources:[string,string][];sellerCategory?:string;
};

export const blogRevisionDate="2026-12-21";

export const blogRevisions:Record<string,BlogRevision>={
  "malerbetrieb-verkaufen-stammkunden-team-uebergabe":{
    answer:"Bereiten Sie den Verkauf Ihres Malerbetriebs vor, indem Sie aus laufenden Baustellen, wiederkehrenden Aufträgen und eingespielten Teams ein nachvollziehbares Übergabepaket machen. Klären Sie früh mit der Handwerkskammer, wer die technische Betriebsleitung übernehmen kann.",
    example:"Ein Betrieb mit 600.000 € Jahresumsatz erzielt 180.000 € mit einer Hausverwaltung. Das sind 30 % des Umsatzes. Halten Sie Vertragslaufzeit, Kündigungsfrist und die zuständige Kontaktperson fest und planen Sie eine gemeinsame Vorstellung des Nachfolgers.",
    checklist:["Laufende Baustellen mit Restleistung, Teilrechnungen, Gewährleistung und Materialaufwand erfassen.","Wiederkehrende Aufträge samt Kündigungsfristen und Ansprechpartnern auflisten.","Bauleitung, Kalkulation und Kundenbetreuung den jeweiligen Teamrollen zuordnen."],
    sources:[["Anlage A der Handwerksordnung","https://www.gesetze-im-internet.de/hwo/anlage_a.html"],["IHK Region Stuttgart · Checklisten zur Unternehmensnachfolge","https://www.ihk.de/stuttgart/fuer-unternehmen/nachfolge/checklisten-zur-unternehmensnachfolge-3320808"]],
    sellerCategory:"Handwerk",
  },
  "fahrschule-verkaufen":{
    answer:"Für den Verkauf einer Fahrschule brauchen Sie eine klare Aufteilung von Personal, Fahrzeugen und laufender Ausbildung. Abstimmen sollten Sie außerdem, welche Fahrschulerlaubnis der übernehmende Betrieb benötigt und wer die Ausbildungsleitung übernimmt.",
    example:"Eine Fahrschule hat noch 80 bereits bezahlte Fahrstunden offen. Bei 65 € je Stunde entsprechen diese Vorauszahlungen 5.200 €. Zeigen Sie die offenen Leistungen getrennt vom Kaufpreis und vereinbaren Sie, wer sie erbringt und abrechnet.",
    checklist:["Erlaubnisklassen und verantwortliche Leitung mit der zuständigen Stelle abklären.","Offene Unterrichtsleistungen und bereits vereinnahmte Zahlungen gegenüberstellen.","Leasingraten, Restlaufzeiten und Übertragbarkeit der Schulungsfahrzeuge prüfen."],
    sources:[["§ 17 Fahrlehrergesetz · Fahrschulerlaubnis","https://www.gesetze-im-internet.de/fahrlg_2018/__17.html"],["IHK Region Stuttgart · Checklisten zur Unternehmensnachfolge","https://www.ihk.de/stuttgart/fuer-unternehmen/nachfolge/checklisten-zur-unternehmensnachfolge-3320808"]],
    sellerCategory:"Bildung",
  },
  "due-diligence-vorbereitung":{
    answer:"Beginnen Sie die Unternehmensprüfung mit drei Fragen: Welcher Ertrag bleibt nach der Übernahme, welche Verpflichtungen gehen mit über und welche Kunden oder Beschäftigten sind für diesen Ertrag entscheidend?",
    example:"Bei 800.000 € Umsatz stammen 320.000 € von einem Kunden. Fällt dieser Vertrag weg, fehlen 40 % des Umsatzes. Prüfen Sie deshalb Vertragsdauer, Kündigungsbedingungen und die Kosten, die auch ohne diesen Auftrag weiterlaufen.",
    checklist:["Abschlüsse mehrerer Jahre mit der aktuellen betriebswirtschaftlichen Auswertung abgleichen.","Verpflichtungen aus Arbeits-, Miet-, Leasing- und Kundenverträgen erfassen.","Schlüsselpersonen, Investitionsbedarf und Fragen für das Übergabegespräch dokumentieren."],
    sources:[["IHK Bodensee-Oberschwaben · Due-Diligence-Checkliste","https://www.ihk.de/bodensee-oberschwaben/gruendung-und-foerderung/unternehmensnachfolge/checkliste-fuer-uebernehmer"]],
  },
  "unternehmen-kaufen-finanzierung":{
    answer:"Rechnen Sie für eine Übernahme zuerst den gesamten Kapitalbedarf und danach die tragbare monatliche Rate. Berücksichtigen Sie neben dem Kaufpreis auch Investitionen und Liquidität für die ersten Monate.",
    example:"Für einen Kaufpreis von 400.000 €, 30.000 € Investitionen und 20.000 € Liquiditätsreserve werden 450.000 € benötigt. Nach 120.000 € Eigenmitteln bleiben in diesem Beispiel 330.000 € zu finanzieren. Vergleichen Sie die Rückzahlung mit dem verfügbaren Zahlungsüberschuss.",
    checklist:["Kaufpreis, Nebenkosten, Investitionen und Betriebsmittel getrennt aufführen.","Zahlungsüberschuss bei schwächeren Monaten gegen Zins und Tilgung testen.","Vor Vertragsabschluss mit der Bank klären, welche Unterlagen und Förderprogramme infrage kommen."],
    sources:[["KfW · ERP-Förderkredit Gründung und Nachfolge","https://www.kfw.de/inlandsfoerderung/Unternehmen/Gr%C3%BCndung-und-Nachfolge/F%C3%B6rderprodukte/ERP-F%C3%B6rderkredit-Gr%C3%BCndung-und-Nachfolge-%28077%29/"],["IHK Berlin · Unternehmensbewertung und Kapitaldienst","https://www.ihk.de/berlin/service-und-beratung/unternehmensnachfolge/unternehmenswert-2264536"]],
  },
  "unternehmensbewertung-methoden":{
    answer:"Beginnen Sie mit dem bereinigten Ertrag eines typischen Jahres. Vergleichen Sie anschließend den Ertragswert und eine Multiplikatorspanne und prüfen Sie, ob Maschinen, Warenbestand oder Immobilien zusätzlich betrachtet werden müssen.",
    example:"Ein bereinigtes EBITDA von 100.000 € ergibt mit einem angenommenen Faktor von 3 bis 5 einen Modellwert von 300.000 bis 500.000 €. Prüfen Sie unabhängig davon, wie sich Schulden, überschüssige Liquidität und gesondert bewertete Immobilien auf den vereinbarten Kaufpreis auswirken.",
    checklist:["Einmaleffekte und einen realistischen Lohn für die Geschäftsführung im Ergebnis berücksichtigen.","Die verwendeten Jahre, Annahmen und Vergleichsfälle dokumentieren.","Kaufpreis, Finanzierung und Sondervermögen getrennt betrachten."],
    sources:[["IHK Hannover · Verfahren zur Unternehmensbewertung","https://www.ihk.de/hannover/hauptnavigation/gruendung-sicherung-nachfolge/unternehmensnachfolge-1/unternehmensbewertung-5181872"],["IHK Berlin · Unternehmensbewertung","https://www.ihk.de/berlin/service-und-beratung/unternehmensnachfolge/unternehmenswert-2264536"]],
  },
};
