import { Reorder, useDragControls } from 'framer-motion';
import { useEffect, useState } from 'react';
import { sfx } from '../../../lib/sound';
import { Icon } from '../../ui/Icon';
import { useShuffledDifferent, type ExerciseProps } from './shared';

/**
 * A reorderable list. Items drag only by their grip, so swiping the page still
 * scrolls on touch screens; the arrow buttons cover keyboards and anyone for
 * whom dragging is awkward.
 */
function OrderList({
  items, setItems, solution, checked, mono,
}: {
  items: string[];
  setItems(next: string[]): void;
  solution: string[];
  checked: boolean;
  mono?: boolean;
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    sfx.tap();
    const next = [...items];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x!);
    setItems(next);
  };
  return (
    <Reorder.Group axis="y" values={items} onReorder={setItems} className="stack" style={{ gap: 8, listStyle: 'none', padding: 0, margin: 0 }}>
      {items.map((item, i) => (
        <Row
          key={item}
          item={item}
          index={i}
          count={items.length}
          state={checked ? (solution[i] === item ? 'correct' : 'wrong') : ''}
          disabled={checked}
          mono={mono}
          onMove={move}
        />
      ))}
    </Reorder.Group>
  );
}

function Row({
  item, index, count, state, disabled, mono, onMove,
}: {
  item: string; index: number; count: number; state: string; disabled: boolean; mono?: boolean;
  onMove(from: number, to: number): void;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      className={`tile ${state}`}
      style={{ padding: '6px 6px 6px 4px', minHeight: 54, gap: 6, cursor: 'default' }}
      whileDrag={{ scale: 1.03, boxShadow: '0 10px 24px rgba(0,0,0,0.18)', zIndex: 5 }}
    >
      <button
        type="button"
        aria-label={`Drag ${item}`}
        disabled={disabled}
        onPointerDown={(e) => { if (!disabled) { e.preventDefault(); controls.start(e); } }}
        style={{ touchAction: 'none', padding: '10px 6px', color: 'var(--text-faint)', cursor: disabled ? 'default' : 'grab' }}
      >
        <svg width="14" height="20" viewBox="0 0 14 20" aria-hidden>
          {[3, 10, 17].map((y) => [3, 11].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="currentColor" />))}
        </svg>
      </button>
      <span className={mono ? 'mono' : undefined} style={{ flex: 1, whiteSpace: 'pre', overflowX: 'auto', fontSize: mono ? 14.5 : 16 }}>
        {item}
      </span>
      {!disabled && (
        <span className="stack" style={{ gap: 2 }}>
          <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => onMove(index, index - 1)} style={{ padding: 2, opacity: index === 0 ? 0.25 : 0.7 }}>
            <Icon name="chevron" size={18} style={{ transform: 'rotate(-90deg)' }} color="var(--text-muted)" />
          </button>
          <button type="button" aria-label="Move down" disabled={index === count - 1} onClick={() => onMove(index, index + 1)} style={{ padding: 2, opacity: index === count - 1 ? 0.25 : 0.7 }}>
            <Icon name="chevron" size={18} style={{ transform: 'rotate(90deg)' }} color="var(--text-muted)" />
          </button>
        </span>
      )}
    </Reorder.Item>
  );
}

export function OrderLinesEx({ exercise: e, onAnswer, checked, seed }: ExerciseProps<'order_lines'>) {
  const initial = useShuffledDifferent(e.solution, seed, e.id);
  const [items, setItemsState] = useState(initial);
  // Submittable straight away: any ordering is a valid attempt.
  const setItems = (next: string[]) => { setItemsState(next); onAnswer({ kind: 'order_lines', order: next }); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    onAnswer({ kind: 'order_lines', order: initial });
  }, []);
  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      <OrderList items={items} setItems={setItems} solution={e.solution} checked={checked} mono={e.mono} />
    </div>
  );
}

export function RankEx({ exercise: e, onAnswer, checked, seed }: ExerciseProps<'rank'>) {
  const initial = useShuffledDifferent(e.solution, seed, e.id);
  const [items, setItemsState] = useState(initial);
  const setItems = (next: string[]) => { setItemsState(next); onAnswer({ kind: 'rank', order: next }); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    onAnswer({ kind: 'rank', order: initial });
  }, []);
  const label = (text: string, icon: 'chevron') => (
    <div className="row" style={{ gap: 6, color: 'var(--text-muted)', fontSize: 13, fontWeight: 900, letterSpacing: 0.8, textTransform: 'uppercase' }}>
      <Icon name={icon} size={14} color="currentColor" style={{ transform: text === e.axis.low ? 'rotate(-90deg)' : 'rotate(90deg)' }} />
      {text}
    </div>
  );
  return (
    <div className="stack" style={{ gap: 12 }}>
      <h2 className="lesson-prompt">{e.prompt}</h2>
      {label(e.axis.low, 'chevron')}
      <OrderList items={items} setItems={setItems} solution={e.solution} checked={checked} />
      {label(e.axis.high, 'chevron')}
    </div>
  );
}
