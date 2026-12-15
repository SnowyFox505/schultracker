# TODO — gesammelte Notizen vom Nutzer

Gesammelt aus mehreren Tagen Notizen in der App selbst (Notizen-Tab), am 2026-09-16 übertragen und nach Umsetzungsaufwand sortiert. Bearbeitete Punkte werden hier abgehakt, nicht gelöscht — damit die Historie sichtbar bleibt.

## 🐛 Bugs

- [x] Stundenplan lässt sich auf dem Handy nicht vertikal scrollen, dadurch ist die 8. Stunde nicht erreichbar — behoben durch `touch-pan-y` zusätzlich zu `touch-pan-x` auf dem Grid-Container (`touch-action: pan-x pan-y` statt nur `pan-x`), sodass horizontales UND vertikales Touch-Scrollen wieder beide funktionieren.

## 🟢 Einfach

- [x] Tab "Tests" umbenennen zu "Tests / Termine"
- [x] "Allgemein"-Kategorie bei Tests ergänzen (analog zu Notizen)
- [x] Icon-Animationen der Bottom-Nav (Pop-Effekt beim aktiv werden) auch für die Desktop-SideNav ergänzen
- [x] Fachschrift im Stundenplan glänzend/neonweiß stylen
- [x] "Anstehende Tests"-Übersicht filtern: nur Termine aus den nächsten 3 Wochen anzeigen (Home-Dashboard-Vorschau)

## 🟡 Mittel

- [x] Namen, Daten und Notizen bearbeitbar machen — Hausaufgaben/Tests/Notizen sind jetzt per Tap auf die Zeile bearbeitbar (Titel, Fach, Datum, Text)
- [x] Pause-Funktion im Stundenplan — eigene wochenweite Pausen-Zeile zwischen zwei Stunden (nicht als Fach in einer einzelnen Zelle), mit einstellbarer Dauer in Minuten, gilt für alle Wochentage
- [x] "Nächste Stunde"-Button bei Hausaufgaben — füllt das Fällig-Datum automatisch mit dem nächsten Termin des gewählten Fachs laut Stundenplan
- [x] IntroReveal-Fortschrittsbalken — durchgehend laufender Balken über die volle ~6-Sek.-Dauer statt der ausblendenden Deko-Linie
- [x] "Heute"-Board auf dem Home-Dashboard: sobald die letzte Stunde des Tages (zeitlich) vorbei ist, zeigt der Block automatisch schon "Morgen" mit den Stunden des nächsten Tages statt der (dann irrelevanten) heutigen

## 🔴 Schwer / größer

- [x] Foto-Anhänge bei Tests — ohne Firebase Storage: Fotos werden im Browser auf ~180 KB verkleinert und als `photos`-Array im Test-Dokument gespeichert (max. 4). Falls Qualität zu schlecht: wieder entfernen oder Limits in `src/lib/imageCompress.js` anpassen
- [x] Geteilter Stundenplan (gebaut als Kopie-zum-Importieren in der Bubble, plus Tests-Toggle) (analog zur Bubble-Idee für Hausaufgaben, ggf. auch per Code teilbar) — noch vage, kein konkreter Scope
- [x] Bubble: Beitritt per QR-Code (App generiert QR-Code für den eigenen Bubble-Code, Kumpel scannt ihn z.B. mit dem iPad und tritt sofort bei) — Erweiterung des bestehenden code-basierten Beitritts, nicht Ersatz
- [ ] Bubble: Echtzeit-Sync ist im bestehenden Plan (`onSnapshot`) eigentlich schon "gratis" enthalten — beim Umsetzen der Bubble explizit gegenprüfen/hervorheben, dass neue Hausaufgaben ohne Verzögerung bei allen Mitgliedern auftauchen
- [ ] Offline-First-Modus (IndexedDB-Cache, damit Hausaufgaben auch ganz ohne Netz eingetragen werden können und im Hintergrund synchronisieren, sobald wieder Verbindung da ist) — großer Architektur-Einschnitt, vorher Plan+Absprache nötig
- [x] Apple-Pencil-Notizfeld — beim Hinzufügen/Bearbeiten von Hausaufgaben und Notizen per Text/Stift-Umschalter wählbar; Zeichenfeld statt Textfeld (nur per Apple Pencil, Finger wird ignoriert, siehe CLAUDE.md), Skizze wird als kleines Vorschaubild in der Liste angezeigt, plus "Zurück"-Button (max. 6x rückgängig)
- [ ] Split-View/Drag-and-Drop auf iPad — Layout passt sich an geteilten Bildschirm an; Fotos (z.B. vom Tafelbild) per Drag-and-Drop in eine Hausaufgabe ziehbar
- [x] Push-Benachrichtigungen (Erlaubnis-Knopf, Einstellungen, Onboarding-Schritt, Server + cron-job.org laufen; gezielter Einzelversand bewusst nicht gebaut) (braucht Firebase Cloud Messaging + Service-Worker-Erweiterung + Backend/Functions für zeitgesteuerten Versand):
  - Abend-Check ~18:00 Uhr: erinnert nur, wenn für morgen noch offene Hausaufgaben da sind (bleibt still, wenn alles erledigt ist)
  - Test-Countdown: gestufte Erinnerung, z.B. 5 Tage vorher + nochmal am Vorabend
  - Gezielter Einzelversand über individuelle Geräte-Token, damit z.B. nur die Person mit der vergessenen Aufgabe benachrichtigt wird, nicht die ganze Bubble

- [x] Bubble-Optik: die Bubble als schöne orange "Luftblase" darstellen, in der die Namen aller Mitglieder herumschweben (animiert, siehe Animations-Tiers in CLAUDE.md)
- [x] Bubble eigene Unterseite: alles rund um die Bubble (erstellen/beitreten/Mitglieder/verlassen, spätere Bubble-Einstellungen) aus den Einstellungen in eine neue Seite "Bubble" verschieben (Route + Nav-Eintrag)

- [x] Bubble-Design überarbeiten: statt einer einfachen orangenen Kugel eine echte, schöne Luftblase (leicht übertrieben, aber nicht 1:1 kopiert) — glasig/durchscheinend, schimmernde Regenbogen-Reflexe an den Rändern, weiche Glanzlichter, warmer orangener Glow drumherum, ein paar kleine Bläschen in der Nähe; Namen schweben weiter darin (`BubbleOrb.jsx`)

## Neu aus den App-Notizen (21.09.2026)

- [x] (4.0) Login-Screen-Übergang: beim ersten Öffnen ohne Anmeldung z. B. schwarzer Bildschirm, der wie eine Wasserwelle weggeht und in ein bestehendes Element des Login-Screens übergeht (Logo/Karte) — allgemein: Übergänge sollen in ein vorhandenes Objekt übergehen statt nur wegzufaden
- [x] (4.3.3) Lade-Animation bei jedem App-Öffnen: löst jetzt auch beim Zurückkehren aus dem Hintergrund aus (Page-Visibility-API, ab 20s weg), nicht nur nach komplettem Schließen
- [x] (4.4, einfache Variante statt echtem Staging) Update-Banner: erscheint erst, wenn Leopold es über "Was ist neu" -> Entwickler-Bereich explizit freigibt (`meta/rollout` in Firestore, nur sein Account darf schreiben). Wer noch die alte Version hat: Banner mit "Aktualisieren"-Knopf. Wer durch den Service-Worker automatisch schon die neue hat: nur ein Info-Banner "App wurde automatisch aktualisiert", kein Knopf nötig
- [ ] (Versuch 1 in 3.8, opaker Streifen: hat nichts gebracht, in 3.9 entfernt) iOS 27 Top-Bar-Blur (Liquid-Glass-Verwischung oben in installierten PWAs): bekannter iOS-Bug, kein sicherer Fix. Möglicher Workaround: `black-translucent` → `default` in index.html + 1px-Sampler-Element mit Hintergrundfarbe oben (Nachteil: Statusleiste nicht mehr randlos, App muss neu zum Home-Bildschirm hinzugefügt werden). Zuerst abwarten/testen
- [x] (3.7) Tests/Termine in der Bubble: den einen Toggle in zwei aufteilen — "Geteilte Termine sehen" und "Meine Termine teilen", jeder entscheidet beides für sich
- [x] (4.3) Push-Einstellungen pro Gerät statt pro Account (z. B. Handy andere Zeiten als iPad) — aktuell pro Account
- [x] (4.2) Neuer "Projekte"-Tab: abgetrennter Bereich pro Schulprojekt (z. B. Deutsch-Präsentation, Film) mit eigenen Notizen, ein paar wichtigen Daten und Links
- [x] (3.7) Abgehakte Hausaufgaben verschwinden automatisch ab 0 Uhr am Tag NACH dem Fälligkeitsdatum (Fach ist heute → ab morgen weg); nur für die eigene Ansicht, unabgehakte bleiben
- [x] (3.7) Stift/Handschrift überarbeiten: bei schnellem Schreiben fehlt oft jeder zweite Strich

- [x] (4.3.1) Neues Heute-Dashboard: Hero-Karte für die aktuelle/nächste Stunde, Statistik-Kacheln, kombinierte "Steht an"-Liste statt Projekte immer ganz unten
- [x] (4.5) Doppelstunden-Grenzfall auf Home behoben (falsche nächste Stunde exakt am Übergang zweier Hälften) + Karte aktualisiert sich jetzt minütlich von selbst

## Neu aus den App-Notizen (25.09.2026)

- [x] (4.6) Schulschluss-Zeit pro Wochentag im Stundenplan (Bearbeiten) einstellbar — ersetzt die abgeleitete Logik für Home-Karte und Push-Erinnerungen, wenn gesetzt

## Neu aus den App-Notizen (29.09.2026)

- [x] (4.7) Bei Tests/Terminen auswählbar: "Test" oder "Termin" — die "Nächster Test in"-Kachel auf Home zählt jetzt nur noch echte Tests, keine allgemeinen Termine mehr
- [x] (4.7) Echte Stundenzeiten statt geratener fester Zeittabelle: Schulstart im Stundenplan einstellbar, Zeiten werden daraus + den Pausen berechnet. Zusätzlich Fix: Heute-Karte zeigte fälschlich "nichts mehr heute"/sprang auf morgen, obwohl man noch in der letzten Stunde des Tages saß
- [x] (4.8) Schwebende Namen in der Bubble bewegen sich individueller statt alle auf derselben Linie; Fix: Bubble als letztes Mitglied verlassen schlug an einer Firestore-Regel fehl
- [x] (4.8.1) Stundenplan zeigt bei jeder Stunde jetzt auch die Endzeit — war rechnerisch schon immer richtig, aber ohne Endzeit sah die Lücke nach einer Pause aus wie ein Rechenfehler

## Neu aus den App-Notizen (30.09.2026)

- [ ] Vertretungsplan automatisch in die App holen — Quelle ist `schueler.schule-infoportal.de` (Login: E-Mail + Passwort + Schulkürzel), vermutlich das Produkt "Schüler-Portal" von art soft and more GmbH. Keine offizielle API/Export gefunden — ginge nur per Scraping (Schul-Zugangsdaten speichern + serverseitiger Login-Job). Deutlich größerer Schritt als bisherige Features (fremde Zugangsdaten, Nutzungsbedingungen prüfen, fragil gegen Layout-Änderungen) — erst planen + absprechen, bevor das umgesetzt wird. Nächster Schritt: Screenshot/Text der echten Vertretungstabelle nach Login, damit der Scraper gezielt gebaut werden kann.

## Feature-Ideen (01.10.2026, von mir vorgeschlagen, Leopold möchte alle irgendwann umsetzen)

- [ ] Ferien/Feiertage kennen — die App weiß aktuell nichts von Schulferien/Feiertagen und würde an einem Ferientag trotzdem "kein Schultag"/normale Logik zeigen statt "Ferien". Öffentliche Ferien-/Feiertagsdaten für Bayern einbinden.
- [x] (4.11) Ausgewählte Termine als `.ics` exportieren — eigener Plan existiert: `~/.claude/plans/binary-zooming-curry.md`. Scope bewusst verkleinert: kein Live-Kalender-Abo (hätte einen geheimen Link pro Nutzer gebraucht), sondern manuelle Mehrfachauswahl auf der Tests/Termine-Seite + Export/Teilen als Datei zum einmaligen Import.
- [ ] Notenverwaltung — zu Tests nachträglich die erzielte Note eintragen können, pro Fach ein (ggf. gewichteter Klausur/mündlich-) Schnitt anzeigen.
- [ ] Wochenansicht auf Home — Stundenplan + Hausaufgaben + Tests einer ganzen Woche auf einen Blick statt nur der Tagesansicht, zum Durchscrollen.

## Sonstiges

- Bubble v1 ist gebaut (Hausaufgaben teilen per Code); Verlassen/Account-Löschen räumen auf; QR-Beitritt gebaut; Migration alter Hausaufgaben gebaut.

- Das "Bubble"-Feature (geteilte Hausaufgaben) selbst ist separat geplant, siehe `~/.claude/plans/synchronous-waddling-cloud.md` bzw. den Abschnitt dazu in `CLAUDE.md`. Die neuen Bubble-Erweiterungsideen (QR-Beitritt, Push-Benachrichtigungen) oben sind spätere Ausbaustufen davon, nicht Teil des ursprünglichen v1-Scopes.

## Neu aus den App-Notizen (10.12.2026)

Klein:
- [x] (4.15.0) Projekte: Titel nachträglich bearbeiten
- [x] (4.15.0) Bubble-Kugel passt ihre Farben dem gewählten Design an (aktuell fest orange)
- [x] (4.15.0) Alte Tests automatisch löschen (2 Tage nach dem Datum), Schalter in den Einstellungen, standardmäßig an, Prüfung beim App-Öffnen, ohne "Rückgängig"-Meldung

Mittel:
- [x] (4.16.1) Glas-Effekt in der linken Seitenleiste (iPad/Desktop), ziehbar — NICHT die Handy-Leiste aufs iPad holen (4.16.0 war falsch verstanden) (vielleicht auch Desktop)
- [x] (4.16.0) Hausaufgaben: Sichtbarkeit wählbar (ganze Bubble = Standard, nur ich). "Bestimmte Personen" bewusst nicht gebaut (Leopold, 10.12.2026)

Groß / erst besprechen:
- [x] (4.17.0) Startseite am Desktop wirkt leer: Ränder füllen, evtl. anpassbare Widgets
- [ ] Idee: KI zum Lernen

## Neu (10.12.2026, abends)

- [ ] Lernmodus für später: Vollbild für die Hausaufgabenzeit (große Uhr, heutige Aufgaben abhaken, Lern-Timer 25/5, kleiner Hinweis auf morgen, Animation wenn alles erledigt ist). Unabhängig vom Home-Umbau.
- [x] (4.17.0) Home am Desktop/iPad, Schritt 1: neues Standard-Layout in drei Spalten (links nächste Stunde + 3 Kacheln, Mitte Steht an, rechts Tages-Zeitleiste)
- [x] (4.17.0) Home, Schritt 2: Widgets selbst hinzufügen, verschieben, Größe ändern, pro Gerät
- [ ] Verschieben der Widgets mit dem Finger auf dem echten iPad prüfen

## Neu aus den App-Notizen (14.12.2026)

Für heute geplant:
- [x] (4.18.0) Handy-Stundenplan: Toggle-Knopf, der Termine, Hausaufgaben und Tests klein im Stundenplan einblendet bzw. ausblendet
- [x] (4.18.0) Handy-Startseite anpassen überarbeiten: statt Textzeilen mit Klein/Mittel/Groß-Knöpfen eine Live-Vorschau wie am PC (echte Widget-Vorschau beim Verschieben, ohne erst "Fertig" drücken zu müssen); Drag-and-Drop interaktiver, sauberer und iOS-typischer

Für später:
- [ ] Noten eintragen (nicht kompliziert, möglichst kleine Datenmenge, um Firebase-Speicher zu sparen): Schnitt pro Fach, Halbjahres- und Gesamtjahresschnitt, dazu ein kleiner Probe-Rechner (Noten + Gewichtung eingeben, ohne zu speichern, und den Schnitt sehen). Erweitert die ältere Idee "Notenverwaltung" oben. Datenmodell ändert sich, daher vorher kurzer Plan + Absprache
- [ ] KI zum Lernen einbauen (gleiche Idee wie "KI zum Lernen" oben; Scope noch offen, erst besprechen; würde über `api/` laufen, Key nicht im Frontend)
- [ ] (4.19.0 gebaut, für alle Konten offen, auch im Onboarding und bei Fächern (4.19.1), Gemini 2.5 Flash, Key `GEMINI_API_KEY` in Vercel; kostenloses Gemini ist laut Bedingungen für EU-Nutzer nicht vorgesehen: bei größerem Kreis Abrechnung aktivieren oder Cloudflare) Stundenplan per Foto einrichten (Idee 14.12.2026): beim Einrichten, zum neuen Schuljahr, im Stundenplan-Tab oder bei Fächer in den Einstellungen, auch im Onboarding. Foto vom Stundenplan machen, Gemini (eigener API-Key für den Schultracker) liest Fächer und Stunden aus. Bei Unklarem fragt die App nach (ist das wirklich eine Stunde? Name ändern? welche Farbe für welches Fach?), legt dann die Fächer an und baut auf Wunsch den Stundenplan. Gehört zur KI-Idee, Key nur serverseitig über `api/`, Plan in `KI-PLAN.md` prüfen. Erst kurzer Plan + Absprache (fremder Dienst, Bilder verlassen die App)
- [ ] (4.19.3) Foto-Scan-Limits: 3/Konto/Tag (Berlin), 30 s Pause, 30/Tag insgesamt, Hauptmodell max. 15/Tag und 4/Minute (Googles Gratis-Limit 20/Tag, 5/Min, Reset 09:00 deutscher Zeit), danach Flash-Lite max. 300/Tag; Zähler in `aiUsage/{uid}` und `aiUsage/_all`. Offen: `aiUsage/{uid}` wird beim Konto-Löschen noch nicht entfernt (`lib/deleteAccount.js` und Admin-Funktion prüfen); Werte bei Wechsel auf Abrechnung anpassen
- [ ] Push-Benachrichtigungen überarbeiten: funktionieren nicht zuverlässig (14.12.2026). Bis dahin mit „Beta“-Zeichen und Hinweis in den Einstellungen und im Onboarding gekennzeichnet (still, ohne Versionssprung, in 4.19.3). Ursache erst suchen (cron-job.org-Lauf, `CRON_SECRET`, Geräte-Tokens in `devices`, iOS-Zustellung)
- [x] (4.20.1) Noten-Widgets für Home (Handy, iPad, Desktop), Wunsch 15.12.2026: mehrere Widgets, jeweils konfigurierbar (was sie zeigen, wie, Größe Klein/Mittel/Groß), zum Beispiel Gesamtschnitt als Ring, Schnitt eines Fachs, letzte Noten. Kommt als Folge-Update nach dem Noten-Release (4.20.x), Widgets in `components/home/widgets.jsx` (`WIDGETS`) und `phoneWidgets.jsx`
- [ ] Noten (4.20.0, veröffentlicht 15.12.2026): Onboarding-Schritt "Deine Noten" (Noten oder Punkte) gebaut, aber noch nicht mit frischem Konto getestet; "Note am Test eintragen" bewusst NICHT gebaut (Entscheidung 15.12.2026, nur falls er es später wieder will)
- [ ] Noten: Fach-Unterseite (Wunsch 15.12.2026): auf den Fachnamen in der Karte tippen, dann eigene Seite pro Fach mit Liste aller Noten (Datum, Art, Gewicht, Notiz), dort auch bearbeiten und löschen. Aktuell geht Bearbeiten/Löschen nur über Tippen auf die Noten-Kreise. Wird gemeinsam mit anderen Wünschen später gesammelt, noch nicht gebaut
