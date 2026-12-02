import { useEffect, useRef, useState } from 'react';
import { db } from '../../db/db';
import { navigate, useLive, useWakeLock } from '../hooks';
import { MODULE_BY_ID } from '../../modules/catalog';
import { batterie, batterieRuns, restBaseline, type BatterieRun } from '../../core/batterie';
import { deltaUnit, fmtUnit, partResult, type PartResult } from '../../core/standort';
import { uid } from '../../core/ids';
import { unlockAudio } from '../../core/audio';
import type { Attempt, Session } from '../../core/types';
import { SessionRunner } from '../../session/SessionRunner';
import { markGroupDone } from '../../session/persist';
import { AmpelDot } from './Standort';
import { EXERCISES, IntervalTimer, type Interval } from './Belastung';

type Protokoll = 'tabata' | 'hiit' | 'lang' | 'extern' | 'wechsel';

const PROTOKOLLE: Record<Protokoll, { name: string; text: string }> = {
  tabata: { name: 'Tabata', text: '8 × 20 s Übung, 10 s Pause (4 min), danach die Batterie' },
  hiit: { name: 'HIIT', text: '6 × 40 s Übung, 20 s Pause (6 min), danach die Batterie' },
  lang: {
    name: 'Lange Intervalle',
    text: '4 × 90 s Übung, 30 s Pause (8 min), danach die Batterie',
  },
  extern: {
    name: 'Eigenes Training',
    text: 'Du kommst direkt aus deinem Intervalltraining, Lauf oder Kraftzirkel',
  },
  wechsel: {
    name: 'Im Wechsel',
    text: 'Vor jedem der 6 Teile 45 s Übung: Der Puls bleibt die ganze Batterie über oben',
  },
};

function intervalPlan(p: Protokoll, round = 0): Interval[] {
  const ex = (k: number) => EXERCISES[k % EXERCISES.length];
  const build = (n: number, work: number, rest: number) =>
    Array.from({ length: n }, (_, k) => [
      { label: ex(k), sec: work, work: true },
      ...(k < n - 1 ? [{ label: 'Pause', sec: rest, work: false }] : []),
    ]).flat();
  if (p === 'tabata') return build(8, 20, 10);
  if (p === 'hiit') return build(6, 40, 20);
  if (p === 'lang') return build(4, 90, 30);
  return [{ label: ex(round), sec: 45, work: true }];
}

/** Kennwerte eines Durchlaufs aus Sitzungen und Antworten. */
async function runResults(run: BatterieRun): Promise<PartResult[]> {
  const ids = run.sessions.filter((s) => s.endedAt && !s.aborted).map((s) => s.id);
  const attempts: Attempt[] = ids.length
    ? await db.attempts.where('sessionId').anyOf(ids).toArray()
    : [];
  return batterie(new Date(run.startedAt)).map((part) =>
    partResult(
      part,
      attempts.filter((a) => a.moduleId === part.moduleId),
      MODULE_BY_ID[part.moduleId]?.generator,
    ),
  );
}

function useBatterieResults(limit = 30) {
  const sessions = useLive(
    () => db.sessions.where('type').equals('batterie').toArray(),
    [],
    [] as Session[],
  );
  const [res, setRes] = useState<{ run: BatterieRun; parts: PartResult[] }[] | null>(null);
  const key = sessions.map((s) => s.id + (s.endedAt ?? '')).join();
  useEffect(() => {
    const runs = batterieRuns(sessions).slice(0, limit);
    void Promise.all(runs.map(async (run) => ({ run, parts: await runResults(run) }))).then(setRes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return res;
}

export function BatterieReport({ groupId }: { groupId: string }) {
  const all = useBatterieResults();
  if (!all) return <p className="muted">Lädt …</p>;
  const cur = all.find((r) => r.run.groupId === groupId);
  if (!cur) return <p className="muted">Lädt …</p>;
  const parts = batterie(new Date(cur.run.startedAt));
  const lastRest = all.find(
    (r) => r.run.complete && !r.run.belastet && r.run.startedAt < cur.run.startedAt,
  );
  let worse = 0;
  let compared = 0;
  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>
        {new Date(cur.run.startedAt).toLocaleString('de-DE', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })}
        {cur.run.belastet ? ' · unter Belastung' : ' · ausgeruht'}
        {cur.run.complete ? '' : ' · nicht vollständig'}
      </p>
      <div className="standort-list">
        {parts.map((part, i) => {
          const r = cur.parts[i];
          let cmp: { d: number; better: boolean; label: string } | null = null;
          if (cur.run.belastet) {
            const base = restBaseline(all, part.moduleId, cur.run.startedAt);
            if (base !== null && r.value !== null) {
              const d = r.value - base;
              cmp = {
                d,
                better: part.lowerBetter ? d <= 0 : d >= 0,
                label: `gegenüber ausgeruht (${fmtUnit(base, part.unit)})`,
              };
            }
          } else if (lastRest) {
            const prev = lastRest.parts.find((p) => p.moduleId === part.moduleId)?.value;
            if (prev !== undefined && prev !== null && r.value !== null) {
              const d = r.value - prev;
              cmp = { d, better: part.lowerBetter ? d <= 0 : d >= 0, label: 'seit letztem Mal' };
            }
          }
          if (cmp && cur.run.belastet) {
            compared++;
            if (!cmp.better) worse++;
          }
          return (
            <div key={part.moduleId} className="card standort-row">
              <div className="standort-head">
                <AmpelDot a={r.ampel} />
                <strong>{part.name}</strong>
                <span className="spacer" />
                <span className="standort-val tnum">{fmtUnit(r.value, part.unit)}</span>
              </div>
              <div className="standort-sub">
                <span className="muted small">{r.detail}</span>
              </div>
              {cmp && (
                <div className="small tnum standort-cmp">
                  <span className={cmp.d === 0 ? 'muted' : cmp.better ? 'up' : 'down'}>
                    {cmp.d > 0 ? '+' : ''}
                    {cmp.d} {deltaUnit(part.unit)} {cmp.label}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {cur.run.belastet && (
        <p className="card small" style={{ margin: 0 }}>
          {compared === 0
            ? 'Noch keine ausgeruhte Batterie zum Vergleich. Mach die Batterie auch einmal ausgeruht, dann siehst du hier, wie viel Leistung du unter Belastung verlierst.'
            : `Unter Belastung schwächer in ${worse} von ${compared} Teilen. Vergleich mit dem Median deiner letzten ausgeruhten Batterien. Ziel des Trainings: Diese Lücke wird über die Wochen kleiner.`}
        </p>
      )}
    </div>
  );
}

function History() {
  const all = useBatterieResults(14);
  if (!all || !all.length) return null;
  return (
    <section className="section">
      <h2>Verlauf</h2>
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="batt-table">
          <thead>
            <tr>
              <th>Datum</th>
              <th className="num">Reaktion</th>
              <th className="num">Rechnen</th>
              <th className="num">Gedächtnis</th>
              <th className="num">Determ.</th>
              <th className="num">Logik</th>
              <th className="num">Doppel</th>
            </tr>
          </thead>
          <tbody>
            {all.map(({ run, parts }) => (
              <tr
                key={run.groupId}
                onClick={() => navigate(`batterie/bericht/${run.groupId}`)}
                style={{ cursor: 'pointer' }}
              >
                <td>
                  {new Date(run.startedAt).toLocaleDateString('de-DE', {
                    day: '2-digit',
                    month: '2-digit',
                  })}
                  {run.belastet && <span className="pill accent small"> belastet</span>}
                  {!run.complete && <span className="muted small"> (unvollst.)</span>}
                </td>
                {parts.map((p, i) => (
                  <td key={i} className="num tnum">
                    <span className="batt-cell">
                      <AmpelDot a={p.ampel} />
                      {p.value ?? '–'}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        Reaktion in ms (weniger ist besser), Rechnen und Logik als Niveau (Stufe × 10), sonst
        Prozent. Zeile antippen für Details.
      </p>
    </section>
  );
}

type Step =
  | { kind: 'start' }
  | { kind: 'load'; i: number }
  | { kind: 'puls' }
  | { kind: 'intro'; i: number }
  | { kind: 'run'; i: number }
  | { kind: 'report' };

export function Batterie({ belastet }: { belastet: boolean }) {
  const [parts] = useState(() => batterie(new Date()));
  const [step, setStep] = useState<Step>({ kind: 'start' });
  const [protokoll, setProtokoll] = useState<Protokoll>('hiit');
  const [muedigkeit, setMuedigkeit] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [schlaf, setSchlaf] = useState('7');
  const [puls, setPuls] = useState('');
  const [gesund, setGesund] = useState(false);
  const groupId = useRef(uid('g-'));
  useWakeLock(step.kind !== 'start' && step.kind !== 'report');

  const total = parts.length;
  const afterLoad = (i: number) => {
    if (i === 0 && protokoll !== 'wechsel') setStep({ kind: 'puls' });
    else setStep({ kind: 'intro', i });
  };

  if (step.kind === 'run') {
    const part = parts[step.i];
    return (
      <SessionRunner
        key={step.i}
        moduleId={part.moduleId}
        mode="test"
        belastet={belastet}
        onExit={() => navigate(belastet ? 'batterie/belastet' : 'batterie')}
        embed={{
          sessionType: 'batterie',
          count: part.count,
          timeBudgetMs: part.minutes ? part.minutes * 60000 : undefined,
          startLevel: part.startLevel > 0 ? part.startLevel : undefined,
          opts: part.opts,
          autoStart: true,
          groupId: groupId.current,
          label: `${belastet ? 'Belastet' : 'Batterie'} ${step.i + 1}/${total}`,
          sessionExtra: belastet
            ? {
                puls: puls ? Number(puls) : undefined,
                muedigkeit,
                schlafStunden: schlaf ? Number(schlaf.replace(',', '.')) : undefined,
                protokoll:
                  protokoll === 'wechsel' ? 'wechsel' : protokoll === 'extern' ? 'extern' : 'app',
              }
            : undefined,
          onDone: (s) => {
            const next = step.i + 1;
            if (next >= total) {
              void markGroupDone(s.id);
              setStep({ kind: 'report' });
            } else if (belastet && protokoll === 'wechsel') setStep({ kind: 'load', i: next });
            else setStep({ kind: 'intro', i: next });
          },
        }}
      />
    );
  }

  if (step.kind === 'load')
    return (
      <div className="page" style={{ maxWidth: 560, textAlign: 'center' }}>
        <h1>{step.i === 0 ? 'Belastung' : `Belastung vor Teil ${step.i + 1}`}</h1>
        {protokoll === 'extern' ? (
          <>
            <p>
              Du kommst direkt aus deinem Training? Dann sofort weiter, jede Minute Pause kostet
              Wirkung.
            </p>
            <button className="btn primary" autoFocus onClick={() => setStep({ kind: 'puls' })}>
              Weiter
            </button>
          </>
        ) : (
          <IntervalTimer
            key={step.i}
            plan={intervalPlan(protokoll, step.i)}
            onDone={() => afterLoad(step.i)}
          />
        )}
        <div className="section">
          <button className="linklike" onClick={() => navigate('batterie/belastet')}>
            Abbrechen
          </button>
        </div>
      </div>
    );

  if (step.kind === 'puls')
    return (
      <div className="page" style={{ maxWidth: 520 }}>
        <h1>Puls</h1>
        <p className="muted">Optional: von der Uhr ablesen oder 15 Sekunden zählen und mal 4.</p>
        <label className="field">
          <span>Puls (Schläge pro Minute)</span>
          <input
            type="number"
            inputMode="numeric"
            min={40}
            max={230}
            value={puls}
            onChange={(e) => setPuls(e.target.value)}
          />
        </label>
        <button className="btn primary" autoFocus onClick={() => setStep({ kind: 'intro', i: 0 })}>
          Batterie starten
        </button>
      </div>
    );

  if (step.kind === 'intro') {
    const part = parts[step.i];
    return (
      <div className="page" style={{ maxWidth: 620 }}>
        <div className="standort-progress" aria-label="Fortschritt">
          {parts.map((_, k) => (
            <span key={k} className={k < step.i ? 'done' : k === step.i ? 'cur' : ''} />
          ))}
        </div>
        <div className="eyebrow">
          Teil {step.i + 1} von {total}
          {belastet ? ' · unter Belastung' : ''}
        </div>
        <h1>{part.name}</h1>
        <p style={{ marginTop: 0 }}>{part.text}</p>
        <p className="muted">
          <strong>Typischer Fehler:</strong> {part.fehler}
        </p>
        <div className="row section">
          <button
            className="btn primary big-tap"
            autoFocus
            onClick={() => {
              unlockAudio();
              setStep({ kind: 'run', i: step.i });
            }}
          >
            Los <kbd className="on-accent">Enter</kbd>
          </button>
        </div>
      </div>
    );
  }

  if (step.kind === 'report')
    return (
      <div className="page" style={{ maxWidth: 760 }}>
        <h1>{belastet ? 'Belastete Batterie: Ergebnis' : 'Testbatterie: Ergebnis'}</h1>
        <BatterieReport groupId={groupId.current} />
        <div className="row section">
          <button className="btn primary" autoFocus onClick={() => navigate('heute')}>
            Zu Heute
          </button>
          <button className="btn" onClick={() => navigate('fortschritt')}>
            Fortschritt
          </button>
        </div>
      </div>
    );

  // Start
  const partList = (
    <div className="card" style={{ padding: 0 }}>
      <ul className="list" style={{ padding: '4px 16px' }}>
        {parts.map((p, i) => (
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
  );

  if (!belastet)
    return (
      <div className="page" style={{ maxWidth: 820 }}>
        <button className="linklike" onClick={() => navigate('heute')}>
          ← zurück
        </button>
        <h1 style={{ marginTop: 12 }}>Testbatterie</h1>
        <p className="muted">
          Etwa 12 Minuten im Testmodus, ohne Rückmeldung. Jeden Tag dieselben Teile, nur der
          Logik-Teil wechselt. So siehst du im Verlauf, ob du schneller und sicherer wirst. Dieselbe
          Batterie gibt es auch unter Belastung, der Vergleich zeigt, wie viel Leistung du unter
          Stress verlierst.
        </p>
        {partList}
        <div className="row section">
          <button
            className="btn primary"
            autoFocus
            onClick={() => {
              unlockAudio();
              setStep({ kind: 'intro', i: 0 });
            }}
          >
            Batterie starten
          </button>
          <button className="btn" onClick={() => navigate('batterie/belastet')}>
            Unter Belastung
          </button>
        </div>
        <History />
      </div>
    );

  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <button className="linklike" onClick={() => navigate('batterie')}>
        ← zurück
      </button>
      <h1 style={{ marginTop: 12 }}>Testbatterie unter Belastung</h1>
      <div className="notice" role="note">
        <p style={{ margin: 0 }}>
          <strong>Nur wenn du gesund bist.</strong> Bei Schwindel, Brustschmerz, Atemnot oder
          Unwohlsein sofort aufhören. Kein Ersatz für ärztlichen Rat.
        </p>
      </div>
      <p className="muted">
        Dieselbe Batterie wie ausgeruht, direkt nach Intervallen. Handy so hinlegen, dass du es
        sofort greifen kannst; der Bildschirm bleibt an, Ton an für die Intervallwechsel.
      </p>
      <div className="card stack section">
        <fieldset className="field">
          <span>Ablauf</span>
          {(Object.keys(PROTOKOLLE) as Protokoll[]).map((k) => (
            <label key={k} className="check">
              <input
                type="radio"
                name="protokoll"
                checked={protokoll === k}
                onChange={() => setProtokoll(k)}
              />
              <span>
                <strong>{PROTOKOLLE[k].name}:</strong> {PROTOKOLLE[k].text}
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className="field">
          <span>Müdigkeit vorher (1 = frisch, 5 = sehr müde)</span>
          <div className="row">
            {([1, 2, 3, 4, 5] as const).map((v) => (
              <label key={v} className="check">
                <input
                  type="radio"
                  name="muede"
                  checked={muedigkeit === v}
                  onChange={() => setMuedigkeit(v)}
                />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          <span>Schlaf letzte Nacht (Stunden)</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={14}
            step={0.5}
            value={schlaf}
            onChange={(e) => setSchlaf(e.target.value)}
          />
        </label>
        <label className="check">
          <input type="checkbox" checked={gesund} onChange={(e) => setGesund(e.target.checked)} />
          Ich bin gesund und belastbar.
        </label>
      </div>
      {partList}
      <div className="row section">
        <button
          className="btn primary"
          disabled={!gesund}
          onClick={() => {
            unlockAudio();
            setStep(protokoll === 'extern' ? { kind: 'puls' } : { kind: 'load', i: 0 });
          }}
        >
          {protokoll === 'extern' ? 'Batterie starten' : 'Intervalle starten'}
        </button>
        <a className="linklike" href="#/belastung">
          einzelnes Modul unter Belastung
        </a>
      </div>
      <History />
    </div>
  );
}
