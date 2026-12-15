# Plan: Noten eintragen

Stand: Entwurf zur Absprache (noch nichts gebaut). Datenmodell ändert sich, daher erst freigeben.

## Ziel
Noten pro Fach eintragen, Schnitt pro Fach, pro Halbjahr und fürs ganze Jahr sehen, plus ein Probe-Rechner, der nichts speichert. Möglichst wenig Daten.

## Datenmodell (kleinste Lösung)
Eine neue Unterkollektion `users/{uid}/grades`, ein Dokument pro Note:

```
{ subject: 'Mathe', value: 2, weight: 1, kind: 'schul' | 'ex' | 'muendlich', term: 1 | 2, date: '2026-12-15', createdAt }
```

- `value`: Zahl 1 bis 6, auch Zehntel erlaubt (2,3). Schrittweite 0,1 (oder +/- als Option).
- `weight`: Gewichtung der einzelnen Note (Standard 1). Alternativ pro Art (siehe offene Fragen).
- `term`: Halbjahr 1 oder 2. Das Gesamtjahr ist der Schnitt über beide Halbjahre.
- `testId` (optional): Verknüpfung zu einem Test, damit man zu einem Test nachträglich die Note eintragen kann (alte Idee "Notenverwaltung").
- Fachname statt Fach-ID, wie bei Hausaufgaben und Tests schon üblich. Wird ein Fach umbenannt, nimmt die bestehende Umbenennungslogik die Noten mit (prüfen).

Warum so: ein kleines Dokument pro Note, keine Mehrfachlisten, keine Berechnungen gespeichert. Alle Schnitte werden beim Anzeigen berechnet.

## Anpassungen im Code
- `lib/deleteAccount.js`: `grades` zu `SUBCOLLECTIONS` hinzufügen (und gleich `aiUsage/{uid}` aufräumen, falls machbar).
- `firestore.rules`: nichts nötig, die bestehende Regel `users/{uid}/{subcollection}/{doc}` deckt es ab. Also keine Console-Änderung.
- Bubble: Noten werden **nie** geteilt. Nur privat.
- `lib/grades.js` (neu): Berechnung. Schnitt eines Fachs = Summe(Wert × Gewicht) / Summe(Gewicht). Halbjahr = Schnitt der Fachschnitte des Halbjahrs. Gesamtjahr = Schnitt der beiden Halbjahre, oder der Fachschnitte (siehe offene Fragen).
- `pages/Noten.jsx` (neu), Route `/noten` oder Unterseite unter Einstellungen/Start (siehe offene Fragen).
- `pages/Pruefungen.jsx`: bei vergangenen Tests Knopf "Note eintragen".
- Home: kleines optionales Widget "Notenschnitt" (spätere Stufe, nicht im ersten Wurf).

## Oberfläche
1. **Übersicht**: Umschalter Halbjahr 1 / Halbjahr 2 / Gesamtjahr, große Zahl für den Gesamtschnitt, darunter eine Karte pro Fach mit Fachfarbe, Schnitt und Notenliste als Chips.
2. **Note eintragen**: Sheet mit Fach, Note (Zahlenreihe 1 bis 6 zum Tippen, feiner mit Zehntel), Art, Gewichtung, Datum, Halbjahr (Vorgabe nach Datum).
3. **Probe-Rechner**: Sheet "Was wäre wenn". Fach wählen (oder frei), bestehende Noten werden vorgeladen, man fügt Probe-Noten mit Gewichtung hinzu und sieht den neuen Schnitt live. Es wird nichts gespeichert. Zusatz: "Welche Note brauche ich, um auf X zu kommen?".
4. Design im bestehenden dunklen Kachel-Look, Fachfarben verwenden, später von dir Design-Feedback.

## Reihenfolge
1. Datenmodell, `lib/grades.js`, Löschlogik (klein, kein Design).
2. Seite mit Übersicht + Eintragen.
3. Probe-Rechner.
4. Note direkt am Test eintragen.
5. Optional: Home-Widget.
Danach: lokal mit dem Test-Konto zeigen, dann nach deinem OK veröffentlichen (neue Version).

## Offene Fragen an dich
1. **Notensystem**: 1 bis 6 (wie in Deutschland, kleiner ist besser)? Oder auch Punkte (0 bis 15, Oberstufe)?
2. **Gewichtung**: pro Note frei wählbar, oder fest nach Art (zum Beispiel Schulaufgabe/Ex zählt doppelt, mündlich einfach)? Vorschlag: Standard nach Art, aber pro Note änderbar.
3. **Gesamtjahr**: Schnitt aus den beiden Halbjahren, oder alle Noten des Jahres zusammen?
4. **Wo in der App**: eigener Tab, Unterseite in den Einstellungen oder Karte auf der Startseite?
5. **Fächer ohne Note** (zum Beispiel Sport nur als Teilnahme): einfach weglassen?
6. **Schuljahr wechseln**: Noten nach dem Jahr archivieren oder löschen? Vorschlag erst mal: Eintrag hat ein Datum, ältere Jahre werden später ausgeblendet.

## Entscheidungen (15.12.2026)
- Notensystem umschaltbar: Noten 1 bis 6 oder Punkte 0 bis 15 (Einstellung auf der Noten-Seite; Frage im Onboarding noch offen).
- Gewichtung nach Art voreingestellt (Schulaufgabe 2, Test 1, mündlich 1, sonstiges 1), Standardwerte änderbar, pro Note eigene Gewichtung plus Notiz.
- Halbjahr = nur dessen Noten, Gesamtjahr = alle Noten beider Halbjahre zusammen.
- Eigener Tab `/noten` (Handy: über Home und Einstellungen erreichbar), drei Testdesigns A Ring / B Liste / C Kacheln.
- Stand: lokal gebaut, noch nicht committet oder veröffentlicht.
