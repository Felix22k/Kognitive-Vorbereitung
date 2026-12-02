/**
 * Doppelaufgabe (eigene Aufgabe nach dem Prinzip „zwei Aufgaben gleichzeitig“,
 * wie sie aus Tests zur Simultankapazität bekannt ist; keine Kopie).
 *
 * Hauptaufgabe: Zeichenpaare vergleichen, gleich (J) oder ungleich (F).
 * Nebenaufgabe: In unregelmäßigen Abständen erscheint eine Rechenaufgabe mit
 * vier Antworten (Tasten 1 bis 4), die innerhalb eines Zeitfensters zu lösen ist.
 * Phase 1 nur Hauptaufgabe (Grundtempo), Phase 2 beides. Gemessen wird, wie
 * stark die Hauptaufgabe unter der Doppelbelastung nachlässt und ob die
 * Nebenaufgabe gehalten wird.
 */
import { createRng, type Rng } from '../core/rng';
import type { Generator, Item } from '../core/types';
import { baseValidate } from './common';
import { block, clampLevel, data } from './reaktion';

/** Verwechselbare Zeichengruppen: Unterschiede sind nur ein Zeichen. */
const SETS = [
  ['b', 'd', 'p', 'q'],
  ['6', '9', '8', '3'],
  ['E', 'F', 'P', 'R'],
  ['O', 'Q', 'C', 'G'],
  ['M', 'N', 'W', 'V'],
  ['1', '7', 'l', 'I'],
];

export interface DaPair {
  left: string;
  right: string;
  same: boolean;
}

export interface DaQuestion {
  /** Startzeit in der Doppelphase (ms ab Beginn der Doppelphase) */
  at: number;
  text: string;
  options: string[];
  correctIndex: number;
}

export interface DaPrompt {
  singleMs: number;
  dualMs: number;
  /** Zeitfenster je Rechenaufgabe */
  windowMs: number;
  pairs: DaPair[];
  questions: DaQuestion[];
}

export type DaItem = Item<DaPrompt, null>;

export interface DaMainResult {
  phase: 'single' | 'dual';
  t: number;
  correct: boolean;
  rtMs: number;
}
export interface DaSideResult {
  q: number;
  correct: boolean;
  rtMs: number | null;
}

function makePair(rng: Rng, len: number, sets: string[][]): DaPair {
  const set = rng.pick(sets);
  const left = Array.from({ length: len }, () => rng.pick(set)).join('');
  if (rng.chance(0.5)) return { left, right: left, same: true };
  const chars = left.split('');
  const k = rng.int(0, len - 1);
  const others = set.filter((c) => c !== chars[k]);
  chars[k] = rng.pick(others);
  return { left, right: chars.join(''), same: false };
}

function makeQuestion(rng: Rng, lvl: number, at: number): DaQuestion {
  let text: string;
  let ans: number;
  const kind = lvl <= 3 ? rng.int(0, 1) : lvl <= 6 ? rng.int(0, 2) : rng.int(0, 3);
  if (kind === 0) {
    const a = rng.int(12, lvl <= 3 ? 49 : 89);
    const b = rng.int(11, lvl <= 3 ? 39 : 79);
    text = `${a} + ${b}`;
    ans = a + b;
  } else if (kind === 1) {
    const a = rng.int(40, lvl <= 3 ? 99 : 180);
    const b = rng.int(11, a - 10);
    text = `${a} − ${b}`;
    ans = a - b;
  } else if (kind === 2) {
    const a = rng.int(3, 9);
    const b = rng.int(6, 19);
    text = `${a} · ${b}`;
    ans = a * b;
  } else {
    const a = rng.int(3, 9);
    const b = rng.int(4, 12);
    const c = rng.int(5, 30);
    text = `${a} · ${b} + ${c}`;
    ans = a * b + c;
  }
  // Ablenker nahe an der Lösung (typische Rechenfehler: ±1, ±10, Zehner vertauscht)
  const cands = [ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans - 2, ans + 11];
  const wrong = rng
    .shuffle(cands.filter((v) => v > 0 && v !== ans))
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 3);
  const options = rng.shuffle([ans, ...wrong]).map(String);
  return { at, text, options, correctIndex: options.indexOf(String(ans)) };
}

export function generateDoppel(
  seed: number,
  level: number,
  opts?: Record<string, unknown>,
): DaItem {
  const kurz = opts?.kurz === '1';
  const rng = createRng(seed);
  const lvl = clampLevel(level);
  const len = lvl <= 2 ? 3 : lvl <= 5 ? 4 : 5;
  const sets = SETS.slice(0, lvl <= 3 ? 3 : SETS.length);
  // Kurzform für die Testbatterie: 30 s nur Vergleichen, 90 s beides
  const singleMs = kurz ? 30_000 : 60_000;
  const dualMs = kurz ? 90_000 : (lvl <= 3 ? 120 : lvl <= 6 ? 180 : 240) * 1000;
  const windowMs = Math.round(15000 - (lvl - 1) * 700); // 15 s bis 8,7 s
  const gap: [number, number] = kurz
    ? [7000, 11000]
    : lvl <= 3
      ? [16000, 24000]
      : lvl <= 6
        ? [12000, 20000]
        : [9000, 16000];
  const pairs = Array.from({ length: 400 }, () => makePair(rng, len, sets));
  const questions: DaQuestion[] = [];
  let at = rng.int(5000, 10000);
  while (at + windowMs <= dualMs) {
    questions.push(makeQuestion(rng, lvl, at));
    at += windowMs * 0.4 + rng.int(gap[0], gap[1]);
  }
  return block(
    'doppelaufgabe',
    seed,
    lvl,
    ['da.vergleich', 'da.rechnen'],
    { singleMs, dualMs, windowMs, pairs, questions },
    `Erst ${singleMs / 1000} Sekunden nur Zeichenpaare vergleichen, dann ${(dualMs / 60000).toLocaleString('de-DE')} Minuten zusätzlich ${questions.length} Rechenaufgaben mit je ${Math.round(windowMs / 1000)} s Zeit. Geschafft, wenn der Vergleich in der Doppelphase zu mindestens 90 % stimmt und mindestens 70 % der Rechenaufgaben richtig sind.`,
  );
}

export function daScore(main: DaMainResult[], side: DaSideResult[], p: DaPrompt) {
  const single = main.filter((r) => r.phase === 'single');
  const dual = main.filter((r) => r.phase === 'dual');
  const perMin = (xs: DaMainResult[], ms: number) =>
    ms > 0 ? Math.round((xs.filter((r) => r.correct).length / ms) * 60000 * 10) / 10 : 0;
  const acc = (xs: { correct: boolean }[]) =>
    xs.length ? xs.filter((r) => r.correct).length / xs.length : 0;
  const singleRate = perMin(single, p.singleMs);
  const dualRate = perMin(dual, p.dualMs);
  const sideAcc = p.questions.length
    ? side.filter((r) => r.correct).length / p.questions.length
    : 0;
  return {
    singleRate,
    dualRate,
    singleAcc: acc(single),
    dualAcc: acc(dual),
    sideAcc,
    sideAnswered: side.filter((r) => r.rtMs !== null).length,
    /** Leistungsabfall der Hauptaufgabe unter Doppelbelastung in Prozent */
    dualCost: singleRate > 0 ? Math.round(((singleRate - dualRate) / singleRate) * 100) : 0,
    /** Gesamtwert 0 bis 100: Mittel aus Vergleichsgenauigkeit (Doppelphase) und Rechnen */
    gesamt: Math.round(((acc(dual) + sideAcc) / 2) * 100),
  };
}

export const doppelaufgabeGenerator: Generator<DaPrompt, null> = {
  id: 'doppelaufgabe',
  version: 1,
  generate: generateDoppel,
  validate(item) {
    const errs = baseValidate(item as Item);
    const p = item.prompt;
    if (p.questions.length < 4) errs.push('zu wenige Rechenaufgaben');
    for (const q of p.questions) {
      if (new Set(q.options).size !== 4) errs.push('Optionen doppelt');
      if (q.correctIndex < 0) errs.push('Lösung fehlt');
      if (q.at + p.windowMs > p.dualMs) errs.push('Aufgabe ragt über das Ende');
    }
    for (const pr of p.pairs.slice(0, 50))
      if ((pr.left === pr.right) !== pr.same) errs.push('Paar falsch markiert');
    return errs;
  },
  check(item, answer) {
    const d = data(answer);
    const main = (d?.main as DaMainResult[] | undefined) ?? [];
    const side = (d?.side as DaSideResult[] | undefined) ?? [];
    if (!main.some((r) => r.phase === 'dual')) return false;
    const sc = daScore(main, side, item.prompt);
    return sc.dualAcc >= 0.9 && sc.sideAcc >= 0.7;
  },
  fingerprint: (item) =>
    JSON.stringify(item.prompt.pairs.slice(0, 8)) + item.prompt.questions.map((q) => q.text).join(),
  promptText: (item) =>
    `Doppelaufgabe (${(item.prompt.dualMs / 60000).toLocaleString('de-DE')} min, ${item.prompt.questions.length} Rechenaufgaben)`,
};
