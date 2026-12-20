# Firmadeal · Freigabecheck für Newsletter

Eigenständiger lokaler Prototyp. Ohne Kundendaten, Anbieter, Versand, Cron, Checkout oder Verbindung zu Produktionsdiensten. Kein Import aus anderen Listen oder Aufwärmprogrammen. Auf der öffentlichen Website bleibt die Funktion aus.

## Abnahme im lokalen Labor

- [ ] Zwei freiwillige, leere Kontrollkästchen im Fußbereich. Pro Zweck getrennte Zustimmung, Datum und Textversion. Keine Kopplung an ein Konto oder eine Bestellung.
- [ ] Käufer wählen Branche, grobe Region und optional ein Budgetband. Höchstens wöchentlich und nur bei neuen, aktiven und passenden Angeboten mit dokumentierter Freigabe. Bei unbekanntem Preis kein numerischer Treffer.
- [ ] Für Übergeber höchstens alle 14 Tage ein geprüfter Praxistipp. Öffentlich freigegebene, bestätigte Suchprofile nur bei gültigem Einverständnis. Fehlende Inhalte auslassen. Keine Fülltexte oder Beispielprofile.
- [ ] Einmaliger, zeitlich befristeter Bestätigungsnachweis, eigener Widerruf und Einstellungen ohne Anmeldung. GET ändert nichts. Einheitliche Antwort, begrenzte Anfragen, Bestätigung ohne Werbung und Pixel.
- [ ] Auswahl und Sperren direkt vor Übergabe erneut prüfen, auch bei Wiederholung. Abmeldungen, Beschwerden und dauerhafte Zustellfehler sperren. Pro Ausgabe und Empfänger höchstens eine Übergabe. Keine Ausgabe von E-Mail-Adressen oder Nachweisen in Logs.
- [ ] Deutsche Text- und HTML-Ausgaben, Mobilansicht, Stichproben für fremden Zweck, Ablauf, Wiederholung, versteckte oder abgelaufene Angebote, Abmeldung vor Wiederholung und deaktivierten Versand.

## Vor jeder echten Freigabe offen

1. Getrennte datenschutzrechtliche Prüfung je Zweck, vollständige Informationspflichten, Verantwortlicher, Auftragsverarbeitung, Speicherfristen, Nachweisführung und Löschkonzept einschließlich minimaler Sperrliste. [§ 7 UWG](https://www.gesetze-im-internet.de/uwg_2004/__7.html), [DSGVO](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng), insbesondere Art. 5, 6, 7, 13, 21 und 32. Keine individuelle Rechtsberatung.
2. Verifizierte, getrennte Infrastruktur für Marketing, dauerhafter geschützter Zustand, atomare Reservierung je Ausgabe und Empfänger, globale Sperren, Anbieter-Idempotenz, signierte Callback-Verifikation und Wiederholungstests. Keine Änderungen an Transaktionsmails. Bei unklarem Zustellstatus erst abgleichen.
3. SPF, DKIM, DMARC und Absender prüfen. [RFC 8058](https://www.rfc-editor.org/rfc/rfc8058) mit HTTPS, zufälliger Abmeldekennung pro Zweck, List-Unsubscribe und List-Unsubscribe-Post, beide DKIM-signiert. Cookie-freier One-Click POST ohne Weiterleitung. GET nicht mutierend. Keine Kennungen im Zugriffsprotokoll.
4. Quellen, Rechte, Anonymität, Widerrufe, Unterdrückung bei veraltetem Stand, Impressum und beide MIME-Teile vor Versand abnehmen. Interner Test nur nach Freigabe mit bestätigten Empfängern. Kleine freigegebene erste Gruppe, harte Stopps bei Beschwerden, Zustellproblemen oder falscher Zuordnung. Warteschlange jederzeit stilllegbar, Abmeldungen aktiv lassen.
5. Intern nur bestätigte Empfänger je Segment und nachweisbare Zustellungen, eindeutige qualifizierte Antworten, rechtmäßig zugeordnete bestätigte Zahlungen abzüglich Erstattungen und Umsatzsteuer. Ohne Zustimmung oder sichere Zuordnung keine Angabe. Keine Öffnungsstatistik, keine erfundenen Zahlen. Zugriffsschutz und Mindestgruppengrößen vor produktiver Anzeige.

Die [öffentliche Datenschutzerklärung von Attività24](https://www.attivita24.com/privacy-policy) nennt Brevo und Einwilligungen. Daraus folgt kein bekannter Rhythmus. Auswahl und Taktung sind eigene Produktentscheidungen.
