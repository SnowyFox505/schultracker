// Newest first. Add an entry (and bump package.json's version) with every production deploy.
export const CHANGELOG = [
  {
    version: '4.19.4',
    date: '14.12.2026',
    title: 'Benachrichtigungen als Beta gekennzeichnet',
    items: ['Benachrichtigungen haben jetzt ein „Beta“-Zeichen und einen Hinweis, dass sie noch nicht immer zuverlässig sind'],
  },
  {
    version: '4.19.3',
    date: '14.12.2026',
    title: 'Stundenplan-Foto: Limits',
    items: [
      'Pro Konto sind 3 Scans am Tag möglich, mit 30 Sekunden Pause dazwischen',
      'Ist die KI ausgelastet, springt automatisch ein zweites Modell ein',
    ],
  },
  {
    version: '4.19.2',
    date: '14.12.2026',
    title: 'Stundenplan-Foto: Farben und Schulstart',
    items: [
      'Die Fachfarben werden aus dem Foto übernommen',
      'Neue Fächer bekommen einen eigenen Farb-Schritt, auch mit eigener Farbe aus dem Farbrad',
      'Schulstart lässt sich direkt in der Vorschau eintragen',
    ],
  },
  {
    version: '4.19.1',
    date: '14.12.2026',
    title: 'Stundenplan-Foto auch bei Einrichtung und Fächern',
    items: [
      'Beim Einrichten (Schritt „Deine Fächer“) kannst du den Stundenplan abfotografieren',
      'Auch unter Einstellungen → Fächer und Farben',
    ],
  },
  {
    version: '4.19.0',
    date: '14.12.2026',
    title: 'Stundenplan per Foto',
    items: [
      'Im Stundenplan unter „Bearbeiten“ lässt sich ein Foto einlesen, die Fächer und Stunden werden vorgeschlagen und vor dem Übernehmen geprüft',
      'Mit Fortschritts-Animation, bis zu 10 Scans pro Tag',
    ],
  },
  {
    version: '4.18.0',
    date: '14.12.2026',
    title: 'Termine im Stundenplan, schöneres Anpassen am Handy',
    items: [
      'Stundenplan: Schalter „Termine“ zeigt fällige Hausaufgaben, Tests und Termine der Woche klein unter den Tagen',
      'Startseite anpassen am Handy: echte Live-Vorschau der Felder, Ziehen am Griff, Größe sofort sichtbar',
      'Beim „Dazuholen“ gibt es ein Auge mit Vorschau des Feldes',
      'Neuer Glas-Schalter, auch bei „Alte Tests“ in den Einstellungen',
    ],
  },
  {
    version: '4.17.2',
    date: '11.12.2026',
    title: 'Design-Update, jetzt auch fürs Handy',
    items: [
      'Startseite am Handy selbst bauen: ganz unten auf „Startseite anpassen“',
      'Neue Handy-Felder: Jetzt und danach, Einpacken und kleine Kacheln',
      'Neu für alle Geräte: Wochenplan und Kalender',
      'Fast alle Felder gibt es jetzt in Klein, Mittel und Groß',
      'Design für alle Geräte oder nur für dieses (Einstellungen → Aussehen)',
      'Einstellungen aufgeräumt: Konto über deine Profilkarte, Neues und alte Tests unter „App“',
    ],
  },
  {
    version: '4.17.1',
    date: '10.12.2026',
    title: 'Kurze Einführung zum Anpassen',
    items: [
      'Auf iPad und Computer zeigt dir eine einmalige Einführung, wie du die Startseite anpasst',
      'Voreingestellt ist wieder die gewohnte Ansicht „Original“',
      'Während der Einführung öffnet „+ Widget“ kein Fenster mehr',
    ],
  },
  {
    version: '4.17.0',
    date: '10.12.2026',
    title: 'Neue Startseite für iPad und Computer',
    items: [
      'Mehr auf einen Blick: Tagesplan mit Tests und Terminen, Aufgaben zum direkt Abhaken und die nächsten 7 Tage',
      'Oben rechts auf „Anpassen“: Original, Neu oder Eigenes wählen',
      'Bei „Eigenes“ ziehst du Widgets am Titel, änderst Breite und Größe, entfernst sie oder holst neue dazu',
      'Neue Widgets: Schulschluss, Countdown, Uhr, letzte Notizen und Verknüpfungen',
      'Am Handy bleibt die Startseite wie gewohnt',
    ],
  },
  {
    version: '4.16.1',
    date: '10.12.2026',
    title: 'Glas-Streifen in der Seitenleiste',
    items: [
      'Auf iPad und Desktop ist die Leiste wieder links, jetzt mit Glas-Effekt: antippen oder gedrückt halten und rauf- oder runterziehen',
      'Lieber unten wie am Handy? Einstellungen → Design → Navigationsleiste',
    ],
  },
  {
    version: '4.16.0',
    date: '10.12.2026',
    title: 'Private Hausaufgaben',
    items: [
      'In der Bubble kannst du bei Hausaufgaben „Nur ich“ wählen',
      'Hausaufgaben gehen auch ohne Fach: „Allgemein“ steht immer zur Auswahl',
    ],
  },
  {
    version: '4.15.0',
    date: '10.12.2026',
    title: 'Aufgeräumt',
    items: [
      'Tests und Termine werden 2 Tage nach ihrem Datum automatisch gelöscht. Abschalten: Einstellungen → Alte Tests',
      'Projekte: Titel antippen und umbenennen',
      'Die Bubble nimmt jetzt die Farben deines Designs an',
    ],
  },
  {
    version: '4.14.0',
    date: '02.12.2026',
    title: 'Fünf Designs zur Auswahl',
    items: [
      'Neu in den Einstellungen: Design. Wähle zwischen Klassik, Glut, Graphit, Mitternacht und Lagune',
      'Beim Einrichten kannst du dir ein Design aussuchen, es gilt nach dem Willkommen-Bildschirm',
      'Neue Kacheln auf Heute: farbige Ecke bei den drei kleinen, Farbstreifen bei Steht an',
    ],
  },
  {
    version: '4.13.1',
    date: '02.12.2026',
    title: 'Leiste trifft besser',
    items: [
      'Die untere Leiste reagiert jetzt auch, wenn du neben das Symbol oder auf den Text tippst',
    ],
  },
  {
    version: '4.13.0',
    date: '01.12.2026',
    title: 'Neue Leiste im Glas-Look',
    items: [
      'Die Leiste unten auf dem Handy schwebt jetzt als Glas-Leiste über dem Inhalt',
      'Gedrückt halten und ziehen: die Blase folgt deinem Finger und rastet beim Loslassen ein',
    ],
  },
  {
    version: '4.12.0',
    date: '28.11.2026',
    title: 'Design-Update',
    items: [
      'Jedes Fach hat jetzt auch auf Home und bei den Hausaufgaben seine eigene Farbe',
      'Home zeigt die nächste Stunde auch übers Wochenende ("Montag als Erstes"), und "Nächster Test" zählt keine vergangenen Tests mehr mit',
      'Versehentlich gelöscht? Jetzt gibt es "Rückgängig" — und die Lösch-Kreuze und Haken sind leichter zu treffen',
      'Eingabe-Fenster lassen sich auch auf kleinen Displays scrollen und haben ein Schließen-Kreuz; Speichern hängt ohne Netz nicht mehr',
      'Begrüßung wieder sichtbar, Überschriften aufgeräumt, und leere Seiten haben einen Knopf zum direkt Eintragen',
      'Alle Seiten im neuen Kachel-Look',
      'Die Schrift kommt jetzt direkt aus der App, nicht mehr von Google',
      'Fix: wer sich mit Google anmeldet, kann sein Konto jetzt auch löschen',
      'Fix: keine rote Fläche mehr unter Kacheln, und der Plus-Knopf verdeckt auf dem iPhone die untere Leiste nicht mehr',
      'Stundenplan: der heutige Tag und die laufende Stunde sind markiert',
      'Die runden Knöpfe oben verschwinden beim Scrollen; untere Leiste und Eingabe-Fenster aufgefrischt',
    ],
  },
  {
    version: '4.11.1',
    date: '01.10.2026',
    title: 'Kalender-Export-Fix + wichtiger Hintergrund-Fix',
    items: [
      'Fix: beim Export fehlte auf dem iPhone/iPad die Option, die Termine direkt in den Kalender zu übernehmen — lag an einer iOS-Eigenheit (verlangt eine echte Serverantwort statt einer im Browser erzeugten Datei, gerade bei installierten Apps). Jetzt zeigt iOS "Alle hinzufügen" direkt an',
      'Dabei gefunden und mitbehoben: eine zu weit gefasste Weiterleitungsregel hat seit dem 14.09. alle /api-Aufrufe (inkl. der Push-Erinnerungen) ins Leere laufen lassen, statt sie an die eigentliche Funktion weiterzugeben — Push-Benachrichtigungen dürften seitdem nicht zuverlässig gelaufen sein',
    ],
  },
  {
    version: '4.11.0',
    date: '01.10.2026',
    title: 'Termine exportieren',
    items: [
      'Neu bei Tests/Termine: "Auswählen" antippen, beliebige Einträge markieren, dann "In Kalender exportieren"',
      'Öffnet den Teilen-Dialog (iPhone/iPad) bzw. lädt eine Datei herunter (Desktop) — einmal in deinen Kalender importieren, fertig',
    ],
  },
  {
    version: '4.10.0',
    date: '01.10.2026',
    title: 'Update-Animation im Banner',
    items: [
      'Tippst du im Update-Banner auf "Aktualisieren", läuft jetzt dieselbe Lade-Animation wie beim manuellen "App aktualisieren" in den Einstellungen, statt dass scheinbar nichts passiert, bis die App ein paar Sekunden später von selbst neu lädt',
    ],
  },
  {
    version: '4.9.0',
    date: '01.10.2026',
    title: 'App startet zuverlässiger',
    items: [
      'Fix: nach längerer Pause (App über Nacht offen, Netzwerkwechsel) konnte "Lädt deinen Stundenplan …" auf iPhone/iPad ewig hängen bleiben, bis man einmal auf eine andere Seite und zurück ging',
      'Die App merkt sich deine Daten jetzt lokal auf dem Gerät, sodass beim Öffnen sofort etwas angezeigt wird, während sie sich im Hintergrund neu verbindet',
    ],
  },
  {
    version: '4.8.1',
    date: '30.09.2026',
    title: 'Stundenzeiten übersichtlicher',
    items: [
      'Im Stundenplan steht jetzt bei jeder Stunde auch die Endzeit (z. B. "07:50–08:35"), nicht nur der Start — dadurch ist auf einen Blick klar, warum nach einer Pause eine größere Zeitlücke entsteht',
      'Voreingestellter Schulstart (falls noch nicht selbst gesetzt) ist jetzt 07:50 statt 08:00',
    ],
  },
  {
    version: '4.8.0',
    date: '29.09.2026',
    title: 'Bubble-Feinschliff',
    items: [
      'Die schwebenden Namen in der Bubble bewegen sich jetzt auf individuelleren, runderen Bahnen statt alle auf derselben Linie hin und her',
      'Fix: Bubble verlassen als letztes Mitglied ist jetzt zuverlässig möglich (schlug vorher an einer Firestore-Regel fehl und brach den Aufräum-Vorgang ab)',
    ],
  },
  {
    version: '4.7.0',
    date: '29.09.2026',
    title: 'Tests / Termine & echte Stundenzeiten',
    items: [
      'Beim Hinzufügen wählbar: "Test" oder "Termin" (z. B. für Ausflüge, Abgaben, allgemeine Ereignisse)',
      'Die "Nächster Test in"-Kachel auf dem Home-Dashboard zählt jetzt nur noch echte Tests, keine allgemeinen Termine mehr',
      'Bestehende Einträge gelten automatisch weiter als Test',
      'Neu im Stundenplan (Bearbeiten): "Schulstart" einstellbar — die App berechnet daraus zusammen mit deinen Pausen alle Stundenzeiten selbst (45 Min. pro Stunde), statt eine feste Zeittabelle zu raten',
      'Fix: die Heute-Karte zeigte "nichts mehr heute", obwohl der Unterricht noch lief — passiert genau in der letzten eingetragenen Stunde des Tages. Zeigt jetzt "Läuft gerade" statt fälschlich auf morgen zu springen',
      'Betrifft auch die Push-Erinnerungen (nur außerhalb der Schulzeit senden)',
    ],
  },
  {
    version: '4.6.0',
    date: '25.09.2026',
    title: 'Schulschluss festlegen',
    items: [
      'Im Stundenplan (Bearbeiten) kannst du pro Wochentag eine feste Schulschluss-Zeit eintragen',
      'Wird verwendet, wenn nicht jede Stunde im Plan steht: die Heute-Karte weiß dann trotzdem, wann dein Tag vorbei ist',
      'Push-Erinnerungen ("nur außerhalb der Schulzeit") nutzen die Zeit jetzt ebenfalls, auch für Freistunden',
    ],
  },
  {
    version: '4.5.0',
    date: '25.09.2026',
    title: 'Home-Dashboard-Fixes',
    items: [
      'Doppelstunden-Bug behoben: die große Karte zeigte am Übergang zwischen den beiden Hälften (z. B. genau um 10:40) kurz die falsche nächste Stunde',
      'Die Karte aktualisiert sich jetzt jede Minute von selbst, auch wenn die Seite offen bleibt',
      'Fix: kurz nach dem Öffnen der App konnte die Karte fälschlich "Wochenende"/"nichts mehr heute" zeigen, weil der Stundenplan noch nachlud',
      'Fix: die Start-Animationen (Einrichtung, Willkommen, Abmelden, Bubble) konnten sich in seltenen Fällen selbst verlängern und hängen bleiben',
    ],
  },
  {
    version: '4.4.0',
    date: '22.09.2026',
    title: 'Update-Hinweis',
    items: [
      'Neues kleines Banner: erscheint, sobald ein Update von mir offiziell freigegeben ist',
      'Warst du schon automatisch drauf, bekommst du nur eine kurze Info statt eines Knopfs',
    ],
  },
  {
    version: '4.3.3',
    date: '22.09.2026',
    title: 'Kurzer Willkommens-Effekt öfter',
    items: [
      'Der kurze Funken-Effekt beim App-Öffnen erscheint jetzt auch, wenn du die App nur in den Hintergrund geschickt hattest (z. B. Home-Bildschirm), nicht nur nach komplettem Schließen',
      'Kurze Unterbrechungen (kurz weggeschaut, ein Dialog) lösen ihn nicht aus',
    ],
  },
  {
    version: '4.3.2',
    date: '22.09.2026',
    title: 'Dashboard-Feinschliff',
    items: [
      'Kacheln umbenannt: Hausaufgaben, Nächster Test in, Fällig diese Woche (statt der oft leeren Projekt-Zahl)',
      'Die große Karte zeigt jetzt immer die nächste Stunde, auch während des Unterrichts; bei Doppelstunden die übernächste',
      '"Steht an" zeigt nur noch die nächsten 2 Wochen',
      'Hausaufgabe, Test und Projekt sind jetzt farblich und mit Label unterscheidbar',
    ],
  },
  {
    version: '4.3.1',
    date: '22.09.2026',
    title: 'Neues Heute-Dashboard',
    items: [
      'Große Karte zeigt die laufende oder nächste Stunde statt einer langen Liste',
      'Aufgaben, nächster Test und Projekte als schnelle Zahlen',
      '"Steht an": Aufgaben, Tests und Projekt-Abgaben zusammen, nach Dringlichkeit sortiert',
      'Fix: der Plus-Knopf bei Projekte "backte" beim Öffnen kurz oben rechts, jetzt wie überall',
    ],
  },
  {
    version: '4.3.0',
    date: '21.09.2026',
    title: 'Benachrichtigungen pro Gerät',
    items: [
      'Jedes Gerät hat seine eigenen Einstellungen: an oder aus, Uhrzeiten und Test-Tage',
      'Du siehst deine anderen Geräte und kannst sie ein- oder ausschalten',
      'Die Test-Nachricht geht nur an das Gerät, auf dem du gerade bist',
    ],
  },
  {
    version: '4.2.0',
    date: '21.09.2026',
    title: 'Projekte',
    items: [
      'Neuer Bereich „Projekte“ für Schulprojekte, mit Aufgaben, wichtigen Daten, Links, einem Foto und Notizen',
      'Projekte mit der ganzen Bubble oder nur mit bestimmten Leuten teilen, Abhaken gilt für alle',
      'Wenn du eine Bubble verlässt, bleiben fremde Projekte als Archiv (nur lesen) bei dir',
      'Abgaben erscheinen auf der Startseite bei den anstehenden Terminen',
    ],
  },
  {
    version: '4.1.0',
    date: '21.09.2026',
    title: 'Neue Animationen',
    items: [
      'Neuer Start: Funken sammeln sich im Logo, es platzt in Wellen und Funken auf und fliegt nahtlos in den Login-Screen',
      'Dieselbe Animation nach dem Abmelden',
      'Einführung nach der Einrichtung: Logo-Ausbruch, dann fliegen die fünf Bereiche der App ein',
      'Konto löschen: ruhiger Abschied, das Logo löst sich in Funken auf',
      'App aktualisieren: Funken strömen ins Logo, danach landest du direkt bei „Was ist neu“, wo der neueste Eintrag aufleuchtet',
      'Einfliegen mit Glanz auch in Einstellungen, Bubble-Seite und Startseite',
      'Hausaufgabe abhaken und „Gespeichert“ mit kleinen Funken',
      'Bubble erstellen, beitreten und verlassen: glasige Bubble, Funken und die anderen Mitglieder schweben schon darin, wenn du eintauchst',
    ],
  },
  {
    version: '4.0.0',
    date: '21.09.2026',
    title: 'Das Design-Update',
    items: [
      'Bubble-Seite neu: Code groß und übersichtlich, QR-Code auf Knopfdruck',
      'Teilen-Einstellungen als eigene Karten mit Symbolen',
      'Bubble verlassen ganz unten, dezent',
    ],
  },
  {
    version: '3.7.0',
    date: '21.09.2026',
    title: 'Teilen, Aufräumen, Stift',
    items: [
      'Bubble: getrennt einstellen, ob du geteilte Tests siehst und ob du deine teilst',
      'Abgehakte Hausaufgaben verschwinden automatisch am Tag nach dem Fälligkeitsdatum',
      'Stift: schnelles Schreiben verliert keine Striche mehr',
    ],
  },
  {
    version: '3.6.0',
    date: '20.09.2026',
    title: 'Neue Bubble-Optik',
    items: ['Die Bubble sieht jetzt aus wie eine echte, schimmernde Luftblase'],
  },
  {
    version: '3.5.0',
    date: '20.09.2026',
    title: 'Neue Einstellungen und Versionsanzeige',
    items: [
      'Einstellungen als übersichtliche Liste mit Unterseiten',
      'Versionsnummer und Änderungsliste (das hier)',
      'Neue Lade-Animation mit deinem Logo',
    ],
  },
  {
    version: '3.4.0',
    date: '20.09.2026',
    title: 'Animationen',
    items: [
      'Bubble erstellen, beitreten und verlassen mit eigener Animation',
      'Animation beim Aktualisieren der App',
    ],
  },
  {
    version: '3.3.0',
    date: '20.09.2026',
    title: 'Push-Benachrichtigungen',
    items: [
      'Erinnerung an offene Hausaufgaben für morgen',
      'Test-Countdown (z. B. 5 Tage vorher und am Vorabend)',
      'Uhrzeiten einstellbar, optional nur außerhalb der Schulzeit',
      'Eigener Schritt beim Einrichten',
    ],
  },
  {
    version: '3.2.0',
    date: '19.09.2026',
    title: 'Bubble teilen',
    items: [
      'Tests und Termine mit der Bubble teilen (jeder stellt es für sich ein)',
      'Stundenplan teilen und importieren',
      'Fotos bei Tests',
      'QR-Code und Kamera-Scanner zum Beitreten',
    ],
  },
  {
    version: '3.0.0',
    date: '19.09.2026',
    title: 'Die Bubble',
    items: [
      'Hausaufgaben mit Freunden teilen, per Code beitreten',
      'Abhaken und Löschen betrifft nur dich, Bearbeiten gilt für alle',
      'Schwebende Bubble mit den Namen aller Mitglieder',
    ],
  },
  {
    version: '2.0.0',
    title: 'Mehr Komfort',
    items: [
      'Bearbeiten für Hausaufgaben, Tests und Notizen',
      'Pausen im Stundenplan',
      '"Nächste Stunde"-Knopf bei Hausaufgaben',
      'Stift-Modus mit Zurück-Knopf',
      'Abmelden mit Bestätigung und Animation',
    ],
  },
  {
    version: '1.0.0',
    title: 'Die Grundapp',
    items: ['Stundenplan, Hausaufgaben, Tests und Notizen', 'Fächer mit eigenen Farben', 'Anmeldung und Einrichtung'],
  },
]
