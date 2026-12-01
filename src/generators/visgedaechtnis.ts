/**
 * Visuelles Gedächtnis: Symbole in einem Raster einprägen, danach für jedes
 * Symbol die Position antippen. Ab Stufe 5 wird manchmal nach einem Symbol
 * gefragt, das nicht dabei war („war nicht dabei“).
 * Treppe wie bei Spannen: +1 nach richtig, −1 nach zwei Fehlern in Folge.
 */
import { createRng } from '../core/rng';
import type { Generator, Item } from '../core/types';
import { baseValidate } from './common';
import { block, clampLevel, data } from './reaktion';

/** Symbolnamen; die Zeichnung liegt in der Oberfläche (VgSymbol). */
export const VG_SYMBOLS = [
  'kreis',
  'quadrat',
  'dreieck',
  'stern',
  'kreuz',
  'raute',
  'mond',
  'pfeil',
  'sechseck',
  'ring',
  'blitz',
  'herz',
] as const;
export const VG_NAMES: Record<string, string> = {
  kreis: 'Kreis',
  quadrat: 'Quadrat',
  dreieck: 'Dreieck',
  stern: 'Stern',
  kreuz: 'Kreuz',
  raute: 'Raute',
  mond: 'Mond',
  pfeil: 'Pfeil',
  sechseck: 'Sechseck',
  ring: 'Ring',
  blitz: 'Blitz',
  herz: 'Herz',
};

export interface VmPrompt {
  size: number;
  showMs: number;
  /** gezeigte Symbole mit Zelle (Index zeilenweise) */
  placed: { sym: number; cell: number }[];
  /** Abfragereihenfolge: Symbolindex; Symbole ohne Platz sind Ablenker */
  queries: number[];
}

export type VmItem = Item<VmPrompt, null>;

export interface VmAnswer {
  sym: number;
  /** angetippte Zelle oder −1 für „war nicht dabei“ */
  cell: number;
}

const CONFIG: [number, number, number][] = [
  // Rastergröße, Symbole, Einprägezeit (s)
  [4, 3, 6],
  [4, 4, 7],
  [4, 5, 8],
  [5, 5, 8],
  [5, 6, 9],
  [5, 7, 10],
  [6, 7, 10],
  [6, 8, 11],
  [6, 9, 12],
  [6, 10, 12],
];

export function vmScore(p: VmPrompt, answers: VmAnswer[]) {
  const pos = new Map(p.placed.map((x) => [x.sym, x.cell]));
  let correct = 0;
  for (const q of p.queries) {
    const a = answers.find((x) => x.sym === q);
    const expect = pos.get(q) ?? -1;
    if (a && a.cell === expect) correct++;
  }
  return {
    correct,
    total: p.queries.length,
    rate: p.queries.length ? correct / p.queries.length : 0,
  };
}

export const visGedaechtnisGenerator: Generator<VmPrompt, null> = {
  id: 'visgedaechtnis',
  version: 1,
  generate(seed, level) {
    const rng = createRng(seed);
    const lvl = clampLevel(level);
    const [size, n, showS] = CONFIG[lvl - 1];
    const syms = rng.shuffle(VG_SYMBOLS.map((_, i) => i));
    const cells = rng.shuffle(Array.from({ length: size * size }, (_, i) => i)).slice(0, n);
    const placed = cells.map((cell, k) => ({ sym: syms[k], cell }));
    const queries = rng.shuffle(placed.map((x) => x.sym));
    // Ablenker: ein nicht gezeigtes Symbol, ab Stufe 5 in 40 % der Aufgaben
    if (lvl >= 5 && rng.chance(0.4)) queries.splice(rng.int(1, queries.length), 0, syms[n]);
    const hasDistractor = queries.length > n;
    return block(
      'visgedaechtnis',
      seed,
      lvl,
      hasDistractor ? ['vm.position', 'vm.ablenker'] : ['vm.position'],
      { size, showMs: showS * 1000, placed, queries },
      `${n} Symbole auf ${size} × ${size} Feldern, ${showS} s Zeit zum Einprägen.${hasDistractor ? ' Ein abgefragtes Symbol war nicht dabei.' : ''} Strategie: in Gruppen merken (zum Beispiel erst die obere Hälfte, dann die untere) und jedes Symbol mit einem Ort verknüpfen („Stern oben links in der Ecke“), nicht alles auf einmal.`,
    );
  },
  validate(item) {
    const errs = baseValidate(item as Item);
    const p = item.prompt;
    const cells = p.placed.map((x) => x.cell);
    if (new Set(cells).size !== cells.length) errs.push('Zelle doppelt');
    if (cells.some((c) => c < 0 || c >= p.size * p.size)) errs.push('Zelle außerhalb');
    if (new Set(p.placed.map((x) => x.sym)).size !== p.placed.length) errs.push('Symbol doppelt');
    if (!p.placed.every((x) => p.queries.includes(x.sym))) errs.push('Symbol nicht abgefragt');
    return errs;
  },
  check(item, answer) {
    const answers = (data(answer)?.answers as VmAnswer[] | undefined) ?? [];
    const sc = vmScore(item.prompt, answers);
    return sc.total > 0 && sc.correct === sc.total;
  },
  fingerprint: (item) => JSON.stringify(item.prompt.placed) + item.prompt.queries.join(),
  promptText: (item) =>
    `Visuelles Gedächtnis (${item.prompt.placed.length} Symbole, ${item.prompt.size} × ${item.prompt.size})`,
};
