# InvoiceGenerator

> **Hobbyprojekt – produktiver Einsatz auf eigene Verantwortung**
>
> Ich entwickle InvoiceGenerator in meiner Freizeit aus persönlichem Interesse an elektronischen Rechnungen.
>
> **So prüfe ich die Standardkonformität.** Der Editor prüft vor dem Export unter anderem die Pflichtangaben des gewählten Profils, Steuerkategorien und Beträge. Bei der Entwicklung teste ich Rechnungen, Gutschriften und Berichtigungen zusätzlich mit KoSIT, Mustang und veraPDF. Die [Prüfergebnisse](#wie-ich-die-standardkonformität-prüfe) zeigen, welche Beispiele die externen Prüfungen bestanden haben.
>
> **Der produktive Einsatz erfolgt auf eigene Verantwortung.** Ich gebe keine Garantie für die Erreichbarkeit der Website, die dauerhafte Pflege der Software oder die Richtigkeit, Vollständigkeit und Standardkonformität der erzeugten Dokumente. [Prüfe deine Belege vor dem Versand](#einsatz-im-produktivbetrieb) und sichere deine Daten regelmäßig außerhalb des Browsers.

InvoiceGenerator erstellt XRechnungen und ZUGFeRD-Rechnungen direkt im Browser. Die statische Seite funktioniert auf GitHub Pages und als heruntergeladenes Offline-Paket. Die Anwendung überträgt keine Rechnungsdaten. Zum Öffnen vorhandener E-Rechnungen gibt es den [InvoiceInspector](https://github.com/SimonWaldherr/InvoiceInspector).

## Starten und bereitstellen

```sh
npm ci
npm start
```

Die Oberfläche ist unter [127.0.0.1:8081](http://127.0.0.1:8081) erreichbar. „Beispieldaten laden“ füllt einen fiktiven Entwurf für das gewählte Profil aus.

Der erste Build oder Test lädt die PDF-Schriften aus einer festgelegten Noto-Sans-Quelle und prüft ihre SHA-256-Prüfsummen. Mit gefülltem Schriftcache funktionieren auch Build und Tests offline. [PDF-Ressourcen](assets/README.md)

Die Oberfläche lässt sich auf Deutsch oder Englisch bedienen und folgt standardmäßig der hellen oder dunklen Systemdarstellung. Über **Anzeige** kannst du die Darstellung für diesen Browser fest einstellen. Unter **PDF-Gestaltung** lässt sich die Sprache des Rechnungsbilds separat wählen. Sie bestimmt Beschriftungen, Datums- und Zahlenanzeige im PDF. Das eingebettete XML behält sein standardisiertes Format.

Die Grundansicht zeigt die wichtigsten Rechnungs-, Adress- und Zahlungsfelder. Referenzen, Kontaktdaten, Vorlagen und weitere Einstellungen lassen sich im jeweiligen Abschnitt aufklappen. Bei der Wahl von XRechnung öffnet der Editor Abschnitte mit fehlenden Pflichtangaben.

Die Leiste am oberen Rand zeigt die Summe und die Zahl der offenen Pflichtangaben. Ein Klick darauf springt zum ersten offenen Feld. Gespeicherte Firmenprofile und Käuferkontakte erscheinen als Schnellauswahl über den Adressfeldern. Gelöschte Positionen lassen sich über „Rückgängig“ zurückholen. Solange ein Entwurf nicht in der Historie liegt, zeigt der Editor „Ungespeicherte Änderungen“ an und fragt beim Schließen der Seite nach.

`npm run package` (oder `make package`) ersetzt den generierten Ordner `release/` erst nach einem erfolgreichen Build durch ein vollständiges Paket. Falls der Build fehlschlägt, bleibt das bisherige Paket erhalten. Der Workflow in `.github/workflows/pages.yml` baut das Paket bei einem Push auf `main` und veröffentlicht `release/` mitsamt den JavaScript-Bundles. Wähle in **Settings → Pages → Build and deployment → Source** einmalig **GitHub Actions**. Frühere Layout-URLs leiten dort zum aktuellen Editor weiter. Für den Offline-Einsatz den ganzen Ordner zusammenhalten und `release/index.html` direkt öffnen. Das PDF-Modul wird beim ersten PDF-Export geladen. [GitHub Pages mit einem Workflow veröffentlichen](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow)

## Formate und Eingaben

| Profil | Ausgabe |
| --- | --- |
| EN 16931 | ZUGFeRD-PDF (PDF/A-3b mit eingebettetem CII-XML) oder CII-XML |
| XRechnung 3.0 | XML in CII oder UBL 2.1 |

Der Editor prüft Pflichtangaben, Datumswerte, IBAN, Beträge, Steuerkategorien und bekannte Länder- und Adresscodes. Die Formatkonformität der erzeugten Dateien wird bei der Entwicklung separat geprüft. Für XRechnung sind Käuferreferenz, Geschäftsprozesskennung, Verkäuferkontakt und elektronische Adressen beider Parteien mit Adressschema erforderlich.

### Belegart und Folgebelege

Die Erfassung führt von der Belegart über Käufer, Verkäufer, Zahlung und Positionen bis zur Prüfung vor dem Export. Der Button unter den Schritten springt zum nächsten offenen Pflichtfeld.

- **Rechnung (380)** – Für eine Rückgabe auf derselben Rechnung „Abzug hinzufügen“ wählen. Menge −1 und Einzelpreis 10,00 reduzieren den Nettobetrag um 10,00. Den Steuersatz der ursprünglichen Position verwenden.
- **Kaufmännische Gutschrift (381)** – Die ursprüngliche Rechnung aus der Historie öffnen, die Belegart wechseln und „Aktuelle Rechnung als Vorlage übernehmen“ wählen. Eine neue Nummer vergeben. Für eine Teilgutschrift nur die gutzuschreibenden Positionen und Mengen behalten. Positive Mengen erhöhen den Gutschriftbetrag. Die Übernahme stellt auf Verrechnung (97) um und entfernt die bisherigen Bankdaten. Bei Erstattung per Überweisung das Empfängerkonto eintragen.
- **Rechnungsberichtigung (384)** – Die vollständige korrigierte Rechnung unter neuer Nummer erfassen. Die Änderung in den Hinweisen beschreiben.
- **Mahnung** – Eine vollständige Rechnung mit überschrittenem Fälligkeitsdatum laden. „Mahnung zur Rechnung“ öffnet eine separate Druckansicht. Bereits geleistete Zahlungen und Gutschriften selbst vom offenen Betrag abziehen und die vorgeschlagene Frist von 14 Tagen prüfen. Der Browser kann das Schreiben als PDF speichern. Es entsteht keine weitere E-Rechnung und es werden keine Gebühren oder Zinsen berechnet.

Für 381 und 384 verlangt der Editor Nummer und Datum des Ursprungsbelegs. Er überträgt den Bezug in PDF und XML (BG-3). UBL verwendet für 381 ein eigenes CreditNote-Dokument. Selbstabrechnungen durch den Leistungsempfänger (389) werden nicht unterstützt. Die Unterscheidung der Belegarten beschreibt die [XRechnung-Spezifikation, Abschnitt 13.1](https://xeinkauf.de/app/uploads/2023/09/301-XRechnung-2023-09-22.pdf#page=94).

Der Bruttobetrag des Belegs muss positiv bleiben. Einzelpreise dürfen nicht negativ sein. Unterstützt sind Positionsrabatte, die Steuerkategorien S, Z, E und AE sowie Überweisung, Verrechnung und Barzahlung. Mengen und Preise erlauben bis zu vier Nachkommastellen. Steuern werden je Steuersatz aus der aufsummierten Bemessungsgrundlage berechnet. Das PDF verwendet ein festes Layout mit eingebetteten Schriften, optionalem PNG- oder JPEG-Logo und einstellbarer Akzentfarbe.

Entwürfe, Kontakte, Vorlagen und die Historie können lokal im Browser-Profil gespeichert werden. JSON-Entwürfe, JSON-Backups und CSV-Positionsdaten lassen sich als Dateien sichern. Der Editor prüft die Struktur importierter Dateien vor dem Einspielen. Bei bestehenden Daten ersetzt der Backup-Import die in der Sicherung enthaltenen Bereiche. Die Seite erlaubt Skripte aus der eigenen Auslieferung und sperrt Verbindungsanfragen aus dem Editor per Content Security Policy.

## Wiederkehrende Rechnungen

- Unter **Standards konfigurieren** Rechnungsprofil, Syntax, Währung, Firmenprofil und Zahlungsvorgaben speichern. Der Editor verwendet sie beim Start und beim Zurücksetzen. Beim Öffnen eines gespeicherten Entwurfs gelten dessen eigene Angaben.
- In der **Historie** nach Rechnungsnummer oder Kunde suchen und gespeicherte Entwürfe laden, als JSON sichern oder kopieren. Kopien erhalten das heutige Rechnungsdatum und leere Felder für Rechnungsnummer, Leistungsdatum, Fälligkeit, Bestellreferenz und Verwendungszweck. Der CSV-Export enthält die gesamte lokale Liste mit Währungen.
- Rechnungsvorlagen liegen im Abschnitt **Rechnungsvorlagen** der Rechnungsdaten. Auch beim Laden einer **Rechnungsvorlage** beginnt ein neuer Entwurf mit diesen leeren Feldern. Der Vorlagenimport ergänzt die Liste. Gleichnamige Vorlagen oder die gesamte Liste werden nach Bestätigung ersetzt.
- Unter **Entwurfsdaten** einen vollständigen Entwurf als JSON austauschen oder nur Positionen als CSV übernehmen. Der CSV-Import liest UTF-8-Dateien mit Komma oder Semikolon und deutschen oder englischen Spaltennamen. Eine exportierte Positionsdatei dient als Vorlage. Der Editor berechnet Summen aus den importierten Positionsdaten und fragt vor dem Ersetzen nach.
- Regelmäßig ein **Backup des lokalen Speichers** herunterladen. Es enthält auch die gespeicherten Vorgaben für neue Entwürfe. Einen aktuell bearbeiteten Entwurf zuerst in die Historie speichern oder separat als JSON herunterladen.

## Stammdaten

Unter **Firmenprofile und Standardwerte** beziehungsweise **Käuferkontakte verwalten** lassen sich Stammdaten suchen und übernehmen. Zum Erfassen zuerst die Felder der Rechnung ausfüllen, dann unter **Firmenprofil speichern** oder **Käuferkontakt speichern** zwischen **Neu speichern** und **Auswahl aktualisieren** wählen. Gespeicherte Rechnungen behalten die Daten ihres Entwurfs.

- **Firmenprofile** speichern Verkäufer- und Zahlungsdaten. Eine eigene Profilbezeichnung hilft, mehrere Profile unter demselben Firmennamen zu unterscheiden. Beim Übernehmen werden auch die Zahlungsdaten aus dem Profil gesetzt. Ist eine automatische Standardvorlage gewählt, entsteht daraus ein neuer Entwurf mit den Daten des gewählten Verkäufers.
- **Käuferkontakte** speichern auch Kontaktangaben und bei Bedarf eine feste Käuferreferenz wie eine Leitweg-ID. Beim Übernehmen wird die Käuferreferenz aus dem Kontakt eingesetzt oder bei leerer Vorgabe geleert. Die Bestellreferenz wird weiterhin für die einzelne Rechnung erfasst.

Unter **Sichern und importieren** gibt es getrennte JSON-Dateien für Firmenprofile und Käuferkontakte. Die Vorschau zeigt neue Datensätze, identische Einträge und Konflikte. Der Import ergänzt nur neue Datensätze. Firmenprofile werden anhand ihrer Bezeichnung abgeglichen, Käuferkontakte anhand von Name und fester Käuferreferenz oder Adresse. Die Profildatei enthält nur die Verweise auf Standardvorlagen. Die Vorlagen selbst werden separat exportiert.

## Einsatz im Produktivbetrieb

Teste InvoiceGenerator zuerst mit repräsentativen Rechnungsfällen aus deinem eigenen Prozess. Prüfe die erzeugten Dateien mit einem externen Validator und teste den Import im Zielsystem. Kontrolliere vor dem Versand insbesondere Pflichtangaben, Steuerbehandlung, Beträge und Empfängerreferenzen. Nummernvergabe, fachliche Freigabe, Versand und Archivierung bleiben Aufgaben des Rechnungsprozesses.

## Wie ich die Standardkonformität prüfe

Für die Formatprüfungen verwende ich denselben Exportcode wie im Browser. Die Tests umfassen auch negative Mengen, Positionsrabatte, mehrere Steuersätze, Steuerbefreiungen und Reverse Charge. Mit absichtlich fehlerhaften Dateien prüfe ich, ob die Validatoren die erwarteten Fehler erkennen.

- **KoSIT** akzeptierte 20 reguläre XML-Beispiele für EN 16931 und XRechnung in den unterstützten Syntaxen. Vier fehlerhafte Kontrollfälle mit falschem Zahlbetrag oder ungültiger Skontoangabe wurden wie erwartet abgelehnt.
- **Mustang und veraPDF** bestätigten für vier ZUGFeRD-Beispiele einschließlich Gutschrift und Berichtigung das Profil EN 16931, den XML-Anhang und die PDF/A-3b-Konformität. Bei der Beispielrechnung mit transparentem Logo stimmte der eingebettete XML-Anhang bytegenau mit dem separaten XML-Export überein. veraPDF erkannte eine Kontrollkopie ohne XMP-Metadaten als ungültig.
- **Automatisierte Tests** prüfen unter anderem die Rundung bei negativen Mengen, die Steuerberechnung je Steuersatz und den Bezug zur Ursprungsrechnung in CII und UBL. **Browser-Tests** decken die Eingabeführung und die Druckansicht für Mahnungen ab. Die Exporte wurden auch offline in Chromium, Firefox und WebKit getestet.

Die externen Validatoren laufen ausschließlich bei der Entwicklung mit Beispieldateien. Beim Export deines Belegs prüft der Browser die im Editor hinterlegten Regeln. Die [Anleitung zur Formatprüfung](#entwickeln-und-formate-prüfen) beschreibt, wie du die Tests selbst ausführen kannst.

## Entwickeln und Formate prüfen

`npm run build` baut die beiden Browser-Bundles. `make dev` stellt die Seite mit automatisch aktualisierten Bundles und Sourcemaps bereit. `npm test` führt die JavaScript-Tests aus.

`src/index.js` startet den Editor. `src/ui/` enthält Formular, Vorschau und Ablage. `src/invoice/` enthält Rechnungsdaten, Berechnungen und die XML- und PDF-Generatoren. `tools/` enthält die separate Formatprüfung. Git versioniert den Quellcode und die genutzten Ressourcen. `dist/` und `release/` entstehen beim Build.

Der Browser-Build zielt auf ES2020. Der PDF-Export verwendet `pdf-lib` mit Fontkit 2 für eingebettete Schrift-Teilmengen. Beim Erstellen des statischen Pakets werden die [Drittanbieterhinweise](THIRD_PARTY_NOTICES.txt) mitgeliefert.

`npm run test:formats` erzeugt Beispieldateien über denselben Exportcode wie der Browser. KoSIT prüft die drei XML-Varianten, Mustang die ZUGFeRD-PDFs samt eingebettetem XML und veraPDF die PDFs auf PDF/A-3b. Kontrollfälle prüfen außerdem, ob KoSIT falsche Zahlbeträge und ungültige Skontoangaben ablehnt und ob veraPDF fehlende PDF/A-Metadaten erkennt. Die Werkzeuge laufen ausschließlich in der Entwicklungsumgebung. Die Dateien und Berichte landen in einem temporären Ordner.

```sh
KOSIT_JAR=/pfad/validator-1.6.3-standalone.jar \
KOSIT_CONFIG=/pfad/zur/entpackten-kosit-konfiguration \
MUSTANG_JAR=/pfad/Mustang-CLI-2.26.0.jar \
npm run test:formats
```

`KOSIT_CONFIG` bezeichnet den Ordner mit `scenarios.xml` und den Regeldateien. `java` und `verapdf` müssen verfügbar sein. Abweichende Programme lassen sich über `JAVA_BIN` und `VERAPDF_BIN` angeben. Getestet mit [KoSIT 1.6.3](https://github.com/itplr-kosit/validator/releases/tag/v1.6.3), der [XRechnung-Konfiguration vom 31.08.2026](https://github.com/itplr-kosit/validator-configuration-xrechnung/releases/tag/v2026-08-31), [Mustang 2.26.0](https://www.mustangproject.org/commandline/) und [veraPDF 1.30.0](https://verapdf.org/software/).

Gib für die zusätzliche Prüfung nach **ZUGFeRD 2.5.2 / Factur-X 1.09.2** beim selben Aufruf `FERD_XSD` und `FERD_XSLT` an. Beide Variablen verweisen auf die EN-16931-Dateien `Factur-X_EN16931.xsd` und `FACTUR-X_EN16931.xslt` aus dem entpackten Release. Die mitgelieferten Schema- und Codelistendateien bleiben an ihren relativen Pfaden. Der Test nutzt ein JDK und den bereits im KoSIT-JAR enthaltenen Saxon-Prozessor. Er prüft den aus dem PDF extrahierten XML-Anhang sowie XML-Beispiele für Barzahlung, Reverse Charge mit Steuerbefreiung und Verkäuferregistrierung. [FeRD-Release 2.5.2](https://www.ferd-net.de/publikationen-produkte/publikationen/detailseite/zugferd-252-deutsch) · [Artefakte des Mitherausgebers FNFE-MPE, Release v1.4.0.03](https://github.com/fnfempe/France_RFE/releases/tag/v1.4.0.03)

## Lizenz

Für InvoiceGenerator wurde noch keine Projektlizenz festgelegt. Für eine Nutzung oder Weitergabe bitte die Rechte direkt mit dem Projektinhaber klären. Laufzeitbibliotheken und Schriften haben eigene [Drittanbieterhinweise](THIRD_PARTY_NOTICES.txt).
