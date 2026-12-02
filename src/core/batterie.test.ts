import { describe, expect, it } from 'vitest';
import { batterie, batterieRuns, restBaseline } from './batterie';
import { MODULE_BY_ID } from '../modules/catalog';
import type { PartResult } from './standort';
import type { Session } from './types';

describe('Testbatterie', () => {
  it('sechs Teile, gültige Aufgaben, Logik rotiert über drei Tage', () => {
    const logic = new Set<string>();
    for (let d = 1; d <= 3; d++) {
      const parts = batterie(new Date(`2026-12-0${d}T10:00:00`));
      expect(parts).toHaveLength(6);
      logic.add(parts[4].moduleId);
      for (const p of parts) {
        const gen = MODULE_BY_ID[p.moduleId]?.generator;
        expect(gen, p.moduleId).toBeTruthy();
        const it = gen!.generate(5, p.startLevel || 4, p.opts);
        expect(gen!.validate(it), p.moduleId).toEqual([]);
        expect(!!p.count !== !!p.minutes, p.moduleId).toBe(true);
      }
    }
    expect([...logic].sort()).toEqual(['figurenreihen', 'matrizen', 'zahlenreihen']);
  });

  it('Gesamtdauer etwa 10 bis 15 Minuten', () => {
    const blockMin: Record<string, number> = {
      wahlreaktion: 2,
      visgedaechtnis: 1.5,
      determination: 2,
      doppelaufgabe: 2.2,
    };
    const min = batterie(new Date()).reduce((s, p) => s + (p.minutes ?? blockMin[p.moduleId]), 0);
    expect(min).toBeGreaterThanOrEqual(10);
    expect(min).toBeLessThanOrEqual(15);
  });

  it('Doppelaufgabe Kurzform: 30 s plus 90 s, mindestens 4 Rechenaufgaben', () => {
    const gen = MODULE_BY_ID.doppelaufgabe.generator!;
    for (let s = 0; s < 200; s++) {
      const it = gen.generate(s, 3, { kurz: '1' }) as {
        prompt: { singleMs: number; dualMs: number; questions: unknown[] };
      };
      expect(it.prompt.singleMs).toBe(30000);
      expect(it.prompt.dualMs).toBe(90000);
      expect(it.prompt.questions.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('Belastet wird gegen den Median der letzten ausgeruhten Durchläufe verglichen', () => {
    const ses = (g: string, day: number, belastet: boolean): Session => ({
      id: g + 's',
      type: 'batterie',
      mode: 'test',
      moduleIds: ['wahlreaktion'],
      startedAt: `2026-12-0${day}T10:00:00.000Z`,
      endedAt: `2026-12-0${day}T10:12:00.000Z`,
      belastet,
      groupId: g,
      groupDone: true,
      summary: {},
    });
    const runs = batterieRuns([
      ses('a', 1, false),
      ses('b', 2, false),
      ses('c', 3, false),
      ses('d', 4, true),
    ]);
    expect(runs[0].groupId).toBe('d');
    expect(runs[0].belastet).toBe(true);
    const val = (v: number): PartResult[] => [
      { moduleId: 'wahlreaktion', value: v, ampel: null, detail: '', extraOk: true },
    ];
    const results = runs.map((run) => ({
      run,
      parts: val({ a: 400, b: 420, c: 500, d: 520 }[run.groupId]!),
    }));
    expect(restBaseline(results, 'wahlreaktion', runs[0].startedAt)).toBe(420);
  });
});

describe('Auswertung rechnet mit den Einstellungen des Teils', () => {
  it('Doppelaufgabe Kurzform: höchstens 100 %, Dauer 90 s', async () => {
    const { partResult } = await import('./standort');
    const part = batterie(new Date()).find((p) => p.moduleId === 'doppelaufgabe')!;
    const gen = MODULE_BY_ID.doppelaufgabe.generator!;
    const it = gen.generate(42, 3, part.opts) as { prompt: { questions: unknown[] } };
    const n = it.prompt.questions.length;
    const answer = {
      type: 'block',
      data: {
        main: Array.from({ length: 40 }, (_, k) => ({
          phase: k < 15 ? 'single' : 'dual',
          t: k * 1000,
          correct: true,
          rtMs: 800,
        })),
        side: Array.from({ length: n }, (_, q) => ({ q, correct: true, rtMs: 2000 })),
      },
    };
    const attempt = {
      id: 'a',
      sessionId: 's',
      itemId: 'i',
      moduleId: 'doppelaufgabe',
      mode: 'test' as const,
      generatorId: 'doppelaufgabe',
      generatorVersion: 1,
      seed: 42,
      level: 3,
      tags: [],
      answer,
      answerLabel: '',
      correctAnswer: null,
      correctLabel: '',
      correct: true,
      timedOut: false,
      rtMs: 120000,
      timestamp: '2026-12-02T10:00:00.000Z',
      belastet: false,
    };
    const r = partResult(part, [attempt], gen);
    expect(r.value).toBe(100);
    expect(r.detail).toContain('Rechnen 100 %');
  });
});
