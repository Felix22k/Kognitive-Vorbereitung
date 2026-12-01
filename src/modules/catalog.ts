import type { AreaId, Generator } from '../core/types';
import { kopfrechnenGenerator } from '../generators/kopfrechnen';
import { zahlenreihenGenerator } from '../generators/zahlenreihen';
import { matrizenGenerator } from '../generators/matrizen';
import { figurenreihenGenerator } from '../generators/figurenreihen';
import { rotation4Generator, rotationGenerator } from '../generators/rotation';
import { wuerfelGenerator } from '../generators/wuerfel';
import { wuerfelZaehlenGenerator } from '../generators/wuerfelZaehlen';
import {
  blockspanneGenerator,
  faktenGenerator,
  nbackGenerator,
  wegeGenerator,
  zahlenspanneGenerator,
} from '../generators/gedaechtnis';
import {
  durchstreichenGenerator,
  rechenketteGenerator,
  symbolZahlGenerator,
} from '../generators/konzentration';
import {
  determinationGenerator,
  stroopGenerator,
  vigilanzGenerator,
  wahlreaktionGenerator,
} from '../generators/reaktion';
import {
  begriffeGenerator,
  rechtschreibungGenerator,
  wortanalogienGenerator,
} from '../generators/sprache';
import { technikGenerator } from '../generators/technik';
import { doppelaufgabeGenerator } from '../generators/doppelaufgabe';
import { visGedaechtnisGenerator } from '../generators/visgedaechtnis';
import { anagrammeGenerator } from '../generators/anagramme';
import { textaufgabenGenerator } from '../generators/textaufgaben';

export interface ModuleOption {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
  default: string;
}

export interface AreaDef {
  id: AreaId;
  name: string;
  icon: 'sprechblase' | 'verzweigung' | 'wuerfel' | 'raster' | 'ziel' | 'puls' | 'uhr';
}

export interface ModuleDef {
  id: string;
  areaId: AreaId;
  name: string;
  description: string;
  /** Meilenstein, in dem das Modul gebaut wird. */
  milestone: number;
  generator?: Generator;
  /** Kurze Anleitung für den ersten Start. */
  instructions?: string;
  /** Stufen für die beiden Beispielaufgaben der Anleitung. */
  exampleLevels?: [number, number];
  /** Standard-Aufgabenanzahl je Durchgang. */
  itemsLernen?: number;
  itemsTest?: number;
  /** Zeitspanne für die Anzeige, z. B. "15 bis 45 s". */
  timeText?: string;
  /** Treppenregel (Spannen-Aufgaben: +1 nach richtig, −1 nach zwei Fehlern) */
  stair?: 'standard' | 'span';
  /** Startstufe im Lernmodus beim ersten Mal (Standard 1) */
  startLevel?: number;
  /** Einstellungen auf dem Startbildschirm (z. B. Dauer, Modus) */
  options?: ModuleOption[];
}

export const AREAS: AreaDef[] = [
  { id: 'sprache', name: 'Sprache und Zahlen', icon: 'sprechblase' },
  { id: 'logik', name: 'Logik und Technik', icon: 'verzweigung' },
  { id: 'raum', name: 'Räumliches Denken', icon: 'wuerfel' },
  { id: 'gedaechtnis', name: 'Gedächtnis', icon: 'raster' },
  { id: 'konzentration', name: 'Konzentration', icon: 'ziel' },
  { id: 'reaktion', name: 'Reaktion und Belastung', icon: 'puls' },
  { id: 'wachsamkeit', name: 'Wachsamkeit', icon: 'uhr' },
];

export const MODULES: ModuleDef[] = [
  {
    id: 'kopfrechnen',
    areaId: 'sprache',
    name: 'Kopfrechnen',
    description: 'Grundrechenarten, Klammern, Prozent, Brüche, Wurzeln, Flächen, Dezimalzahlen.',
    milestone: 1,
    generator: kopfrechnenGenerator as Generator,
    instructions:
      'Rechne die Aufgabe im Kopf und tippe das Ergebnis ein. Dezimalzahlen mit Komma oder Punkt, Brüche als 3/4. Enter bestätigt. Punkt vor Strich beachten. Typischer Fehler: Punkt vor Strich übersehen oder bei Prozent den falschen Grundwert nehmen. Strategie: zerlegen (48 · 25 = 48 · 100 : 4) und grob überschlagen, ob das Ergebnis passen kann.',
    exampleLevels: [1, 4],
    itemsLernen: 12,
    itemsTest: 15,
    timeText: '15 bis 45 s',
  },
  {
    id: 'textaufgaben',
    areaId: 'sprache',
    name: 'Textaufgaben',
    description: 'Dreisatz, Geschwindigkeit, Prozent, Zins, Mischung, Maßstab, Marschdauer.',
    milestone: 6,
    generator: textaufgabenGenerator as Generator,
    instructions:
      'Lies die Aufgabe, rechne (Papier und Stift sind erlaubt) und wähle das Ergebnis. Die falschen Antworten entstehen aus typischen Denkfehlern, zum Beispiel Dreisatz in die falsche Richtung, Prozent vom falschen Grundwert oder vergessene Einheiten. Auswahl mit A bis D oder 1 bis 4, Enter bestätigt. Typischer Fehler: Dreisatz in die falsche Richtung (mehr Leute, mehr Zeit). Strategie: erst fragen „je mehr, desto mehr oder desto weniger?“, dann rechnen und Einheiten mitschreiben.',
    exampleLevels: [2, 5],
    itemsLernen: 8,
    itemsTest: 10,
    timeText: '60 bis 90 s',
  },
  {
    id: 'zahlenreihen',
    areaId: 'sprache',
    name: 'Zahlenreihen',
    description: 'Finde die Regel und ergänze das fehlende Glied.',
    milestone: 1,
    generator: zahlenreihenGenerator as Generator,
    instructions:
      'Die Zahlen folgen einer Regel. Finde sie und tippe die Zahl ein, die an die Stelle des Fragezeichens gehört. Tipp: Bilde zuerst die Differenzen zwischen den Gliedern. Ab Stufe 7 kann auch ein Glied in der Mitte fehlen. Typischer Fehler: nach der ersten passenden Differenz aufhören. Strategie: die Regel an allen Gliedern prüfen, dann erst eintippen.',
    exampleLevels: [1, 3],
    itemsLernen: 10,
    itemsTest: 12,
    timeText: '30 bis 60 s',
  },
  {
    id: 'wortanalogien',
    areaId: 'sprache',
    name: 'Wortanalogien',
    description: 'Hammer : Nagel = Schraubendreher : ?',
    milestone: 6,
    generator: wortanalogienGenerator as Generator,
    instructions:
      'Das erste Wortpaar steht in einer bestimmten Beziehung (zum Beispiel Gegenteil, Teil und Ganzes, Werkzeug und Zweck). Finde das Wort, das zum dritten Wort in derselben Beziehung steht. Ab Stufe 8 fehlen zwei Wörter: Dann wählst du ein Wortpaar. Auswahl mit A bis E oder 1 bis 5, Enter bestätigt. Typischer Fehler: ein Wort wählen, das nur thematisch passt. Strategie: die Beziehung des ersten Paars als Satz formulieren („Ein Hammer schlägt einen Nagel ein“) und auf das zweite Paar übertragen.',
    exampleLevels: [1, 8],
    itemsLernen: 12,
    itemsTest: 15,
    timeText: '30 bis 45 s',
  },
  {
    id: 'begriffe',
    areaId: 'sprache',
    name: 'Begriffe vergleichen',
    description: 'Was passt nicht, Oberbegriffe, Gemeinsamkeiten.',
    milestone: 6,
    generator: begriffeGenerator as Generator,
    instructions:
      'Drei Aufgabenarten: Welcher Begriff passt nicht? Welcher Oberbegriff passt zu allen? Was haben zwei Begriffe gemeinsam? Ab Stufe 6 sind die falschen Antworten eng verwandt (zum Beispiel Blas- statt Saiteninstrumente). Auswahl mit Buchstaben oder Ziffern, Enter bestätigt. Typischer Fehler: an ein Merkmal denken, das nur zufällig passt (Farbe, Größe). Strategie: die engste gemeinsame Kategorie suchen, nicht die weiteste.',
    exampleLevels: [1, 6],
    itemsLernen: 12,
    itemsTest: 15,
    timeText: '20 bis 40 s',
  },
  {
    id: 'anagramme',
    areaId: 'sprache',
    name: 'Anagramme',
    description: 'Das versteckte Wort in durcheinandergewürfelten Buchstaben finden.',
    milestone: 8,
    generator: anagrammeGenerator as Generator,
    instructions:
      'Die Buchstaben eines Wortes stehen durcheinander. Tippe das Wort ein, Groß- und Kleinschreibung ist egal, Umlaute gehen auch als ae, oe, ue. Stufe 1 hat 4 bis 5 Buchstaben, Stufe 10 bis 11. Typischer Fehler: Buchstabe für Buchstabe von vorn probieren. Strategie: zuerst typische Gruppen suchen (sch, ch, ck, st, Endungen wie -ung, -er, -el, -en), dann mit dem Rest den Anfang bilden.',
    exampleLevels: [1, 6],
    itemsLernen: 10,
    itemsTest: 12,
    timeText: '20 bis 45 s',
  },
  {
    id: 'rechtschreibung',
    areaId: 'sprache',
    name: 'Rechtschreibung',
    description: 'Falsch geschriebene Wörter, das/dass, Groß- und Kleinschreibung.',
    milestone: 6,
    generator: rechtschreibungGenerator as Generator,
    instructions:
      'Wähle die richtige Schreibweise, das passende Wort für die Lücke (das oder dass, seit oder seid …) oder den richtig geschriebenen Satz. Ab Stufe 5 fragt die Aufgabe manchmal nach dem FALSCH geschriebenen Wort, ab Stufe 6 kommt Getrennt- und Zusammenschreibung dazu. Grundlage ist die amtliche Rechtschreibung; wo zwei Schreibweisen erlaubt sind, steht nur eine zur Wahl. Typischer Fehler: nach Gefühl entscheiden. Strategie: Regeln anwenden (das/dass: Ersatzprobe mit „dieses“; Nominalisierung nach Artikel groß).',
    exampleLevels: [1, 6],
    itemsLernen: 15,
    itemsTest: 20,
    timeText: '10 bis 20 s',
  },
  {
    id: 'matrizen',
    areaId: 'logik',
    name: 'Figurale Matrizen',
    description: '3 × 3 Raster, ein Feld fehlt. Finde die Regeln je Merkmal.',
    milestone: 2,
    generator: matrizenGenerator as Generator,
    instructions:
      'In jeder Zeile (ab Stufe 7 auch in jeder Spalte) gelten Regeln für einzelne Merkmale: Form, Anzahl, Füllung, Größe, Drehung, Linien. Finde für jedes Merkmal die Regel und wähle die Figur, die in das leere Feld gehört. Auswahl mit A bis H oder 1 bis 8, Enter bestätigt. Ab Stufe 8 kann auch ein anderes Feld als unten rechts fehlen. Typischer Fehler: nur ein Merkmal betrachten. Strategie: Merkmal für Merkmal durchgehen (Form, Anzahl, Füllung, Größe, Drehung) und die Optionen ausschließen, die gegen eine Regel verstoßen.',
    exampleLevels: [1, 4],
    itemsLernen: 8,
    itemsTest: 12,
    timeText: '45 bis 90 s',
  },
  {
    id: 'figurenreihen',
    areaId: 'logik',
    name: 'Figurenreihen',
    description: 'Welche Figur setzt die Reihe fort?',
    milestone: 2,
    generator: figurenreihenGenerator as Generator,
    instructions:
      'Die fünf Figuren verändern sich nach festen Regeln: gleichmäßig (zum Beispiel jedes Mal 45° weiter gedreht) oder im Wechsel zwischen zwei Zuständen. Wähle die Figur, die an Stelle 6 kommt. Auswahl mit A bis E oder 1 bis 5, Enter bestätigt. Typischer Fehler: die erste plausible Regel nehmen, ohne sie gegenzuprüfen. Strategie: die Regel an allen fünf Figuren nachvollziehen, dann gezielt die Optionen ausschließen.',
    exampleLevels: [1, 5],
    itemsLernen: 8,
    itemsTest: 10,
    timeText: '30 bis 60 s',
  },
  {
    id: 'technik',
    areaId: 'logik',
    name: 'Technisches Verständnis',
    description: 'Zahnräder, Riemen, Hebel, Flaschenzüge, schiefe Ebene, Physik-Grundlagen.',
    milestone: 6,
    generator: technikGenerator as Generator,
    instructions:
      'Zu jeder Grafik gibt es eine Frage: Drehrichtung und Drehzahl von Zahnrädern und Riemenscheiben, Gleichgewicht am Hebel, Kraft und Seilweg am Flaschenzug, Kraft an der schiefen Ebene. Dazwischen kommen Fragen aus einer festen, begrenzten Sammlung (Strom, Wärme, Auftrieb, Hydraulik, Schwerpunkt, Kurvenfahrt); diese wiederholen sich mit der Zeit. Reibung und Eigengewicht von Rollen und Balken werden vernachlässigt. Typischer Fehler: aus dem Bauch antworten. Strategie: bei Zahnrädern die Drehrichtung Rad für Rad mitzählen, bei Hebel und Flaschenzug kurz die Formel ansetzen.',
    exampleLevels: [2, 6],
    itemsLernen: 8,
    itemsTest: 12,
    timeText: '45 bis 75 s',
  },
  {
    id: 'rotation',
    areaId: 'raum',
    name: 'Mentale Rotation: gleich oder gespiegelt',
    description: 'Tempo-Format: Ist die rechte Figur dieselbe, nur gedreht, oder gespiegelt?',
    milestone: 3,
    generator: rotationGenerator as Generator,
    instructions:
      'Links und rechts siehst du eine Figur aus Würfeln. Die rechte ist gedreht. Ist sie dieselbe Figur (Taste F) oder ihr Spiegelbild (Taste J)? Die Taste antwortet sofort. Es zählt Tempo: Die Zeit ist knapp (7 bis 4 Sekunden). Ein Block hat 50 Aufgaben, die Auswertung zeigt die Zeit je Drehwinkel. Typischer Fehler: zu lange grübeln, dann läuft die Zeit ab. Strategie: einen markanten Teil (kürzester Arm) als Anker nehmen und nur ihn drehen.',
    exampleLevels: [1, 4],
    itemsLernen: 20,
    itemsTest: 50,
    timeText: '7 bis 4 s',
  },
  {
    id: 'rotation4',
    areaId: 'raum',
    name: 'Mentale Rotation: zwei aus vier',
    description: 'Welche zwei Optionen zeigen die Zielfigur, nur gedreht?',
    milestone: 3,
    generator: rotation4Generator as Generator,
    instructions:
      'Links oben steht die Zielfigur. Genau zwei der vier Optionen zeigen dieselbe Figur, nur gedreht. Die beiden anderen sind gespiegelt oder baulich anders (ein Würfel sitzt woanders). Wähle mit 1 bis 4 oder A bis D zwei Optionen und bestätige mit Enter. Einen Punkt gibt es nur, wenn beide richtig sind. Typischer Fehler: gespiegelte Figuren für gedreht halten. Strategie: an einem Ende anfangen und die Knicke der Reihe nach vergleichen.',
    exampleLevels: [1, 5],
    itemsLernen: 8,
    itemsTest: 10,
    timeText: '30 bis 60 s',
  },
  {
    id: 'wuerfelDrehen',
    areaId: 'raum',
    name: 'Würfel drehen',
    description: 'Welcher Würfel ist derselbe in anderer Lage? Ab Stufe 3 auch Faltvorlagen.',
    milestone: 3,
    generator: wuerfelGenerator as Generator,
    instructions:
      'Der Würfel trägt sechs verschiedene Symbole. Welche Ansicht zeigt denselben Würfel in anderer Lage? Achte auf die Reihenfolge der Flächen um eine Ecke und auf die Ausrichtung der Symbole. Ab Stufe 3 gibt es auch Faltvorlagen, ab Stufe 5 die Antwort „keine passt“ (E). Auswahl mit A bis E oder 1 bis 5, Enter bestätigt. Typischer Fehler: nur auf die Symbole achten, nicht auf ihre Ausrichtung. Strategie: eine Ecke mit drei Flächen wählen und die Reihenfolge im Uhrzeigersinn vergleichen.',
    exampleLevels: [1, 4],
    itemsLernen: 8,
    itemsTest: 10,
    timeText: '30 bis 60 s',
  },
  {
    id: 'wuerfelZaehlen',
    areaId: 'raum',
    name: 'Würfel zählen',
    description: 'Wie viele Würfel sind es? Ab Stufe 7 auch: Wie viele berühren genau zwei andere?',
    milestone: 3,
    generator: wuerfelZaehlenGenerator as Generator,
    instructions:
      'Die Würfel stehen in Säulen auf einem Bodenraster, keiner schwebt. Zähle alle Würfel, auch die verdeckten unter sichtbaren. Ab Stufe 7 lautet die Frage manchmal: Wie viele Würfel berühren genau zwei andere mit einer ganzen Fläche? Zahl eintippen, Enter bestätigt. Typischer Fehler: verdeckte Würfel unter sichtbaren vergessen. Strategie: Säule für Säule zählen, Reihe für Reihe von hinten nach vorn.',
    exampleLevels: [1, 5],
    itemsLernen: 10,
    itemsTest: 12,
    timeText: '30 bis 45 s',
  },
  {
    id: 'zahlenspanne',
    areaId: 'gedaechtnis',
    name: 'Zahlenspanne',
    description: 'Ziffern merken, vorwärts und rückwärts.',
    milestone: 4,
    generator: zahlenspanneGenerator as Generator,
    stair: 'span',
    instructions:
      'Ziffern erscheinen nacheinander im Sekundentakt. Danach tippst du sie ein: vorwärts in der gezeigten Reihenfolge oder rückwärts, je nach Ansage. Die Länge passt sich an: eine Ziffer mehr nach einer richtigen Antwort, eine weniger nach zwei Fehlern in Folge. Typischer Fehler: jede Ziffer einzeln merken. Strategie: in Zweier- oder Dreiergruppen bündeln (4-7-2 / 9-1-5), rückwärts die Gruppen umdrehen.',
    itemsLernen: 12,
    itemsTest: 14,
    timeText: '1 Ziffer pro Sekunde',
  },
  {
    id: 'blockspanne',
    areaId: 'gedaechtnis',
    name: 'Blockspanne',
    description: 'Reihenfolge aufleuchtender Felder merken.',
    milestone: 4,
    generator: blockspanneGenerator as Generator,
    stair: 'span',
    instructions:
      'Neun Felder sind unregelmäßig verteilt. Sie leuchten nacheinander auf. Danach klickst du sie in derselben Reihenfolge an oder rückwärts, je nach Ansage. Tasten 1 bis 9 gehen auch, die Rücktaste nimmt den letzten Klick zurück. Typischer Fehler: nur die Positionen, nicht die Bewegung merken. Strategie: die Folge als Weg oder Form sehen (zum Beispiel „Zickzack nach rechts unten“).',
    itemsLernen: 10,
    itemsTest: 12,
    timeText: 'je Feld knapp 1 s',
  },
  {
    id: 'visgedaechtnis',
    areaId: 'gedaechtnis',
    name: 'Visuelles Gedächtnis',
    description: 'Symbole und ihre Positionen merken, danach abrufen.',
    milestone: 8,
    generator: visGedaechtnisGenerator as Generator,
    stair: 'span',
    instructions:
      'Symbole liegen in einem Raster. Präg dir ein, welches wo liegt (6 bis 12 Sekunden). Danach wird jedes Symbol einzeln abgefragt: Tippe das Feld an, auf dem es lag. Ab Stufe 5 ist manchmal ein Symbol dabei, das gar nicht gezeigt wurde: dann „war nicht dabei“. Typischer Fehler: alles auf einmal einprägen wollen. Strategie: in Gruppen merken (Reihe für Reihe oder Ecken zuerst) und jedes Symbol mit seinem Ort verknüpfen. Mehr Symbole nach richtig, weniger nach zwei Fehlern in Folge.',
    itemsLernen: 8,
    itemsTest: 10,
    timeText: '6 bis 12 s Einprägen',
  },
  {
    id: 'nback',
    areaId: 'gedaechtnis',
    name: 'n-back',
    description: 'Stimmt die Position mit der von n Schritten vorher überein?',
    milestone: 4,
    generator: nbackGenerator as Generator,
    instructions:
      'Ein Feld im 3 × 3 Raster leuchtet alle 2,5 Sekunden auf. Drücke J, wenn die Position dieselbe ist wie n Reize vorher (Stufe 1 bis 3: 1-back, 4 bis 6: 2-back, ab 7: 3-back). Etwa 30 % der Reize sind Treffer. Im Lernmodus blinkt das Raster grün oder rot. Typischer Fehler: bei einem Fehler aus dem Takt kommen. Strategie: die letzten n Positionen leise mitsprechen und nach einem Fehler sofort wieder einsteigen.',
    itemsLernen: 2,
    itemsTest: 3,
    timeText: '2,5 s pro Reiz',
  },
  {
    id: 'fakten',
    areaId: 'gedaechtnis',
    name: 'Fakten merken',
    description: 'Lagemeldung einprägen, später Fragen beantworten.',
    milestone: 4,
    generator: faktenGenerator as Generator,
    instructions:
      'Du bekommst eine erfundene Lagemeldung mit 11 bis 20 Fakten (Namen, Dienstgrade, Uhrzeiten, Planquadrate, Kennzeichen, Funkrufnamen, Zahlen) und 90 Sekunden zum Einprägen. Danach rechnest du 1 bis 3 Minuten zur Ablenkung, dann folgen 10 Fragen mit je 4 Antworten. Ab Stufe 6 kommen ähnlich klingende Namen vor. Typischer Fehler: beim Einprägen nur lesen. Strategie: Fakten bündeln (wer, wann, wo) und laut im Kopf wiederholen; bei ähnlich klingenden Namen auf den Unterschied achten.',
    itemsLernen: 1,
    itemsTest: 1,
    timeText: '4 bis 6 min je Durchgang',
  },
  {
    id: 'wege',
    areaId: 'gedaechtnis',
    name: 'Wege merken',
    description: 'Route auf dem Stadtplan merken.',
    milestone: 4,
    generator: wegeGenerator as Generator,
    instructions:
      'Auf einem Stadtplan mit 8 × 8 Kreuzungen wird eine Route Stück für Stück gezeigt (30 bis 60 Sekunden). Danach verschwindet sie. Bis Stufe 5 klickst du den Endpunkt an, ab Stufe 6 alle Abbiegepunkte in der richtigen Reihenfolge. Pfeiltasten und Leertaste gehen auch. Typischer Fehler: jede Abbiegung einzeln merken. Strategie: die Route als Folge von Richtungen zusammenfassen („rechts, rechts, links“) oder an Planquadraten festmachen.',
    itemsLernen: 3,
    itemsTest: 4,
    timeText: '30 bis 60 s Route',
  },
  {
    id: 'durchstreichen',
    areaId: 'konzentration',
    name: 'Durchstreichtest',
    description: 'Zielzeichen in Zeilen aus b, d, p, q markieren.',
    milestone: 4,
    generator: durchstreichenGenerator as Generator,
    instructions:
      'Eigener Durchstreichtest: 14 Zeilen mit je 40 Zeichen aus b, d, p, q mit 1 bis 4 Strichen. Markiere jedes Zielzeichen (die Regel steht oben und wechselt je Durchgang). Nach Ablauf der Zeit springt die Zeile automatisch weiter. Gemessen werden bearbeitete Zeichen, Auslassungen, Verwechslungen, Konzentrationsleistung und Schwankung. Typischer Fehler: zu schnell werden und Zeichen auslassen. Strategie: gleichmäßiges Tempo, jede Zeile vollständig, lieber eine Zeile weniger als viele Auslassungen.',
    itemsLernen: 1,
    itemsTest: 1,
    timeText: '20 bis 12 s je Zeile',
  },
  {
    id: 'symbolZahl',
    areaId: 'konzentration',
    name: 'Symbol-Zahl-Kodierung',
    description: 'Symbole mit Hilfe der Schlüsseltabelle verrechnen.',
    milestone: 4,
    generator: symbolZahlGenerator as Generator,
    instructions:
      'Eine Schlüsseltabelle ordnet 9 Symbolen Ziffern zu (neue Zuordnung je Block). Rechne die Aufgaben wie ◆ + ▲ so schnell wie möglich und bestätige mit Enter. Ein Block dauert 2 Minuten. Typischer Fehler: bei jeder Aufgabe neu in der Tabelle suchen. Strategie: in der ersten Minute die häufigsten Zuordnungen auswendig lernen.',
    itemsLernen: 1,
    itemsTest: 2,
    timeText: '2 min je Block',
  },
  {
    id: 'rechenkette',
    areaId: 'konzentration',
    name: 'Rechenkette',
    description: 'Fortlaufend addieren, nur die Einerstelle eintippen.',
    milestone: 4,
    generator: rechenketteGenerator as Generator,
    instructions:
      'Zwei benachbarte Zahlen sind markiert. Addiere sie und tippe nur die Einerstelle als Taste (zum Beispiel 7 + 8 = 15 → 5). Danach rückt die Markierung eine Zahl weiter. Die Auswertung zeigt die richtigen Antworten je 30 Sekunden, so wird die Ermüdung sichtbar. Typischer Fehler: nach einem Fehler hängen bleiben. Strategie: abhaken und sofort weiter, der Takt zählt.',
    itemsLernen: 1,
    itemsTest: 1,
    timeText: '3 bis 5 min',
  },
  {
    id: 'doppelaufgabe',
    areaId: 'konzentration',
    name: 'Doppelaufgabe (SIMKAP-ähnlich)',
    description: 'Zeichen vergleichen und gleichzeitig rechnen.',
    milestone: 8,
    generator: doppelaufgabeGenerator as Generator,
    instructions:
      'Eigene Aufgabe nach dem Prinzip „zwei Aufgaben gleichzeitig“. Phase 1 (1 Minute): Zeichenpaare vergleichen, gleich (J) oder ungleich (F). Phase 2: weiter vergleichen, zusätzlich erscheinen Rechenaufgaben mit vier Antworten (1 bis 4) und Zeitfenster. Typischer Fehler: eine der beiden Aufgaben abstürzen lassen, um die andere zu retten. Strategie: Rechenaufgabe sofort annehmen, kurz lösen, sofort zurück in den Vergleichstakt. Auf dem Handy per Fingertipp.',
    itemsLernen: 1,
    itemsTest: 1,
    timeText: '3 bis 5 min',
  },
  {
    id: 'wahlreaktion',
    areaId: 'reaktion',
    name: 'Wahlreaktion',
    description: 'Auf eines von vier Feldern schnell reagieren, ab Stufe 5 auch Go/No-Go.',
    milestone: 5,
    generator: wahlreaktionGenerator as Generator,
    instructions:
      'Eines von vier Feldern leuchtet auf: sofort die passende Taste D, F, J oder K. In der Go/No-Go-Variante gibt es ein Feld: nur reagieren (Leertaste), wenn es gelb ist und gleichzeitig ein Ton kommt. 60 Durchgänge, das Antwortfenster wird mit der Stufe kürzer. Typischer Fehler: zu früh drücken. Das zählt als Fehler, nicht als schnelle Reaktion. Strategie: locker bereithalten, erst beim Reiz reagieren.',
    itemsLernen: 1,
    itemsTest: 1,
    timeText: '1,5 bis 0,8 s je Reiz',
    options: [
      {
        key: 'variante',
        label: 'Variante',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'automatisch (ab Stufe 5 gemischt)' },
          { value: 'wahl', label: 'vier Felder' },
          { value: 'gonogo', label: 'Go/No-Go (Gelb plus Ton)' },
        ],
      },
    ],
  },
  {
    id: 'determination',
    areaId: 'reaktion',
    name: 'Determinationstest-ähnlich',
    description: 'Fünf Farben und zwei Töne unter steigendem Tempo zuordnen.',
    milestone: 5,
    generator: determinationGenerator as Generator,
    instructions:
      'Farbige Kreise (rot, gelb, grün, blau, weiß) und Töne (hoch, tief) erscheinen nacheinander. Jede Reizart hat eine Taste (Standard: A, S, D, F, Leertaste, J, K; änderbar in den Einstellungen). Adaptiv: Nach jeder richtigen Antwort kommen die Reize 5 % schneller, nach einem Fehler 10 % langsamer, Start bei 1,2 s. Aktion: fester Takt. Reaktion: der nächste Reiz kommt erst nach der Antwort. Die Legende blendest du mit L ein und aus. Bei ausgeschaltetem Ton erscheinen die Tonreize als Symbol. Typischer Fehler: auf Tempo gehen statt auf Zuordnung. Falsch und schnell zählt nicht. Strategie: die Zuordnung vorher sicher lernen; wird es zu schnell, einzelne Reize bewusst auslassen statt falsch zu drücken.',
    itemsLernen: 1,
    itemsTest: 1,
    timeText: '4, 6 oder 10 min',
    options: [
      {
        key: 'modus',
        label: 'Modus',
        default: 'adaptiv',
        choices: [
          { value: 'adaptiv', label: 'adaptiv (Tempo passt sich an)' },
          { value: 'aktion', label: 'Aktion (fester Takt)' },
          { value: 'reaktion', label: 'Reaktion (nächster Reiz nach Antwort)' },
        ],
      },
      {
        key: 'dauer',
        label: 'Dauer',
        default: '4',
        choices: [
          { value: '4', label: '4 Minuten' },
          { value: '6', label: '6 Minuten' },
          { value: '10', label: '10 Minuten' },
        ],
      },
    ],
  },
  {
    id: 'stroop',
    areaId: 'reaktion',
    name: 'Farb-Wort-Interferenz',
    description: 'Schriftfarbe nennen, nicht das Wort.',
    milestone: 5,
    generator: stroopGenerator as Generator,
    instructions:
      'Farbwörter erscheinen in einer Schriftfarbe. Drücke die Taste für die SCHRIFTFARBE: rot D, grün F, blau J, gelb K. Die Hälfte der Wörter passt nicht zur Farbe. Kennwert ist, wie viel langsamer du bei unpassenden Wörtern bist. Typischer Fehler: das Wort lesen statt die Farbe sehen. Strategie: den Blick leicht unscharf auf die Buchstabenmitte richten.',
    itemsLernen: 1,
    itemsTest: 1,
    timeText: '2,5 bis 1,2 s je Wort',
  },
  {
    id: 'vigilanz',
    areaId: 'wachsamkeit',
    name: 'Vigilanz-Uhr',
    description: 'Doppelsprünge eines Lichtpunkts über lange Zeit erkennen.',
    milestone: 5,
    generator: vigilanzGenerator as Generator,
    instructions:
      'Vollbild, schwarzer Hintergrund: Ein heller Punkt springt im Takt eine Position im Uhrzeigersinn weiter. Selten springt er zwei Positionen auf einmal. Dann sofort die Leertaste drücken. Es gibt keine Uhr und keine Rückmeldung (außer in der Stufe „Einstieg“). Ausgewertet wird pro Drittel, damit sichtbar wird, wann die Aufmerksamkeit nachlässt. Typischer Fehler: nach zwei bis drei Minuten nachlassen. Gemessen wird gerade, was danach kommt. Strategie: ruhig atmen, Blick auf den Punkt, keine Vorwegnahme.',
    itemsLernen: 1,
    itemsTest: 1,
    timeText: '5 bis 45 min',
    options: [
      {
        key: 'dauer',
        label: 'Dauer',
        default: '5',
        choices: [
          { value: '5', label: '5 Minuten' },
          { value: '15', label: '15 Minuten' },
          { value: '30', label: '30 Minuten' },
          { value: '45', label: '45 Minuten' },
        ],
      },
      {
        key: 'haeufigkeit',
        label: 'Signalhäufigkeit',
        default: 'training',
        choices: [
          { value: 'original', label: 'Original-nah (ca. 0,6 %)' },
          { value: 'training', label: 'Training (2 %)' },
          { value: 'einstieg', label: 'Einstieg (5 %, mit Rückmeldung)' },
        ],
      },
      {
        key: 'takt',
        label: 'Takt',
        default: '1000',
        choices: ['650', '800', '1000', '1200', '1500'].map((v) => ({
          value: v,
          label: `${v} ms`,
        })),
      },
      {
        key: 'fenster',
        label: 'Antwortfenster',
        default: '1000',
        choices: ['600', '800', '1000', '1500'].map((v) => ({ value: v, label: `${v} ms` })),
      },
    ],
  },
];

export const MODULE_BY_ID: Record<string, ModuleDef> = Object.fromEntries(
  MODULES.map((m) => [m.id, m]),
);

export const isAvailable = (m: ModuleDef) => !!m.generator;

export function modulesOfArea(areaId: AreaId): ModuleDef[] {
  return MODULES.filter((m) => m.areaId === areaId);
}

/** Lesbare Namen für Regel-Tags (Fehlerprotokoll). */
export const TAG_NAMES: Record<string, string> = {
  'ta.dreisatz': 'Dreisatz',
  'ta.antiprop': 'Umgekehrter Dreisatz',
  'ta.geschwindigkeit': 'Geschwindigkeit',
  'ta.prozent': 'Prozentrechnung',
  'ta.zins': 'Zinsrechnung',
  'ta.mischung': 'Mischungen',
  'ta.massstab': 'Maßstab',
  'ta.marsch': 'Marschdauer und Uhrzeit',
  'wa.synonym': 'Analogie: gleiche Bedeutung',
  'wa.gegenteil': 'Analogie: Gegenteil',
  'wa.teilGanzes': 'Analogie: Teil und Ganzes',
  'wa.oberUnter': 'Analogie: Ober- und Unterbegriff',
  'wa.funktion': 'Analogie: Werkzeug und Zweck',
  'wa.ursacheWirkung': 'Analogie: Ursache und Wirkung',
  'wa.ort': 'Analogie: Ort',
  'wa.material': 'Analogie: Material',
  'wa.steigerung': 'Analogie: Steigerung',
  'wa.reihenfolge': 'Analogie: Reihenfolge',
  'bv.passtNicht': 'Was passt nicht?',
  'bv.oberbegriff': 'Oberbegriff',
  'bv.gemeinsamkeit': 'Gemeinsamkeit',
  'rs.wort': 'Schreibweise einzelner Wörter',
  'rs.dasDass': 'das oder dass',
  'rs.verwechslung': 'Verwechslungswörter',
  'rs.gross': 'Groß- und Kleinschreibung',
  'rs.getrennt': 'Getrennt- und Zusammenschreibung',
  'te.zahnrad': 'Zahnräder',
  'da.vergleich': 'Doppelaufgabe: Vergleichen',
  'vm.position': 'Visuelles Gedächtnis: Positionen',
  'an.kurz': 'Anagramme: kurze Wörter',
  'an.mittel': 'Anagramme: mittlere Wörter',
  'an.lang': 'Anagramme: lange Wörter',
  'vm.ablenker': 'Visuelles Gedächtnis: nicht gezeigtes Symbol',
  'da.rechnen': 'Doppelaufgabe: Rechnen',
  'te.riemen': 'Riemenantrieb',
  'te.hebel': 'Hebel',
  'te.flaschenzug': 'Flaschenzug',
  'te.schiefeEbene': 'Schiefe Ebene',
  'te.strom': 'Stromkreise',
  'te.waerme': 'Wärme',
  'te.auftrieb': 'Auftrieb',
  'te.hydraulik': 'Hydraulik und Druck',
  'te.roehren': 'Verbundene Gefäße',
  'te.schwerpunkt': 'Schwerpunkt',
  'te.kurve': 'Kurvenfahrt und Fliehkraft',
  'te.mechanik': 'Mechanik',
  'kr.add': 'Addition',
  'kr.sub': 'Subtraktion',
  'kr.mul': 'Multiplikation',
  'kr.div': 'Division',
  'kr.klammer': 'Klammer, Punkt vor Strich',
  'kr.prozent': 'Prozent',
  'kr.bruch': 'Brüche',
  'kr.wurzel': 'Wurzeln',
  'kr.flaeche': 'Flächen',
  'kr.dezimal': 'Dezimalzahlen',
  'zr.arith': 'konstante Differenz',
  'zr.geom': 'konstanter Faktor',
  'zr.diff2': 'gleichmäßig steigende Differenzen',
  'zr.diffGeom': 'sich verdoppelnde Differenzen',
  'zr.zweiReihen': 'zwei verschränkte Reihen',
  'zr.wechsel': 'zwei Operationen im Wechsel',
  'zr.zyklus3': 'drei Operationen im Zyklus',
  'zr.fibonacci': 'Summe der Vorgänger',
  'zr.steigFaktor': 'steigender Faktor',
  'zr.mulAdd': 'mal q plus c',
  'zr.potenz': 'Quadrat- und Kubikzahlen',
  'zr.prim': 'Primzahlen',
  'zr.diffZweiReihen': 'verschränkte Differenzen',
  'mr.gleichSpiegel': 'Rotation: gleich oder gespiegelt',
  'mr.vierOptionen': 'Rotation: zwei aus vier',
  'mr.achse.ebene': 'Rotation in der Bildebene',
  'mr.achse.tiefe': 'Rotation in die Tiefe',
  'mr.achse.kombiniert': 'Rotation um zwei Achsen',
  'wd.drehen': 'Würfel in anderer Lage',
  'wd.netz': 'Würfel aus Faltvorlage',
  'wz.zaehlen': 'Würfel zählen',
  'wz.kontakt': 'Würfel mit genau zwei Nachbarn',
  'gd.zahlenspanne': 'Zahlenspanne',
  'gd.zahlenspanne.vor': 'Zahlenspanne vorwärts',
  'gd.zahlenspanne.rueck': 'Zahlenspanne rückwärts',
  'gd.blockspanne': 'Blockspanne',
  'gd.blockspanne.vor': 'Blockspanne vorwärts',
  'gd.blockspanne.rueck': 'Blockspanne rückwärts',
  'gd.nback': 'n-back',
  'gd.nback.1': '1-back',
  'gd.nback.2': '2-back',
  'gd.nback.3': '3-back',
  'gd.fakten': 'Fakten merken',
  'gd.fakten.aehnlich': 'Fakten mit ähnlichen Namen',
  'gd.wege': 'Wege merken',
  'gd.wege.ende': 'Wege: Endpunkt',
  'gd.wege.folge': 'Wege: Abbiegepunkte',
  'ko.durchstreichen': 'Durchstreichtest',
  'ko.symbolZahl': 'Symbol-Zahl-Kodierung',
  'ko.rechenkette': 'Rechenkette',
  're.wahl': 'Wahlreaktion',
  're.wahl.wahl': 'Wahlreaktion (vier Felder)',
  're.wahl.gonogo': 'Wahlreaktion (Go/No-Go)',
  're.determination': 'Determination',
  're.determination.adaptiv': 'Determination adaptiv',
  're.determination.aktion': 'Determination Aktion',
  're.determination.reaktion': 'Determination Reaktion',
  're.stroop': 'Farb-Wort-Interferenz',
  'vg.vigilanz': 'Vigilanz',
  'vg.original': 'Vigilanz original-nah',
  'vg.training': 'Vigilanz Training',
  'vg.einstieg': 'Vigilanz Einstieg',
};

const FIG_RULES: Record<string, string> = {
  konstant: 'konstant in der Zeile',
  progression: 'Progression',
  vert3: 'Verteilung von drei Werten',
  addSub: 'Addition/Subtraktion',
  xor: 'XOR',
  wechsel: 'Wechsel',
};
const FIG_ATTRS: Record<string, string> = {
  form: 'Form',
  anzahl: 'Anzahl',
  fuellung: 'Füllung',
  groesse: 'Größe',
  drehung: 'Drehung',
  position: 'Position',
  linien: 'Linien',
  linienart: 'Linienart',
};

export function tagName(t: string): string {
  if (TAG_NAMES[t]) return TAG_NAMES[t];
  const [area, rule, attr] = t.split('.');
  if ((area === 'mx' || area === 'fr') && FIG_RULES[rule]) {
    const prefix = area === 'mx' ? 'Matrix' : 'Reihe';
    return `${prefix}: ${FIG_RULES[rule]}${attr ? ` (${FIG_ATTRS[attr] ?? attr})` : ''}`;
  }
  return t;
}
