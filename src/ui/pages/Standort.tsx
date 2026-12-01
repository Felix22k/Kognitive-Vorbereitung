import { useEffect, useRef, useState } from 'react';
import { db } from '../../db/db';
import { navigate, useLive } from '../hooks';
import { MODULE_BY_ID } from '../../modules/catalog';
import {
  STANDORT,
  nextOpenPart,
  partResult,
  standortRuns,
  type Ampel,
  type PartResult,
  type StandortRun,
} from '../../core/standort';
import { uid } from '../../core/ids';
import { unlockAudio } from '../../core/audio';
import type { Attempt, Session } from '../../core/types';
import { SessionRunner } from '../../session/SessionRunner';
import { markGroupDone } from '../../session/persist';

const AMPEL_TEXT: Record<Ampel, string> = {
  gruen: 'im Zielbereich',
  gelb: 'ausbaufähig',
  rot: 'deutlicher Rückstand',
};

export function AmpelDot({ a }: { a: Ampel | null }) {
  return <span className={'ampel ' + (a ?? 'leer')} aria-label={a ? AMPEL_TEXT[a] : 'offen'} />;
}

const fmtVal = (r: PartResult, unit: string) =>
  r.value === null ? '–' : unit === 'ms' ? `${r.value} ms` : `${r.value} %`;

/** Ergebnisse eines Durchlaufs aus der Datenbank berechnen. */
async function loadResults(run: StandortRun): Promise<PartResult[]> {
  const ids = run.sessions.filter((s) => s.endedAt && !s.aborted).map((s) => s.id);
  const attempts: Attempt[] = ids.length
    ? await db.attempts.where('sessionId').anyOf(ids).toArray()
    : [];
  return STANDORT.map((part) =>
    partResult(
      part,
      attempts.filter((a) => a.moduleId === part.moduleId),
      MODULE_BY_ID[part.moduleId]?.generator,
    ),
  );
}

export function StandortReport({ groupId }: { groupId: string }) {
  const sessions = useLive(
    () => db.sessions.where('type').equals('standort').toArray(),
    [],
    [] as Session[],
  );
  const [res, setRes] = useState<{
    cur: PartResult[];
    first: PartResult[] | null;
    prev: PartResult[] | null;
    run: StandortRun;
  } | null>(null);
  const key = sessions.map((s) => s.id + (s.endedAt ?? '')).join();
  useEffect(() => {
    const runs = standortRuns(sessions);
    const run = runs.find((r) => r.groupId === groupId);
    if (!run) return;
    const older = runs.filter((r) => r.complete && r.startedAt < run.startedAt);
    const first = older.length ? older[older.length - 1] : null;
    const prev = older.length > 1 ? older[0] : null;
    void Promise.all([
      loadResults(run),
      first ? loadResults(first) : Promise.resolve(null),
      prev ? loadResults(prev) : Promise.resolve(null),
    ]).then(([cur, f, p]) => setRes({ cur, first: f, prev: p, run }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, groupId]);
  if (!res) return <p className="muted">Lädt …</p>;
  const delta = (a: PartResult, b: PartResult | undefined, lowerBetter?: boolean) => {
    if (!b || a.value === null || b.value === null) return null;
    const d = a.value - b.value;
    return { d, better: lowerBetter ? d < 0 : d > 0, same: d === 0 };
  };
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>
        {new Date(res.run.startedAt).toLocaleString('de-DE', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })}
        {res.run.complete ? '' : ' · noch nicht vollständig'}
        {res.first
          ? ' · Vergleich mit deinem Erstversuch'
          : ' · Das ist dein Erstversuch: Er ist die Messlatte für alle späteren Durchläufe.'}
      </p>
      <div className="standort-list">
        {STANDORT.map((part, i) => {
          const r = res.cur[i];
          const vsFirst = delta(r, res.first?.[i], part.lowerBetter);
          const vsPrev = delta(r, res.prev?.[i], part.lowerBetter);
          return (
            <div key={part.moduleId} className="card standort-row">
              <div className="standort-head">
                <AmpelDot a={r.ampel} />
                <strong>{part.name}</strong>
                <span className="spacer" />
                <span className="standort-val tnum">{fmtVal(r, part.unit)}</span>
              </div>
              <div className="standort-sub">
                <span className={'ampel-text ' + (r.ampel ?? '')}>
                  {r.ampel ? AMPEL_TEXT[r.ampel] : 'offen'}
                </span>
                <span className="muted small">{r.detail}</span>
              </div>
              {(vsFirst || vsPrev) && (
                <div className="small tnum standort-cmp">
                  {vsFirst && (
                    <span className={vsFirst.same ? 'muted' : vsFirst.better ? 'up' : 'down'}>
                      seit Erstversuch {vsFirst.d > 0 ? '+' : ''}
                      {vsFirst.d} {part.unit === 'ms' ? 'ms' : 'Pkt.'}
                    </span>
                  )}
                  {vsPrev && (
                    <span className={vsPrev.same ? 'muted' : vsPrev.better ? 'up' : 'down'}>
                      seit letztem Mal {vsPrev.d > 0 ? '+' : ''}
                      {vsPrev.d} {part.unit === 'ms' ? 'ms' : 'Pkt.'}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="card small muted">
        <p style={{ marginTop: 0 }}>
          <strong>So liest du die Ampel.</strong> Die Grenzen sind eigene Richtwerte dieser App
          (Grün ab{' '}
          {STANDORT.map(
            (p) =>
              `${p.name} ${p.lowerBetter ? '≤' : '≥'} ${p.green}${p.unit === 'ms' ? ' ms' : ' %'}`,
          ).join(', ')}
          ). Es sind keine Werte einer Einheit und kein Vergleich mit anderen Bewerbern; dafür
          fehlen echte Vergleichsdaten.
        </p>
        <p style={{ marginBottom: 0 }}>
          Ein roter Wert heißt nicht, dass du durchfällst, sondern wo Training am meisten bringt.
          Aussagekräftig ist vor allem die Entwicklung gegenüber deinem Erstversuch. Wer die
          Aufgaben kennt, wird allein dadurch besser (Übungseffekt); auch das gehört zur
          Vorbereitung.
        </p>
      </div>
    </div>
  );
}

type Step =
  | { kind: 'start' }
  | { kind: 'intro'; i: number }
  | { kind: 'run'; i: number }
  | { kind: 'report' };

export function Standort() {
  const sessions = useLive(
    () => db.sessions.where('type').equals('standort').toArray(),
    [],
    [] as Session[],
  );
  const runs = standortRuns(sessions);
  const open = runs.find((r) => !r.complete && nextOpenPart(r) < STANDORT.length);
  const [step, setStep] = useState<Step>({ kind: 'start' });
  const groupId = useRef<string>('');

  const begin = (resume?: StandortRun) => {
    unlockAudio();
    groupId.current = resume ? resume.groupId : uid('g-');
    setStep({ kind: 'intro', i: resume ? nextOpenPart(resume) : 0 });
  };

  if (step.kind === 'run') {
    const part = STANDORT[step.i];
    return (
      <SessionRunner
        key={step.i}
        moduleId={part.moduleId}
        mode="test"
        onExit={() => navigate('standort')}
        embed={{
          sessionType: 'standort',
          count: part.count,
          startLevel: part.startLevel,
          opts: part.opts,
          autoStart: true,
          groupId: groupId.current,
          label: `Standort-Test · ${step.i + 1}/${STANDORT.length}`,
          onDone: (s) => {
            if (step.i === STANDORT.length - 1) {
              void markGroupDone(s.id);
              setStep({ kind: 'report' });
            } else setStep({ kind: 'intro', i: step.i + 1 });
          },
        }}
      />
    );
  }

  if (step.kind === 'intro') {
    const part = STANDORT[step.i];
    return (
      <div className="page" style={{ maxWidth: 680 }}>
        <div className="standort-progress" aria-label="Fortschritt">
          {STANDORT.map((_, k) => (
            <span key={k} className={k < step.i ? 'done' : k === step.i ? 'cur' : ''} />
          ))}
        </div>
        <div className="eyebrow">
          Modul {step.i + 1} von {STANDORT.length}
        </div>
        <h1>{part.name}</h1>
        <div className="card stack">
          <p style={{ margin: 0 }}>{part.text}</p>
          <p style={{ margin: 0 }}>
            <strong>Typischer Fehler:</strong> {part.fehler}
          </p>
          <p className="small muted" style={{ margin: 0 }}>
            Testmodus ohne Rückmeldung. Du kannst zwischen den Modulen pausieren: Der Fortschritt
            ist gespeichert, beim nächsten Öffnen geht es hier weiter.
          </p>
        </div>
        <div className="row section">
          <button
            className="btn primary"
            autoFocus
            onClick={() => {
              unlockAudio();
              setStep({ kind: 'run', i: step.i });
            }}
          >
            Weiter <kbd className="on-accent">Enter</kbd>
          </button>
          <button className="linklike" onClick={() => navigate('heute')}>
            Pausieren
          </button>
        </div>
      </div>
    );
  }

  if (step.kind === 'report')
    return (
      <div className="page" style={{ maxWidth: 820 }}>
        <h1>Standort-Test: Ergebnis</h1>
        <StandortReport groupId={groupId.current} />
        <div className="row section">
          <button className="btn primary" autoFocus onClick={() => navigate('heute')}>
            Zu Heute
          </button>
        </div>
      </div>
    );

  return (
    <div className="page" style={{ maxWidth: 820 }}>
      <button className="linklike" onClick={() => navigate('simulation')}>
        ← zurück
      </button>
      <h1 style={{ marginTop: 12 }}>Standort-Test</h1>
      <p className="muted">
        Sechs Module, ein Durchlauf, etwa 25 Minuten. Die Einstellungen sind fest, damit spätere
        Durchläufe vergleichbar sind. Ergebnis: Ampel je Modul nach eigenen Richtwerten und die
        Entwicklung gegenüber deinem Erstversuch. Du kannst den Test beliebig oft wiederholen; alle
        drei bis vier Wochen reicht.
      </p>
      <div className="card" style={{ padding: 0 }}>
        <ul className="list" style={{ padding: '4px 16px' }}>
          {STANDORT.map((p, i) => (
            <li key={p.moduleId}>
              <span className="tnum muted" style={{ width: 22 }}>
                {i + 1}.
              </span>
              <div style={{ flex: 1 }}>
                <div>{p.name}</div>
                <div className="muted small">{p.text}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="row section">
        {open ? (
          <>
            <button className="btn primary" autoFocus onClick={() => begin(open)}>
              Fortsetzen ab Modul {nextOpenPart(open) + 1} ({STANDORT[nextOpenPart(open)].name})
            </button>
            <button className="btn" onClick={() => begin()}>
              Neu beginnen
            </button>
          </>
        ) : (
          <button className="btn primary" autoFocus onClick={() => begin()}>
            Standort-Test starten
          </button>
        )}
      </div>
      {runs.length > 0 && (
        <section className="section">
          <h2>Bisherige Durchläufe</h2>
          <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
            <table>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.groupId}>
                    <td>
                      {new Date(r.startedAt).toLocaleString('de-DE', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td>
                      {r.complete
                        ? 'vollständig'
                        : `${r.doneModules.length} von ${STANDORT.length} Modulen`}
                    </td>
                    <td>
                      <button
                        className="linklike"
                        onClick={() => navigate(`standort/bericht/${r.groupId}`)}
                      >
                        Ergebnis
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
