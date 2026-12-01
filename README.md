# Meal Match

Eine statisch gehostete PWA mit Supabase-Anmeldung und automatischem Geräte-Sync.
Rezepte, Zutaten, Vorrat, Planung, Einkauf und Austauschgruppen werden gemeinsam
gespeichert. Kein Build erforderlich.

## GitHub Pages

Die Dateien direkt im Repository-Hauptverzeichnis ablegen und unter
**Settings → Pages → Deploy from a branch → main → /(root)** veröffentlichen.
Die Ordner `icons` und `vendor` sowie `cloud.js` und `sync-core.js` müssen ebenfalls
veröffentlicht werden. `.nojekyll` bleibt im Hauptverzeichnis. Kein Build erforderlich.

Persönliche Meal-Match-JSONs gehören auf dein Gerät; lade sie in der App über
**JSON laden**, nicht ins Repository.

## iPhone

Die Pages-Adresse in Safari öffnen, **Teilen → Zu Home-Bildschirm hinzufügen**
auswählen und **Als Web-App öffnen** aktivieren, falls angezeigt. Beim ersten
Start über das App-Symbol kurz online bleiben. Die Oberfläche kann danach aus
dem App-Cache starten; iOS kann diesen Cache später entfernen.

## Rezeptsuche

Im Tab **Gerichte** nach Rezeptnamen, Untertiteln oder Zutaten suchen.
Mehrere Begriffe werden kombiniert, z. B. **Hähnchen Reis**. Großschreibung,
Umlaute und vorhandene Zutaten-Aliase werden berücksichtigt. Das Kreuz im
Suchfeld oder Escape leert die Suche; die Filter gelten zusätzlich.
Die Suche verändert deine JSON nicht.

## Zutaten & Vorrat

Das Suchfeld filtert Zutaten nach Namen oder Kategorie; auch mehrere Begriffe
und Zutaten-Aliase sind möglich. **Neue Zutat** öffnet den Eingabedialog.
Tippe auf eine Zutatenzeile, um den Vorrat umzuschalten: hellgrün bedeutet
vorhanden, weiß bedeutet nicht vorhanden. Die **drei Punkte** öffnen die
Zutatendetails mit Bearbeitung und Löschen. Bei Verwendung in Rezepten fragt
die App vor dem Löschen nach.

Rezeptnamen in den Zutatendetails öffnen das Rezept im Tab **Gerichte**.
Zutatennamen im Rezept öffnen die Zutatendetails im Tab **Vorrat**.
Die Häkchen der Einkaufsliste markieren weiterhin gekaufte Zutaten.

## Rückgängig, Kategorien und Alternativen

Über den Pfeil neben dem Dateistatus, den Hinweis **Rückgängig** oder Strg+Z
außerhalb von Eingabefeldern lassen sich die letzten 30 Datenänderungen
zurücknehmen. Dazu gehören Vorrat, Planung, Bearbeitung und Löschen mit allen
Verweisen. Nach einem JSON-Import beginnt der Verlauf neu. Er wird nur für die
aktuelle Sitzung gehalten. Rückgängig wird wie jede andere Änderung automatisch
mit der Cloud abgeglichen. Heruntergeladene JSON-Sicherungen bleiben unverändert.

Vorratskategorien lassen sich über ihre Überschrift einklappen. Bei der Suche
werden Treffer automatisch aufgeklappt. Diese Ansichtseinstellung verändert
die JSON nicht. Auf kleinen Bildschirmen erscheint bei geplanten Gerichten
eine aufklappbare Auswahlleiste oberhalb der Navigation.

Über **Vorrat → Austauschbar** oder die Zutatendetails legst du Gruppen mit
mindestens zwei Zutaten an, z. B. Zitrone/Limette oder ausgewählte Käsesorten.
Eine vorhandene Zutat deckt alle Zutaten ihrer Gruppe beim Matching ab.
Einkauf und Best Value rechnen mit diesen Gruppen; die Einkaufsliste nennt
auch mögliche Alternativen und vermeidet doppelte Gruppeneinträge.
Der tatsächliche Vorrat bleibt für jede Zutat einzeln markierbar.
Jede Zutat kann einer Gruppe angehören. Gruppen gelten für alle Rezepte.

Gruppen werden als optionales Feld ingredientGroups in der JSON gespeichert.
Bisherige Dateien bleiben ladbar und starten ohne definierte Gruppen.

## Bedienung auf Handy und PC

Die obere Leiste zeigt dein Konto, den Sync-Status und **Synchronisieren**.
Änderungen werden automatisch gespeichert; der Button startet einen Abgleich von Hand.
Im Menü mit den drei Punkten findest du **JSON laden**, **JSON herunterladen**
sowie Installation und App-Updates. Suche und Filter bleiben beim Scrollen
erreichbar; das Fragezeichen erklärt die Bedienung.

Die Rezeptkarte öffnet das Rezept über ihre gesamte Fläche. **Einplanen** bleibt
eine getrennte Aktion. Auf dem Handy nutzen Details den sichtbaren Bildschirm
mit festem Kopf- und Aktionsbereich. Am PC stehen Zutaten und Zusatzangaben
nebeneinander. Beim Wechsel zwischen Rezept und Zutat führt **Zurück zu …**
zum vorherigen Fenster; Suche, Filter und Scrollposition bleiben erhalten.
Nicht übernommene Formulareingaben werden vor dem Verwerfen abgefragt.

Austauschbare Zutaten haben eine eigene Gruppenübersicht. Im Gruppeneditor
stehen ausgewählte Zutaten oben und die weiteren Suchtreffer darunter.
In der Einkaufsliste lässt sich die ganze Zutatenzeile abhaken.
Erledigte Einträge stehen gesammelt unten. Auf dem Handy bleibt die Aktion
zum Übernehmen in den Vorrat oberhalb der Navigation erreichbar.

Die Browserprüfung verwendet ausschließlich synthetische Testdaten.
Die Fenster wurden bei Handy- und Desktop-Abmessungen überprüft; das ersetzt
keinen Test der iOS-Systemleisten auf dem tatsächlichen iPhone.

## Funktionstests

Im Projektordner:

```sh
node --test tests/*.test.cjs
```
Die Tests prüfen Datenänderungen, Rückgängig, Verknüpfungen, Suche, Gruppen,
Einkauf, Best Value und JSON-Kompatibilität ohne zusätzliche Abhängigkeiten.

## Anmeldung und Geräte-Sync

1. In Supabase unter **Authentication → Users** das eigene Konto mit E-Mail und
   Passwort anlegen und bestätigen. Öffentliche Registrierungen deaktivieren.
2. Als **Site URL** und **Redirect URL** genau
   `https://hmhshoky.github.io/meal-match-pwa/` eintragen.
3. `supabase/schema.sql` einmal im SQL Editor ausführen. Wurde der im Chat
   gelieferte SQL-Block schon ausgeführt, diesen Schritt überspringen.
4. Die App-Dateien auf GitHub Pages veröffentlichen. Am Handy mit dem angelegten
   Konto anmelden und einmal die neueste JSON über **JSON laden** importieren.
5. Warten, bis **Synchronisiert** erscheint. Am PC mit demselben Konto anmelden.
   Der Datenstand wird automatisch geladen; kein weiterer JSON-Import nötig.

Projekt-URL und Publishable Key stehen in `cloud.js`. Dieser Browser-Key ist
öffentlich und gewährt allein keinen Zugriff auf die Daten. RLS beschränkt
Lesen und Schreiben auf die angemeldete Benutzer-ID. Administrative Secret-
oder Service-Role-Keys gehören niemals ins Repository oder in die Website.
Die Versionsnummer wird vom Datenbank-Trigger erhöht, nicht vom Browser.

Nach jeder Änderung wird ein lokaler Stand samt ausstehenden Änderungen in
IndexedDB gespeichert. Online folgt der Cloud-Abgleich nach kurzer Verzögerung.
Andere Geräte erhalten Änderungen über Realtime oder spätestens beim nächsten
Abgleich (alle 20 Sekunden im sichtbaren Tab). Offene Detail- und Eingabefenster
halten eingehende Änderungen bis zum Schließen zurück.

Ein zuvor angemeldetes Gerät kann mit seinem gespeicherten Stand offline
weiterarbeiten. Beim ersten Anmelden ist Internet erforderlich. Der Service
Worker speichert ausschließlich App-Dateien; persönliche Daten liegen separat
im lokalen Kontospeicher und in Supabase. Browserdaten löschen oder ein vom
Betriebssystem geleerter Speicher entfernt die lokale Offline-Kopie. Bereits
synchronisierte Daten werden beim nächsten Online-Login erneut geladen.

Zwei Tabs auf demselben Gerät werden über Web Locks vor parallelem Bearbeiten
geschützt, sofern der Browser diese Funktion unterstützt. Handy und PC dürfen
parallel geöffnet bleiben. Änderungen desselben Datenstands werden mit einer
geprüften Versionsnummer gespeichert. Bei konkurrierenden Änderungen öffnet
**Konflikt lösen** die Auswahl zwischen Geräte- und Cloudstand. Die App führt
solche Änderungen nicht automatisch zusammen. Beide Varianten können vorab
als JSON heruntergeladen werden; beim Auflösen bleibt zusätzlich eine lokale
Konfliktsicherung erhalten (**Dein Konto → Konfliktsicherung laden**).

**Auf diesem Gerät abmelden** beendet die Sitzung auf diesem Gerät. Die lokale
Kontokopie bleibt für eine spätere Anmeldung erhalten; sie wird keinem anderen
Konto angezeigt. Das Passwort kann im Anmeldefenster zurückgesetzt werden.

## JSON-Sicherungen und Import

**JSON laden** ersetzt den gesamten aktuellen Stand nach Validierung. Wenn schon
Daten vorhanden sind, fragt die App nach und weist darauf hin, dass die Änderung
auch zu den anderen Geräten synchronisiert wird. Für den ersten Import die
neueste Handy-Datei verwenden; auf weiteren Geräten anschließend nur anmelden.

**JSON herunterladen** im Menü exportiert weiterhin den vollständigen Stand als
unabhängige Sicherung. Bestehende Dateien auf dem Gerät werden nicht automatisch
ersetzt. Persönliche Sicherungen gehören nicht ins öffentliche Repository.

## App-Updates

Nach Änderungen an App-Dateien `node scripts/cache-version.cjs` ausführen und
`sw.js` mit veröffentlichen. Die Cache-Version berücksichtigt alle ausgelieferten
Assets einschließlich Cloud-Code und Supabase-SDK. Danach die Tests ausführen.
Ein bereitstehendes Update kann über **App aktualisieren** geladen werden, sobald
Änderungen lokal gesichert sind und keine unübernommenen Formulareingaben bestehen.

## Einrichtungshinweise

- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: Passwort-Anmeldung](https://supabase.com/docs/guides/auth/passwords)
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [iPhone-Web-App](https://support.apple.com/de-de/guide/iphone/iphea86e5236/ios)
