import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPracticeSession,
  canStartLesson,
  createRng,
  currentExercise,
  hashSeed,
  msUntilNextHeart,
  formatCountdown,
  nodeStatus,
  revealHint,
  sessionProgress,
  skipExercise,
  startSession,
  submitAnswer,
  unitOfNode,
  type Answer,
  type Exercise,
  type Flow,
  type SessionState,
  type SubmitResult,
} from '@devlingo/core';
import { getContentIndex, PUBLIC_TRACK_IDS } from '@devlingo/content';
import { useApp } from '../../state/AppState';
import { navigate } from '../../lib/router';
import { sfx } from '../../lib/sound';
import { haptic } from '../../lib/haptics';
import { runPython, toTestResults, warmPython } from '../../lib/python';
import { Icon } from '../ui/Icon';
import { Mascot } from '../ui/Mascot';
import { ComboLabel, HeartCount, ProgressBar, Sheet, SparkBurst } from '../ui/primitives';
import { answerIsCode, correctAnswerText, ExerciseView, selfSubmits } from './exercises';
import { FlowView } from './FlowView';
import { Coach } from './Coach';
import { hush, prefetchLines } from '../../lib/voice';
import type { Mood } from '../ui/Mascot';

import { KIND_LINE, COMEBACK, YOUR_TURN, THERE_YOU_GO, HOW_IT_WORKS, NOT_QUITE, FIXED_LINES } from './coachLines';

const PRAISE = ['Nicely done!', 'Great job!', 'Correct!', 'Amazing!', 'You nailed it!', 'Excellent!', 'Spot on!'];

type Source = { kind: 'node'; nodeId: string } | { kind: 'review' };

interface Plan {
  kind: 'lesson' | 'practice';
  exercises: Exercise[];
  /** A lesson's first play: serve every question in teaching order, with guidance. */
  firstPlay: boolean;
  intro: string[] | null;
  title: string;
  nodeId: string | null;
  trackId: string;
}

/** Decide what this session contains. Runs once per mount. */
function usePlan(source: Source): Plan | null {
  const { user, now } = useApp();
  return useMemo(() => {
    const index = getContentIndex();
    const rng = createRng((now.getTime() ^ hashSeed(JSON.stringify(source))) >>> 0);
    if (source.kind === 'review') {
      const sel = buildPracticeSession(index, user, now, rng, { length: 10 });
      return { kind: 'practice', exercises: sel.exercises, firstPlay: false, intro: null, title: 'Practice', nodeId: null, trackId: user.activeTrackId };
    }
    const node = index.nodeById.get(source.nodeId);
    const trackId = index.trackIdOf.get(source.nodeId);
    if (!node || !trackId) return null;
    if (node.kind === 'lesson') {
      const len = node.lesson.sessionLength ?? Math.min(node.lesson.exercises.length, 8);
      // First time through, the whole lesson in the order it teaches; replays test recall in any order.
      const firstPlay = !user.nodes[node.id]?.complete;
      return {
        kind: 'lesson',
        exercises: firstPlay ? node.lesson.exercises : rng.sample(node.lesson.exercises, len),
        firstPlay,
        intro: node.lesson.intro?.points ?? null,
        title: node.lesson.title,
        nodeId: node.id,
        trackId,
      };
    }
    if (node.kind === 'practice') {
      const unit = unitOfNode(index, node.id);
      const sel = buildPracticeSession(index, user, now, rng, { length: 8, trackId, ...(unit ? { unitId: unit.id } : {}) });
      return { kind: 'practice', exercises: sel.exercises, firstPlay: false, intro: null, title: node.title, nodeId: node.id, trackId };
    }
    return null;
    // Planned once: re-planning mid-lesson would swap questions under the learner.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function LessonPlayer({ source }: { source: Source }) {
  const { user, now, commit } = useApp();
  const plan = usePlan(source);

  // Decided once at mount: the path unlocks strictly in order, so a deep link
  // must not jump ahead. A node completed during this session stays playable.
  const [locked] = useState(() =>
    source.kind === 'node' && plan !== null && nodeStatus(user, getContentIndex(), plan.trackId, source.nodeId) === 'locked',
  );

  // Practice never costs hearts: it is the way back from an empty bar.
  const heartsUnlimited = user.hearts.unlimited || plan?.kind === 'practice';

  const [session, setSession] = useState<SessionState | null>(() =>
    plan && plan.exercises.length > 0
      ? startSession({
          kind: plan.kind,
          nodeId: plan.nodeId,
          trackId: plan.trackId,
          exercises: plan.exercises,
          hearts: user.hearts.count,
          heartsUnlimited,
          now: new Date(),
          rng: createRng(now.getTime() >>> 0),
          keepOrder: plan.firstPlay,
        })
      : null,
  );
  const [draft, setDraft] = useState<Answer | null>(null);
  // The lesson's key ideas, on request: the teaching itself happens in the questions.
  const [tipsOpen, setTipsOpen] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  // A first miss is tried again on the spot: what was ruled out, and the answer
  // that missed (CHECK stays off until it changes).
  const [ruledOut, setRuledOut] = useState<string[]>([]);
  const [missed, setMissed] = useState<string | null>(null);
  // Concepts the question before this one just taught: the next is "your turn".
  const [justTaught, setJustTaught] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [checking, setChecking] = useState(false);
  const [quitOpen, setQuitOpen] = useState(false);
  const [praise, setPraise] = useState(PRAISE[0]!);
  const startedAt = useRef(performance.now());
  const shake = useAnimationControls();
  // Refs make CHECK and CONTINUE idempotent. A double tap, or Enter plus a
  // click, would otherwise grade twice -- or, on the last exercise, commit the
  // whole session twice and pay out double XP.
  const busy = useRef(false);
  const resultRef = useRef<SubmitResult | null>(null);

  // The exercise on screen is deliberately NOT the queue head. After grading,
  // the queue has already moved on, but the learner must keep seeing the
  // question they just answered -- with its right/wrong marking -- until they
  // press Continue. That moment of looking back is where the learning happens.
  const [shown, setShown] = useState<Exercise | null>(() => (session ? currentExercise(session) : null));
  const exercise = shown;
  const usesPython = useMemo(() => plan?.exercises.some((e) => e.kind === 'code_write') ?? false, [plan]);

  // Byte's recorded lines for this lesson load in the background; leaving stops him mid-sentence.
  useEffect(() => {
    if (plan && PUBLIC_TRACK_IDS.includes(plan.trackId)) {
      prefetchLines([
        ...FIXED_LINES.map((line) => ({ line })),
        ...plan.exercises.filter((e) => e.teach).map((e) => ({ line: e.teach!, say: e.say })),
      ]);
    }
    return () => hush();
  }, [plan]);

  // Boot Python as soon as the lesson opens, so it is warm by the time it is needed.
  useEffect(() => {
    if (usesPython) void warmPython().catch(() => undefined);
  }, [usesPython]);

  const submit = useCallback(
    async (answer: Answer) => {
      if (!session || !exercise || resultRef.current || busy.current) return;
      busy.current = true;
      setChecking(true);
      let final = answer;
      if (answer.kind === 'code_write' && exercise.kind === 'code_write') {
        const out = await runPython(answer.source, exercise.tests.map((t) => t.expression));
        final = { ...answer, results: toTestResults(exercise.tests, out) };
      }
      const r = submitAnswer(session, final, performance.now() - startedAt.current);
      busy.current = false;
      setChecking(false);
      resultRef.current = r;
      setResult(r);
      setSession(r.session);
      if (r.retry) {
        setMissed(JSON.stringify(answer));
        // The missed option is struck out in red at once, like a wrong move circled.
        if (answer.kind === 'choice') setRuledOut((o) => [...o, answer.optionId]);
        if (answer.kind === 'predict_output' && answer.optionId) setRuledOut((o) => [...o, answer.optionId!]);
      }
      if (r.grade.correct) {
        setPraise(PRAISE[Math.floor(Math.random() * PRAISE.length)]!);
        // The chime climbs with the current run, so a streak audibly builds.
        if (r.comboMilestone) { sfx.combo(); haptic.combo(); } else { sfx.correct(r.session.combo); haptic.correct(); }
      } else {
        sfx.wrong();
        if (r.heartLost) window.setTimeout(() => sfx.heartLost(), 180);
        haptic.wrong();
        void shake.start({ x: [0, -14, 14, -10, 10, -5, 5, 0], transition: { duration: 0.45 } });
      }
    },
    [session, exercise, result, shake],
  );

  /** After a first miss: the same question again, with the nudge showing. */
  const tryAgain = useCallback(() => {
    const r = resultRef.current;
    if (!r?.retry) return;
    resultRef.current = null;
    setResult(null);
    startedAt.current = performance.now();
  }, []);

  const advance = useCallback(() => {
    const result = resultRef.current;
    if (!result || !session || result.retry) return;
    // Claim this result synchronously so a second call is a no-op.
    resultRef.current = null;
    if (result.ended) {
      const pending = commit(session);
      if (pending.failed) {
        sfx.fail();
        return; // The out-of-hearts sheet renders from session.status.
      }
      navigate({ name: 'complete' }, { replace: true });
      return;
    }
    setResult(null);
    setDraft(null);
    setRuledOut([]);
    setMissed(null);
    setJustTaught(plan?.firstPlay && shown?.teach && result.grade.correct ? shown.conceptIds : []);
    setShown(currentExercise(session));
    setAttempt((a) => a + 1);
    startedAt.current = performance.now();
  }, [session, commit, plan, shown]);

  const skip = useCallback(() => {
    if (!session) return;
    const next = skipExercise(session);
    setSession(next);
    setShown(currentExercise(next));
    setDraft(null);
    setAttempt((a) => a + 1);
    if (next.status === 'complete') {
      commit(next);
      navigate({ name: 'complete' }, { replace: true });
    }
  }, [session, commit]);

  // Enter checks, then continues: the whole lesson is playable from the keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || quitOpen) return;
      if (e.target instanceof HTMLTextAreaElement) return;
      e.preventDefault();
      if (result?.retry) tryAgain();
      else if (result) advance();
      else if (draft && !checking && JSON.stringify(draft) !== missed) void submit(draft);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, draft, checking, advance, submit, quitOpen, tryAgain, missed]);

  // ----- Guard screens -------------------------------------------------------

  if (!plan) {
    return <EmptyState title="That lesson doesn't exist" body="It may have moved in an update." />;
  }
  if (locked) {
    return <EmptyState title="This lesson is locked" body="Lessons unlock in order. Finish the ones above it on the path first." />;
  }
  if (plan.exercises.length === 0) {
    return (
      <EmptyState
        title="Nothing to practise yet"
        body="Finish a lesson first. Practice draws on what you've already learned, and brings it back right before you'd forget it."
      />
    );
  }
  if (plan.kind === 'lesson' && !heartsUnlimited && !canStartLesson(user.hearts) && session?.answers.length === 0) {
    return <OutOfHearts msLeft={msUntilNextHeart(user.hearts, now)} />;
  }
  if (!session) return null;

  const failed = session.status === 'failed' && result !== null && result.ended === 'failed';
  const progress = sessionProgress(session);
  const answerText = exercise ? correctAnswerText(exercise) : null;
  const retryPending = result?.retry === true;
  // Graded for good: the answer is revealed. A first miss is not.
  const revealed = result !== null && !retryPending;
  // A new concept on a first play: Byte says the idea and points at the answer.
  // Once missed, it comes back unguided: the point is to know it, not to follow.
  const guided = Boolean(plan.firstPlay && exercise?.teach && !session.mistakeIds.includes(exercise.id));
  const sameAsMiss = missed !== null && JSON.stringify(draft) === missed;
  const coach = exercise ? coachLine({
    exercise, guided, result, retrying: session.retrying, hintShown: session.hintUsed,
    yourTurn: !exercise.teach && exercise.conceptIds.some((c) => justTaught.includes(c)),
    comeback: session.mistakeIds.includes(exercise.id) && !session.retrying,
  }) : null;

  return (
    <div className="lesson">
      <div className="page" style={{ position: 'relative' }}>
        <div className="lesson-top">
          <button type="button" aria-label="Quit lesson" onClick={() => setQuitOpen(true)} style={{ padding: 6, marginLeft: -6 }}>
            <Icon name="x" size={26} color="var(--text-faint)" />
          </button>
          <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center', height: 40 }}>
            <ComboLabel combo={session.combo} />
            <ProgressBar value={progress} combo={session.combo} />
          </div>
          {plan.intro && (
            <button type="button" className="tips-btn" aria-label="Lesson tips" onClick={() => { sfx.tap(); setTipsOpen(true); }}>
              <Icon name="book" size={24} />
            </button>
          )}
          <HeartCount count={session.hearts} unlimited={heartsUnlimited} />
        </div>
      </div>

      <div className="page lesson-body">
        <motion.div animate={shake} className="stage" inert={retryPending}>
          <AnimatePresence mode="wait" initial={false}>
            {exercise && (
              <motion.div
                key={`${exercise.id}:${attempt}`}
                className="question"
                initial={{ opacity: 0, x: 48 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -48 }}
                transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              >
                {guided && (
                  <div className="q-head">
                    <span className="q-new"><Icon name="sparkle" size={15} color="currentColor" /> New concept</span>
                  </div>
                )}
                {coach && (
                  <Coach
                    line={coach.line}
                    mood={coach.mood}
                    speak={coach.speak ? { say: coach.say, studio: PUBLIC_TRACK_IDS.includes(plan.trackId) } : null}
                  />
                )}
                {exercise.flow?.show === 'before' && <FlowView flow={exercise.flow} compact />}
                <ExerciseView
                  exercise={exercise}
                  checked={revealed}
                  seed={attempt}
                  guide={guided}
                  ruledOut={ruledOut}
                  onAnswer={setDraft}
                  onSubmit={(a) => void submit(a)}
                  onSkip={skip}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        {/* Spacer so the fixed result banner never covers content. */}
        {result && <div style={{ height: 220 }} />}
      </div>

      {/* Footer: CHECK, which is replaced by the result banner after grading. */}
      {!result && exercise && (
        <div className="lesson-foot">
          <div className="page inner">
            {/* The hint is Byte's nudge, said in the bubble. A guided question needs none. */}
            {exercise.hint && !guided && !session.retrying && (
              <button
                type="button"
                className="btn ghost"
                disabled={session.hintUsed}
                onClick={() => { sfx.tap(); setSession(revealHint(session)); }}
                style={{ flex: 'none' }}
              >
                <Icon name="bulb" size={20} /> Hint
              </button>
            )}
            {!selfSubmits(exercise) && (
              <button
                type="button"
                className="btn"
                disabled={!draft || checking || sameAsMiss}
                onClick={() => draft && !sameAsMiss && void submit(draft)}
                style={{ marginLeft: 'auto', minWidth: 150, flex: 1 }}
              >
                {checking ? (exercise.kind === 'code_write' ? 'Running…' : 'Checking…') : 'Check'}
              </button>
            )}
            {selfSubmits(exercise) && <span className="faint" style={{ margin: '0 auto' }}>Tap the matching pairs</span>}
          </div>
        </div>
      )}

      <AnimatePresence>
        {retryPending && !failed && <RetryBar key={`t-${attempt}`} onRetry={tryAgain} />}
        {revealed && !failed && exercise !== undefined && (
          <ResultBanner
            key={`r-${attempt}`}
            result={result}
            praise={result.comboMilestone ? `${result.comboMilestone} in a row!` : praise}
            explanation={exercise?.explanation ?? null}
            answerText={result.grade.correct ? null : answerText}
            mono={exercise ? answerIsCode(exercise) : false}
            flow={exercise?.flow?.show === 'after' ? exercise.flow : null}
            onContinue={advance}
          />
        )}
      </AnimatePresence>

      {plan.intro && (
        <Sheet open={tipsOpen} onClose={() => setTipsOpen(false)} label="Tips">
          <div className="stack" style={{ gap: 12 }}>
            <span className="q-kind">Tips</span>
            <h2 className="lesson-prompt" style={{ margin: 0 }}>{plan.title}</h2>
            <ol className="intro-points">
              {plan.intro.map((p, i) => (
                <li key={p}><span className="intro-num" aria-hidden>{i + 1}</span><span>{p}</span></li>
              ))}
            </ol>
            <button type="button" className="btn block" onClick={() => setTipsOpen(false)}>Back to the lesson</button>
          </div>
        </Sheet>
      )}

      <Sheet open={quitOpen} onClose={() => setQuitOpen(false)} label="Quit lesson?">
        <div className="stack center" style={{ gap: 16, alignItems: 'center' }}>
          <Mascot mood="sad" size={110} />
          <h2>Wait, don't go!</h2>
          <p className="muted" style={{ fontSize: 17 }}>You'll lose your progress if you quit now.</p>
          <button type="button" className="btn blue block" onClick={() => setQuitOpen(false)} autoFocus>Keep learning</button>
          <button
            type="button"
            className="btn plain block"
            style={{ color: 'var(--bad)' }}
            onClick={() => navigate({ name: 'learn' }, { replace: true })}
          >
            End session
          </button>
        </div>
      </Sheet>

      <Sheet open={failed} label="Out of hearts">
        <div className="stack center" style={{ gap: 16, alignItems: 'center' }}>
          <Mascot mood="sad" size={110} />
          <h2>You ran out of hearts</h2>
          <p className="muted" style={{ fontSize: 17 }}>
            Your answers still counted toward review. Practise to earn a heart back, or wait {formatCountdown(msUntilNextHeart(user.hearts, now)) || 'a bit'} for one to refill.
          </p>
          <button type="button" className="btn blue block" onClick={() => navigate({ name: 'review' }, { replace: true })}>
            <Icon name="dumbbell" size={20} color="#fff" /> Practise to earn hearts
          </button>
          <button type="button" className="btn plain block" onClick={() => navigate({ name: 'learn' }, { replace: true })}>No thanks</button>
        </div>
      </Sheet>
    </div>
  );
}

function ResultBanner({
  result, praise, explanation, answerText, mono, flow, onContinue,
}: {
  result: SubmitResult;
  praise: string;
  explanation: string | null;
  answerText: string | null;
  mono: boolean;
  /** "Here's what really happens": plays as soon as the answer is graded. */
  flow: Flow | null;
  onContinue(): void;
}) {
  const ok = result.grade.correct;
  const partial = ok && result.grade.credit < 1;
  const [showWhy, setShowWhy] = useState(!ok);
  // Focus Continue for the keyboard, without scrolling the headline out of a tall banner.
  const continueRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    continueRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <motion.div
      className={`result ${ok ? 'ok' : 'bad'}`}
      role="status"
      aria-live="assertive"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%', pointerEvents: 'none' }}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
    >
      {/* Byte peeks over the banner's top edge and reacts to the answer. */}
      <div className="page" style={{ position: 'relative', height: 0 }}>
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 20, delay: 0.08 }}
          style={{ position: 'absolute', right: 18, bottom: -14 }}
        >
          <Mascot mood={ok ? (result.comboMilestone ? 'cheer' : 'happy') : 'sad'} size={84} interactive={false} />
        </motion.div>
      </div>
      <div className="page" style={{ maxHeight: flow ? '80vh' : '60vh', overflowY: 'auto' }}>
        <div className="headline">
          <motion.span
            className="badge-icon"
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15, delay: 0.05 }}
          >
            <Icon name={ok ? 'check' : 'x'} size={28} color={ok ? 'var(--ok)' : 'var(--bad)'} />
            {ok && <SparkBurst />}
          </motion.span>
          <span>{ok ? (partial ? 'Got there!' : praise) : 'Incorrect'}</span>
        </div>
        <div className="body">
          {!ok && answerText && (
            <div style={{ marginBottom: 10 }}>
              <b>Correct answer:</b>
              <div className={mono ? 'answer-key' : undefined} style={{ marginTop: 4 }}>{answerText}</div>
            </div>
          )}
          {result.grade.detail && <p style={{ marginBottom: 8 }}>{result.grade.detail}</p>}
          {flow && <FlowView flow={flow} compact />}
          {explanation && (showWhy ? (
            <p style={{ fontWeight: 600, color: 'var(--text)' }}>{explanation}</p>
          ) : (
            <button type="button" onClick={() => setShowWhy(true)} style={{ textDecoration: 'underline', fontWeight: 800 }}>Why?</button>
          ))}
        </div>
        <button type="button" ref={continueRef} className={`btn block ${ok ? 'ok' : 'red'}`} onClick={onContinue}>
          {ok ? 'Continue' : 'Got it'}
        </button>
      </div>
    </motion.div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="page stack center" style={{ gap: 18, alignItems: 'center', paddingTop: 80 }}>
      <Mascot mood="think" size={120} />
      <h2>{title}</h2>
      <p className="muted" style={{ fontSize: 17, maxWidth: 380 }}>{body}</p>
      <button type="button" className="btn block" style={{ maxWidth: 320 }} onClick={() => navigate({ name: 'learn' }, { replace: true })}>Back to the path</button>
    </div>
  );
}

function OutOfHearts({ msLeft }: { msLeft: number }) {
  return (
    <div className="page stack center" style={{ gap: 18, alignItems: 'center', paddingTop: 70 }}>
      <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.4, repeat: Infinity }}>
        <Icon name="heart" size={96} color="var(--locked)" />
      </motion.div>
      <h2>You're out of hearts</h2>
      <p className="muted" style={{ fontSize: 17, maxWidth: 380 }}>
        Next heart in <b>{formatCountdown(msLeft)}</b>. Practice doesn't cost hearts, and finishing a practice session earns one back.
      </p>
      <button type="button" className="btn blue block" style={{ maxWidth: 320 }} onClick={() => navigate({ name: 'review' }, { replace: true })}>
        <Icon name="dumbbell" size={20} color="#fff" /> Practise to earn hearts
      </button>
      <button type="button" className="btn plain" onClick={() => navigate({ name: 'learn' }, { replace: true })}>Back</button>
    </div>
  );
}

/**
 * What Byte says, and how Byte looks, at each moment of a question. One line,
 * always: the idea being taught, the nudge after a miss, or how to answer.
 */
function coachLine(input: {
  exercise: Exercise;
  guided: boolean;
  result: SubmitResult | null;
  retrying: boolean;
  hintShown: boolean;
  yourTurn: boolean;
  comeback: boolean;
}): { line: string; mood: Mood; speak: boolean; say?: string } {
  const { exercise: e, guided, result, retrying, hintShown, yourTurn, comeback } = input;
  const nudge = e.hint ?? NOT_QUITE;
  // Byte reads out what is worth hearing: a new idea, a nudge, a turn of the
  // lesson. "Pick the best answer" on every question would only be noise.
  const teach = { line: e.teach!, speak: true, ...(e.say ? { say: e.say } : {}) };
  if (result?.retry) return { line: nudge, mood: 'sad', speak: true };
  if (result && !result.grade.correct) return { line: HOW_IT_WORKS, mood: 'sad', speak: true };
  if (result) {
    const mood: Mood = result.comboMilestone ? 'cheer' : 'happy';
    if (retrying || comeback) return { line: THERE_YOU_GO, mood, speak: true };
    if (guided) return { ...teach, mood };
    return { line: yourTurn ? YOUR_TURN : KIND_LINE[e.kind], mood, speak: false };
  }
  if (retrying || hintShown) return { line: nudge, mood: 'think', speak: true };
  if (guided) return { ...teach, mood: 'wave' };
  if (comeback) return { line: COMEBACK, mood: 'idle', speak: true };
  if (yourTurn) return { line: YOUR_TURN, mood: 'idle', speak: true };
  return { line: KIND_LINE[e.kind], mood: 'idle', speak: false };
}

/** A first miss: no answer yet, just another go. */
function RetryBar({ onRetry }: { onRetry(): void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <motion.div
      className="result bad"
      role="status"
      aria-live="assertive"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%', pointerEvents: 'none' }}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
    >
      <div className="page">
        <div className="headline">
          <motion.span className="badge-icon" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 15, delay: 0.05 }}>
            <Icon name="x" size={28} color="var(--bad)" />
          </motion.span>
          <span>Not quite</span>
        </div>
        <button type="button" ref={ref} className="btn block red" onClick={onRetry}>Try again</button>
      </div>
    </motion.div>
  );
}
