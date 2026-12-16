# Meal Match

Eine statisch gehostete PWA mit Supabase-Anmeldung und Geräte-Sync per Knopfdruck.
Rezepte, Zutaten, Vorrat, Planung, Einkauf und Austauschgruppen werden gemeinsam
gespeichert. Kein Build erforderlich.

## GitHub Pages

Die Dateien direkt im Repository-Hauptverzeichnis ablegen und unter
**Settings → Pages → Deploy from a branch → main → /(root)** veröffentlichen.
Die Ordner `icons` und `vendor` sowie `app.js`, `styles.css`, `cloud.js`,
`sync-core.js` und `updates.js` müssen ebenfalls veröffentlicht werden. `.nojekyll` bleibt im Hauptverzeichnis. Kein Build erforderlich.

Persönliche Meal-Match-JSONs gehören auf dein Gerät; lade sie in der App über
**JSON laden**, nicht ins Repository.

## Aufbau und Verbindung

`index.html` enthält die Seitenstruktur, `styles.css` die Gestaltung und `app.js`
die Rezept- und Vorratsfunktionen. `cloud.js` verbindet den manuellen Sync mit
Supabase, `sync-core.js` schützt Datenstände bei konkurrierenden Änderungen.
`updates.js` kümmert sich ausschließlich um sichere Website-Updates.

Die Website besitzt keine eigene Installationsfunktion und keine Suchhilfe-Fenster.
Bereits auf dem Home-Bildschirm abgelegte Verknüpfungen bleiben nutzbar.

Der Browser speichert Seitendateien im Cache und Änderungen lokal in IndexedDB.
Das bedeutet nicht, dass die Seite offline ist: Offline bedeutet fehlende
Netzverbindung. Der Cloud-Abgleich braucht Internet. Der gespeicherte lokale
Stand kann bei Verbindungsverlust weiter angezeigt werden. Die frühere Anzeige
„Für offline vorbereitet“ wurde entfernt; der Sync-Status meldet eine fehlende
Verbindung bei Bedarf.

## Rezeptsuche

Im Tab **Gerichte** nach Rezeptnamen, Untertiteln oder Zutaten suchen.
Alle Suchbegriffe müssen gefunden werden: **Hähnchen Reis** findet Rezepte, die
sowohl Hähnchen als auch Reis im Namen, Untertitel oder in den Zutaten enthalten.
Die Begriffe dürfen in unterschiedlichen Feldern stehen; ihre Reihenfolge ist egal. Großschreibung,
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
aktuelle Sitzung gehalten. Rückgängig wird wie jede andere Änderung lokal
gespeichert und beim nächsten manuellen Sync mit der Cloud abgeglichen. Heruntergeladene JSON-Sicherungen bleiben unverändert.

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
Änderungen werden automatisch auf diesem Gerät gespeichert. Der Button wird bei
lokalen oder erkannten Cloud-Änderungen aktiv und startet den Abgleich von Hand.
Im Menü mit den drei Punkten findest du **JSON laden**, **JSON herunterladen**
sowie Website-Updates. Suche und Filter bleiben beim Scrollen erreichbar.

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
Die Darstellung berücksichtigt Handy- und Desktop-Abmessungen. Die aktuellen
Animationen und Systemleisten sollten zusätzlich auf einem echten iPhone geprüft werden.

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
   Konto anmelden und **Cloud laden** antippen. Ist die Cloud noch leer, einmal die
   neueste JSON über **JSON laden** importieren und **Synchronisieren** antippen.
5. Am PC mit demselben Konto anmelden und **Cloud laden** antippen.
   Kein weiterer JSON-Import nötig.

Projekt-URL und Publishable Key stehen in `cloud.js`. Dieser Browser-Key ist
öffentlich und gewährt allein keinen Zugriff auf die Daten. RLS beschränkt
Lesen und Schreiben auf die angemeldete Benutzer-ID. Administrative Secret-
oder Service-Role-Keys gehören niemals ins Repository oder in die Website.
Die Versionsnummer wird vom Datenbank-Trigger erhöht, nicht vom Browser.

Nach jeder Änderung wird ein lokaler Stand samt ausstehenden Änderungen in
IndexedDB gespeichert. Der Cloud-Abgleich erfolgt ausschließlich nach Klick auf
**Synchronisieren** bzw. **Cloud laden** oder einer ausdrücklichen Konfliktauswahl.
Es gibt keine regelmäßigen Datenabrufe. Beim Öffnen, Zurückkehren in die App und
Wiederverbinden wird nur die kleine Cloud-Versionsnummer geprüft. Eine Realtime-
Benachrichtigung aktiviert den Button bei Änderungen auf einem anderen Gerät;
der neue Stand wird dabei nicht in die App übernommen. Die Postgres-Realtime-
Nachricht kann den geänderten Datensatz enthalten und verursacht entsprechend
Datenverkehr, aber keinen regelmäßigen Abruf des gesamten Datenstands.

Beim Neustart wird der lokale Stand geladen; ausstehende Änderungen werden weder
beim Start noch beim Wiederverbinden automatisch hochgeladen. Auf einem neuen
Gerät wird der Cloudstand erst per Klick geladen. Offene Dialoge müssen vor dem
manuellen Abgleich geschlossen werden. **Cloud auf Änderungen prüfen** im Menü
prüft bei Bedarf nur die Versionsnummer, z. B. falls ein Hinweis verpasst wurde.
Neue Änderungen während eines laufenden Sync bleiben für den nächsten Klick lokal.

Ein zuvor angemeldetes Gerät kann mit seinem gespeicherten Stand offline
weiterarbeiten. Beim ersten Anmelden ist Internet erforderlich. Der Service
Worker speichert ausschließlich App-Dateien; persönliche Daten liegen separat
im lokalen Kontospeicher und in Supabase. Browserdaten löschen oder ein vom
Betriebssystem geleerter Speicher entfernt die lokale Offline-Kopie. Bereits
synchronisierte Daten lassen sich nach dem Online-Login über **Cloud laden**
erneut abrufen.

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
beim nächsten manuellen Sync auch zu den anderen Geräten übertragen wird. Für
den ersten Import die neueste Handy-Datei verwenden und dann synchronisieren;
auf weiteren Geräten anschließend anmelden und **Cloud laden** antippen.

**JSON herunterladen** im Menü exportiert weiterhin den vollständigen Stand als
unabhängige Sicherung. Bestehende Dateien auf dem Gerät werden nicht automatisch
ersetzt. Persönliche Sicherungen gehören nicht ins öffentliche Repository.

## Website-Updates

Nach Änderungen an App-Dateien `node scripts/cache-version.cjs` ausführen und
`sw.js` mit veröffentlichen. Die Cache-Version berücksichtigt alle ausgelieferten
Assets einschließlich Cloud-Code und Supabase-SDK. Danach die Tests ausführen.
Ein bereitstehendes Update kann über **Website aktualisieren** geladen werden, sobald
Änderungen lokal gesichert sind und keine unübernommenen Formulareingaben bestehen.

## Einrichtungshinweise

- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: Passwort-Anmeldung](https://supabase.com/docs/guides/auth/passwords)
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Kompakte Bedienung und Bewegung

Die Oberfläche verwendet Systemschriften, kleinere abgerundete Buttons und kurze
Druck-, Menü-, Tab- und Dialoganimationen. Bei reduzierter Bewegung werden die
Animationen deaktiviert. Eingabefelder behalten auf iPhones 16 Pixel Schriftgröße,
um unerwünschtes Vergrößern zu vermeiden. Die Rückgängig-Funktion bleibt erhalten.

Handy-Hinweise verschwinden nach der Hälfte der bisherigen Zeit: mit Rückgängig
nach 4 statt 8 Sekunden, sonst nach 1,75 statt 3,5 Sekunden. Am PC bleibt die
Anzeigedauer unverändert.

## Upload und Download

Oben sind immer zwei beschriftete SVG-Icons sichtbar (mit Titel und zugänglichem
Namen). **Upload** wird nur bei ausstehenden lokalen Änderungen aktiv und
überschreibt den Cloudstand mit diesem Gerätestand. **Download** wird aktiv,
wenn eine andere Cloudversion erkannt wurde, und ersetzt den Gerätestand durch
den Cloudstand. Auf neuen Geräten dient Download dem erstmaligen Laden.
Sind beide Stände geändert, sind beide Aktionen verfügbar; die geklickte Richtung
entscheidet. Nach erfolgreicher Übernahme werden die Buttons entsprechend deaktiviert.

**Cloud auf Änderungen prüfen** im Menü fragt nur Benutzer-ID und Versionsnummer
ab und überträgt keine Rezepte. Dieselbe kleine Prüfung erfolgt beim Öffnen,
Zurückkehren in die App und Wiederverbinden. Realtime-Nachrichten melden Updates
auf anderen Geräten; die Postgres-Nachricht kann dabei den gesamten geänderten
Datensatz enthalten. Die App übernimmt diesen erst beim manuellen Download.
Es gibt keine regelmäßigen Komplettabrufe und keine automatischen Uploads.

Ein Upload liest den vorherigen Cloudstand für die lokale Konfliktsicherung und
erhält nach dem Schreiben den bestätigten Datensatz zurück. Ein Download liest
den vollständigen Stand einmal. Anmeldung, Versionsprüfungen und Realtime
verursachen zusätzlichen Datenverkehr. Seitendateien liegen auf GitHub Pages.
Vor dem Ersetzen werden beide Varianten lokal gesichert. Eine weitere Änderung
während des Schreibens wird erkannt und erfordert einen erneuten Klick.
Ein Ladebalken unten zeigt Cloud-Vorgänge und Versionsprüfungen. Zeitlimits beenden
hängende Vorgänge; ausstehende Änderungen bleiben für einen neuen Versuch erhalten.

Nach einem eigenen Upload werden ältere oder identische Echtzeitmeldungen ignoriert.
Download wird nur bei einer tatsächlich neueren Cloudversion aktiv. Die manuelle
Prüfung bleibt als expliziter Abgleich verfügbar, falls Meldungen verpasst wurden.
Bei HTTP 402 erklärt die Oberfläche die Supabase-Tarif-/Nutzungseinschränkung.
Lokale Änderungen bleiben dabei gespeichert und können später hochgeladen werden.
