# Medizinische Methodik

Dieses Dokument beschreibt jede Berechnung und jeden Grenzwert der App mit Quelle. Jede Formel ist in
`tests/unit/` mit Referenzwerten abgesichert.

## Energie und Gewicht

| Thema               | Umsetzung                                                                                                                                                                                                                                    | Quelle                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Grundumsatz         | Mifflin-St Jeor: 10 × kg + 6.25 × cm − 5 × Alter + 5 (Männer) bzw. − 161 (Frauen)                                                                                                                                                            | Mifflin MD et al., Am J Clin Nutr 1990;51:241–247                            |
| Startbedarf         | Grundumsatz × Aktivitätsfaktor (1.2–1.725). Genauigkeit ca. ±10–15 %                                                                                                                                                                         | –                                                                            |
| Adaptiver Bedarf    | Mittlere Zufuhr der vollständig erfassten Tage (mind. 10 in 21 Tagen) − Trendsteigung × 7700 kcal/kg. Unplausible Werte (< 1200 oder > 5000 kcal) werden verworfen.                                                                            | Energiebilanz nach Hall KD et al., Lancet 2011;378:826–837                   |
| Gewichtstrend       | Steigung: Theil-Sen-Schätzer (Median der paarweisen Steigungen) über 21 Tage, mind. 7 Messungen über ≥ 10 Tage. Anzeige: exponentielle Glättung (α = 0.15).                                                                                    | Robuste Statistik; unempfindlich gegen Wasserschwankungen                    |
| Abnahmetempo        | Benötigtes Tempo bis zum Zieldatum, begrenzt auf **1 % des Körpergewichts pro Woche** und ein Defizit von **höchstens 750 kcal oder 25 % des Bedarfs**                                                                                         | Jensen MD et al., AHA/ACC/TOS-Leitlinie, Circulation 2014;129:S102–S138      |
| Untergrenze         | 1500 kcal (Männer) bzw. 1200 kcal (Frauen) ohne ärztliche Begleitung                                                                                                                                                                          | Jensen MD et al. 2014                                                        |
| Protein             | 1.6 g/kg (einstellbar 1.2–2.4; bis 10/2026 1.9) bezogen auf ein **Referenzgewicht**: Zielgewicht, mindestens Gewicht bei BMI 25, höchstens aktuelles Gewicht. Anzeige des Bereichs 1.6–2.2 g/kg                                                                 | Morton RW et al., Br J Sports Med 2018;52:376–384                            |
| Warnung zu schnell  | Trendverlust > 1.2 % pro Woche                                                                                                                                                                                                               | Muskelverlust, Gallensteinrisiko bei schneller Abnahme                       |

## Koffein

- Restmenge: Einkompartiment-Modell, Halbwertszeit einstellbar (Standard 5 h, typisch 3–7 h). Vollständige Aufnahme wird angenommen.
- Grenzzeit: Standard 8 h vor der Schlafenszeit (Gardiner C et al., Sleep Med Rev 2023;69:101764; Drake C et al., J Clin Sleep Med 2013;9:1195–1200).
- Obergrenze 400 mg pro Tag, 200 mg pro Einzeldosis (EFSA Journal 2015;13(5):4102).
- Ausschleichen: eine Tasse weniger pro Woche, um Entzugskopfschmerzen zu vermeiden.

## Training

- WHO 2020: 150–300 Min. moderat oder 75–150 Min. intensiv pro Woche, an ≥ 2 Tagen Kraft (Bull FC et al., Br J Sports Med 2020;54:1451–1462). Intensive Minuten (Intervalle) zählen doppelt. Lockere Läufe in Zone 2 zählen nach relativer Intensität als moderat (konservativ).
- Doppelte Progression: Alle Sätze am oberen Ende des Wiederholungsbereichs → Gewicht erhöhen (2.5 bzw. 5 kg). Zweimal in Folge unter dem Bereich → 10 % reduzieren.
- Kraft- plus Ausdauertraining beim Abnehmen: Villareal DT et al., N Engl J Med 2017;376:1943–1955.

## Klinische Einordnung

| Wert                  | Grenzwerte                                                                                                       | Quelle                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| BMI                   | WHO: < 18.5 / 18.5–24.9 / 25–29.9 / 30–34.9 / 35–39.9 / ≥ 40                                                      | WHO                                                      |
| Taille                | Männer ≥ 94 cm erhöht, ≥ 102 cm stark erhöht; Frauen ≥ 80 / ≥ 88 cm                                              | WHO 2008 / IDF                                           |
| Taille / Grösse       | 0.4–0.49 gesund, 0.5–0.59 erhöht, ≥ 0.6 hoch                                                                     | NICE, Leitlinie Adipositas (Update 2022)                 |
| Blutdruck Heim        | < 120/70 nicht erhöht, 120–134/70–84 erhöht, ≥ 135/85 Hypertonie; Mittel einer 7-Tage-Serie, verlässlich ab 12 Messungen | McEvoy JW et al., ESC 2024, Eur Heart J 2024;45:3912–4018 |
| Blutdruck Praxis      | ≥ 140/90 Hypertonie                                                                                              | ESC 2024                                                 |
| Blutdruck ≥ 180/110   | Nachmessen, gleichentags ärztlich abklären; bei Symptomen 144                                                     | ESC 2024                                                 |
| HbA1c                 | < 5.7 % normal, 5.7–6.4 % Prädiabetes, ≥ 6.5 % Diabetes-Bereich (mmol/mol wird umgerechnet)                        | ADA Standards of Care 2025                               |
| Nüchternglukose       | < 5.6 / 5.6–6.9 / ≥ 7.0 mmol/l                                                                                   | ADA 2025                                                 |
| LDL                   | Ziele risikoabhängig (< 3.0 / 2.6 / 1.8 / 1.4 mmol/l); ≥ 4.9 mmol/l → familiäre Hypercholesterinämie abklären       | Mach F et al., ESC/EAS 2019, Eur Heart J 2020;41:111–188 |
| ApoB                  | Ziele < 1.0 / 0.8 / 0.65 g/l je nach Risiko                                                                      | ESC/EAS 2019                                             |
| HDL                   | Niedrig: Männer < 1.0, Frauen < 1.2 mmol/l                                                                       | ESC/EAS 2019                                             |
| Triglyceride          | ≥ 1.7 erhöht, ≥ 10 mmol/l Pankreatitisrisiko                                                                     | ESC/EAS 2019                                             |
| Lp(a)                 | < 75 / 75–125 / > 125 / > 430 nmol/l bzw. < 30 / 30–50 / > 50 / > 180 mg/dl; keine Umrechnung zwischen Einheiten  | Kronenberg F et al., EAS 2022, Eur Heart J 2022;43:3925–3946 |
| eGFR                  | CKD-EPI 2021 ohne Ethnie-Koeffizient, Kreatinin µmol/l ÷ 88.42; KDIGO-Stadien G1–G5                               | Inker LA et al., N Engl J Med 2021;385:1737–1749         |
| FIB-4                 | Alter × AST / (Thrombozyten × √ALT); < 1.3 (ab 65: < 2.0) niedrig, > 2.67 erhöht; Werte max. 30 Tage auseinander  | Sterling RK et al., Hepatology 2006; EASL-EASD-EASO 2024 |
| Vitamin D             | < 30 Mangel, 30–49 möglicherweise unzureichend, ≥ 50 nmol/l ausreichend                                          | Ross AC et al., JCEM 2011;96:53–58                       |
| STOP-BANG             | 0–2 niedrig, 3–4 mittel, ≥ 5 hoch                                                                                | Chung F et al., Anesthesiology 2008;108:812–821          |
| TSH, PSA, ALT, AST    | Keine automatische Bewertung (laborabhängig bzw. nur ärztlich sinnvoll)                                          | –                                                        |

## Vorsorge (Schweiz)

Blutdruck ab 40 jährlich (ESC 2024) · Lipide/AGLA-Risiko ab 40 alle 5 Jahre · Lp(a) einmal im Leben (EAS 2022) ·
HbA1c ab 35 alle 3 Jahre (ADA) · Darmkrebs 50–69: FIT alle 2 Jahre oder Koloskopie alle 10 Jahre (OKP) ·
PSA 50–69 nur nach Aufklärung · dT mit 25/45/65 · Gürtelrose und Grippe ab 65 (Schweizerischer Impfplan, BAG).

## Mahlzeiten-Erfassung (Foto, Beschreibung, Packung)

- Das Modell zerlegt das Gericht in Bestandteile, schätzt Gramm (verzehrfertig), kcal mit Spanne, Makronährstoffe, Zucker, gesättigte Fette, Ballaststoffe und Salz; unsichtbare Fette werden ausdrücklich als Annahme genannt.
- Grammangaben pro Bestandteil sind korrigierbar; alle Werte werden linear von den Originalwerten aus umgerechnet.
- Menge pro Bestandteil ohne Tastatur: − / + in Schritten von einem Viertel der geschätzten Menge (auf 5 g gerundet) und Schieberegler bis 2.5-fach. Vergessene Bestandteile (Sauce, Brot, Getränk) lassen sich aus der Schweizer Nährwertdatenbank ergänzen; deren Werte sind exakt pro Gramm, die Unsicherheit liegt nur in der Menge.
- Vorschaubilder fotografierter Mahlzeiten (längste Kante 240 px) liegen nur auf dem Gerät in IndexedDB, nicht im Backup und nie bei der KI; sie werden nach 60 Tagen oder mit dem Eintrag gelöscht.
- Plausibilitätsprüfung nach Atwater (4 kcal/g Protein und Kohlenhydrate, 9 kcal/g Fett, 2 kcal/g Ballaststoffe): Abweichung > 25 % → Hinweis.
- «Proteinreich» nach EU-Verordnung 1924/2006: mindestens 20 % der Energie aus Protein.
- Tagesrichtwerte: Ballaststoffe ≥ 30 g (Schweizerische Gesellschaft für Ernährung), Salz < 5 g (WHO).
- Fotoschätzungen weichen typischerweise 20–40 % ab (Portion, Öl, Saucen). Die App zeigt immer eine Spanne und empfiehlt im Zweifel den oberen Wert. Für verpackte Produkte sind Nährwerttabelle und Barcode genauer; Open-Food-Facts-Daten stammen aus der Community, bei Abweichungen gilt die Packung.
- Herstellerangaben zur Genauigkeit von Foto-Apps (z. B. «± 2 %») sind nicht unabhängig geprüft und wurden nicht als Massstab übernommen.
- Der adaptive Energiebedarf gleicht systematische Schätzfehler über die Zeit aus.

## Makro- und Mikronährstoffe

| Thema | Umsetzung | Quelle |
| --- | --- | --- |
| Nährwertdatenbank | **Schweizer Nährwertdatenbank V 7.1** (BLV, 01.07.2026): alle 1216 generischen Lebensmittel und 30 Markenprodukte, pro 100 g, inkl. Jod, EPA/DHA, Alpha-Linolensäure, Niacin-Äquivalente und Pantothensäure. Dazu eine Alltagsliste von 124 Lebensmitteln mit Portionen (Grundlage für KI-Zuordnung und Vorschläge). «Sp.» (Spuren) = 0, «<x» = x/2. Vitamin K fehlt in der Schweizer Datenbank und wird für die Alltagsliste aus USDA SR28 ergänzt; 7 Alltagslebensmittel ohne Schweizer Eintrag (u. a. Skyr, Makrele, Hering) kommen aus USDA, nur unangereichert (automatisch geprüft). | Schweizer Nährwertdatenbank, BLV (naehrwertdaten.ch); USDA SR28 (2015), gemeinfrei |
| Referenzwerte | D-A-CH, Erwachsene 25 bis < 51 Jahre, getrennt nach Geschlecht (z. B. Männer: Vitamin C 110 mg, B12 4 µg, Folat 300 µg, Calcium 1000 mg, Magnesium 350 mg, Eisen 11 mg, Zink 14 mg bei mittlerer Phytatzufuhr, Vitamin D 20 µg, Pantothensäure 5 mg, Jod 150 µg (Referenz Schweiz), Alpha-Linolensäure 0.5 % der Energie). EPA + DHA 250 mg nach EFSA. | DGE, ÖGE, SGE: D-A-CH-Referenzwerte für die Nährstoffzufuhr (Revisionen 2015–2023) |
| Obergrenzen | Natrium max. 2000 mg (= 5 g Salz), gesättigte Fette < 10 % der Energie. | WHO |
| Makro-Richtwerte | Protein aus dem Profil, Fett 30 % der Energie, Kohlenhydrate der Rest. Die Makroverteilung im Ring stammt nur aus Einträgen mit vollständigen Makros. | D-A-CH (Fett 30–35 %) |
| Produkte (Migros, Coop, Denner, Aldi, Lidl) | Suche in Open Food Facts, beschränkt auf in der Schweiz verkaufte Produkte, optional nach Händler. Werte von den Etiketten (pro 100 g, in die Einheiten der App umgerechnet); Vitamine nur, soweit deklariert. Unplausible Werte (z. B. Tippfehler um Faktor 1000) werden verworfen. Etikettwerte zählen mit, gelten aber nicht als vollständige Mikronährstoff-Abdeckung. | Open Food Facts (ODbL) |
| Foto und Beschreibung | Die KI ordnet jedem Bestandteil wenn möglich einen Datenbank-Eintrag zu; dann kommen die Mikronährstoffe aus der Datenbank. Sonst schätzt die KI sie (markiert, Unsicherheit bei Vitaminen oft ±30–50 %). | – |
| Abdeckung | Einträge ohne Mikronährstoffe (Schnellerfassung, Packung) zählen nicht mit; die App zeigt, für wie viel Prozent der Kalorien die Werte bekannt sind. Werte sind dann Mindestwerte. | – |
| Vorschläge | Für die grössten offenen Lücken je das Lebensmittel, das sie mit wenig Energie am besten schliesst (Nährstoffdichte), innerhalb des Restbudgets, mit Vorlieben (Fisch, Milch, Fleisch, unterwegs). Vitamin D ist ausgenommen, weil es über die Nahrung kaum erreichbar ist. | – |
| Einschränkungen | Jod aus Jodsalz beim Kochen wird nicht erfasst. Vitamin K nur teilweise erfasst. Bei Vitaminen zählt der Wochenschnitt mehr als ein Tag. Die App ersetzt keine Ernährungsberatung und keine Laborwerte (z. B. Vitamin D, B12, Ferritin). | – |

## Ernährungsberatung im Alltag

| Thema | Umsetzung | Quelle |
| --- | --- | --- |
| Lebensmittelpyramide | Portionen je Eintrag aus Datenbank-Kategorie bzw. KI-Zuordnung: Gemüse/Früchte 120 g, Brot 100 g, Teigwaren/Reis gekocht 200 g, Kartoffeln 240 g, Milch 2 dl, Joghurt/Quark 170 g, Hartkäse 30 g, Weichkäse 60 g, Fleisch/Fisch 110 g, Wurst 50 g, Nüsse 25 g; Süsses, Snacks, Alkohol pro 150 kcal. Richtwerte pro Tag und Woche. | SGE, Schweizer Lebensmittelpyramide |
| Protein pro Mahlzeit | Ziel 0.4 g/kg Zielgewicht (25–40 g) je Hauptmahlzeit; Verteilung über Morgen, Mittag, Nachmittag, Abend, Spät. | Schoenfeld & Aragon 2018; Leidy 2015 |
| Heisshunger-Muster | Vergleich vollständig erfasster Tage (28 Tage) mit/ohne Faktor; Hinweis erst ab je 3 Tagen und ≥ 25 Prozentpunkten Unterschied. Auslöser mit verhaltenstherapeutischen Standardstrategien. Zusammenhänge, keine Beweise. | – |
| Mahlzeiten-Vorschläge | 17 Vorlagen nach Teller-Modell, bewertet nach offenem Protein, Nährstoff- und Pyramidenlücken, Restbudget, Tageszeit, Vorlieben. | – |
| NOVA | Gruppe aus Open Food Facts; NOVA 4 wird markiert und als kcal-Anteil gezeigt. | Hall et al., Cell Metab 2019 |
| Sporternährung | Kohlenhydrate um intensive Einheiten, 30–60 g/h ab ca. 75 Min., Protein danach; Defizit eher an Ruhetagen. | ACSM/AND/DC 2016 |
| Zu wenig Energie (RED-S) | Warnung ab 2 Zeichen: Abnahme > 1 %/Woche, Ruhepuls ≥ 5/min über Basis, Schlaf < 6.5 h, Defizit > 1000 kcal. | Mountjoy et al., BJSM 2023 |
| Kaffee und Eisen | Hinweis, wenn an ≥ 3 von 7 Tagen Kaffee innerhalb 45 Min. einer Mahlzeit ≥ 300 kcal. | Morck 1983; Hallberg 1989 |
| Vitamin D | Hinweis Oktober–März; Präparat im Profil zählt in den Nährstoffen. | BAG/EEK 2012 |
| Diätpause | Kalorienziel = Gesamtumsatz bis zum gewählten Datum; Angebot nach 12 Wochen Defizit. | Byrne et al., Int J Obes 2018 (klein) |
| SCOFF | 5 Fragen, ab 2 Ja Abklärung empfohlen; Antworten werden nicht gespeichert. | Morgan et al., BMJ 1999 |
| Bericht | 4-Wochen-Zusammenfassung zum Drucken/PDF; Hinweis auf Kostenübernahme bei Adipositas. | KLV Art. 9b |

### Pyramiden-Tipps

Aus den heutigen Einträgen (und der Woche für Fisch und Hülsenfrüchte) berechnet die App, welche Gruppen der
Schweizer Lebensmittelpyramide noch offen sind, und schlägt konkrete Lebensmittel mit Menge aus der Schweizer
Nährwertdatenbank vor (`domain/pyramidtips.js`). Reihenfolge: Protein (≥ 20 g offen), Gemüse, Früchte, Milchprodukte,
Hülsenfrüchte, Fisch, Getreide, Nüsse; jeweils die kalorienärmste passende Portion, Vorlieben werden beachtet.
Ist das Kalorienbudget ausgeschöpft, nur noch Gemüse (≤ 60 kcal); bei knapper Überschreitung (bis 300 kcal) und
≥ 30 g offenem Protein zusätzlich sehr mageres Protein bis 120 kcal, weil ein Proteinmangel im Defizit Muskelmasse
kostet (Morton RW et al., Br J Sports Med 2018;52:376–384). Nach einer Foto- oder Textschätzung erscheinen die Tipps
so berechnet, als wäre die Mahlzeit schon gegessen. Der KI-Tipp erhält dafür den Tageskontext (Mahlzeitennamen,
offene Pyramidengruppen, Nährstofflücken; keine Personen- oder Zyklusdaten) und ist auf zwei Sätze begrenzt.

### Verhaltens-Check (14 Tage)

`domain/behavior.js` wertet die letzten 14 Tage mit Mahlzeiten aus (heute erst nach dem Abschliessen, mindestens 4 Tage)
und nennt pro Muster Beispiele, eine bessere Alternative und die Quelle:

| Muster | Regel | Beleg |
| ------ | ----- | ----- |
| Kalorienfallen (Fast Food, Süssgetränke, Gebäck, Süsses, Alkohol, Wurst) | Namensmuster, Alternative mit Richtwert-kcal, Ersparnis | Hall KD, Cell Metab 2019; Malik VS, AJCN 2013; Traversy G, Curr Obes Rep 2015 |
| Abends zu viel | > 45 % der Tagesenergie nach 17:30 an ≥ 50 % der Tage | Jakubowicz D, Obesity 2013; Ruddick-Collins LC, Cell Metab 2022 |
| Spät gegessen | ≥ 150 kcal weniger als 2 h vor dem Schlafen an ≥ 3 Tagen | Gu C, JCEM 2020 |
| Protein am Morgen | erste Mahlzeit < 20 g Protein an ≥ 60 % der Tage | Leidy HJ, AJCN 2013; Mamerow MM, J Nutr 2014 |
| Wochenende | Sa/So ≥ 300 kcal über Werktagen | Racette SB, Obesity 2008 |
| Ziel überschritten | > 200 kcal über Ziel an ≥ 4 Tagen | Hall KD, Lancet 2011 |
| Gemüse/Früchte | < 3 Portionen im Schnitt | Ello-Martin JA, AJCN 2007 |

Die Texte sagen ausdrücklich, dass für das Gewicht die Energiebilanz entscheidet; Zeitpunkt und Auswahl wirken vor allem
über Hunger und Sättigung. Was gut läuft, wird ebenfalls genannt.

### Vorführung «−17 kg in einem Jahr»

`showcase.js` erzeugt ein erfundenes Jahr (Marco, 175 cm, 97 → 80 kg): anfangs schneller (Wasser/Glykogen), danach
0.3–0.4 kg pro Woche, Diätpause nach 6 Monaten, Anstieg über Weihnachten, Krafttraining ab Woche 3, bessere Blutdruck-
und Laborwerte. Die Vorführung läuft nur im Arbeitsspeicher: nichts wird gespeichert, Import und Löschen sind gesperrt,
Beenden oder Neuladen bringt die eigenen Daten unverändert zurück.

### Emotionales Essen

Jeder Eintrag kann «Hunger vorher» und einen «Grund» haben: Hunger, Stress, Müdigkeit, Gewohnheit, Langeweile,
Gesellschaft, Belohnung, Fernseher/Handy, Frust/Traurigkeit. Als emotional zählt ein Eintrag mit einem anderen Grund
als Hunger und ohne nennenswerten Hunger (keine Angabe oder «kaum»). Die Karte «Emotionales Essen» bietet einen
Hunger-Check (körperlicher vs. emotionaler Hunger, Faustregeln aus der Ernährungsberatung), Soforthilfe je Auslöser
und die Muster der letzten 4 Wochen (ab 5 Notizen). Bei wiederholtem Frust folgt ein behutsamer Hinweis auf
professionelle Unterstützung. Der Verhaltens-Check meldet ab 3 Einträgen und 600 kcal in 14 Tagen.

Belege: Robinson E et al., Am J Clin Nutr 2013;97:728–742 (Ablenkung); Adam TC, Epel ES, Physiol Behav
2007;91:449–458 (Stress); Moynihan AB et al., Front Psychol 2015;6:369 (Langeweile); Greer SM et al., Nat Commun
2013;4:2259 (Schlafmangel); Katterman SN et al., Eat Behav 2014;15:197–204 (Achtsamkeit); Forman EM et al., Obesity
2016;24:2050–2056 (Akzeptanz-basierte Therapie).

### Rezepte und Prinzipien («Ernährungs-Docs»)

16 eigene Rezepte (`data/recipes.js`), keine NDR-Rezepte, nach Prinzipien, die in der NDR-Sendung häufig vorkommen.
Nährwerte pro Portion aus der BLV-Datenbank, höchstens 2.5 g Salz (Test), Tipps gegen die berechneten Werte geprüft.
Bewusst einfach (Test): Zutaten aus dem Grossverteiler, höchstens 7 Zutaten, 3 Schritte, 35 Minuten, gewürzt nur mit Salz,
Pfeffer, Paprika, Zimt und Kräutern; keine Spezialzutaten wie Kreuzkümmel, Koriander, Kurkuma, Ingwer, Tofu, Quinoa.
Die App verlinkt die Originalrezepte des NDR («Rezepte bei Fettleibigkeit»).
Jedes Prinzip ist mit Studienlage bewertet: hoch (Gemüse, Ballaststoffe, Eiweiss, Süssgetränke, gute Fette),
mittel (Intervallfasten gleichwertig, fermentierte Lebensmittel, anti-entzündliches Muster, langsam essen),
schwach (abends weniger Kohlenhydrate, Hafertage nur mit ärztlicher Begleitung bei Diabetes-Medikamenten).

## Dranbleiben beim Erfassen (wie Yazio)

Regelmässiges Protokollieren hängt eng mit dem Abnehmerfolg zusammen (Burke LE et al., J Am Diet Assoc 2011;111:92–102;
Harvey J et al., Obesity 2019;27:380–384: entscheidend ist die Häufigkeit, nicht die Zeit pro Eintrag). Darum:

- **Favoriten** (☆ bei einem Eintrag) erscheinen in der Schnellerfassung; «Bearbeiten» entfernt sie.
- **Eigene Mahlzeiten** («☆ Speichern» bei einer Mahlzeit im Tagebuch) erfassen mehrere Teile mit einem Tipp, mit der
  Uhrzeit der gewählten Mahlzeit. Gespeichert werden nur Nährwerte, nicht Hunger, Auslöser oder Uhrzeit (Schema 5,
  `savedMeals`).
- **Serie**: Tage in Folge mit mindestens einem Eintrag; solange heute noch nichts erfasst ist, zählt sie bis gestern.

## Mahlzeit-Check und Fotojournal (wie Foodvisor)

Jede Mahlzeit im Tagebuch bekommt 1–5 Sterne mit Lob und einem konkreten Tipp (`domain/mealscore.js`). Start bei 3 Sternen.

| Kriterium | Hauptmahlzeit | Zwischenmahlzeit | Beleg |
| --- | --- | --- | --- |
| Protein | ≥ 25 g +1, < 15 g −1 | ≥ 10 g +1 | Paddon-Jones & Rasmussen 2009 |
| Gemüse/Früchte | ≥ 1 Portion +1 | Frucht/Gemüse oder Nüsse +1 | SGE-Lebensmittelpyramide |
| Ballaststoffe/Vollkorn | ≥ 8 g oder Vollkorn +1 | – | SGE (30 g/Tag) |
| Stark verarbeitet (NOVA 4) | −1 | −1 | Hall et al., Cell Metab 2019 |
| Zucker | > 25 g −1 | > 20 g −1 | WHO |
| Wurstwaren | −1 | −1 | WCRF/AICR 2018 |
| Portion | > 900 kcal −1 | > 350 kcal −1 | – |

Fehlende Angaben (z. B. keine Lebensmittelgruppen) führen zu keinem Abzug. Im Coach stehen der Schnitt der letzten
7 Tage mit Vorwoche und ein Fotojournal der fotografierten Mahlzeiten (14 Tage, Bilder nur auf dem Gerät). Eine
Orientierung, keine Diagnose.

## Garmin-Dashboard

Unter Training › «Garmin-Dashboard» (`#garmin`): Erholung, Schritte, Schlaf, Ruhepuls, VO₂max, Intensitätsminuten,
Laufkilometer, Diagramme (Schritte und Schlaf 14 Tage, Ruhepuls 30 Tage mit Basiswert) und die letzten Aktivitäten
mit Pace und Ø-Puls. Quellen: Garmin-Aktivitäten-CSV, Tageswerte per Kurzbefehl (Garmin → Apple Health), eigene Einträge.

- Erholung: Ruhepuls 7 Tage gegen Basis (Tage 8–37, mind. 10 Messungen); > 5 Schläge darüber = Achtung, > 3 oder Schlaf
  unter 6.5 h = eingeschränkt (Buchheit M, Front Physiol 2014;5:73; Watson NF et al., Sleep 2015;38:843).
- Intensitätsminuten nach WHO 2020: 150 Minuten mässig pro Woche, intensiv zählt doppelt.
- VO₂max-Änderung gegen den letzten Wert, der mindestens 60 Tage älter ist (Mandsager K et al., JAMA Netw Open 2018).
- Body Battery, HRV und Stress werden nicht übertragen und deshalb nicht angezeigt.

## Heisshunger-Notfall

Knopf «Heisshunger? Notfall-Hilfe» auf «Heute» und im Coach (`#sos`). Vier Fragen: letzte Mahlzeit (unter 2 h, 2–4 h,
über 4 h), Apfel-Test (würde auch ein Apfel/Joghurt gehen?), Auslöser, Stärke 1–10. Daraus (`domain/craving.js`):

- **Echter Hunger** (Apfel ja und letzte Mahlzeit vor ≥ 2 h): gezielt essen, proteinreiche kleine Portion
  (Leidy 2015), bei knappem Budget nur sehr leichte Optionen; spätabends Küche schliessen.
- **Unklar** (Apfel ja, gerade gegessen): Wasser, Strategie zum Auslöser, 10 Minuten warten.
- **Lust auf etwas Bestimmtes**: Welle abwarten (Urge Surfing, Bowen & Marlatt 2009), Strategie zum Auslöser,
  bei Stärke ≥ 7 15 Minuten und zügig gehen (Ledochowski 2015); bewusst eine kleine Portion ist kein Rückfall.

Dazu kommen wechselnde **Ideen für jetzt** aus einer Sammlung von 385 Einträgen (`data/cravingtips.js`, erzeugt mit
`scripts/build-cravingtips.py`): Ablenkung, Bewegung, Trinken und Geniessen, Im Kopf, Umgebung und Plan sowie Fakten.
Pro Mal zwei praktische Ideen aus verschiedenen Arten und ein Fakt; passende Ideen (Auslöser, Abend, Bürozeit)
haben Vorrang. Gesehene Ideen merkt sich das Gerät, sie wiederholen sich erst, wenn eine Art aufgebraucht ist.
Einträge mit Studienbeleg tragen die Quelle; die übrigen sind praktische Tipps ohne eigene Wirksamkeitsstudie.

**Warum gerade jetzt?** nennt bis zu drei persönliche Gründe aus Antworten und Tagesdaten: Pause über 4 h (Ghrelin),
weniger als 6.5 h Schlaf, nach 15 Uhr weniger als 40 % des Proteinziels, nach 18 Uhr weniger als die Hälfte der
Kalorien, Tage vor der Periode, derselbe Auslöser mindestens 3-mal in 14 Tagen (Muster), dazu die Erklärung zum
Auslöser (25 Einträge «warum»). **Fürs nächste Mal** zeigt zwei wechselnde Vorbeuge-Tipps (50 Einträge «vorbeugen»),
passend zum Auslöser und zur Tageszeit.

Nach dem Timer: Stärke erneut 1–10, Ausgang «geschafft» oder «bewusst gegessen» (dann direkt zur Erfassung).
Gespeichert pro Tag als `cravings` (Schema 6) für die Bilanz der letzten 7 Tage. Die Faustregeln ersetzen keine
Abklärung: Bei häufigen Essanfällen mit Kontrollverlust ärztlich oder psychotherapeutisch abklären lassen.

## Achtsamkeitsübungen bei Heisshunger

12 geführte Übungen (`data/mindfulness.js`, Seite `#achtsam`, Abspieler `#achtsam/<id>`) mit Schritten und Zeit pro
Schritt; «Starten» schaltet automatisch weiter, man kann jederzeit selbst weiter- oder zurückschalten. Der Notfall
schlägt eine passende Übung vor (stark → Welle reiten, Stress/Frust → RAIN, müde → Bodyscan, echter Hunger → Hunger-Check).

| Übung | Min. | Grundlage |
| --- | --- | --- |
| Die Welle reiten (Urge Surfing) | 5 | Bowen & Marlatt 2009 |
| RAIN | 4 | Mason AE et al., J Behav Med 2018 |
| STOPP | 1 | Katterman 2014 |
| 4 ein, 6 aus / Box-Atmung | 3 / 2 | Zaccaro A et al., Front Hum Neurosci 2018 |
| 5-4-3-2-1 | 3 | Kavanagh 2005 (innere Bilder) |
| Ein Bissen in Zeitlupe | 3 | Robinson 2014 (langsam essen) |
| Gedanken als Wolken | 3 | Forman 2016 (Akzeptanz-basiert) |
| Mitgefühls-Pause nach einem Ausrutscher | 3 | Adams & Leary 2007 |
| Kurzer Bodyscan | 4 | Katterman 2014 |
| Achtsames Gehen | 5 | Taylor & Oliver 2009 |
| Hunger-Check mit der Skala | 2 | Faustregeln der Ernährungsberatung |

Die Belege betreffen die Methode, nicht jede Formulierung der Anleitung.

## Lust auf ein bestimmtes Essen (z. B. Kuchen im Kühlschrank)

Seite `#lust` (aus dem Notfall, wenn der Apfel-Test «Nein» ergibt, und im Coach), Daten in `data/specificcraving.js`,
Quellen geprüft am 14.11.2026.

Erklärung: inneres Bild und Geschmack im Kopf (Tiggemann & Kemps 2005; Kavanagh 2005), vorbereitende Körperreaktion
wie Speichelfluss (Power & Schulkin 2008), erlernte Reize sagen Essen voraus (Boswell & Kober 2016, Meta-Analyse),
Unterdrücken verstärkt (Wegner 1987; Hooper 2012), Verlangen nimmt bei längerer Kalorienreduktion ab
(Kahathuduwa 2017, Meta-Analyse).

| Strategie | Beweislage | Quelle |
| --- | --- | --- |
| Aus den Augen, aus der Reichweite (Dose, hinten, einfrieren) | mittel (Cochrane, Sicherheit niedrig) | Hollands 2019 |
| «Später, irgendwann» statt «nie» | mittel | Mead & Patrick 2016 |
| Inneres Bild stören (3 Min. Tetris, Ort vorstellen) | mittel | Skorka-Brown 2014 |
| Umdenken: langfristige Folgen | mittel | Boswell 2018 (PNAS) |
| Annehmen statt unterdrücken (Defusion) | vorläufig | Hooper 2012 |
| In Gedanken ausführlich essen (30 Bissen) | vorläufig, Replikation fehlgeschlagen | Morewedge 2010 |
| Bewusst geniessen, wenn gegessen wird | stark | Robinson 2014 |
| Mund und Nase beschäftigen: Duft, Tee, Wasser, Eiswürfel | vorläufig (Duft und Wasser belegt, Tee widersprüchlich, Eis ohne Studie) | Kemps & Tiggemann 2013; Davy 2008; Josic 2010; Barton 2010 |

Im Notfall-Plan steht dazu «Tee, Wasser, Eiswürfel, Duft: Was ist belegt?». Häufiges Verlangen nach Eis kann auf
Eisenmangel hinweisen (45 % von 262 Erwachsenen mit Eisenmangel, meist Eis; Barton 2010) → Ferritin bestimmen lassen.
Die Faustregel «Durst wird mit Hunger verwechselt» ist kaum belegt (McKiernan 2008).

## Gelüste und Mangel

Seite `#gelueste/<gelüst>` (Notfall, Coach, Intuitives Essen), Daten in `data/cravingcauses.js`, geprüft im November 2026.
Gezeigt werden **nur belegte Zusammenhänge**: Eis bei Eisenmangel (45 % von 262 Erwachsenen mit Eisenmangel,
meist Eis; Barton 2010) und Salzhunger als seltenes Zeichen einer Nebennierenschwäche (Mayo Clinic; Übersicht
Compr Physiol 2014). Für Schokolade, Süsses, Fleisch, Käse und Brot ist kein Mangel-Zusammenhang belegt; dort steht
das so, dazu die eigenen 7-Tage-Werte der passenden Nährstoffe (Magnesium, Eisen, Protein, B12, Calcium,
Kohlenhydrate, Ballaststoffe, Natrium) mit Abdeckung und dem Hinweis, dass Essdaten keinen Bluttest ersetzen.

## Gezielt auffüllen

Seite `#auffuellen/<nährstoff>` (Nährstoffe, Coach, Links bei knappen Werten in «Gelüste und Mangel»). Vorauswahl:
knappster Nährstoff der letzten 7 Tage. Lebensmittel aus der Nährwertdatenbank nach Menge pro üblicher Portion,
geteilt durch die Wurzel der kcal/100 (kalorienreiche Portionen rutschen nach unten), Vorlieben Fisch/Fleisch/Milch
beachtet, «+ Erfassen». Rezepte nach Menge pro Portion. Aufnahme-Tipps: Häm-Eisen, Vitamin C, Calcium (Hurrell &
Egli 2010), Kaffee und Tee hemmen Eisen (Morck 1983; Disler 1975), pflanzliches Omega-3 wird kaum zu EPA/DHA (Burdge
& Calder 2005), Vitamin D im Winter (EEK 2012); weitere als praktische Hinweise ohne eigene Quelle.

## Intuitives Essen (ergänzend)

Seite `#intuitiv`: zehn Grundsätze nach Tribole & Resch mit Bezug zur App, Skala Hunger vorher und Sättigung danach
(1–10, Schema 7: `hungerBefore`, `fullAfter`; der grobe Wert `hunger` wird daraus abgeleitet: 1–3 kaum, 4–6 mittel,
7–10 stark), Bilanz der letzten 14 Tage (ohne Hunger gegessen ≤ 3, ausgehungert ≥ 9, angenehm satt 5–7, übervoll ≥ 9).
Studienlage: Linardon 2021 (97 Studien, meist Querschnitt: weniger gestörtes Essverhalten, besseres Körperbild,
niedrigerer BMI; Kausalität offen), Fuentes Artiles 2019 (10 RCT: rund 0.35 kg gegenüber keiner Massnahme, kein
Unterschied zu Diätprogrammen), Schaefer & Magnuson 2014. Darum ergänzend: Das Kaloriendefizit bleibt die Grundlage.

## Trinken

Die Trinkmenge ist Wasser plus Kaffee, Tee und andere Getränke aus «Koffein». In üblichen Mengen (bis ca. 4 Tassen)
hydrieren Kaffee und Tee ähnlich gut wie Wasser (Killer SC et al., PLoS One 2014;9:e84154; Maughan RJ et al., Am J Clin
Nutr 2016;103:717–723). Mengen pro Knopf: Espresso 30 ml, Kaffee/Lungo 200 ml, Cappuccino 180 ml, Schwarztee 250 ml,
Energy Drink 250 ml; ältere Einträge ohne Menge werden nach dem Namen geschätzt (sonst 150 ml). «Korrektur» ändert nur
das Wasser.

## Nahrungsergänzung

Erfassung unter «Ernährung › Präparate», Abhaken auf «Heute» (ein Tipp, zweiter Tipp nimmt zurück).
Gespeichert als `supplements` und pro Tag `supps` (Schema 4). Produkte mit 2–4 ganzen Portionen pro Tag lassen sich
einzeln abhaken (Mood: «Morgens» und «Abends» je 1 Kapsel); die Einnahme speichert dann `dose`.

- Vorlagen: Burgerstein Mood, Supradyn pro energy-complex, Vitamin D3 1000 IE, Magnesium 150 mg, Omega-3 500 mg.
  Mood und Supradyn nach Packungsangabe (Stand 21.10.2026): Mood pro Kapsel (2 pro Tag) B6 1.75 mg, B12 3.5 µg,
  Niacin 20 mg, Folsäure 250 µg, Pantothensäure 7.5 mg, Vitamin D3 7.5 µg, Zink 2.5 mg, Safranextrakt 14 mg,
  Melissenextrakt 300 mg; Supradyn pro Tablette u. a. B6 4.0 mg, Folsäure (B9) 430 µg, Eisen 8 mg. Unbekannte Werte
  zählen nicht und lassen sich unter «Werte bearbeiten» ergänzen. Ändert sich eine Vorlage, werden unveränderte
  Produkte beim Laden angepasst; ändert sich die Portion (Mood: «2 Kapseln» → «1 Kapsel»), werden gespeicherte
  Einnahmen umgerechnet, damit die Nährstoffmenge gleich bleibt. Von Hand ergänzte Produkte bleiben unverändert.
- Präparate zählen in den Nährstoffsummen als eigene Quelle (0 kcal, Etikettwerte), verbessern aber nicht die
  «Abdeckung» der Ernährung. Folsäure zählt als Folat-Äquivalent (× 1.7). Beta-Carotin wird nicht als Vitamin A gezählt.
- Höchstmengen (EFSA, Erwachsene): Vitamin D 100 µg, B6 12 mg, Folsäure 1000 µg (nur Präparate), Nicotinamid 900 mg
  (nur Präparate), Vitamin E 300 mg, Zink 25 mg, Selen 255 µg, Jod 600 µg, Calcium 2500 mg, Magnesium aus Präparaten
  250 mg, Eisen 40 mg (Sicherheitsgrenze 2024). Warnung ab 80 %, deutlich bei Überschreitung; «gesamt» rechnet das
  Essen dazu. Beim Hinzufügen wird die Summe aller aktiven Produkte geprüft (Rückfrage bei Überschreitung).
- Doppelt enthaltene Wirkstoffe werden angezeigt (z. B. Mood + Supradyn: Folsäure 500 + 430 = 930 µg).
- Vitamin D aktiver Präparate zählt für den Wintertipp; das Profilfeld «Vitamin-D-Präparat» nicht zusätzlich ausfüllen.
- Einordnung: Multivitamine ohne Nutzen für Herz-Kreislauf, Krebs oder Sterblichkeit bei gut Ernährten (USPSTF 2022);
  Safran mässig belegt bei leichter depressiver Verstimmung (Marx 2019); Eisen bei Männern meist unnötig; Vitamin K bei
  Vitamin-K-Antagonisten und Präparate bei Antidepressiva ärztlich besprechen.

## Zyklus und Lebensphase (Frauen)

| Thema | Umsetzung | Quelle |
| --- | --- | --- |
| Phase | Periodenbeginn = erster eingetragener Periodentag; Länge = Median der letzten Abstände (21–45 Tage), sonst Profilwert. Eisprung ca. 14 Tage vor der nächsten Periode; «Tage vor der Periode» = letzte 6 Tage. Schätzung, keine Verhütung. | – |
| Gewicht vor der Periode | Hinweis auf 0.5–2 kg Wasser; der robuste Trend (Theil-Sen, EMA) reagiert kaum auf diese Spitzen. | – |
| Ausbleibende Periode | Warnung ab 90 Tagen ohne eingetragenen Beginn (natürlicher Zyklus), mit RED-S-Hinweis bei viel Training. Nicht bei hormoneller Verhütung. | Mountjoy et al., BJSM 2023 |
| Schwangerschaft, Stillzeit | Kalorienziel = Erhaltung (kein Defizit), Intervallfasten aus. Folat 550/450 µg, Jod 230/260 µg, B12 4.5/5.5 µg (D-A-CH), Eisen 27/16 mg (DGE 2023). Hinweise zu Folsäure, Jod, Koffein ≤ 200 mg (EFSA), Lebensmittelsicherheit. | D-A-CH; DGE; EFSA |
| Ohne Menstruation | Eisen 11 mg (DGE 2023). | DGE |
| Datenschutz | Zyklusdaten bleiben auf dem Gerät, gehen nie an die KI; im Bericht nur mit ausdrücklicher Zustimmung. | – |

## Blue Zones

| Gewohnheit | Umsetzung | Quelle |
| --- | --- | --- |
| Natürlich bewegen | automatisch: Ø Schritte ≥ 8000 (sonst ≥ 150 Bewegungsminuten) | Paluch, Lancet Public Health 2022 |
| Pflanzenbetont | automatisch: Ø ≥ 4 Portionen Gemüse/Früchte, ≤ 3 Portionen Fleisch pro Woche | SGE; Kohortenstudien |
| Hülsenfrüchte | automatisch: ≥ 4 Portionen pro Woche (inkl. Tofu); Mahlzeiten-Vorschläge bevorzugen sie, wenn es weniger sind | Adv Nutr 2023 (PMID 36811595) |
| 80-%-Regel, Sinn, Pausen, Familie, Umfeld, Zugehörigkeit | wöchentlich abhaken | Holt-Lunstad 2010; Alimujiang 2019; Christakis & Fowler 2007 |
| Wein | bewusst nicht übernommen | Zhao, JAMA Netw Open 2023; Wood, Lancet 2018 |
| Einordnung | Die Langlebigkeit der Regionen selbst ist umstritten (Altersangaben); der Check stützt sich auf die unabhängig belegten Gewohnheiten. | Buettner 2016; Newman 2019 (Preprint) |

## Programm: Lernen, Ziele, Ernährungsberatung

Angelehnt an begleitete Ernährungstherapien (z. B. digitale Angebote mit Fachperson), ohne deren Inhalte zu übernehmen. Die Begleitung durch eine Fachperson (Chat, Video) kann eine App nicht ersetzen; die App bereitet sie vor.

- **Lernprogramm** (`#lernen`): 12 eigene Lektionen (je ca. 5 Min., eine pro Woche empfohlen) mit Kernaussagen, einer Verständnisfrage und einem Wochenexperiment. Quellen pro Lektion: Hall KD et al., Lancet 2011;378:826–837; Burke LE et al., J Am Diet Assoc 2011;111:92–102; Wycherley TP et al., Am J Clin Nutr 2012;96:1281–1298; Ello-Martin JA et al., Am J Clin Nutr 2007;85:1465–1477; Malik VS et al., Am J Clin Nutr 2013;98:1084–1102; Hollands GJ et al., Cochrane 2015 CD011045; Gollwitzer & Sheeran, Adv Exp Soc Psychol 2006;38:69–119; Paluch AE et al., Lancet Public Health 2022;7:e219–e228; Al Khatib HK et al., Eur J Clin Nutr 2017;71:614–624; Adams & Leary, J Soc Clin Psychol 2007;26:1120–1144; Wing & Phelan, Am J Clin Nutr 2005;82:222S–225S; Lally P et al., Eur J Soc Psychol 2010;40:998–1009. Die Lektionen «Hunger verstehen» und «Etiketten lesen» sind praktische Hinweise ohne Einzelquelle.
- **Eigene Ziele** (`#ziele`): Handlungsziele mit Häufigkeit pro Woche, Abhaken pro Tag, Wochenbilanz und Wochen in Folge. Konkrete Ziele mit Selbstbeobachtung gehören zu den wirksamsten Techniken (Michie S et al., Health Psychol 2009;28:690–701).
- **Ernährungsberatung** (`#beratung`): Kostenübernahme nach KLV Art. 9b (ärztliche Verordnung, zugelassene Fachperson, u. a. Adipositas ab BMI 30, seit 1. Januar 2024 auch Übergewicht ab BMI 25 mit Folgeerkrankung, die sich durch Abnehmen bessert; höchstens sechs Sitzungen pro Verordnung, wiederholbar; nach zwölf Sitzungen begründeter Vorschlag an den vertrauensärztlichen Dienst; vorher bei der Krankenkasse nachfragen). Quellen: KLV Art. 9b (fedlex.admin.ch, SR 832.112.31), SVDE, Fragenliste für die Sitzung. Ziele, Lernstand und offene Fragen stehen im Bericht.

## Bewusste Grenzen

- Die 7700 kcal/kg sind eine Näherung. Der adaptive Bedarf gleicht diesen Fehler aus, weil er auf der tatsächlichen Gewichtsentwicklung beruht.
- Das Koffeinmodell ignoriert die Aufnahmezeit (Spitze nach ca. 45 Min.) und individuelle Faktoren (Rauchen, Medikamente, Genetik).
- Wearable-Werte (VO₂max, Ruhepuls) sind Schätzungen. Die App bewertet Trends, keine Einzelwerte.
- Die App stellt keine Diagnosen und ersetzt keine Risikoberechnung durch den Hausarzt (z. B. AGLA-Score).
