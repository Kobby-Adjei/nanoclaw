import type { Answer, Exercise } from '@devlingo/core';
import { ChoiceEx, HotspotEx, MultiChoiceEx, NumericEx, PredictOutputEx, TrueFalseEx } from './simple';
import { AssembleEx, DesignBuildEx, FillBlankEx, MatchPairsEx } from './tiles';
import { OrderLinesEx, RankEx } from './ordering';
import { CodeWriteEx } from './code';
import { ExplainEx } from './explain';

export { correctAnswerText, answerIsCode } from './shared';

/** Exercises that finish themselves instead of waiting for CHECK. */
export function selfSubmits(e: Exercise): boolean {
  return e.kind === 'match_pairs';
}

export function ExerciseView(props: {
  exercise: Exercise;
  onAnswer(a: Answer | null): void;
  onSubmit(a: Answer): void;
  onSkip(): void;
  checked: boolean;
  seed: number;
  guide?: boolean;
  ruledOut?: string[];
}) {
  const { exercise: e, ...rest } = props;
  // The switch narrows `e`, so each renderer receives exactly its own kind.
  switch (e.kind) {
    case 'choice': return <ChoiceEx exercise={e} {...rest} />;
    case 'multi_choice': return <MultiChoiceEx exercise={e} {...rest} />;
    case 'assemble': return <AssembleEx exercise={e} {...rest} />;
    case 'fill_blank': return <FillBlankEx exercise={e} {...rest} />;
    case 'match_pairs': return <MatchPairsEx exercise={e} {...rest} />;
    case 'order_lines': return <OrderLinesEx exercise={e} {...rest} />;
    case 'predict_output': return <PredictOutputEx exercise={e} {...rest} />;
    case 'code_write': return <CodeWriteEx exercise={e} {...rest} />;
    case 'numeric': return <NumericEx exercise={e} {...rest} />;
    case 'design_build': return <DesignBuildEx exercise={e} {...rest} />;
    case 'rank': return <RankEx exercise={e} {...rest} />;
    case 'true_false': return <TrueFalseEx exercise={e} {...rest} />;
    case 'hotspot': return <HotspotEx exercise={e} {...rest} />;
    case 'explain': return <ExplainEx exercise={e} {...rest} />;
  }
}
