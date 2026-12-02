import { describe, expect, it } from 'vitest';
import { STANDORT, nextOpenPart, partResult, standortRuns } from './standort';
import { MODULE_BY_ID } from '../modules/catalog';
import type { Attempt, Session } from './types';

function att(moduleId: string, answer: unknown, correct = true, level = 5, seed = 1): Attempt {
  return {
    id: Math.random().toString(36),
    sessionId: 's',
    itemId: 'i',
    moduleId,
    mode: 'test',
    generatorId: moduleId,
    generatorVersion: 1,
    seed,
    level,
    tags: [],
    answer,
    answerLabel: '',
    correctAnswer: null,
    correctLabel: '',
    correct,
    timedOut: false,
    rtMs: 1000,
    timestamp: '2026-12-01T10:00:00.000Z',
    belastet: false,
  };
}
const part = (id: string) => STANDORT.find((p) => p.moduleId === id)!;

describe('Standort-Test', () => {
  it('alle Module existieren und erzeugen gültige Aufgaben mit den festen Einstellungen', () => {
    expect(STANDORT).toHaveLength(6);
    for (const p of STANDORT) {
      const gen = MODULE_BY_ID[p.moduleId]?.generator;
      expect(gen, p.moduleId).toBeTruthy();
      const it = gen!.generate(3, p.startLevel, p.opts);
      expect(gen!.validate(it), p.moduleId).toEqual([]);
    }
  });

  it('Reaktion: Median der richtigen Reaktionen, zu frühes Drücken zählt als Fehler', () => {
    const results = [
      ...Array.from({ length: 50 }, () => ({ resp: 0, rtMs: 400, correct: true })),
      ...Array.from({ length: 10 }, () => ({ resp: 0, rtMs: null, correct: false, early: true })),
    ];
    const r = partResult(
      part('wahlreaktion'),
      [att('wahlreaktion', { type: 'block', data: { results } })],
      undefined,
    );
    expect(r.value).toBe(400);
    // 400 ms wäre grün, aber 17 % Fehler: nur gelb
    expect(r.ampel).toBe('gelb');
    expect(r.detail).toContain('10× zu früh');
  });

  it('Figurenreihen: Niveau statt Trefferquote (adaptive Treppe)', () => {
    const fig = (levels: number[]) =>
      partResult(
        part('figurenreihen'),
        levels.map((l, i) => att('figurenreihen', null, i % 2 === 0, l)),
        undefined,
      );
    const hi = fig([5, 6, 7, 6, 7, 6, 7, 6, 7, 6]);
    expect(hi.value).toBe(64);
    expect(hi.ampel).toBe('gruen');
    expect(fig([5, 4, 5, 4, 5, 4, 5, 4, 5, 4]).ampel).toBe('gelb');
    expect(fig([3, 2, 3, 2, 3, 2, 3, 2, 3, 2]).ampel).toBe('rot');
  });

  it('Doppelaufgabe und visuelles Gedächtnis rechnen aus regenerierten Aufgaben', () => {
    const vgen = MODULE_BY_ID.visgedaechtnis.generator!;
    const it = vgen.generate(9, 4) as {
      prompt: { placed: { sym: number; cell: number }[]; queries: number[] };
    };
    const answers = it.prompt.queries.map((sym) => ({
      sym,
      cell: it.prompt.placed.find((x) => x.sym === sym)?.cell ?? -1,
    }));
    const r = partResult(
      part('visgedaechtnis'),
      [att('visgedaechtnis', { type: 'block', data: { answers } }, true, 4, 9)],
      vgen,
    );
    expect(r.value).toBe(100);
    expect(r.ampel).toBe('gruen');
  });

  it('Fortsetzen: nächstes offenes Modul', () => {
    const ses = (moduleId: string, extra: Partial<Session> = {}): Session => ({
      id: Math.random().toString(36),
      type: 'standort',
      mode: 'test',
      moduleIds: [moduleId],
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:05:00.000Z',
      belastet: false,
      groupId: 'g1',
      summary: {
        [moduleId]: { niveau: 50, trefferquote: 50, medianMs: 1, anzahl: 1, endLevel: 5 },
      },
      ...extra,
    });
    const runs = standortRuns([
      ses('wahlreaktion'),
      ses('vigilanz'),
      ses('determination', { aborted: true }),
    ]);
    expect(runs).toHaveLength(1);
    expect(runs[0].complete).toBe(false);
    expect(nextOpenPart(runs[0])).toBe(2);
  });
});
