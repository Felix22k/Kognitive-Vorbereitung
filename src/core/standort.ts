/**
 * Standort-Test: sechs Module mit festen Einstellungen, damit Durchläufe
 * untereinander vergleichbar sind. Ampel nach eigenen Richtwerten der App
 * (keine Werte einer Einheit, keine fremde Vergleichsgruppe) und Vergleich
 * mit dem eigenen Erstversuch.
 */
import type { Attempt, Session } from './types';
import {
  dtScore,
  vigScore,
  type DtEvent,
  type TrialResult,
  type VgEvent,
} from '../generators/reaktion';
import { daScore, type DaMainResult, type DaSideResult } from '../generators/doppelaufgabe';
import { vmScore, type VmAnswer, type VmPrompt } from '../generators/visgedaechtnis';
import type { DaPrompt } from '../generators/doppelaufgabe';
import type { VgPrompt } from '../generators/reaktion';
import type { Generator } from './types';

export type Ampel = 'gruen' | 'gelb' | 'rot';

/** Wert mit Einheit für die Anzeige */
export function fmtUnit(v: number | null, unit: 'ms' | '%' | 'niv'): string {
  if (v === null) return '–';
  return unit === 'ms' ? `${v} ms` : unit === 'niv' ? `Niveau ${v}` : `${v} %`;
}
/** Einheit für Differenzen */
export const deltaUnit = (unit: 'ms' | '%' | 'niv') => (unit === 'ms' ? 'ms' : 'Pkt.');

export interface StandortPart {
  moduleId: string;
  name: string;
  /** Kurzbeschreibung für die Startseite */
  text: string;
  /** typischer Fehler (Hinweis vor dem Modul) */
  fehler: string;
  /** feste Anzahl Aufgaben (Block-Module: 1) */
  count?: number;
  /** oder Zeitbudget in Minuten (Aufgaben-Module) */
  minutes?: number;
  startLevel: number;
  opts?: Record<string, string>;
  /**
   * Kennwert bei adaptiven Aufgaben-Modulen: Niveau (mittlere Stufe der
   * zweiten Hälfte × 10). Die Trefferquote taugt dort nicht, weil die Treppe
   * sie gezielt um 50 % hält.
   */
  metric?: 'niveau';
  /** Kennwert: höher besser, außer `lowerBetter` */
  unit: 'ms' | '%' | 'niv';
  lowerBetter?: boolean;
  /** Grenzen grün / gelb (eigene Richtwerte) */
  green: number;
  yellow: number;
  /** Zusatzbedingung für Grün (z. B. Fehlerquote), Text für die Anzeige */
  greenNote?: string;
}

export const STANDORT: StandortPart[] = [
  {
    moduleId: 'wahlreaktion',
    name: 'Reaktionstest',
    text: 'Eines von vier Feldern leuchtet, sofort die passende Taste oder das Feld antippen. 60 Reize.',
    fehler: 'Zu früh drücken. Das zählt als Fehler, nicht als schnelle Reaktion.',
    count: 1,
    startLevel: 5,
    opts: { variante: 'wahl' },
    unit: 'ms',
    lowerBetter: true,
    green: 450,
    yellow: 600,
    greenNote: 'und höchstens 10 % Fehler',
  },
  {
    moduleId: 'vigilanz',
    name: 'Daueraufmerksamkeit',
    text: '5 Minuten Vigilanz-Uhr. Nur beim Doppelsprung reagieren.',
    fehler: 'Nach zwei bis drei Minuten nachlassen. Gemessen wird gerade, was danach kommt.',
    count: 1,
    startLevel: 5,
    opts: { dauer: '5', haeufigkeit: 'training', takt: '600', fenster: '1000' },
    unit: '%',
    green: 90,
    yellow: 70,
    greenNote: 'und höchstens 2 Fehlalarme',
  },
  {
    moduleId: 'determination',
    name: 'Determinationstest',
    text: '4 Minuten, fünf Farben und zwei Töne, Tempo passt sich an.',
    fehler: 'Auf Tempo gehen statt auf Zuordnung. Falsch und schnell zählt nicht.',
    count: 1,
    startLevel: 5,
    opts: { modus: 'adaptiv', dauer: '4' },
    unit: '%',
    green: 75,
    yellow: 60,
  },
  {
    moduleId: 'visgedaechtnis',
    name: 'Visuelles Gedächtnis',
    text: '6 Durchgänge: Symbole und ihre Positionen merken, danach abrufen.',
    fehler: 'Alles auf einmal einprägen wollen statt in Gruppen.',
    count: 6,
    startLevel: 4,
    unit: '%',
    green: 85,
    yellow: 70,
  },
  {
    moduleId: 'doppelaufgabe',
    name: 'Doppelaufgabe (SIMKAP-ähnlich)',
    text: '1 Minute Zeichen vergleichen, dann 3 Minuten vergleichen und rechnen.',
    fehler: 'Eine der beiden Aufgaben abstürzen lassen, um die andere zu retten.',
    count: 1,
    startLevel: 4,
    unit: '%',
    green: 85,
    yellow: 70,
  },
  {
    moduleId: 'figurenreihen',
    name: 'Figurenreihen',
    text: '10 Aufgaben, adaptiv, mit Zeitlimit. Gemessen wird das erreichte Niveau.',
    fehler: 'Die erste plausible Regel nehmen, ohne sie an allen Figuren gegenzuprüfen.',
    count: 10,
    startLevel: 5,
    unit: 'niv',
    metric: 'niveau',
    green: 60,
    yellow: 40,
  },
];

export interface PartResult {
  moduleId: string;
  value: number | null;
  ampel: Ampel | null;
  detail: string;
  /** Zusatzbedingung für Grün erfüllt */
  extraOk: boolean;
}

const blockData = (a: Attempt) =>
  (a.answer as { type?: string; data?: Record<string, unknown> } | null)?.data ?? null;

function ampelOf(part: StandortPart, v: number, extraOk: boolean): Ampel {
  const good = part.lowerBetter ? v <= part.green : v >= part.green;
  const mid = part.lowerBetter ? v <= part.yellow : v >= part.yellow;
  return good && extraOk ? 'gruen' : mid ? 'gelb' : 'rot';
}

/**
 * Kennwert eines Moduls aus den Antworten. Für Block-Aufgaben wird die
 * Aufgabe aus Seed und Stufe neu erzeugt (deterministisch), um die
 * Auswertung zu rechnen.
 */
export function partResult(
  part: StandortPart,
  attempts: Attempt[],
  gen: Generator | undefined,
): PartResult {
  const empty: PartResult = {
    moduleId: part.moduleId,
    value: null,
    ampel: null,
    detail: 'nicht bearbeitet',
    extraOk: false,
  };
  if (!attempts.length) return empty;
  const pct = (x: number) => Math.round(x * 100);
  switch (part.moduleId) {
    case 'wahlreaktion': {
      const d = blockData(attempts[0]);
      const res = (d?.results as TrialResult[] | undefined) ?? [];
      if (!res.length) return empty;
      const rts = res
        .filter((r) => r.correct && r.rtMs !== null)
        .map((r) => r.rtMs as number)
        .sort((a, b) => a - b);
      if (!rts.length) return { ...empty, detail: 'keine richtige Reaktion' };
      const med = rts[Math.floor(rts.length / 2)];
      const errRate = res.filter((r) => !r.correct).length / res.length;
      const early = res.filter((r) => r.early).length;
      const extraOk = errRate <= 0.1;
      return {
        moduleId: part.moduleId,
        value: med,
        ampel: ampelOf(part, med, extraOk),
        detail: `Median ${med} ms · ${pct(1 - errRate)} % richtig · ${early}× zu früh`,
        extraOk,
      };
    }
    case 'vigilanz': {
      const d = blockData(attempts[0]);
      if (!d || !gen) return empty;
      const it = gen.generate(attempts[0].seed, attempts[0].level, part.opts) as {
        prompt: VgPrompt;
      };
      const sc = vigScore(
        it.prompt,
        (d.signals as VgEvent[]) ?? [],
        (d.falseAlarms as number[]) ?? [],
      );
      const v = sc.signale ? pct(sc.treffer / sc.signale) : 0;
      const extraOk = sc.fehlalarme <= 2;
      return {
        moduleId: part.moduleId,
        value: v,
        ampel: ampelOf(part, v, extraOk),
        detail: `${sc.treffer} von ${sc.signale} Signalen · ${sc.fehlalarme} Fehlalarme · letztes Drittel ${sc.parts[2].treffer}/${sc.parts[2].signale}`,
        extraOk,
      };
    }
    case 'determination': {
      const d = blockData(attempts[0]);
      const ev = (d?.events as DtEvent[] | undefined) ?? [];
      if (!ev.length) return empty;
      const sc = dtScore(ev);
      const v = pct(sc.richtig / sc.total);
      return {
        moduleId: part.moduleId,
        value: v,
        ampel: ampelOf(part, v, true),
        detail: `${sc.richtig} richtig, ${sc.falsch} falsch, ${sc.verspaetet} verspätet, ${sc.ausgelassen} ausgelassen${sc.taktProMin ? ` · am Ende ${sc.taktProMin} Reize/min` : ''}`,
        extraOk: true,
      };
    }
    case 'visgedaechtnis': {
      if (!gen) return empty;
      let correct = 0;
      let total = 0;
      for (const a of attempts) {
        const d = blockData(a);
        if (!d) continue;
        const it = gen.generate(a.seed, a.level, part.opts) as { prompt: VmPrompt };
        const sc = vmScore(it.prompt, (d.answers as VmAnswer[]) ?? []);
        correct += sc.correct;
        total += sc.total;
      }
      if (!total) return empty;
      const v = pct(correct / total);
      const maxLvl = Math.max(...attempts.map((a) => a.level));
      return {
        moduleId: part.moduleId,
        value: v,
        ampel: ampelOf(part, v, true),
        detail: `${correct} von ${total} Positionen · höchste Stufe ${maxLvl}`,
        extraOk: true,
      };
    }
    case 'doppelaufgabe': {
      const d = blockData(attempts[0]);
      if (!d || !gen) return empty;
      const it = gen.generate(attempts[0].seed, attempts[0].level, part.opts) as {
        prompt: DaPrompt;
      };
      const sc = daScore(
        (d.main as DaMainResult[]) ?? [],
        (d.side as DaSideResult[]) ?? [],
        it.prompt,
      );
      return {
        moduleId: part.moduleId,
        value: sc.gesamt,
        ampel: ampelOf(part, sc.gesamt, true),
        detail: `Vergleich ${pct(sc.dualAcc)} % · Rechnen ${pct(sc.sideAcc)} % · Leistungsabfall ${sc.dualCost} %`,
        extraOk: true,
      };
    }
    default: {
      const ok = attempts.filter((a) => a.correct).length;
      const half = attempts.slice(Math.floor(attempts.length / 2)).map((a) => a.level);
      const niveau = Math.round((half.reduce((s, x) => s + x, 0) / half.length) * 10);
      const v = part.metric === 'niveau' ? niveau : pct(ok / attempts.length);
      return {
        moduleId: part.moduleId,
        value: v,
        ampel: ampelOf(part, v, true),
        detail:
          part.metric === 'niveau'
            ? `Niveau ${niveau} (Stufe ${(niveau / 10).toLocaleString('de-DE')}) · ${ok} von ${attempts.length} richtig`
            : `${ok} von ${attempts.length} richtig · Stufe am Ende ${half[half.length - 1]}`,
        extraOk: true,
      };
    }
  }
}

export interface StandortRun {
  groupId: string;
  startedAt: string;
  complete: boolean;
  /** Module mit abgeschlossener Sitzung */
  doneModules: string[];
  sessions: Session[];
}

/** Standort-Durchläufe aus den Sitzungen, neueste zuerst. */
export function standortRuns(sessions: Session[]): StandortRun[] {
  const map = new Map<string, Session[]>();
  for (const s of sessions)
    if (s.type === 'standort' && s.groupId) map.set(s.groupId, [...(map.get(s.groupId) ?? []), s]);
  return [...map.entries()]
    .map(([groupId, list]) => ({
      groupId,
      startedAt: list.map((s) => s.startedAt).sort()[0],
      complete: list.some((s) => s.groupDone),
      doneModules: list
        .filter((s) => s.endedAt && !s.aborted)
        .flatMap((s) => Object.keys(s.summary)),
      sessions: list,
    }))
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
}

/** Index des nächsten offenen Moduls (oder STANDORT.length, wenn fertig). */
export function nextOpenPart(run: StandortRun): number {
  const i = STANDORT.findIndex((p) => !run.doneModules.includes(p.moduleId));
  return i < 0 ? STANDORT.length : i;
}
