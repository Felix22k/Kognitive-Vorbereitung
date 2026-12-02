/**
 * Tägliche Testbatterie (etwa 12 min, Testmodus). Dieselbe Batterie läuft
 * ausgeruht und unter Belastung, damit sich beide direkt vergleichen lassen.
 * Der Logik-Teil wechselt täglich zwischen Zahlenreihen, Matrizen und
 * Figurenreihen; alle übrigen Teile sind fest eingestellt.
 */
import type { Session } from './types';
import { dayKey } from './progress';
import type { PartResult, StandortPart } from './standort';

const LOGIK: { moduleId: string; name: string; fehler: string }[] = [
  {
    moduleId: 'zahlenreihen',
    name: 'Zahlenreihen',
    fehler:
      'Nach der ersten passenden Differenz aufhören, ohne die Regel an allen Gliedern zu prüfen.',
  },
  {
    moduleId: 'matrizen',
    name: 'Figurale Matrizen',
    fehler: 'Nur ein Merkmal betrachten. Merkmal für Merkmal durchgehen und ausschließen.',
  },
  {
    moduleId: 'figurenreihen',
    name: 'Figurenreihen',
    fehler: 'Die erste plausible Regel nehmen, ohne sie an allen Figuren gegenzuprüfen.',
  },
];

/** Tag des Jahres für die Logik-Rotation */
function dayIndex(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}

/** Die Batterie für einen Tag (Logik-Teil rotiert). */
export function batterie(date: Date): StandortPart[] {
  const logik = LOGIK[dayIndex(date) % LOGIK.length];
  return [
    {
      moduleId: 'wahlreaktion',
      name: 'Reaktion',
      text: '60 Reize, eines von vier Feldern. Sofort antippen.',
      fehler: 'Zu früh drücken. Das zählt als Fehler.',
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
      moduleId: 'kopfrechnen',
      name: 'Kopfrechnen',
      text: '2 Minuten, adaptiv.',
      fehler: 'Punkt vor Strich übersehen. Erst grob überschlagen, dann rechnen.',
      minutes: 2,
      startLevel: 0,
      unit: 'niv',
      metric: 'niveau',
      green: 60,
      yellow: 40,
    },
    {
      moduleId: 'visgedaechtnis',
      name: 'Visuelles Gedächtnis',
      text: '3 Durchgänge: Symbole und Positionen merken.',
      fehler: 'Alles auf einmal merken wollen. In Gruppen einprägen.',
      count: 3,
      startLevel: 4,
      unit: '%',
      green: 85,
      yellow: 70,
    },
    {
      moduleId: 'determination',
      name: 'Determination',
      text: '2 Minuten, Tempo passt sich an.',
      fehler: 'Auf Tempo gehen statt auf Zuordnung. Falsch und schnell zählt nicht.',
      count: 1,
      startLevel: 5,
      opts: { modus: 'adaptiv', dauer: '2' },
      unit: '%',
      green: 75,
      yellow: 60,
    },
    {
      moduleId: logik.moduleId,
      name: logik.name,
      text: '2,5 Minuten, adaptiv. Wechselt täglich.',
      fehler: logik.fehler,
      minutes: 2.5,
      startLevel: 0,
      unit: 'niv',
      metric: 'niveau',
      green: 60,
      yellow: 40,
    },
    {
      moduleId: 'doppelaufgabe',
      name: 'Doppelaufgabe',
      text: '30 s vergleichen, dann 90 s vergleichen und rechnen.',
      fehler: 'Eine der beiden Aufgaben liegen lassen.',
      count: 1,
      startLevel: 3,
      opts: { kurz: '1' },
      unit: '%',
      green: 85,
      yellow: 70,
    },
  ];
}

export interface BatterieRun {
  groupId: string;
  startedAt: string;
  complete: boolean;
  belastet: boolean;
  sessions: Session[];
}

/** Batterie-Durchläufe, neueste zuerst. */
export function batterieRuns(sessions: Session[]): BatterieRun[] {
  const map = new Map<string, Session[]>();
  for (const s of sessions)
    if (s.type === 'batterie' && s.groupId) map.set(s.groupId, [...(map.get(s.groupId) ?? []), s]);
  return [...map.entries()]
    .map(([groupId, list]) => ({
      groupId,
      startedAt: list.map((s) => s.startedAt).sort()[0],
      complete: list.some((s) => s.groupDone),
      belastet: list.some((s) => s.belastet),
      sessions: list,
    }))
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
}

export const batterieHeute = (runs: BatterieRun[], now: Date) =>
  runs.some((r) => r.complete && !r.belastet && dayKey(r.startedAt) === dayKey(now));

/**
 * Vergleichswert je Modul: Median der letzten bis zu 5 vollständigen
 * ausgeruhten Durchläufe vor `before`.
 */
export function restBaseline(
  results: { run: BatterieRun; parts: PartResult[] }[],
  moduleId: string,
  before: string,
): number | null {
  const vals = results
    .filter((r) => r.run.complete && !r.run.belastet && r.run.startedAt < before)
    .map((r) => r.parts.find((p) => p.moduleId === moduleId)?.value)
    .filter((v): v is number => typeof v === 'number')
    .slice(0, 5)
    .sort((a, b) => a - b);
  if (!vals.length) return null;
  const m = Math.floor(vals.length / 2);
  return vals.length % 2 ? vals[m] : Math.round((vals[m - 1] + vals[m]) / 2);
}
