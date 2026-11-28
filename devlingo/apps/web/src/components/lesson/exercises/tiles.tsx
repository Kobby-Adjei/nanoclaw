import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { haptic } from '../../../lib/haptics';
import { sfx } from '../../../lib/sound';
import { highlightPython } from '../../../lib/highlight';
import { CodeView } from '../../ui/primitives';
import { useShuffled, type ExerciseProps } from './shared';

const TILE_SPRING = { type: 'spring', stiffness: 520, damping: 34, mass: 0.7 } as const;

// ---------------------------------------------------------------------------
// Assemble: tap tiles to build the answer. Tiles fly between bank and line.
// ---------------------------------------------------------------------------

export function AssembleEx({ exercise: e, onAnswer, checked, seed }: ExerciseProps<'assemble'>) {
  // Tiles are tracked by index into the shuffled bank, so duplicate words stay distinct.
  const bank = useShuffled(e.tokens, seed, e.id);
  const [placed, setPlaced] = useState<number[]>([]);
  const group = `${e.id}-${seed}`;

  const commit = (next: number[]) => {
    setPlaced(next);
    onAnswer(next.length ? { kind: 'assemble', tokens: next.map((i) => bank[i]!) } : null);
  };

  // Backspace removes the last tile, which makes this fast on a keyboard.
  const placedRef = useRef(placed);
  placedRef.current = placed;
  useEffect(() => {
    if (checked) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Backspace' && placedRef.current.length) {
        ev.preventDefault();
        commit(placedRef.current.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked]);

  const cls = `chip${e.mono ? ' mono' : ''}`;
  return (
    <div className="stack" style={{ gap: 12 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      {e.code && <CodeView block={e.code} />}
      <LayoutGroup id={group}>
        <div className="answer-line" aria-label="Your answer">
          {placed.map((i) => (
            <motion.button
              key={i}
              layoutId={`${group}-${i}`}
              transition={TILE_SPRING}
              type="button"
              className={cls}
              disabled={checked}
              onClick={() => { sfx.remove(); haptic.tap(); commit(placed.filter((p) => p !== i)); }}
            >
              {bank[i]}
            </motion.button>
          ))}
        </div>
        <div className="bank" aria-label="Word bank">
          {bank.map((tok, i) => {
            const used = placed.includes(i);
            // A ghost of the same text holds the tile's space while it is placed.
            return (
              <span key={i} style={{ position: 'relative', display: 'inline-flex' }}>
                <span className={`${cls} ghost`} aria-hidden>{tok}</span>
                {!used && (
                  <motion.button
                    layoutId={`${group}-${i}`}
                    transition={TILE_SPRING}
                    type="button"
                    className={cls}
                    style={{ position: 'absolute', inset: 0 }}
                    disabled={checked}
                    onClick={() => { sfx.place(); haptic.tap(); commit([...placed, i]); }}
                  >
                    {tok}
                  </motion.button>
                )}
              </span>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Fill in the blanks inside code.
// ---------------------------------------------------------------------------

export function FillBlankEx({ exercise: e, onAnswer, checked, seed }: ExerciseProps<'fill_blank'>) {
  const bank = useShuffled(e.bank, seed, e.id);
  const blanks = e.solution.length;
  /** fills[b] = index into bank, or null. */
  const [fills, setFills] = useState<Array<number | null>>(() => Array(blanks).fill(null));
  const group = `${e.id}-${seed}`;

  const commit = (next: Array<number | null>) => {
    setFills(next);
    const complete = next.every((v) => v !== null);
    onAnswer(complete ? { kind: 'fill_blank', fills: next.map((i) => bank[i!]!) } : null);
  };

  const firstEmpty = fills.indexOf(null);
  const lines = e.template.source.split('\n');
  let blankCounter = 0;

  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      <LayoutGroup id={group}>
        <pre className="code" style={{ lineHeight: 2.3 }}>
          {lines.map((line, li) => {
            const parts = line.split('___');
            return (
              <div key={li} className="ln">
                <span className="n">{li + 1}</span>
                <span className="src" style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'nowrap' }}>
                  {parts.map((part, pi) => {
                    const b = pi < parts.length - 1 ? blankCounter++ : -1;
                    const fill = b >= 0 ? fills[b] : null;
                    const status = checked && b >= 0 ? (bank[fill!] === e.solution[b] ? 'correct' : 'wrong') : '';
                    return (
                      <Fragment key={pi}>
                        <span>{highlightPython(part).map((t, k) => <span key={k} className={t.cls}>{t.text}</span>)}</span>
                        {b >= 0 && (
                          fill !== null && fill !== undefined ? (
                            <motion.button
                              layoutId={`${group}-${fill}`}
                              transition={TILE_SPRING}
                              type="button"
                              className={`chip mono ${status}`}
                              style={{ minHeight: 34, padding: '3px 10px', margin: '0 2px', fontSize: 14 }}
                              disabled={checked}
                              onClick={() => { sfx.remove(); haptic.tap(); const n = [...fills]; n[b] = null; commit(n); }}
                            >
                              {bank[fill]}
                            </motion.button>
                          ) : (
                            <span
                              aria-label={`Blank ${b + 1}`}
                              style={{
                                display: 'inline-block', minWidth: 54, height: 30, margin: '0 3px', verticalAlign: 'middle',
                                borderRadius: 8,
                                border: `2px dashed ${b === firstEmpty && !checked ? 'var(--brand)' : 'var(--border-strong)'}`,
                                background: b === firstEmpty && !checked ? 'var(--brand-light)' : 'transparent',
                              }}
                            />
                          )
                        )}
                      </Fragment>
                    );
                  })}
                </span>
              </div>
            );
          })}
        </pre>
        <div className="bank">
          {bank.map((tok, i) => {
            const used = fills.includes(i);
            return (
              <span key={i} style={{ position: 'relative', display: 'inline-flex' }}>
                <span className="chip mono ghost" aria-hidden>{tok}</span>
                {!used && (
                  <motion.button
                    layoutId={`${group}-${i}`}
                    transition={TILE_SPRING}
                    type="button"
                    className="chip mono"
                    style={{ position: 'absolute', inset: 0 }}
                    disabled={checked || firstEmpty === -1}
                    onClick={() => { sfx.place(); haptic.tap(); const n = [...fills]; n[firstEmpty] = i; commit(n); }}
                  >
                    {tok}
                  </motion.button>
                )}
              </span>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Match pairs: tap one from each column. Finishes itself when the board clears.
// ---------------------------------------------------------------------------

type Side = 'left' | 'right';

export function MatchPairsEx({ exercise: e, onSubmit, checked, seed }: ExerciseProps<'match_pairs'>) {
  const lefts = useShuffled(e.pairs, seed, `${e.id}:L`);
  const rights = useShuffled(e.pairs, seed, `${e.id}:R`);
  const [sel, setSel] = useState<{ left: string | null; right: string | null }>({ left: null, right: null });
  const [matched, setMatched] = useState<{ left: Set<string>; right: Set<string> }>({ left: new Set(), right: new Set() });
  const [flash, setFlash] = useState<{ ids: [string, string]; ok: boolean } | null>(null);
  const wrongTaps = useRef(0);
  // Each match in a board climbs the chime, like answers in a run.
  const matchesMade = useRef(0);
  const done = matched.left.size === e.pairs.length;

  useEffect(() => {
    if (done && !checked) {
      const t = window.setTimeout(() => onSubmit({ kind: 'match_pairs', wrongTaps: wrongTaps.current }), 450);
      return () => window.clearTimeout(t);
    }
  }, [done, checked, onSubmit]);

  const tap = (side: Side, id: string) => {
    if (checked || flash) return;
    if (matched[side].has(id)) return;
    sfx.tap();
    const next = { ...sel, [side]: sel[side] === id ? null : id };
    if (next.left && next.right) {
      const leftPair = e.pairs.find((p) => p.id === next.left)!;
      const rightPair = e.pairs.find((p) => p.id === next.right)!;
      // Match on the label, not the pair id: two pairs may share a right-hand
      // answer ("Consistency" twice), and either tile is then a valid match.
      const ok = leftPair.right === rightPair.right;
      setFlash({ ids: [next.left, next.right], ok });
      if (ok) { matchesMade.current += 1; sfx.correct(matchesMade.current); haptic.correct(); } else { sfx.wrong(); haptic.wrong(); wrongTaps.current += 1; }
      window.setTimeout(() => {
        if (ok) {
          setMatched((m) => ({ left: new Set(m.left).add(next.left!), right: new Set(m.right).add(next.right!) }));
        }
        setFlash(null);
        setSel({ left: null, right: null });
      }, ok ? 380 : 520);
      setSel(next);
      return;
    }
    setSel(next);
  };

  const tileFor = (side: Side, id: string, label: string) => {
    const isMatched = matched[side].has(id);
    const isSel = sel[side] === id;
    const inFlash = flash && (side === 'left' ? flash.ids[0] : flash.ids[1]) === id;
    const state = inFlash ? (flash!.ok ? 'correct' : 'wrong') : isSel ? 'selected' : '';
    return (
      <motion.button
        key={`${side}-${id}`}
        type="button"
        className={`tile ${state}`}
        disabled={isMatched || checked}
        onClick={() => tap(side, id)}
        animate={
          inFlash && !flash!.ok
            ? { x: [0, -8, 8, -6, 6, 0], transition: { duration: 0.4 } }
            : inFlash && flash!.ok
              ? { scale: [1, 1.06, 1], transition: { duration: 0.3 } }
              : { opacity: isMatched ? 0.35 : 1, scale: 1 }
        }
        style={{
          justifyContent: 'center', textAlign: 'center', minHeight: 64, fontSize: 15,
          fontFamily: e.mono && side === 'left' ? 'var(--mono)' : undefined,
          ...(isMatched ? { borderColor: 'var(--border)', color: 'var(--text-faint)', background: 'var(--surface-2)' } : {}),
        }}
      >
        {label}
      </motion.button>
    );
  };

  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="stack" style={{ gap: 10 }}>{lefts.map((p) => tileFor('left', p.id, p.left))}</div>
        <div className="stack" style={{ gap: 10 }}>{rights.map((p) => tileFor('right', p.id, p.right))}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// System design: pick components, in request order, and watch the diagram build.
// ---------------------------------------------------------------------------

export function DesignBuildEx({ exercise: e, onAnswer, checked, seed }: ExerciseProps<'design_build'>) {
  const palette = useShuffled(e.palette, seed, e.id);
  const [order, setOrder] = useState<string[]>([]);
  const group = `${e.id}-${seed}`;
  const byId = useMemo(() => new Map(e.palette.map((p) => [p.id, p])), [e.palette]);

  const commit = (next: string[]) => {
    setOrder(next);
    onAnswer(next.length ? { kind: 'design_build', selectedIds: next, order: next } : null);
  };

  const stateOf = (id: string): string => {
    if (!checked) return '';
    if (e.trapIds?.includes(id)) return 'wrong';
    if (e.requiredIds.includes(id)) return 'correct';
    return 'wrong';
  };

  return (
    <div className="stack" style={{ gap: 14 }}>
      <h2 className="lesson-prompt" style={{ fontSize: 19 }}>{e.prompt}</h2>
      <LayoutGroup id={group}>
        {/* The canvas: chosen components stacked as a flow with arrows between. */}
        <div
          className="card"
          aria-label="Your architecture"
          style={{
            minHeight: 120, background: 'var(--surface-2)', borderStyle: 'dashed',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, padding: 14,
          }}
        >
          {order.length === 0 && (
            <p className="faint center" style={{ margin: 'auto', fontSize: 15 }}>Tap components below to add them</p>
          )}
          <AnimatePresence initial={false}>
            {order.map((id, i) => {
              const c = byId.get(id)!;
              return (
                <motion.div key={id} layout className="stack" style={{ alignItems: 'center' }} exit={{ opacity: 0, scale: 0.8 }}>
                  {i > 0 && (
                    <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} style={{ originY: 0, width: 3, height: 18, background: 'var(--border-strong)', borderRadius: 2 }} />
                  )}
                  <motion.button
                    layoutId={`${group}-${id}`}
                    transition={TILE_SPRING}
                    type="button"
                    className={`chip ${stateOf(id)}`}
                    disabled={checked}
                    onClick={() => { sfx.remove(); haptic.tap(); commit(order.filter((x) => x !== id)); }}
                  >
                    <span aria-hidden>{c.icon}</span> {c.label}
                  </motion.button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        <div className="bank" style={{ justifyContent: 'center' }}>
          {palette.map((c) => {
            const used = order.includes(c.id);
            const missed = checked && !used && e.requiredIds.includes(c.id);
            return (
              <span key={c.id} style={{ position: 'relative', display: 'inline-flex' }}>
                <span className="chip ghost" aria-hidden><span>{c.icon}</span> {c.label}</span>
                {!used && (
                  <motion.button
                    layoutId={`${group}-${c.id}`}
                    transition={TILE_SPRING}
                    type="button"
                    className="chip"
                    style={{
                      position: 'absolute', inset: 0,
                      ...(missed ? { borderColor: 'var(--ok)', borderStyle: 'dashed', color: 'var(--ok-text)' } : {}),
                    }}
                    disabled={checked}
                    onClick={() => { sfx.place(); haptic.tap(); commit([...order, c.id]); }}
                  >
                    <span aria-hidden>{c.icon}</span> {c.label}
                  </motion.button>
                )}
              </span>
            );
          })}
        </div>
      </LayoutGroup>
      {e.orderedSolution && !checked && <p className="faint center" style={{ fontSize: 13 }}>Order matters: start from the user</p>}
    </div>
  );
}
