// Local-only. Start with FD_EXAMPLES="$(node scripts/redesign/examples.cjs)".
const records=[
 ["Restaurant","Gastronomie","Nordrhein-Westfalen","Rheinland",150,350],
 ["SHK-Betrieb","Handwerk","Bayern","Oberbayern",250,600],
 ["Gebäudereinigung","Dienstleistungen","Hessen","Rhein-Main",100,250],
 ["Kfz-Werkstatt","Handwerk","Baden-Württemberg","Region Stuttgart",200,450],
 ["Bäckerei","Gastronomie","Sachsen","Raum Dresden",75,180],
 ["B2B-Software","IT & Tech","Berlin","Berlin",300,900,true],
 ["Metallbau","Produktion","Niedersachsen","Region Hannover",400,950],
 ["Pflegedienst","Gesundheit","Hamburg","Hamburg",250,700,true],
 ["Onlinehandel","E-Commerce","Schleswig-Holstein","Schleswig-Holstein",80,250,true],
 ["Landschaftsbau","Handwerk","Brandenburg","Potsdam-Mittelmark",120,320]
];
const rows=records.map(([title,sector,region,area,lo,hi,strategy],i)=>({
 id:"demo-"+String(i+1).padStart(2,"0"),title,sector,region,area,country:"DE",lo:lo*1000,hi:hi*1000,
 intent:strategy?"Strategisch erweitern":i%2?"Schrittweise modernisieren":"Betrieb eigenständig weiterführen",
 management:strategy?"Noch offen":"Ich übernehme die Geschäftsführung",
 experience:strategy?"Führung eines Betriebs":"Fachpraxis in der Branche",
 horizon:["In 6 bis 12 Monaten","Innerhalb von 6 Monaten","In 1 bis 3 Jahren"][i%3],
 preserve:["Team und Arbeitsplätze","Standort","Kundenbeziehungen"][i%3]
}))
if(require.main===module) process.stdout.write(JSON.stringify(rows))
module.exports=rows
