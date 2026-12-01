/**
 * Anagramme: Buchstaben eines Wortes in zufälliger Reihenfolge, das Wort ist
 * einzutippen. Die Wortliste enthält nur Wörter, die nach Prüfung kein
 * anderes geläufiges deutsches Wort als Anagramm haben (Lager/Regal,
 * Tisch/Stich, Insel/Linse und ähnliche sind bewusst nicht dabei).
 */
import { createRng } from '../core/rng';
import type { Generator, Item } from '../core/types';
import { baseValidate, timeForLevel, type AnswerValue } from './common';

export const ANAGRAMM_WOERTER = [
  // 4 Buchstaben
  'Haus',
  'Baum',
  'Hund',
  'Wald',
  'Zelt',
  'Helm',
  'Funk',
  'Mond',
  'Wolf',
  'Kalb',
  'Hemd',
  'Berg',
  'Burg',
  'Kopf',
  // 5
  'Milch',
  'Stuhl',
  'Wolke',
  'Blume',
  'Fisch',
  'Vogel',
  'Pferd',
  'Kraft',
  'Wurst',
  'Kampf',
  'Fluss',
  'Socke',
  'Juwel',
  'Sturm',
  'Blitz',
  'Nacht',
  'Woche',
  'Kugel',
  'Dachs',
  'Birne',
  'Gurke',
  'Jacke',
  'Decke',
  'Fuchs',
  'Wüste',
  'Kerze',
  'Zwerg',
  'Zebra',
  'Feuer',
  // 6
  'Messer',
  'Löffel',
  'Zucker',
  'Brücke',
  'Hirsch',
  'Schiff',
  'Gewehr',
  'Panzer',
  'Rakete',
  'Flagge',
  'Wetter',
  'Winter',
  'Sommer',
  'Herbst',
  'Frucht',
  'Banane',
  'Tomate',
  'Kaffee',
  'Becher',
  'Sessel',
  'Kissen',
  'Hammer',
  'Taktik',
  'Kanone',
  'Tunnel',
  'Wasser',
  'Schatz',
  'Soldat',
  // 7
  'Kompass',
  'Kaserne',
  'Fenster',
  'Kirsche',
  'Schrank',
  'Stiefel',
  'Zahnrad',
  'Gelände',
  'Sprache',
  'Uniform',
  'Brigade',
  'Gebirge',
  'Granate',
  'Bahnhof',
  'Kapitän',
  'Kamerad',
  'Stempel',
  'Spiegel',
  'Pinguin',
  'Elefant',
  'Giraffe',
  'Teppich',
  'Telefon',
  // 8
  'Rucksack',
  'Gewitter',
  'Training',
  'Munition',
  'Fahrzeug',
  'Motorrad',
  'Autobahn',
  'Kreuzung',
  'Krokodil',
  'Schraube',
  'Erdbeere',
  'Computer',
  'Tastatur',
  'Kalender',
  // 9
  'Kontrolle',
  'Funkgerät',
  'Feldwebel',
  'Hauptmann',
  'Strategie',
  'Flughafen',
  'Kartoffel',
  'Notizbuch',
  'Schlüssel',
  'Schublade',
  'Wanderung',
  'Frühstück',
  'Feuerwehr',
  // 10 und mehr
  'Leuchtturm',
  'Fallschirm',
  'Schokolade',
  'Hängematte',
  'Bildschirm',
  'Schneemann',
  'Briefmarke',
  'Radiergummi',
  'Bergsteiger',
];

export interface AnPrompt {
  letters: string[];
  word: string;
}
export type AnItem = Item<AnPrompt, string>;

/** Längenbereich je Stufe */
const RANGES: [number, number][] = [
  [4, 5],
  [5, 5],
  [5, 6],
  [6, 6],
  [6, 7],
  [7, 7],
  [7, 8],
  [8, 9],
  [9, 10],
  [9, 11],
];

/** Vergleich ohne Groß/Klein, Umlaute auch als ae/oe/ue. */
export function normWord(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');
}

export const anagrammeGenerator: Generator<AnPrompt, string> = {
  id: 'anagramme',
  version: 1,
  generate(seed, level) {
    const rng = createRng(seed);
    const lvl = Math.max(1, Math.min(10, Math.round(level)));
    const [lo, hi] = RANGES[lvl - 1];
    const pool = ANAGRAMM_WOERTER.filter((w) => w.length >= lo && w.length <= hi);
    const word = rng.pick(pool);
    const up = word.toUpperCase().split('');
    let letters = up;
    // Mischung darf nicht das Wort selbst sein und nicht mit denselben zwei Buchstaben beginnen
    for (let i = 0; i < 50; i++) {
      letters = rng.shuffle(up);
      if (
        letters.join('') !== up.join('') &&
        letters.slice(0, 2).join('') !== up.slice(0, 2).join('')
      )
        break;
    }
    const tag = word.length <= 5 ? 'an.kurz' : word.length <= 7 ? 'an.mittel' : 'an.lang';
    return {
      id: `anagramme-${seed}-${lvl}`,
      moduleId: 'anagramme',
      generatorId: 'anagramme',
      generatorVersion: 1,
      seed,
      level: lvl,
      tags: [tag],
      prompt: { letters, word },
      correct: word,
      correctLabel: word,
      explanation: `Lösung: ${word}. Tipp: Erst nach typischen Gruppen suchen (sch, ch, ck, st, -ung, -er, -el, -en), dann mit den übrigen Buchstaben den Anfang bilden. Ist deine Lösung ein anderes echtes Wort, melde die Aufgabe.`,
      timeLimitMs: timeForLevel(lvl, 20, 45),
      answerKind: 'word',
    };
  },
  validate(item) {
    const errs = baseValidate(item as Item);
    const p = item.prompt;
    if ([...p.letters].sort().join('') !== p.word.toUpperCase().split('').sort().join(''))
      errs.push('Buchstaben passen nicht');
    if (p.letters.join('') === p.word.toUpperCase()) errs.push('nicht gemischt');
    return errs;
  },
  check(item, answer) {
    const a = answer as AnswerValue;
    return a?.type === 'text' && normWord(a.raw) === normWord(item.correct);
  },
  fingerprint: (item) => item.prompt.word,
  promptText: (item) => `Anagramm ${item.prompt.letters.join('')}`,
};
