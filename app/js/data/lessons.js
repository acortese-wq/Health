// @ts-check
// Lernprogramm: 12 kurze Lektionen (je ca. 5 Minuten), eine pro Woche empfohlen.
// Aufbau nach verhaltenstherapeutischen Abnehmprogrammen: Wissen, eine Verständnisfrage
// und ein konkretes Wochenexperiment, das sich als eigenes Ziel übernehmen lässt.
// Eigene Texte; Quellen nur, wo die Aussage durch Übersichtsarbeiten gestützt ist.

/**
 * @typedef {{ q: string, options: string[], correct: number, explain: string }} Quiz
 * @typedef {{ text: string, perWeek: number }} Experiment
 * @typedef {{
 *   id: string, week: number, title: string, minutes: number, intro: string,
 *   points: string[], quiz: Quiz, experiment: Experiment, refs: string[],
 * }} Lesson
 */

/** @type {Lesson[]} */
export const LESSONS = [
  {
    id: 'start',
    week: 1,
    title: 'Realistisch starten',
    minutes: 5,
    intro: 'Wie schnell ist gesund, und warum lohnt sich das Aufschreiben?',
    points: [
      'Ein gutes Tempo sind 0.5 bis 1 % des Körpergewichts pro Woche. Schneller kostet meist Muskeln und Durchhaltevermögen.',
      'Der Körper passt sich an: Wer weniger wiegt, braucht weniger Energie. Die Abnahme wird darum mit der Zeit langsamer, das ist normal und kein Versagen.',
      'Regelmässiges Aufschreiben (Essen, Gewicht) gehört zu den stärksten Erfolgsfaktoren beim Abnehmen. Es muss nicht perfekt sein, regelmässig ist wichtiger.',
      'Das Gewicht schwankt täglich um 0.5 bis 2 kg (Wasser, Salz, Darminhalt). Aussagekräftig ist der Trend über mehrere Wochen.',
    ],
    quiz: {
      q: 'Du hast drei Tage gut gegessen, und die Waage zeigt 0.8 kg mehr. Was ist am wahrscheinlichsten?',
      options: ['Ich habe Fett zugenommen', 'Wasser- und Salzschwankung', 'Mein Stoffwechsel ist kaputt'],
      correct: 1,
      explain: 'Für 0.8 kg Fett bräuchte es rund 6000 kcal Überschuss. Kurzfristige Sprünge sind fast immer Wasser. Der Trend zählt.',
    },
    experiment: { text: 'Jeden Tag alles Gegessene erfassen, auch an schwierigen Tagen', perWeek: 7 },
    refs: ['Hall KD et al., Lancet 2011;378:826–837', 'Burke LE, Wang J, Sevick MA, J Am Diet Assoc 2011;111:92–102'],
  },
  {
    id: 'protein',
    week: 2,
    title: 'Protein: satt und Muskeln schützen',
    minutes: 5,
    intro: 'Warum Protein beim Abnehmen besonders zählt.',
    points: [
      'Beim Abnehmen schützt mehr Protein (etwa 1.2 bis 1.6 g pro kg Körpergewicht) die Muskelmasse, und es sättigt besser als Kohlenhydrate oder Fett.',
      'Am einfachsten: zu jeder Hauptmahlzeit eine Handfläche Proteinquelle, z. B. Fisch, Poulet, Eier, Hülsenfrüchte, Tofu, Skyr oder Hüttenkäse.',
      'Verteilt über den Tag wirkt besser als alles am Abend. Das Frühstück ist oft die grösste Lücke.',
      'Bei eingeschränkter Nierenfunktion die Proteinmenge mit der Ärztin oder dem Arzt besprechen.',
    ],
    quiz: {
      q: 'Welches Frühstück liefert am meisten Protein?',
      options: ['Gipfeli und Orangensaft', 'Skyr mit Beeren und Haferflocken', 'Konfibrot mit Butter'],
      correct: 1,
      explain: 'Skyr liefert rund 11 g Protein pro 100 g. Gipfeli oder Konfibrot kommen kaum über 5 g pro Portion.',
    },
    experiment: { text: 'Zu jeder Hauptmahlzeit eine Proteinquelle (Handfläche)', perWeek: 7 },
    refs: ['Wycherley TP et al., Am J Clin Nutr 2012;96:1281–1298'],
  },
  {
    id: 'teller',
    week: 3,
    title: 'Der Teller und die Energiedichte',
    minutes: 5,
    intro: 'Grosse Portionen essen und trotzdem weniger Kalorien.',
    points: [
      'Energiedichte heisst Kalorien pro Gramm. Gemüse, Salat, Suppen und Früchte haben wenig, Frittiertes, Gebäck und Nüsse viel.',
      'Wer Lebensmittel mit tiefer Energiedichte bevorzugt, isst ähnliche Mengen, nimmt aber weniger Energie auf und bleibt satt.',
      'Teller-Modell: die Hälfte Gemüse oder Salat, ein Viertel Protein, ein Viertel Stärkebeilage (am besten Vollkorn).',
      'Eine Suppe oder ein Salat als Vorspeise senkt oft die Menge, die man danach isst.',
    ],
    quiz: {
      q: 'Was füllt den Magen bei gleicher Kalorienmenge am meisten?',
      options: ['20 g Chips', '400 g Gemüsesuppe', '1 Müesliriegel'],
      correct: 1,
      explain: 'Alle drei liefern um 100 kcal, aber die Suppe hat ein Vielfaches an Volumen und sättigt deshalb länger.',
    },
    experiment: { text: 'Beim Zmittag den halben Teller mit Gemüse oder Salat füllen', perWeek: 5 },
    refs: ['Ello-Martin JA et al., Am J Clin Nutr 2007;85:1465–1477'],
  },
  {
    id: 'trinken',
    week: 4,
    title: 'Flüssige Kalorien',
    minutes: 4,
    intro: 'Was man trinkt, merkt der Körper beim Sattwerden kaum.',
    points: [
      'Süssgetränke, Fruchtsäfte, Eistee und Energy Drinks liefern Zucker, ohne zu sättigen. Sie hängen in Studien mit mehr Gewichtszunahme zusammen.',
      'Ein Glas Orangensaft (2 dl) hat etwa so viel Zucker wie ein Glas Cola.',
      'Alkohol liefert 7 kcal pro Gramm, senkt die Hemmschwelle beim Essen und stört den Schlaf.',
      'Wasser, ungesüsster Tee und Kaffee zählen zum Trinken. Die App rechnet sie mit.',
    ],
    quiz: {
      q: 'Was ist der beste Ersatz für ein tägliches Süssgetränk?',
      options: ['Fruchtsaft', 'Wasser mit Zitrone oder ungesüsster Eistee', 'Sirup'],
      correct: 1,
      explain:
        'Fruchtsaft und Sirup enthalten ebenfalls viel Zucker. Wasser mit Geschmack oder ungesüsster Tee liefern fast keine Energie.',
    },
    experiment: { text: 'Keine Süssgetränke oder Säfte, stattdessen Wasser oder Tee', perWeek: 6 },
    refs: ['Malik VS et al., Am J Clin Nutr 2013;98:1084–1102'],
  },
  {
    id: 'hunger',
    week: 5,
    title: 'Hunger verstehen',
    minutes: 5,
    intro: 'Körperlicher Hunger oder Lust? Der Unterschied hilft beim Entscheiden.',
    points: [
      'Körperlicher Hunger kommt langsam, lässt sich mit vielen Lebensmitteln stillen und hört auf, wenn man satt ist.',
      'Emotionaler Hunger kommt plötzlich, will etwas Bestimmtes und geht oft mit Stress, Langeweile oder Müdigkeit einher.',
      'Die Hunger-Skala von 1 bis 10 hilft: Bei 3 bis 4 essen, bei 6 bis 7 aufhören. Die App fragt die Skala nach dem Erfassen ab.',
      'Langsam essen gibt dem Sättigungssignal Zeit; es braucht rund 15 bis 20 Minuten.',
    ],
    quiz: {
      q: 'Um 16 Uhr nach einer stressigen Sitzung willst du sofort Schokolade. Was ist es wahrscheinlich?',
      options: ['Körperlicher Hunger', 'Emotionaler Hunger', 'Ein Mangel an Magnesium'],
      correct: 1,
      explain:
        'Plötzlich, nach Stress und auf etwas Bestimmtes gerichtet: typisch für emotionalen Hunger. Der Heisshunger-Notfall in der App hilft dabei.',
    },
    experiment: { text: 'Vor jedem Snack kurz die Hunger-Skala einschätzen', perWeek: 5 },
    refs: [],
  },
  {
    id: 'umgebung',
    week: 6,
    title: 'Die Umgebung entscheidet mit',
    minutes: 4,
    intro: 'Willenskraft ist begrenzt. Eine gute Umgebung arbeitet für dich.',
    points: [
      'Grössere Portionen, Packungen und Teller führen nachweislich dazu, dass mehr gegessen wird.',
      'Was sichtbar und griffbereit ist, wird öfter gegessen. Früchte sichtbar hinstellen, Süsses in einen Schrank.',
      'Direkt aus der Packung essen erschwert das Mass halten. Lieber eine Portion abfüllen und die Packung versorgen.',
      'Beim Essen nicht nebenbei fernsehen oder am Handy sein: Ablenkung erhöht die Menge, auch beim nächsten Essen.',
    ],
    quiz: {
      q: 'Welche Änderung reduziert die gegessene Menge am zuverlässigsten?',
      options: ['Mehr Willenskraft', 'Kleinere Portionen und Teller', 'Schneller essen'],
      correct: 1,
      explain: 'Kleinere Portionen und Teller senken die Menge ohne ständige Willensanstrengung. Schneller essen bewirkt das Gegenteil.',
    },
    experiment: { text: 'Snacks nur abgefüllt auf einem Teller essen, nie aus der Packung', perWeek: 7 },
    refs: ['Hollands GJ et al., Cochrane Database Syst Rev 2015;(9):CD011045'],
  },
  {
    id: 'auswaerts',
    week: 7,
    title: 'Auswärts, Kantine und Einladungen',
    minutes: 5,
    intro: 'Mit einem Wenn-dann-Plan bleibt man auch unterwegs auf Kurs.',
    points: [
      'Wenn-dann-Pläne helfen deutlich, Vorsätze umzusetzen: «Wenn ich in der Kantine bin, dann nehme ich zuerst Salat und das Menü mit Gemüse.»',
      'Personalrestaurant: Menü mit Protein und Gemüse, Sauce separat, Dessert teilen oder Frucht wählen.',
      'Bei Einladungen: vorher nicht hungern, sonst isst man umso mehr. Einen Teller bewusst zusammenstellen, statt ständig nachzunehmen.',
      'Ein besonderes Essen ist kein Rückschlag, wenn der Rest der Woche passt.',
    ],
    quiz: {
      q: 'Welcher Vorsatz wird am ehesten umgesetzt?',
      options: [
        '«Ich esse gesünder»',
        '«Wenn ich mittags in die Kantine gehe, nehme ich zuerst einen Salat»',
        '«Ich versuche, weniger zu essen»',
      ],
      correct: 1,
      explain:
        'Ein konkreter Wenn-dann-Plan nennt Situation und Handlung. Das Gehirn verknüpft beides, so wird die Handlung fast automatisch.',
    },
    experiment: { text: 'Für jede auswärtige Mahlzeit vorher einen Wenn-dann-Plan festlegen', perWeek: 3 },
    refs: ['Gollwitzer PM, Sheeran P, Adv Exp Soc Psychol 2006;38:69–119'],
  },
  {
    id: 'bewegung',
    week: 8,
    title: 'Bewegung im Alltag',
    minutes: 4,
    intro: 'Jeder Schritt zählt, für das Gewicht und vor allem für die Gesundheit.',
    points: [
      'Mehr Schritte pro Tag hängen mit einem deutlich tieferen Sterberisiko zusammen; der Nutzen flacht bei Erwachsenen ab 60 Jahren um 6000 bis 8000 Schritte ab, bei Jüngeren um 8000 bis 10 000.',
      'Bewegung allein bringt wenig Gewichtsverlust, hilft aber stark beim Halten des Gewichts.',
      'Krafttraining zwei Mal pro Woche schützt beim Abnehmen die Muskeln.',
      'Kleine Gewohnheiten summieren sich: Treppe statt Lift, eine Station früher aussteigen, Telefonate im Gehen.',
    ],
    quiz: {
      q: 'Wofür ist Bewegung beim Abnehmen besonders wichtig?',
      options: ['Für das Halten des Gewichts und die Muskeln', 'Um jede Mahlzeit «abzutrainieren»', 'Sie spielt keine Rolle'],
      correct: 0,
      explain:
        'Essen abzutrainieren gelingt selten, ein Gipfeli entspricht etwa einer Stunde Gehen. Bewegung hilft aber stark beim Halten und schützt die Muskeln.',
    },
    experiment: { text: 'Das Schrittziel erreichen (Spaziergang nach dem Zmittag)', perWeek: 5 },
    refs: ['Paluch AE et al., Lancet Public Health 2022;7:e219–e228', 'Wing RR, Phelan S, Am J Clin Nutr 2005;82(1 Suppl):222S–225S'],
  },
  {
    id: 'schlaf',
    week: 9,
    title: 'Schlaf und Stress',
    minutes: 4,
    intro: 'Zu wenig Schlaf macht hungrig.',
    points: [
      'Nach zu kurzem Schlaf essen Menschen in Studien im Schnitt rund 250 bis 400 kcal mehr am nächsten Tag.',
      'Müdigkeit verstärkt Lust auf Süsses und Fettiges und schwächt die Selbstkontrolle.',
      'Feste Bett- und Aufstehzeiten, wenig Koffein ab dem frühen Nachmittag und kein schweres Essen spät am Abend helfen beim Schlafen.',
      'Stress lässt sich nicht immer vermeiden, aber das Essen muss nicht die einzige Entlastung sein: kurze Pause, Atemübung, ein paar Minuten draussen.',
    ],
    quiz: {
      q: 'Was passiert typischerweise nach einer kurzen Nacht?',
      options: ['Man isst weniger', 'Man isst mehr, vor allem Süsses und Fettiges', 'Nichts'],
      correct: 1,
      explain: 'Schlafmangel verschiebt Hungerhormone und Belohnungssystem. Ein fester Schlafrhythmus ist darum auch Abnehm-Hilfe.',
    },
    experiment: { text: 'Zur geplanten Bettzeit im Bett sein', perWeek: 5 },
    refs: ['Al Khatib HK et al., Eur J Clin Nutr 2017;71:614–624'],
  },
  {
    id: 'ausrutscher',
    week: 10,
    title: 'Ausrutscher ohne Absturz',
    minutes: 5,
    intro: 'Ein schlechter Tag ruiniert nichts, ausser man gibt danach auf.',
    points: [
      'Das «Jetzt ist es eh egal»-Denken nach einem Ausrutscher ist gefährlicher als der Ausrutscher selbst.',
      'Ein Tag mit 1000 kcal zu viel entspricht rechnerisch etwa 130 g Fett. Die nächste normale Mahlzeit ist der beste Neustart.',
      'Freundlich statt hart mit sich umgehen: Wer sich nach einem Ausrutscher nicht verurteilt, isst danach in Studien eher weniger.',
      'Rückschau statt Schuld: Was hat dazu geführt? Was hilft nächstes Mal? Der Rückblick in der App fragt genau das.',
    ],
    quiz: {
      q: 'Nach einem grossen Stück Kuchen am Nachmittag: Was ist die beste Reaktion?',
      options: ['Abendessen ausfallen lassen', 'Den Tag abschreiben und morgen neu anfangen', 'Normal weiteressen wie geplant'],
      correct: 2,
      explain:
        'Auslassen führt oft zu Heisshunger, Abschreiben zu noch mehr Essen. Einfach mit der nächsten geplanten Mahlzeit weitermachen.',
    },
    experiment: { text: 'Nach einem Ausrutscher die nächste Mahlzeit normal essen und erfassen', perWeek: 7 },
    refs: ['Adams CE, Leary MR, J Soc Clin Psychol 2007;26:1120–1144'],
  },
  {
    id: 'etikett',
    week: 11,
    title: 'Etiketten lesen',
    minutes: 5,
    intro: 'In 30 Sekunden erkennen, was in einer Packung steckt.',
    points: [
      'Zuerst die Portionsgrösse prüfen: Die Werte «pro Portion» beziehen sich oft auf weniger, als man tatsächlich isst.',
      'Die Zutatenliste ist nach Menge sortiert. Steht Zucker (auch Glukosesirup, Dextrose, Maltodextrin) weit vorne, ist viel drin.',
      'Für den schnellen Vergleich: Energie pro 100 g, Zucker, Protein und Ballaststoffe nebeneinander anschauen.',
      'Der Nutri-Score vergleicht Produkte derselben Kategorie, zum Beispiel Müesli mit Müesli. Mit dem Barcode-Scan in der App siehst du die Werte direkt.',
    ],
    quiz: {
      q: 'Ein Müesli hat «Glukosesirup» an zweiter Stelle der Zutaten. Was heisst das?',
      options: ['Es ist zuckerfrei', 'Es enthält viel zugesetzten Zucker', 'Es ist besonders proteinreich'],
      correct: 1,
      explain: 'Glukosesirup ist Zucker. An zweiter Stelle bedeutet: nach der Hauptzutat ist es der grösste Bestandteil.',
    },
    experiment: { text: 'Beim Einkauf zwei Produkte per Etikett vergleichen', perWeek: 2 },
    refs: [],
  },
  {
    id: 'halten',
    week: 12,
    title: 'Gewicht halten',
    minutes: 5,
    intro: 'Was Menschen gemeinsam haben, die ihr Gewicht über Jahre halten.',
    points: [
      'Wer sein Gewicht langfristig hält, wiegt sich in Registerstudien meist regelmässig, bewegt sich viel und isst an Werk- und Wochenenden ähnlich.',
      'Ein Frühwarnsystem hilft: Liegt der Wochenschnitt 1.5 bis 2 kg über dem Zielgewicht, wieder eine Woche konsequent erfassen.',
      'Gewohnheiten brauchen im Schnitt rund zwei Monate, bis sie automatisch laufen, mit grossen Unterschieden zwischen Menschen.',
      'Halten heisst nicht Diät für immer, sondern die Gewohnheiten aus diesem Programm weiterleben.',
    ],
    quiz: {
      q: 'Was hilft laut Studien am meisten beim langfristigen Halten?',
      options: ['Strenge Diät jedes Frühjahr', 'Regelmässig wiegen und viel Bewegung', 'Abends nichts mehr essen'],
      correct: 1,
      explain: 'Regelmässiges Wiegen, viel Bewegung und ein ähnliches Essmuster über die ganze Woche sind die häufigsten Gemeinsamkeiten.',
    },
    experiment: { text: 'Einmal pro Woche wiegen und den Wochenschnitt anschauen', perWeek: 1 },
    refs: ['Wing RR, Phelan S, Am J Clin Nutr 2005;82(1 Suppl):222S–225S', 'Lally P et al., Eur J Soc Psychol 2010;40:998–1009'],
  },
];
