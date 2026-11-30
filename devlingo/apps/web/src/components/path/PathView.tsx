import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { activeNodeId, nodeProgressOf, nodeStatus, unitStatus, type NodeStatus, type PathNode, type Track, type Unit } from '@devlingo/core';
import { getContentIndex } from '@devlingo/content';
import { useApp } from '../../state/AppState';
import { navigate } from '../../lib/router';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';
import { burst, sparkle } from '../../lib/confetti';
import { Icon } from '../ui/Icon';
import { Mascot } from '../ui/Mascot';
import { ChestArt, ChestReveal } from '../rewards/ChestReveal';
import { takeAdvance } from '../../lib/pathAdvance';

/**
 * Horizontal offsets that make the path wind. One full S-curve every eight
 * nodes, which is the rhythm that makes the trail read as a trail.
 */
const WIND = [0, 1, 2, 1, 0, -1, -2, -1];
const STEP = 46;

type CatchUp = 'before' | 'popped' | 'hidden' | 'done';

export function PathView({ track }: { track: Track }) {
  const { user } = useApp();
  const index = getContentIndex();
  const reduce = useReducedMotion() ?? false;
  const [open, setOpen] = useState<string | null>(null);
  const activeRef = useRef<HTMLDivElement | null>(null);

  // Catch-up after a lesson: the path first shows the node just finished as
  // still current, then it pops to done, then the next node unlocks. Watching
  // progress land is the point; redrawing straight into the new state skips it.
  const [advanced] = useState(() => takeAdvance());
  const [nextId] = useState(() => (advanced ? activeNodeId(user, index, track.id) : null));
  const [phase, setPhase] = useState<CatchUp>(advanced && !reduce ? 'before' : 'done');
  useEffect(() => {
    if (!advanced || reduce) return;
    const at = (ms: number, fn: () => void) => window.setTimeout(fn, ms);
    const timers = [
      at(650, () => {
        setPhase('popped');
        sfx.place();
        haptic.tap();
        const el = document.querySelector(`[data-node="${advanced}"]`);
        if (el) {
          const r = el.getBoundingClientRect();
          sparkle(r.left + r.width / 2, r.top + r.height / 2);
        }
      }),
      at(1550, () => nextId && setPhase('hidden')),
      at(1800, () => {
        setPhase('done');
        if (nextId) {
          sfx.unlock();
          haptic.success();
        }
      }),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [advanced, nextId, reduce]);

  const shownStatus = (nodeId: string, real: NodeStatus): NodeStatus => {
    if (phase === 'done') return real;
    if (nodeId === advanced && phase === 'before') return 'active';
    if (nodeId === nextId) return 'locked';
    return real;
  };
  const catchUpMotion = (nodeId: string) => {
    if (nodeId === advanced && phase === 'popped') return { scale: [1, 1.3, 0.9, 1.06, 1], transition: { duration: 0.55 } };
    if (nodeId === nextId && phase === 'hidden') return { scale: 0, transition: { duration: 0.22, ease: 'easeIn' as const } };
    if (nodeId === nextId && phase === 'done' && advanced) return { scale: [0, 1.18, 1], transition: { duration: 0.45, ease: 'easeOut' as const } };
    return { scale: 1 };
  };

  // Land on the next thing to do, not the top of the course.
  useEffect(() => {
    const t = window.setTimeout(() => activeRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120);
    return () => window.clearTimeout(t);
  }, [track.id]);

  // Tapping anywhere else closes the popover.
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [open]);

  let globalIdx = 0;
  return (
    <div>
      {track.units.map((unit) => {
        const us = unitStatus(user, index, track.id, unit);
        const startIdx = globalIdx;
        globalIdx += unit.nodes.length;
        const offsets = unit.nodes.map((_, i) => WIND[(startIdx + i) % WIND.length]! * STEP);
        const done = unit.nodes.map((n) => nodeProgressOf(user, n.id).complete);
        return (
          <section key={unit.id} data-color={unit.color} aria-label={`Unit ${unit.index}: ${unit.title}`}>
            <UnitBand unit={unit} locked={!us.unlocked} done={us.finished} completed={us.completed} total={us.total} />
            <div className="path">
              <Trail offsets={offsets} done={done} />
              {unit.nodes.map((node, i) => {
                const offset = offsets[i]!;
                const status = shownStatus(node.id, nodeStatus(user, index, track.id, node.id));
                return (
                  <div key={node.id} className="node-wrap" ref={status === 'active' ? activeRef : undefined} style={{ zIndex: open === node.id ? 12 : 1 }}>
                    <motion.div data-node={node.id} animate={catchUpMotion(node.id)} style={{ x: offset, position: 'relative' }}>
                      <NodeButton
                        node={node}
                        unit={unit}
                        status={status}
                        position={i}
                        lessonsInUnit={unit.nodes.filter((n) => n.kind === 'lesson').length}
                        open={open === node.id}
                        onToggle={() => setOpen((o) => (o === node.id ? null : node.id))}
                      />
                    </motion.div>
                    {/* Byte keeps you company beside the path, on the side the path curves away from. */}
                    {i === 2 && (
                      <div style={{ position: 'absolute', top: -10, [offset >= 0 ? 'left' : 'right']: '6%', pointerEvents: 'none' }}>
                        <Mascot mood={us.finished ? 'cheer' : status === 'locked' ? 'think' : 'wave'} size={104} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      <div className="center muted" style={{ padding: '10px 0 60px' }}>
        <Icon name="flag" size={40} color="var(--text-faint)" style={{ margin: '0 auto 8px' }} />
        More units coming soon
      </div>
    </div>
  );
}

/** Geometry shared with the CSS: .path padding-top, node-wrap height and gap. */
const PATH_TOP = 72;
const NODE_PITCH = 86 + 18;
const NODE_CENTER = 36;

/**
 * A dotted trail weaving through the bubbles. Segments you have walked are
 * drawn in the unit colour and fade in one after another; the road ahead is grey.
 */
function Trail({ offsets, done }: { offsets: number[]; done: boolean[] }) {
  const reduce = useReducedMotion();
  const W = 320;
  const pts = offsets.map((x, i) => ({ x: W / 2 + x, y: PATH_TOP + i * NODE_PITCH + NODE_CENTER }));
  const height = PATH_TOP + offsets.length * NODE_PITCH;
  const seg = (i: number) => {
    const a = pts[i]!, b = pts[i + 1]!;
    const my = (a.y + b.y) / 2;
    return `M${a.x},${a.y} C${a.x},${my} ${b.x},${my} ${b.x},${b.y}`;
  };
  return (
    <svg className="trail" width={W} height={height} viewBox={`0 0 ${W} ${height}`} aria-hidden>
      {pts.slice(0, -1).map((_, i) => {
        // Nodes unlock in order, so a finished node means the step after it was walked.
        const walked = done[i];
        return (
          <g key={i}>
            <path d={seg(i)} fill="none" stroke="var(--border-strong)" strokeWidth={7} strokeLinecap="round" strokeDasharray="0.1 15" opacity={0.7} />
            {walked && (
              <motion.path
                d={seg(i)} fill="none" stroke="var(--u)" strokeWidth={7} strokeLinecap="round" strokeDasharray="0.1 15"
                // Opacity, not pathLength: animating pathLength rewrites the dash
                // array and would turn the dotted trail into a solid line.
                initial={reduce ? false : { opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: 'easeOut' }}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function UnitBand({ unit, locked, done, completed, total }: { unit: Unit; locked: boolean; done: boolean; completed: number; total: number }) {
  return (
    <div className={`unit-band${locked ? ' locked' : ''}`}>
      <div style={{ minWidth: 0 }}>
        <div className="label">Unit {unit.index}{done ? ' · Complete' : locked ? '' : ` · ${completed}/${total}`}</div>
        <div className="title">{unit.title}</div>
        <div className="desc">{unit.description}</div>
      </div>
      <div className="guide" aria-hidden>
        <Icon name={done ? 'crown' : 'book'} size={26} color={locked ? 'var(--text-faint)' : '#fff'} />
      </div>
    </div>
  );
}

function iconFor(node: PathNode, status: NodeStatus): { name: Parameters<typeof Icon>[0]['name']; color: string } {
  const locked = status === 'locked';
  if (node.kind === 'practice') return { name: 'dumbbell', color: locked ? 'var(--locked-icon)' : '#fff' };
  if (status === 'complete') return { name: 'check', color: '#fff' };
  return { name: 'star', color: locked ? 'var(--locked-icon)' : '#fff' };
}

function NodeButton({
  node, unit, status, position, lessonsInUnit, open, onToggle,
}: {
  node: PathNode;
  unit: Unit;
  status: NodeStatus;
  position: number;
  lessonsInUnit: number;
  open: boolean;
  onToggle(): void;
}) {
  const { user, openChestNode } = useApp();
  const reduce = useReducedMotion();
  const [opening, setOpening] = useState(false);
  const progress = nodeProgressOf(user, node.id);
  const active = status === 'active';

  // A chest plays the chest game: tap for upgrades, open, reward.
  if (node.kind === 'chest') {
    const isOpen = status === 'complete';
    return (
      <>
        <motion.button
          type="button"
          className="node chest-node"
          aria-label={isOpen ? 'Opened chest' : status === 'locked' ? 'Locked chest' : 'Open chest'}
          disabled={status !== 'active'}
          onClick={(e) => {
            e.stopPropagation();
            sfx.tap();
            haptic.tap();
            setOpening(true);
          }}
          animate={active && !reduce ? { y: [0, -6, 0], rotate: [0, -4, 4, 0] } : {}}
          transition={active ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
          style={{ width: 86, height: 80, filter: status === 'locked' ? 'grayscale(1) opacity(0.45)' : undefined }}
        >
          <ChestArt rarity="common" open={isOpen} size={80} />
          {active && (
            <motion.span
              className="open-tag"
              initial={reduce ? false : { scale: 0, y: 6 }}
              animate={reduce ? {} : { scale: 1, y: [0, -4, 0] }}
              transition={{ scale: { type: 'spring', stiffness: 500, damping: 16, delay: 0.35 }, y: { duration: 1, repeat: Infinity, ease: 'easeInOut' } }}
            >
              Open
            </motion.span>
          )}
        </motion.button>
        {opening && (
          <ChestReveal
            start="common"
            totalXp={user.totalXp}
            onDone={(reward) => {
              openChestNode(node.id, reward);
              setOpening(false);
            }}
          />
        )}
      </>
    );
  }

  if (node.kind === 'trophy') {
    const done = status === 'complete';
    return (
      <div style={{ position: 'relative' }}>
        <motion.button
          type="button"
          className="node trophy-node"
          aria-label={node.title}
          aria-expanded={open}
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          animate={active && !reduce ? { y: [0, -6, 0], transition: { duration: 1.6, repeat: Infinity } } : {}}
          style={{ width: 92, height: 92, filter: status === 'locked' ? 'grayscale(1) opacity(0.4)' : undefined }}
        >
          <Icon name="trophy" size={82} />
        </motion.button>
        <Popover open={open} locked={status === 'locked'} unit={unit}>
          <b style={{ fontSize: 18 }}>{node.title}</b>
          <p style={{ marginTop: 6 }}>
            {status === 'locked' ? 'Finish everything above to claim this trophy.' : done ? 'Unit complete. Your next unit is unlocked.' : 'Claim your trophy to finish the unit!'}
          </p>
          {status === 'active' && <TrophyClaim nodeId={node.id} />}
        </Popover>
      </div>
    );
  }

  // Lesson or practice bubble.
  const { name, color } = iconFor(node, status);
  const lessonNumber = node.kind === 'lesson'
    ? unit.nodes.filter((n) => n.kind === 'lesson').findIndex((n) => n.id === node.id) + 1
    : 0;
  const title = node.kind === 'lesson' ? node.lesson.title : node.title;

  return (
    <div style={{ position: 'relative' }}>
      {active && (
        <>
          {/* Progress ring: shows where you are in the unit. */}
          <svg className="node-ring" viewBox="0 0 94 88" aria-hidden>
            <ellipse cx="47" cy="44" rx="43" ry="40" fill="none" stroke="var(--border)" strokeWidth="7" />
            <motion.ellipse
              cx="47" cy="44" rx="43" ry="40" fill="none" stroke="var(--u)" strokeWidth="7" strokeLinecap="round"
              pathLength={1}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: Math.max(0.04, position / Math.max(1, unit.nodes.length - 1)) }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              style={{ rotate: -90, transformOrigin: 'center' }}
            />
          </svg>
          <motion.div
            className="start-bubble"
            animate={reduce ? {} : { y: [0, -7, 0] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          >
            Start
          </motion.div>
        </>
      )}
      <motion.button
        type="button"
        className={`node${status === 'locked' ? ' locked' : ''}${status === 'complete' ? ' done' : ''}${active ? ' active' : ''}`}
        aria-label={`${title}${status === 'locked' ? ', locked' : status === 'complete' ? ', complete' : ''}`}
        aria-expanded={open}
        onClick={(e) => { e.stopPropagation(); sfx.tap(); onToggle(); }}
        initial={reduce ? false : { scale: 0.6, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      >
        <Icon name={name} size={34} color={color} />
        {status === 'complete' && node.kind === 'lesson' && progress.bestAccuracy >= 1 && (
          <span style={{ position: 'absolute', top: -6, right: -6 }}><Icon name="crown" size={24} /></span>
        )}
      </motion.button>

      <Popover open={open} locked={status === 'locked'} unit={unit}>
        <b style={{ fontSize: 18 }}>{title}</b>
        <p style={{ marginTop: 4, opacity: 0.9 }}>
          {node.kind === 'lesson' ? `Lesson ${lessonNumber} of ${lessonsInUnit}` : 'Review what this unit taught, right before you forget it'}
        </p>
        {status === 'locked' ? (
          <p style={{ marginTop: 10, fontWeight: 800 }}>Complete all levels above to unlock this!</p>
        ) : (
          <button
            type="button"
            className="btn block"
            style={{ marginTop: 14 }}
            onClick={(e) => { e.stopPropagation(); navigate({ name: 'lesson', nodeId: node.id }); }}
          >
            {status === 'complete' ? (node.kind === 'lesson' ? 'Practise +10 XP' : 'Practise again') : node.kind === 'lesson' ? 'Start +10 XP' : 'Start practice'}
          </button>
        )}
      </Popover>
    </div>
  );
}

function TrophyClaim({ nodeId }: { nodeId: string }) {
  const { openChest } = useApp();
  return (
    <button
      type="button"
      className="btn block"
      style={{ marginTop: 12 }}
      onClick={(e) => {
        e.stopPropagation();
        sfx.unitComplete();
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        burst(r.left + r.width / 2, r.top);
        openChest(nodeId, 20);
      }}
    >
      Claim +20 XP
    </button>
  );
}

function Popover({ open, locked, unit, children }: { open: boolean; locked: boolean; unit: Unit; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`popover${locked ? ' locked' : ''}`}
          data-color={unit.color}
          initial={{ opacity: 0, y: -8, scale: 0.92, x: '-50%' }}
          animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }}
          exit={{ opacity: 0, y: -8, scale: 0.92, x: '-50%' }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          style={{ transform: undefined, textAlign: 'left', cursor: 'default' }}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
