# Firmadeal · Nachfolge

## Výchozí stav

- Zdroj Firmadeal na větvi main, základ `5fbff664506e5eb472fb44b4bb1de9f39b5e6c4f`.
- Stávající Vercel projekt `firmadeal.de` v týmu `laurinalbert-6874s-projects`. Poslední známé původní nasazení `dpl_FdNEJA8v82vbsgFqckFs3ThSfNFM`.
- Samostatný `byebizterminal` používá jiný projekt a databázi.
- Agregovaný výchozí stav. 44 příkladů, žádný skutečný aktivní inzerát, šest historických leadů bez doloženého souhlasu s publikací a žádný řádek v `payments`. Historické leady nejsou podkladem pro veřejný katalog.

## URL a rozsah

| Cesta | Účel |
| --- | --- |
| /, /unternehmen-verkaufen | Vstup majitele, vyhledávání nástupců a nabídky podle dostupnosti |
| /kaufgesuche, /kaufgesuche/[id] | Veřejné poptávky, filtry a příprava představení |
| /listings, /listings/[id] | Veřejná nabídka, porovnání, uložení a kontakt |
| /kaeufer, /sell | Průvodce obou stran, soukromé uložení a výslovná volba publikace |
| /konto, /konto/nachrichten/[id] | Inzeráty, poptávka, uložené filtry, oblíbené a zprávy |
| /nachfolge-atlas | Interaktivní mapa a tabulka 16 zemí |
| /unternehmenswert/szenario | Očištěná EBITDA, EV, podíly, citlivost a tisk do PDF |
| /berater, /nachfolge-ratgeber | Anlaufstellen, honoráře, financování a příprava |
| /admin/freigaben | Kontrola zaplaceného veřejného inzerátu |
| /dashboard | Přesměrování na účet, zachování odkazu z historického checkoutu |

Stávající regionálně-oborové URL ocenění zůstávají dostupné. Z nové sitemap jsou vynechány hromadně generované kombinace, účet a průvodce, detaily poptávek a varianty filtrů. Sitemap čerpá veřejnou projekci a používá skutečný čas změny databázových záznamů.

## Datový model a přístup

- `firmadeal_successors` ukládá potvrzenou identitu odděleně od explicitní veřejné projekce. Klient nemůže číst zdrojovou tabulku. Veřejný profil se skryje ihned při odvolání nebo po 90 dnech.
- `firmadeal_public_listings` vyžaduje viditelnost, schválení, aktivitu, platnost a skutečný záznam. Skrývá soukromou cenu a neobsahuje vědomě soukromá identifikační pole. Při moderaci je nutné zkontrolovat i volný text.
- Backend vytváří a čte soukromé záznamy až po ověření účtu a vlastnictví včetně účasti ve vláknech. Jedna dvojice firmy a zájemce má jedno vlákno. První představení vlastníka vyžaduje zaplacený, platný inzerát. Platba má samostatný stav.
- První kontakt a přijetí s odpovědí jsou transakce. Denní limit prvních představení a limit rychlých odpovědí jsou kontrolované v databázi. Interní zprávy neposílají firmu, text nebo částky e-mailem.
- Produkční klíče pro Stripe a Supabase mají v projektu Vercel rozsah pouze Production. Preview je bez privilegovaných zápisů. Testy používají syntetická data.
- Staré oprávnění k veřejnému čtení surových inzerátů a spouštění interních platebních funkcí se odebírá při přechodu na veřejné projekce. Webhook používá serverové oprávnění a ověřuje podpis a platební prostředí.
- Uložené hledání je dostupné v účtu s volitelným denním nebo týdenním e-mailem při nových výsledcích. Obnovení poptávky připomíná účet od 60. dne. Nahrávání dokumentů, ověření poradci a audit přístupů k dokumentům nejsou aktivní. Přístup k dokumentům se nesmí otevírat bez kontroly obsahu a karantény.
- Doručovací cron používá produkční `CRON_SECRET` a Resend. Zprávy jsou nezávisle dostupné v účtu. Historický nepřihlášený formulář ukládá data bez zasílání na neověřenou adresu.

## Release a návrat

1. `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
2. Aditivní migrace `20261220215738_nachfolge_release.sql` připraví projekce, běžné operace a tabulky. Zkontrolujte anonymní projekci a počet stávajících záznamů pouze souhrnně.
3. Preview ze stejného GitHub repozitáře. Citlivé cesty ověřujte v izolovaném prostředí. Pro reálné platby a e-maily jsou nutná samostatná sandboxová oprávnění.
4. Po nasazení ověřte, že produkční alias odpovídá commitu. Migrace `20261220221008_lock_down_marketplace.sql` omezuje staré přístupy a musí následovat ihned po přechodu na nový backend.
5. Rollback aplikace preferuje opravený předchozí kód se stejnou projekcí. Starý deployment spoléhá na původní široká oprávnění a po druhé migraci je vhodný jen jako dočasná nouzová vrstva bez kompletního katalogu a checkoutu. Obnova nesmí odstranit nové objednávky.

## Atlas

[IfM Bonn, Daten und Fakten 37](https://www.ifm-bonn.org/fileadmin/data/redaktion/publikationen/daten_und_fakten/dokumente/Daten-und-Fakten-37_2025.pdf), obrázky 6 a 7. Odhad předání rodinných podniků za období 2026 až 2030, absolutně a za 1 000 podniků dle metodiky IfM. Součet zaokrouhlených zemí 186 500 a federální publikovaná hodnota cca 186 000.

[BKG Verwaltungsgebiete VG250](https://gdz.bkg.bund.de/index.php/default/open-data/wfs-verwaltungsgebiete-1-250-000-stand-01-01-wfs-vg250.html), staženo 20. 12. 2026. Vrstva VG250_LAN, pevninská reprezentace podle atributu GF, EPSG:4326, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0). Geometrie zjednodušená pro web, webová mapa zobrazuje atribuci. Příkaz `python3 scripts/import-firmadeal-atlas.py vg250.json` validuje 16 kódů a vypisuje kontrolní součty.

Podnikové jednotky 2024 vycházejí z úplné ověřené tabulky 16 zemí v [Bundestagsdrucksache 21/7502](https://dserver.bundestag.de/btd/21/075/2107502.pdf). Zdrojové statistické úřady a tabulka 52111-03-02-4-B, stav 24. 7. 2026. Údaje z různých období se vzájemně nedopočítávají.

## Značka

Hlavní značka je samostatný slovní logotyp Firmadeal v písmu Geist. Doplňkový geometrický symbol se používá pro favicon a aplikační ikonu. Šířka ochranné zóny je alespoň čtvrtina výšky značky, minimum symbolu je 16 px. Světlou variantu používejte na tmavém podkladu a jednobarevnou při černobílém tisku. Pro web je typografie Geist Sans s Arial jako zálohou. Exporty jsou v `public/firmadeal`, favicon v `public/favicon.svg`. Editovatelné soubory a přesné obrazové prompty v `brand-assets.json`. Tři snímky stojí dohromady 1,5 zahrnutého kreditu.

Der Nachfolge-Mail-Job verwendet einen neu angelegten Production-Wert für `CRON_SECRET`. Der Wert ist nur in Vercel gespeichert. Synthetische Daten werden nicht per E-Mail verschickt.

Konečnou jednorázovou cenu 87 € potvrdil provozovatel. AGB, ceník a souhrn objednávky zobrazují celkovou cenu. Stripe nadále zadává 8 700 centů.

Úvodní stránka začíná skutečnými nabídkami a jejich vyhledáváním. Interaktivní mapa vedle katalogu odděluje nabídky Firmadealu od odhadů předání. Uložení návrhu nevolá Stripe. Autorizovaná stránka `/einreichen/[id]` před platbou zobrazuje náhled, viditelnost, dostupné poptávky, průběh služby a konečnou cenu. Veřejný postup Attività24 posloužil jako zdroj pro rozdělení náhledu, soukromí a publikace na jednotlivé kroky.

Srovnání spolkových zemí používá mapu BKG, odhad IfM 2026–2030 a [podnikový registr za rok 2024](https://dserver.bundestag.de/btd/21/075/2107502.pdf). Fotografie schválených firem pocházejí ze stávajícího úložiště inzerátů. Tři původní snímky z příkladů tvoří samostatný oborový přehled pro prázdný katalog. Fotografie se nepřidávají k nabídkám bez snímku. Přehledy oborů se vybírají podle kategorie a neobsahují tvrzení o konkrétním podniku.

Původních 44 veřejných inzerátů z května 2026 má vlastní archiv a odkazy na původní detaily. Produkční migrace `20261220232119_original_listing_archive.sql` čte pouze historicky veřejné záznamy, vylučuje soukromé údaje a zachovává původní fotky a viditelné ceny. Archiv se nezapočítává do aktivních nabídek a jeho detaily nepřijímají kontaktní poptávky. Odhady IfM, archiv a aktivní nabídky tvoří samostatné vrstvy mapy.
