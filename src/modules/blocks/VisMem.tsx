import { useRef, useState } from 'react';
import {
  VG_NAMES,
  VG_SYMBOLS,
  vmScore,
  type VmAnswer,
  type VmItem,
} from '../../generators/visgedaechtnis';
import { TimeBar, fmtSec, useCountdown, useKeys, type BlockProps } from './common';

const INK = '#111';

/** Ein Symbol als SVG (Kantenlänge 100). */
export function VgSymbol({ sym, size = 40 }: { sym: number; size?: number }) {
  const name = VG_SYMBOLS[sym];
  const star = (r1: number, r2: number, n: number) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const r = i % 2 ? r2 : r1;
      const a = (i * Math.PI) / n - Math.PI / 2;
      return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
    }).join(' ');
  const shape = (() => {
    switch (name) {
      case 'kreis':
        return <circle cx={50} cy={50} r={36} fill={INK} />;
      case 'quadrat':
        return <rect x={16} y={16} width={68} height={68} fill={INK} />;
      case 'dreieck':
        return <polygon points="50,12 88,84 12,84" fill={INK} />;
      case 'stern':
        return <polygon points={star(40, 17, 5)} fill={INK} />;
      case 'kreuz':
        return <path d="M38 12h24v26h26v24H62v26H38V62H12V38h26z" fill={INK} />;
      case 'raute':
        return <polygon points="50,8 86,50 50,92 14,50" fill={INK} />;
      case 'mond':
        return <path d="M62 10a40 40 0 1 0 0 80a32 32 0 1 1 0-80z" fill={INK} />;
      case 'pfeil':
        return <polygon points="50,10 86,48 64,48 64,90 36,90 36,48 14,48" fill={INK} />;
      case 'sechseck':
        return <polygon points={star(40, 40, 3)} fill={INK} />;
      case 'ring':
        return <circle cx={50} cy={50} r={30} fill="none" stroke={INK} strokeWidth={14} />;
      case 'blitz':
        return <polygon points="58,6 18,56 46,56 38,94 82,40 54,40" fill={INK} />;
      case 'herz':
        return (
          <path
            d="M50 88C20 66 10 50 10 34a20 20 0 0 1 40-6a20 20 0 0 1 40 6c0 16-10 32-40 54z"
            fill={INK}
          />
        );
    }
  })();
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-label={VG_NAMES[name]}>
      {shape}
    </svg>
  );
}

function Grid({
  size,
  content,
  onCell,
  highlight,
}: {
  size: number;
  content: Record<number, number>;
  onCell?: (c: number) => void;
  highlight?: Record<number, 'ok' | 'bad' | 'sel'>;
}) {
  const cellPx = size <= 4 ? 70 : size === 5 ? 60 : 52;
  return (
    <div
      className="vm-grid"
      style={{ gridTemplateColumns: `repeat(${size}, ${cellPx}px)` }}
      role="grid"
      aria-label="Raster"
    >
      {Array.from({ length: size * size }, (_, c) => (
        <button
          key={c}
          className={'vm-cell' + (highlight?.[c] ? ' ' + highlight[c] : '')}
          style={{ width: cellPx, height: cellPx }}
          onPointerDown={(e) => {
            if (!onCell) return;
            e.preventDefault();
            onCell(c);
          }}
          disabled={!onCell}
          aria-label={`Feld ${Math.floor(c / size) + 1}/${(c % size) + 1}`}
        >
          {content[c] !== undefined && <VgSymbol sym={content[c]} size={cellPx * 0.62} />}
        </button>
      ))}
    </div>
  );
}

export function VisMemBlock({ item, mode, onDone }: BlockProps<VmItem>) {
  const p = item.prompt;
  const [phase, setPhase] = useState<'show' | 'ask'>('show');
  const [q, setQ] = useState(0);
  const [flash, setFlash] = useState<Record<number, 'ok' | 'bad'>>({});
  const answers = useRef<VmAnswer[]>([]);
  const start = useRef(performance.now());
  const left = useCountdown(p.showMs, () => setPhase('ask'), phase === 'show');
  const pos = Object.fromEntries(p.placed.map((x) => [x.sym, x.cell])) as Record<number, number>;

  const answer = (cell: number) => {
    if (phase !== 'ask' || q >= p.queries.length) return;
    const sym = p.queries[q];
    answers.current.push({ sym, cell });
    if (mode === 'lernen') {
      const expect = pos[sym] ?? -1;
      const f: Record<number, 'ok' | 'bad'> = {};
      if (cell >= 0) f[cell] = cell === expect ? 'ok' : 'bad';
      if (expect >= 0 && cell !== expect) f[expect] = 'ok';
      setFlash(f);
      setTimeout(() => setFlash({}), 600);
    }
    if (q + 1 >= p.queries.length)
      onDone({ answers: answers.current }, Math.round(performance.now() - start.current));
    else setQ(q + 1);
  };

  useKeys((e) => {
    if (phase === 'show' && e.key === 'Enter') setPhase('ask');
  });

  if (phase === 'show') {
    const content = Object.fromEntries(p.placed.map((x) => [x.cell, x.sym]));
    return (
      <div className="block-center">
        <TimeBar left={left} total={p.showMs} />
        <div className="block-hint">
          Präg dir ein, welches Symbol wo liegt. Noch {fmtSec(left)}. Fertig? Enter oder Knopf.
        </div>
        <Grid size={p.size} content={content} />
        <button className="btn small" onClick={() => setPhase('ask')}>
          Fertig eingeprägt
        </button>
      </div>
    );
  }
  const sym = p.queries[Math.min(q, p.queries.length - 1)];
  return (
    <div className="block-center">
      <div className="vm-ask">
        <span>Wo war</span>
        <VgSymbol sym={sym} size={44} />
        <span>?</span>
      </div>
      <Grid size={p.size} content={{}} onCell={answer} highlight={flash} />
      {item.level >= 5 && (
        <button
          className="btn small"
          onPointerDown={(e) => {
            e.preventDefault();
            answer(-1);
          }}
        >
          war nicht dabei
        </button>
      )}
      <div className="muted-ink small">
        Symbol {q + 1} von {p.queries.length}
      </div>
    </div>
  );
}

export function VisMemResult({ item, data }: { item: VmItem; data: Record<string, unknown> }) {
  const p = item.prompt;
  const answers = (data.answers as VmAnswer[]) ?? [];
  const sc = vmScore(p, answers);
  const content = Object.fromEntries(p.placed.map((x) => [x.cell, x.sym]));
  const hl: Record<number, 'ok' | 'bad'> = {};
  for (const a of answers) {
    const expect = p.placed.find((x) => x.sym === a.sym)?.cell ?? -1;
    if (a.cell >= 0 && a.cell !== expect) hl[a.cell] = 'bad';
  }
  for (const x of p.placed) {
    const a = answers.find((y) => y.sym === x.sym);
    if (a?.cell === x.cell) hl[x.cell] = 'ok';
  }
  return (
    <div className="stack">
      <div>
        <strong>
          {sc.correct} von {sc.total}
        </strong>{' '}
        richtig. Grün: richtig getippt. Rot: dort hast du falsch getippt.
      </div>
      <Grid size={p.size} content={content} highlight={hl} />
    </div>
  );
}
