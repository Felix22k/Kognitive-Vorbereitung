import { useEffect, useRef, useState } from 'react';
import { playTone } from '../../core/audio';
import {
  daScore,
  type DaItem,
  type DaMainResult,
  type DaSideResult,
} from '../../generators/doppelaufgabe';
import { TimeBar, fmtSec, useCountdown, useKeys, type BlockProps } from './common';

type Phase = 'intro1' | 'single' | 'intro2' | 'dual';

/**
 * Doppelaufgabe: Zeichenpaare vergleichen (F ungleich, J gleich) und in der
 * zweiten Phase zusätzlich eingeblendete Rechenaufgaben lösen (1 bis 4).
 */
export function DoppelBlock({ item, mode, settings, onDone }: BlockProps<DaItem>) {
  const p = item.prompt;
  const [phase, setPhase] = useState<Phase>('intro1');
  const [pi, setPi] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const [qIdx, setQIdx] = useState<number | null>(null);
  const [qLeft, setQLeft] = useState(0);
  const main = useRef<DaMainResult[]>([]);
  const side = useRef<DaSideResult[]>([]);
  const shown = useRef(performance.now());
  const phaseStart = useRef(0);
  const qShown = useRef(0);
  const answeredQ = useRef(new Set<number>());
  const sound = settings?.sound !== false;
  const feedback = mode === 'lernen';

  const finish = () => {
    // nicht beantwortete Rechenaufgaben als ausgelassen werten
    p.questions.forEach((_, q) => {
      if (!answeredQ.current.has(q)) side.current.push({ q, correct: false, rtMs: null });
    });
    onDone({ main: main.current, side: side.current });
  };

  useCountdown(3000, () => setPhase('single'), phase === 'intro1');
  const leftSingle = useCountdown(p.singleMs, () => setPhase('intro2'), phase === 'single');
  useCountdown(4000, () => setPhase('dual'), phase === 'intro2');
  const leftDual = useCountdown(p.dualMs, finish, phase === 'dual');

  useEffect(() => {
    if (phase === 'single' || phase === 'dual') {
      phaseStart.current = performance.now();
      shown.current = performance.now();
    }
  }, [phase]);

  // Rechenaufgaben einblenden und nach Ablauf des Fensters als ausgelassen werten
  useEffect(() => {
    if (phase !== 'dual') return;
    const tick = window.setInterval(() => {
      const el = performance.now() - phaseStart.current;
      const active = p.questions.findIndex(
        (q, k) => !answeredQ.current.has(k) && el >= q.at && el < q.at + p.windowMs,
      );
      // abgelaufene Fragen schließen
      p.questions.forEach((q, k) => {
        if (!answeredQ.current.has(k) && el >= q.at + p.windowMs) {
          answeredQ.current.add(k);
          side.current.push({ q: k, correct: false, rtMs: null });
          if (feedback) setFlash('bad');
        }
      });
      setQIdx((cur) => {
        if (active >= 0 && cur !== active) {
          qShown.current = performance.now();
          if (sound) playTone(660, 150);
        }
        return active >= 0 ? active : null;
      });
      if (active >= 0) setQLeft(p.questions[active].at + p.windowMs - el);
    }, 100);
    return () => window.clearInterval(tick);
  }, [phase, p, sound, feedback]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 250);
    return () => clearTimeout(t);
  }, [flash]);

  const compare = (saysSame: boolean) => {
    if (phase !== 'single' && phase !== 'dual') return;
    const pair = p.pairs[pi % p.pairs.length];
    const correct = pair.same === saysSame;
    const now = performance.now();
    main.current.push({
      phase,
      t: Math.round(now - phaseStart.current),
      correct,
      rtMs: Math.round(now - shown.current),
    });
    if (feedback) setFlash(correct ? 'ok' : 'bad');
    shown.current = now;
    setPi((x) => x + 1);
  };

  const answerQ = (opt: number) => {
    if (phase !== 'dual' || qIdx === null || answeredQ.current.has(qIdx)) return;
    const q = p.questions[qIdx];
    answeredQ.current.add(qIdx);
    side.current.push({
      q: qIdx,
      correct: opt === q.correctIndex,
      rtMs: Math.round(performance.now() - qShown.current),
    });
    if (feedback) setFlash(opt === q.correctIndex ? 'ok' : 'bad');
    setQIdx(null);
  };

  useKeys((e) => {
    const k = e.key.toLowerCase();
    if (k === 'f') compare(false);
    else if (k === 'j') compare(true);
    else if (/^[1-4]$/.test(k)) answerQ(Number(k) - 1);
  });

  if (phase === 'intro1' || phase === 'intro2')
    return (
      <div className="block-center">
        <div className="block-hint" style={{ fontSize: '1.1rem' }}>
          {phase === 'intro1'
            ? 'Phase 1: nur vergleichen. Sind beide Zeichenfolgen gleich (J) oder nicht (F)?'
            : 'Phase 2: Weiter vergleichen. Zusätzlich erscheinen Rechenaufgaben, Antwort mit 1 bis 4. Keine der beiden Aufgaben liegen lassen.'}
        </div>
        <div className="span-digit">…</div>
      </div>
    );

  const pair = p.pairs[pi % p.pairs.length];
  const q = qIdx !== null ? p.questions[qIdx] : null;
  return (
    <div className="block-center">
      <TimeBar
        left={phase === 'single' ? leftSingle : leftDual}
        total={phase === 'single' ? p.singleMs : p.dualMs}
      />
      <div className="muted-ink small">
        {phase === 'single' ? 'Phase 1: nur vergleichen' : 'Phase 2: vergleichen und rechnen'} ·
        noch {fmtSec(phase === 'single' ? leftSingle : leftDual)}
      </div>
      <div className={'da-grid' + (flash ? ' flash-' + flash : '')}>
        <div className="da-main">
          <div className="da-pair" aria-label="Zeichenpaar">
            <span>{pair.left}</span>
            <span className="da-sep">|</span>
            <span>{pair.right}</span>
          </div>
          <div className="da-buttons">
            <button
              className="touch-key da-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                compare(false);
              }}
            >
              ungleich <kbd>F</kbd>
            </button>
            <button
              className="touch-key da-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                compare(true);
              }}
            >
              gleich <kbd>J</kbd>
            </button>
          </div>
        </div>
        {phase === 'dual' && (
          <div className={'da-side' + (q ? ' on' : '')} aria-live="polite">
            {q ? (
              <>
                <div className="da-q">{q.text} = ?</div>
                <div className="da-opts">
                  {q.options.map((o, k) => (
                    <button
                      key={k}
                      className="touch-key da-opt"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        answerQ(k);
                      }}
                    >
                      <kbd>{k + 1}</kbd> {o}
                    </button>
                  ))}
                </div>
                <div className="block-timebar small" aria-hidden>
                  <div style={{ width: `${(qLeft / p.windowMs) * 100}%` }} />
                </div>
              </>
            ) : (
              <div className="muted-ink small">Rechenaufgabe folgt …</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function DoppelResult({ item, data }: { item: DaItem; data: Record<string, unknown> }) {
  const main = (data.main as DaMainResult[]) ?? [];
  const side = (data.side as DaSideResult[]) ?? [];
  const sc = daScore(main, side, item.prompt);
  const pct = (x: number) => `${Math.round(x * 100)} %`;
  return (
    <div>
      <table>
        <thead>
          <tr>
            <th></th>
            <th className="num">nur Vergleichen</th>
            <th className="num">mit Rechnen</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>richtige Vergleiche pro Minute</td>
            <td className="num tnum">{sc.singleRate}</td>
            <td className="num tnum">{sc.dualRate}</td>
          </tr>
          <tr>
            <td>Genauigkeit Vergleich</td>
            <td className="num tnum">{pct(sc.singleAcc)}</td>
            <td className="num tnum">{pct(sc.dualAcc)}</td>
          </tr>
          <tr>
            <td>Rechenaufgaben richtig</td>
            <td className="num">–</td>
            <td className="num tnum">
              {pct(sc.sideAcc)} ({sc.sideAnswered} von {item.prompt.questions.length} beantwortet)
            </td>
          </tr>
        </tbody>
      </table>
      <p className="small muted" style={{ marginTop: 8 }}>
        Leistungsabfall beim Vergleichen unter Doppelbelastung: <strong>{sc.dualCost} %</strong>.
        {sc.dualCost > 40
          ? ' Das Vergleichen bricht stark ein: Bleib im Takt und schau nur kurz zur Rechenaufgabe.'
          : sc.sideAcc < 0.7
            ? ' Die Rechenaufgaben bleiben liegen: Jede neue Aufgabe sofort annehmen, dann zurück zum Vergleich.'
            : ' Beide Aufgaben gehalten.'}
      </p>
    </div>
  );
}
