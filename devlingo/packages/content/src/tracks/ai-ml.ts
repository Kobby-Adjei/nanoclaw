import type { Track } from '@devlingo/core';
import { chest, lesson, opts, practice, py, trophy, unit } from '../builders.js';

/**
 * AI and machine learning.
 *
 * The goal is intuition that survives an interview or a code review: why a
 * model overfits, why accuracy lies on imbalanced data, why attention is scaled,
 * why a model invents a citation, and how to build something reliable on top.
 * Maths appears only where computing one number by hand makes the idea stick.
 */
export const aiMlTrack: Track = {
  id: 'ai-ml',
  title: 'AI & ML',
  subtitle: 'From loss functions to transformers and LLM apps',
  icon: '🧠',
  color: 'orange',
  concepts: [
    { id: 'ml.paradigms', name: 'Learning paradigms' },
    { id: 'ml.task', name: 'Classification vs regression' },
    { id: 'ml.features', name: 'Features and labels' },
    { id: 'ml.loss', name: 'Loss functions' },
    { id: 'ml.mse', name: 'Mean squared error', prerequisites: ['ml.loss'] },
    { id: 'ml.gd', name: 'Gradient descent', prerequisites: ['ml.loss'] },
    { id: 'ml.lr', name: 'Learning rate', prerequisites: ['ml.gd'] },
    { id: 'ml.splits', name: 'Train / validation / test' },
    { id: 'ml.overfit', name: 'Overfitting', prerequisites: ['ml.splits'] },
    { id: 'ml.biasvar', name: 'Bias-variance trade-off', prerequisites: ['ml.overfit'] },
    { id: 'ml.regularize', name: 'Regularisation', prerequisites: ['ml.overfit'] },
    { id: 'ml.leakage', name: 'Data leakage', prerequisites: ['ml.splits'] },
    { id: 'ml.metrics.acc', name: 'Accuracy and its limits' },
    { id: 'ml.metrics.pr', name: 'Precision and recall' },
    { id: 'ml.metrics.f1', name: 'F1 score', prerequisites: ['ml.metrics.pr'] },
    { id: 'nn.neuron', name: 'Neurons and layers' },
    { id: 'nn.activation', name: 'Activation functions' },
    { id: 'nn.params', name: 'Counting parameters', prerequisites: ['nn.neuron'] },
    { id: 'nn.backprop', name: 'Backpropagation', prerequisites: ['ml.gd'] },
    { id: 'nn.vanishing', name: 'Vanishing gradients', prerequisites: ['nn.backprop', 'nn.activation'] },
    { id: 'nn.batch', name: 'Batches and epochs' },
    { id: 'nn.embed', name: 'Embeddings' },
    { id: 'nn.similarity', name: 'Dot product and similarity', prerequisites: ['nn.embed'] },
    { id: 'nn.softmax', name: 'Softmax' },
    { id: 'nn.attention', name: 'Attention', prerequisites: ['nn.similarity', 'nn.softmax'] },
    { id: 'llm.tokens', name: 'Tokens' },
    { id: 'llm.nexttoken', name: 'Next-token prediction', prerequisites: ['llm.tokens'] },
    { id: 'llm.context', name: 'Context windows', prerequisites: ['llm.tokens'] },
    { id: 'llm.temperature', name: 'Temperature and sampling', prerequisites: ['nn.softmax'] },
    { id: 'llm.rag', name: 'Retrieval-augmented generation', prerequisites: ['nn.embed'] },
    // Unit 3: inside the transformer
    { id: 'llm.bpe', name: 'Subword tokenisation (BPE)', prerequisites: ['llm.tokens'] },
    { id: 'llm.tokenquirks', name: 'Quirks caused by tokens', prerequisites: ['llm.bpe'] },
    { id: 'nn.position', name: 'Position information', prerequisites: ['nn.attention'] },
    { id: 'nn.residual', name: 'Residual connections and normalisation', prerequisites: ['nn.vanishing'] },
    { id: 'nn.multihead', name: 'Multi-head attention', prerequisites: ['nn.attention'] },
    { id: 'nn.causalmask', name: 'Causal masking', prerequisites: ['nn.attention', 'llm.nexttoken'] },
    { id: 'llm.autoregressive', name: 'Generating one token at a time', prerequisites: ['llm.nexttoken'] },
    { id: 'llm.kvcache', name: 'KV cache', prerequisites: ['llm.autoregressive', 'nn.attention'] },
    { id: 'nn.attncost', name: 'Attention cost and long contexts', prerequisites: ['nn.attention', 'llm.context'] },
    { id: 'llm.sampling', name: 'Top-k and top-p sampling', prerequisites: ['llm.temperature'] },
    { id: 'llm.posttrain', name: 'Pre-training and post-training', prerequisites: ['llm.nexttoken'] },
    { id: 'llm.hallucination', name: 'Why models hallucinate', prerequisites: ['llm.posttrain'] },
    // Unit 4: building with LLMs
    { id: 'llm.prompting', name: 'Prompt design' },
    { id: 'llm.fewshot', name: 'Few-shot examples', prerequisites: ['llm.prompting'] },
    { id: 'llm.structured', name: 'Structured output', prerequisites: ['llm.prompting'] },
    { id: 'llm.injection', name: 'Prompt injection', prerequisites: ['llm.prompting'] },
    { id: 'llm.vectorsearch', name: 'Embedding search', prerequisites: ['nn.similarity'] },
    { id: 'llm.chunking', name: 'Chunking documents', prerequisites: ['llm.rag'] },
    { id: 'llm.hybrid', name: 'Hybrid search and reranking', prerequisites: ['llm.vectorsearch'] },
    { id: 'llm.finetune', name: 'Fine-tuning vs RAG', prerequisites: ['llm.rag'] },
    { id: 'llm.eval', name: 'Evaluating LLM apps' },
    { id: 'llm.judge', name: 'LLM-as-judge', prerequisites: ['llm.eval'] },
    { id: 'llm.tools', name: 'Tool use', prerequisites: ['llm.prompting'] },
    { id: 'llm.agents', name: 'Agent loops', prerequisites: ['llm.tools'] },
    { id: 'llm.cost', name: 'Cost and latency', prerequisites: ['llm.tokens'] },
  ],
  units: [
    // =====================================================================
    unit({
      id: 'ml.u1',
      index: 1,
      title: 'ML Foundations',
      description: 'Loss, gradient descent, overfitting and metrics',
      color: 'orange',
      nodes: [
        lesson('ml.u1.l1', 'What learning means', [
          {
            id: 'ml.u1.l1.e1', kind: 'match_pairs', conceptIds: ['ml.paradigms'], difficulty: 'intro',
            prompt: 'Match each paradigm to an example',
            pairs: [
              { id: 'a', left: 'Supervised', right: 'Predict house price from labelled sales' },
              { id: 'b', left: 'Unsupervised', right: 'Group customers with no labels' },
              { id: 'c', left: 'Reinforcement', right: 'Learn a game from win/lose rewards' },
            ],
            explanation: 'The difference is the training signal. Supervised learning has the right answer for each example, unsupervised has none, and reinforcement learning only gets delayed rewards for its actions.',
          },
          {
            id: 'ml.u1.l1.e2', kind: 'choice', conceptIds: ['ml.task'], difficulty: 'easy',
            prompt: 'Predicting tomorrow\'s temperature in degrees is which kind of task?',
            options: opts('Regression', 'Classification', 'Clustering', 'Reinforcement learning'),
            correctOptionId: 'a',
            explanation: 'Regression predicts a continuous number. Predicting "hot / mild / cold" instead would be classification, because the output would be one of a fixed set of categories.',
          },
          {
            id: 'ml.u1.l1.e3', kind: 'multi_choice', conceptIds: ['ml.task'], difficulty: 'easy',
            prompt: 'Which of these are classification tasks? Select all that apply.',
            options: opts(
              'Is this email spam?',
              'Minutes until the bus arrives',
              'Which digit is in this image?',
              'Is this transaction fraudulent?',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'Spam, digit and fraud each pick one category from a fixed set. Minutes until arrival is a continuous quantity, so it is regression, even if you round the answer.',
          },
          {
            id: 'ml.u1.l1.e4', kind: 'choice', conceptIds: ['ml.features'], difficulty: 'easy',
            prompt: 'A model predicts loan default from income, age and debt. What is "defaults or not"?',
            options: opts('The label', 'A feature', 'A hyperparameter', 'The loss'),
            correctOptionId: 'a',
            explanation: 'Features are the inputs (income, age, debt); the label is the target the model learns to predict. At prediction time you have the features and need the label.',
          },
          {
            id: 'ml.u1.l1.e6', kind: 'choice', conceptIds: ['ml.features', 'ml.leakage'], difficulty: 'medium',
            prompt: 'You predict whether a customer cancels next month. Which input must NOT be a feature?',
            options: opts('Date they cancelled', 'Logins last month', 'Plan price', 'Support tickets filed'),
            correctOptionId: 'a',
            explanation: 'A cancellation date only exists after the thing you are predicting has happened, so it is the label in disguise. The model would score brilliantly in testing and be useless live, where that column is always empty.',
          },
          {
            id: 'ml.u1.l1.e7', kind: 'choice', conceptIds: ['ml.paradigms', 'ml.loss'], difficulty: 'medium',
            prompt: 'A price model sees a house, guesses $310k, and learns the true price was $350k. What does "learning" mean here?',
            options: opts(
              'Adjust weights so the next guess errs less',
              'Store this house and its price',
              'Add a hand-written rule for this house',
              'Ask for more features',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'data', label: 'Dataset', icon: '📚' },
                { id: 'model', label: 'Model', icon: '🤖' },
                { id: 'loss', label: 'Loss', icon: '⚖️' },
              ],
              steps: [
                { from: 'data', to: 'model', label: 'Features: 3 bed, 90m²' },
                { from: 'model', to: 'loss', label: 'Guess: $310k' },
                { from: 'data', to: 'loss', label: 'Label: $350k' },
                { from: 'loss', to: 'model', label: 'Error: too low', tone: 'bad' },
                { from: 'model', to: 'model', label: 'Nudge weights up', tone: 'ok' },
              ],
              show: 'after',
              caption: 'One supervised learning step',
            },
            explanation: 'Learning is changing parameters to shrink the loss across many examples, so the model generalises to houses it has never seen. Storing each house is memorising: perfect on old data, no help on a new one.',
          },
          {
            id: 'ml.u1.l1.e5', kind: 'true_false', conceptIds: ['ml.paradigms'], difficulty: 'medium',
            claim: 'A language model learns by predicting the next word of real text. That counts as supervised learning, even though nobody labels anything.',
            isTrue: true,
            explanation: 'Every position in the text comes with its right answer: the word that really comes next. So the labels come from the data itself (this is called self-supervised), and ordinary text becomes billions of labelled examples for free. Unsupervised would mean no right answer at all.',
          },
        ], [
          'Supervised learning trains on examples with the right answer attached. Unsupervised gets no answers. Reinforcement learns from rewards for its actions.',
          'Features are the inputs, known when you predict. The label is the answer the model learns to predict.',
          'Regression predicts a number on a scale. Classification picks one category from a fixed set.',
          'Learning means adjusting the model\'s weights, its internal numbers, so its guesses get less wrong across many examples.',
        ]),

        lesson('ml.u1.l2', 'Loss and gradient descent', [
          {
            id: 'ml.u1.l2.e7', kind: 'choice', conceptIds: ['ml.loss'], difficulty: 'intro',
            prompt: 'A loss function turns a model\'s predictions into one number. What should a lower loss mean?',
            options: opts('Predictions are closer to the truth', 'Training ran faster', 'The model is smaller', 'Fewer features were used'),
            correctOptionId: 'a',
            explanation: 'Loss measures how wrong the predictions are, so training is the search for weights that make it small. Speed and model size matter in practice, but the loss knows nothing about them.',
          },
          {
            id: 'ml.u1.l2.e1', kind: 'numeric', conceptIds: ['ml.mse', 'ml.loss'], difficulty: 'medium',
            prompt: 'Predictions are [2, 4] and the true values are [3, 6]. What is the mean squared error?',
            answer: 2.5,
            tolerance: 0.001,
            explanation: 'Errors are -1 and -2, squared 1 and 4, mean 2.5. Squaring makes every error positive and punishes big misses far more than small ones, which is why one wild outlier can dominate MSE.',
            hint: 'Square each error, then average.',
          },
          {
            id: 'ml.u1.l2.e5', kind: 'code_write', conceptIds: ['ml.mse', 'ml.loss'], difficulty: 'medium',
            prompt: 'Write mse(preds, targets) returning the mean squared error of two equal-length lists.',
            language: 'python',
            entryPoint: 'mse',
            starter: 'def mse(preds, targets):\n    pass\n',
            examples: [{ call: 'mse([2, 4], [3, 6])', returns: '2.5' }],
            tests: [
              { expression: 'mse([2, 4], [3, 6])', expected: '2.5' },
              { expression: 'mse([1, 2, 3], [1, 2, 3])', expected: '0.0' },
              { expression: 'round(mse([0.5], [1.0]), 6)', expected: '0.25', hidden: true },
            ],
            solution: 'def mse(preds, targets):\n    return sum((p - t) ** 2 for p, t in zip(preds, targets)) / len(preds)\n',
            explanation: 'zip pairs each prediction with its target; square each difference, sum, and divide by the count. Forgetting to square lets positive and negative errors cancel out to a misleading zero.',
          },
          {
            id: 'ml.u1.l2.e2', kind: 'numeric', conceptIds: ['ml.gd', 'ml.lr'], difficulty: 'medium',
            prompt: 'A weight is w = 5.0, its gradient is 2.0 and the learning rate is 0.1. What is w after one step?',
            answer: 4.8,
            tolerance: 0.001,
            explanation: 'w - lr x gradient = 5.0 - 0.1 x 2.0 = 4.8. The gradient points the way loss increases fastest, so you step against it; adding it (5.2) would climb uphill.',
          },
          {
            id: 'ml.u1.l2.e4', kind: 'match_pairs', conceptIds: ['ml.lr'], difficulty: 'medium',
            prompt: 'Match each learning rate to its symptom',
            pairs: [
              { id: 'a', left: 'Far too high', right: 'Loss explodes or bounces around' },
              { id: 'b', left: 'Far too low', right: 'Loss falls painfully slowly' },
              { id: 'c', left: 'About right', right: 'Loss falls steadily, then flattens' },
            ],
            explanation: 'A step that is too large jumps past the bottom of the valley and can make the loss grow without limit; one that is too small wastes compute. Schedules that start larger and decay get the benefit of both.',
          },
          {
            id: 'ml.u1.l2.e3', kind: 'order_lines', conceptIds: ['ml.gd', 'nn.backprop'], difficulty: 'easy',
            prompt: 'Order one step of training',
            solution: [
              'Forward pass: compute predictions',
              'Compute the loss against the labels',
              'Backward pass: compute gradients',
              'Update the weights',
            ],
            flow: {
              actors: [
                { id: 'batch', label: 'Batch', icon: '📦' },
                { id: 'model', label: 'Model', icon: '🤖' },
                { id: 'loss', label: 'Loss', icon: '⚖️' },
                { id: 'opt', label: 'Optimizer', icon: '🔧' },
              ],
              steps: [
                { from: 'batch', to: 'model', label: 'Inputs in' },
                { from: 'model', to: 'loss', label: 'Predictions vs labels' },
                { from: 'loss', to: 'model', label: 'Gradients flow back' },
                { from: 'model', to: 'opt', label: 'Gradient for each weight' },
                { from: 'opt', to: 'model', label: 'Updated weights', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Each step needs the one before: no loss without predictions, no gradients without a loss. The update uses those gradients, then the loop repeats on the next batch.',
          },
          {
            id: 'ml.u1.l2.e6', kind: 'true_false', conceptIds: ['ml.gd'], difficulty: 'hard',
            claim: 'Gradient descent always finds the lowest loss a neural network can possibly reach.',
            isTrue: false,
            explanation: 'It only follows the local slope downhill, so it can settle in a valley that is not the lowest one (a local minimum) or stall on a flat stretch. Neural network losses have many such valleys. The ones it finds are usually good enough, but nothing guarantees the best.',
          },
        ], [
          'A loss function scores how wrong predictions are as one number. Mean squared error averages the squared differences from the truth.',
          'A gradient says which way, and how steeply, the loss rises as a weight changes. It only sees the local slope.',
          'Gradient descent steps against it: new weight = weight − learning rate × gradient. The learning rate sets the step size.',
          'The forward pass turns inputs into predictions. The backward pass works out each weight\'s gradient from the loss.',
        ]),

        chest('ml.u1.c1'),

        lesson('ml.u1.l3', 'Overfitting', [
          {
            id: 'ml.u1.l3.e1', kind: 'choice', conceptIds: ['ml.overfit'], difficulty: 'easy',
            prompt: 'Training accuracy is 99% and validation accuracy is 62%. What is happening?',
            options: opts('Overfitting', 'Underfitting', 'A perfect model', 'Data leakage'),
            correctOptionId: 'a',
            explanation: 'A big gap between training and validation means the model memorised the training set instead of learning patterns that generalise. Underfitting looks different: both scores are low.',
          },
          {
            id: 'ml.u1.l3.e2', kind: 'match_pairs', conceptIds: ['ml.splits'], difficulty: 'medium',
            prompt: 'Match each split to its job',
            pairs: [
              { id: 'a', left: 'Training set', right: 'Fit the model\'s weights' },
              { id: 'b', left: 'Validation set', right: 'Tune settings, pick a model' },
              { id: 'c', left: 'Test set', right: 'One final, honest estimate' },
            ],
            explanation: 'If you tune against the test set, it quietly becomes a second validation set and its score stops being honest. Touch it once, at the end.',
          },
          {
            id: 'ml.u1.l3.e3', kind: 'multi_choice', conceptIds: ['ml.regularize', 'ml.overfit'], difficulty: 'medium',
            prompt: 'Which of these reduce overfitting? Select all that apply.',
            options: opts(
              'Collect more training data',
              'Use a simpler model',
              'Train many more passes over the same data',
              'Add a penalty to the loss for large weights',
              'Stop training when validation loss starts rising',
            ),
            correctOptionIds: ['a', 'b', 'd', 'e'],
            explanation: 'More data gives the model more to learn than it can memorise; a simpler model, a penalty on large weights (called weight decay) and stopping early all limit its freedom to fit noise. Extra passes over the same data do the opposite: past a point, they are exactly how memorisation happens.',
          },
          {
            id: 'ml.u1.l3.e4', kind: 'match_pairs', conceptIds: ['ml.biasvar'], difficulty: 'hard',
            prompt: 'Match each model to its likely problem',
            pairs: [
              { id: 'a', left: 'Straight line through curved data', right: 'High bias' },
              { id: 'b', left: 'Wiggly curve that hits all 15 points exactly', right: 'High variance' },
              { id: 'c', left: 'Train and validation both poor', right: 'High bias' },
              { id: 'd', left: 'Great on train, poor on validation', right: 'High variance' },
            ],
            explanation: 'Bias is error from a model too simple to fit the pattern; variance is error from one so flexible it fits the noise. Adding capacity lowers bias and raises variance, and that tension is the trade-off.',
          },
          {
            id: 'ml.u1.l3.e5', kind: 'hotspot', conceptIds: ['ml.leakage', 'ml.splits'], difficulty: 'hard',
            prompt: 'A scaler learns each column\'s average and spread from the rows it is fitted on. Tap the line that leaks test information into training.',
            code: py(`
              X, y = load_data()
              scaler = StandardScaler()
              X = scaler.fit_transform(X)
              X_train, X_test, y_train, y_test = train_test_split(X, y)
              model.fit(X_train, y_train)
              print(model.score(X_test, y_test))
            `),
            correctLine: 3,
            flow: {
              actors: [
                { id: 'all', label: 'All data', icon: '🗃️' },
                { id: 'scaler', label: 'Scaler', icon: '📏' },
                { id: 'train', label: 'Train set', icon: '🏋️' },
                { id: 'test', label: 'Test set', icon: '🧪' },
              ],
              steps: [
                { from: 'all', to: 'scaler', label: 'Learns mean from everything', tone: 'bad' },
                { from: 'scaler', to: 'train', label: 'Scaled train rows' },
                { from: 'scaler', to: 'test', label: 'Scaled test rows', together: true },
                { from: 'test', to: 'test', label: 'Score looks too good', tone: 'bad' },
              ],
              show: 'after',
            },
            explanation: 'The scaler learns its mean and variance from all rows, test rows included, before the split. Split first, fit the scaler on X_train only, then transform both. The model line looks guilty but only ever sees training rows.',
          },
          {
            id: 'ml.u1.l3.e6', kind: 'explain', conceptIds: ['ml.overfit', 'ml.regularize', 'ml.splits'], difficulty: 'medium',
            prompt: 'How would you tell if your model is overfitting, and what would you do about it?',
            keyPoints: [
              'Compare training and validation performance: a large gap signals overfitting',
              'Watch validation loss rise while training loss keeps falling',
              'Get more or more varied data, or use augmentation',
              'Regularise: weight decay, dropout, or a simpler model',
              'Stop early at the best validation score',
            ],
            modelAnswer: 'The tell is a gap: training performance keeps improving while validation performance stalls or gets worse, which shows up as validation loss rising while training loss falls. To fix it I would first get more or more varied data, since that helps most, then add regularisation such as weight decay or dropout, or reduce model capacity, and use early stopping to keep the checkpoint with the best validation score. Throughout, the test set stays untouched until the end so the final number is honest.',
            followUp: 'And what does underfitting look like, by contrast?',
            explanation: 'Lead with how you detect it (the train/validation gap), then list fixes in order of impact. Saying you keep the test set untouched shows you understand evaluation, not just the buzzwords.',
          },
        ], [
          'Training data fits the weights. Validation data checks choices on unseen examples. The test set is scored once, at the very end.',
          'Overfitting: the model memorises training examples, noise included, so training scores beat validation scores. Fixes limit its freedom or add data.',
          'Too simple a model (high bias, underfitting) does badly everywhere. Too flexible a model (high variance) fits the noise and overfits.',
          'Leakage: test information sneaks into training, often through a step fitted on all the data before the split. The test score then lies.',
        ]),

        practice('ml.u1.p1'),

        lesson('ml.u1.l4', 'Measuring a model', [
          {
            id: 'ml.u1.l4.e1', kind: 'choice', conceptIds: ['ml.metrics.acc'], difficulty: 'easy',
            prompt: '99% of transactions are legitimate. A model that always says "legitimate" has what accuracy?',
            options: opts('99%', '50%', '1%', '0%'),
            correctOptionId: 'a',
            explanation: '99% accuracy while catching zero fraud. On imbalanced data accuracy rewards ignoring the rare class, so use precision and recall instead.',
          },
          {
            id: 'ml.u1.l4.e2', kind: 'numeric', conceptIds: ['ml.metrics.pr'], difficulty: 'medium',
            prompt: 'A fraud model flags 10 transactions: 8 are really fraud and 2 are not. What is its precision?',
            answer: 0.8,
            tolerance: 0.001,
            explanation: 'Precision = TP / (TP + FP) = 8 / 10 = 0.8. It answers "when the model says fraud, how often is it right?" It says nothing about the fraud the model never flagged.',
          },
          {
            id: 'ml.u1.l4.e3', kind: 'numeric', conceptIds: ['ml.metrics.pr'], difficulty: 'medium',
            prompt: 'There were 16 real frauds in total and the model caught 8 of them. What is its recall?',
            answer: 0.5,
            tolerance: 0.001,
            explanation: 'Recall = TP / (TP + FN) = 8 / (8 + 8) = 0.5. It answers "of all the real fraud, how much did we catch?" This model is precise but misses half the fraud.',
          },
          {
            id: 'ml.u1.l4.e4', kind: 'numeric', conceptIds: ['ml.metrics.f1'], difficulty: 'hard',
            prompt: 'With precision 0.8 and recall 0.5, what is the F1 score? (Round to 3 decimals.)',
            answer: 0.615,
            tolerance: 0.002,
            explanation: 'F1 = 2PR / (P + R) = 0.8 / 1.3 = 0.615, below the plain average of 0.65. A harmonic mean drags toward the weaker number, so a model cannot hide terrible recall behind great precision.',
            hint: 'F1 = 2 x P x R / (P + R)',
          },
          {
            id: 'ml.u1.l4.e6', kind: 'match_pairs', conceptIds: ['ml.metrics.pr'], difficulty: 'medium',
            prompt: 'Match each change to a fraud model\'s alert threshold with its usual effect',
            pairs: [
              { id: 'a', left: 'Lower the threshold', right: 'Recall up, precision down' },
              { id: 'b', left: 'Raise the threshold', right: 'Precision up, recall down' },
              { id: 'c', left: 'Flag every transaction', right: 'Recall 1.0, precision tiny' },
            ],
            explanation: 'Flagging more catches more real fraud, so recall rises, but it also sweeps in innocent transactions, so precision falls. The threshold slides you along this trade-off; it cannot improve both for free.',
          },
          {
            id: 'ml.u1.l4.e5', kind: 'match_pairs', conceptIds: ['ml.metrics.pr'], difficulty: 'hard',
            prompt: 'Match each situation to the metric you should prioritise',
            pairs: [
              { id: 'a', left: 'Cancer screening (missing a case is worst)', right: 'Recall' },
              { id: 'b', left: 'Spam filter (losing a real email is worst)', right: 'Precision' },
              { id: 'c', left: 'Fraud alerts for a team that can check only a few', right: 'Precision' },
            ],
            explanation: 'Prioritise recall when missing a real case is costly, and precision when a false alarm is. Spam filters flag spam, so a real email in the spam folder is a false alarm. A team that can check only a few alerts needs each one to count, which is a precision problem.',
          },
          {
            id: 'ml.u1.l4.e7', kind: 'true_false', conceptIds: ['ml.metrics.acc', 'ml.metrics.f1'], difficulty: 'hard',
            claim: 'An interviewer says: "Our model hits 95% accuracy on data that is 95% negative." That shows it learned something useful.',
            isTrue: false,
            explanation: 'Always answering "negative" also scores 95%, so the number proves nothing. Compare against that baseline, and report precision, recall or F1 on the rare class.',
          },
        ], [
          'Accuracy is the share of all predictions that are right.',
          'Precision: of the cases the model flagged, the share that were real. Recall: of the real cases, the share the model flagged.',
          'F1 = 2 × precision × recall ÷ (precision + recall). It stays low if either one is low.',
          'A model flags a case when its score passes a threshold. A lower threshold flags more cases.',
        ]),

        trophy('ml.u1.t', 'ML Foundations complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'ml.u2',
      index: 2,
      title: 'Neural Nets and LLMs',
      description: 'Activations, backprop, attention and language models',
      color: 'pink',
      nodes: [
        lesson('ml.u2.l1', 'Neurons and activations', [
          {
            id: 'ml.u2.l1.e2', kind: 'numeric', conceptIds: ['nn.activation'], difficulty: 'intro',
            prompt: 'ReLU(x) = max(0, x). What is ReLU(-3)?',
            answer: 0,
            tolerance: 0,
            explanation: 'ReLU passes positive values through and clips negatives to 0. It is cheap, and its gradient does not shrink for positive inputs, which is why it became the default in deep networks.',
          },
          {
            id: 'ml.u2.l1.e1', kind: 'numeric', conceptIds: ['nn.activation'], difficulty: 'easy',
            prompt: 'The sigmoid function is 1 / (1 + e^-x). What is sigmoid(0)?',
            answer: 0.5,
            tolerance: 0.001,
            explanation: 'e^0 is 1, so sigmoid(0) = 1 / 2 = 0.5. Sigmoid squashes any number into (0, 1), centred on 0.5, which is why it is used to output a yes/no probability.',
          },
          {
            id: 'ml.u2.l1.e7', kind: 'match_pairs', conceptIds: ['nn.activation'], difficulty: 'easy',
            prompt: 'Match each output layer to the task it suits',
            pairs: [
              { id: 'a', left: 'Sigmoid', right: 'Yes/no probability' },
              { id: 'b', left: 'Softmax', right: 'Pick one of many classes' },
              { id: 'c', left: 'No activation', right: 'Predict a price' },
              { id: 'd', left: 'ReLU', right: 'Hidden layers' },
            ],
            explanation: 'The last layer shapes the output: sigmoid gives one probability, softmax a distribution that sums to 1, and no activation leaves any real number. ReLU in the output would forbid negative predictions.',
          },
          {
            id: 'ml.u2.l1.e5', kind: 'code_write', conceptIds: ['nn.neuron', 'nn.activation'], difficulty: 'medium',
            prompt: 'Write neuron(inputs, weights, bias): the weighted sum of inputs plus bias, passed through ReLU.',
            language: 'python',
            entryPoint: 'neuron',
            starter: 'def neuron(inputs, weights, bias):\n    pass\n',
            examples: [{ call: 'neuron([1, 2], [0.5, 1], 0)', returns: '2.5' }],
            tests: [
              { expression: 'neuron([1, 2], [0.5, 1], 0)', expected: '2.5' },
              { expression: 'neuron([1, 2], [0.5, -1], 1) == 0', expected: 'True' },
              { expression: 'neuron([3], [2], -1) == 5', expected: 'True', hidden: true },
            ],
            solution: 'def neuron(inputs, weights, bias):\n    total = sum(x * w for x, w in zip(inputs, weights)) + bias\n    return max(0, total)\n',
            explanation: 'That is all a neuron is: multiply, add, apply a non-linearity. A layer is many of these sharing the same inputs, and a network is layers feeding layers.',
          },
          {
            id: 'ml.u2.l1.e3', kind: 'choice', conceptIds: ['nn.activation', 'nn.neuron'], difficulty: 'medium',
            prompt: 'You delete the ReLU from this network, keeping both layers. What can it now learn?',
            options: opts(
              'Only what a single layer could',
              'More, since nothing is clipped',
              'Nothing; it cannot train',
              'The same as before',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'in', label: 'Inputs', icon: '🔢' },
                { id: 'hidden', label: 'Hidden layer', icon: '🧩' },
                { id: 'out', label: 'Output', icon: '🎯' },
              ],
              steps: [
                { from: 'in', to: 'hidden', label: 'Weighted sums plus bias' },
                { from: 'hidden', to: 'hidden', label: 'Apply ReLU' },
                { from: 'hidden', to: 'out', label: 'Weighted sum again' },
                { from: 'out', to: 'out', label: 'Sigmoid → probability' },
              ],
              show: 'before',
            },
            explanation: 'A weighted sum of weighted sums is still just one weighted sum, so without the bend the two layers collapse into one straight-line layer. It still trains fine; it just cannot fit curves. The bend between layers is what gives depth its power.',
          },
          {
            id: 'ml.u2.l1.e4', kind: 'numeric', conceptIds: ['nn.params'], difficulty: 'medium',
            prompt: 'A dense layer maps 100 inputs to 10 outputs, with one bias per output. How many parameters does it have?',
            answer: 1010,
            tolerance: 0,
            explanation: 'Each of the 10 outputs has a weight for each of the 100 inputs (1,000), plus its own bias (10). Weights = inputs x outputs explains why wide dense layers get expensive fast.',
          },
          {
            id: 'ml.u2.l1.e6', kind: 'rank', conceptIds: ['nn.params'], difficulty: 'medium',
            prompt: 'Rank these dense layers (with biases) from fewest to most parameters',
            axis: { low: 'Fewest', high: 'Most' },
            solution: [
              '10 inputs → 10 outputs',
              '100 inputs → 10 outputs',
              '100 inputs → 100 outputs',
              '1,000 inputs → 100 outputs',
            ],
            explanation: 'About 110, 1,010, 10,100 and 100,100. Parameters grow with inputs times outputs, so making both sides 10x wider costs 100x the weights, not 10x.',
          },
        ], [
          'A neuron multiplies each input by a weight, adds them up with a bias, then applies an activation function.',
          'Hidden layers sit between input and output, usually with ReLU. Activations bend the signal so layers can fit curves, not just straight lines.',
          'Sigmoid squashes any number into the range 0 to 1. Softmax turns a list of scores into probabilities that sum to 1.',
          'A dense layer joins every input to every output: inputs × outputs weights, plus one bias per output.',
        ]),

        lesson('ml.u2.l2', 'Backprop and training', [
          {
            id: 'ml.u2.l2.e3', kind: 'match_pairs', conceptIds: ['nn.batch'], difficulty: 'easy',
            prompt: 'Match each term to its meaning',
            pairs: [
              { id: 'a', left: 'Batch', right: 'Examples used per weight update' },
              { id: 'b', left: 'Epoch', right: 'One full pass over the training set' },
              { id: 'c', left: 'Iteration', right: 'One weight update' },
            ],
            explanation: 'With 10,000 examples and a batch size of 100, one epoch is 100 iterations. People mix up epoch and iteration; an epoch is about the data, an iteration about the update.',
          },
          {
            id: 'ml.u2.l2.e4', kind: 'numeric', conceptIds: ['nn.batch'], difficulty: 'easy',
            prompt: 'You have 50,000 training examples and a batch size of 250. How many weight updates happen in one epoch?',
            answer: 200,
            tolerance: 0,
            explanation: '50,000 / 250 = 200 batches, and each batch produces exactly one update.',
          },
          {
            id: 'ml.u2.l2.e7', kind: 'true_false', conceptIds: ['nn.batch'], difficulty: 'medium',
            claim: 'Raising the batch size from 32 to 512 gives smoother gradients, but needs more memory per step and fewer updates per epoch.',
            isTrue: true,
            explanation: 'Averaging over more examples gives a less noisy gradient and uses hardware well, but costs memory, and the same data now yields 16x fewer updates. A little noise from small batches can even help generalisation, so bigger is not simply better.',
          },
          {
            id: 'ml.u2.l2.e1', kind: 'choice', conceptIds: ['nn.backprop'], difficulty: 'medium',
            prompt: 'Why does backprop compute gradients from the output layer backward?',
            options: opts(
              'Each layer\'s gradient reuses the next layer\'s',
              'The output layer has the most weights',
              'Forward passes cannot be undone',
              'Only the last layer gets updated',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'l1', label: 'Layer 1', icon: '🧱' },
                { id: 'l2', label: 'Layer 2', icon: '🧱' },
                { id: 'loss', label: 'Loss', icon: '⚖️' },
              ],
              steps: [
                { from: 'l1', to: 'l2', label: 'Activations forward' },
                { from: 'l2', to: 'loss', label: 'Prediction' },
                { from: 'loss', to: 'l2', label: 'Gradient of loss' },
                { from: 'l2', to: 'l1', label: 'Times local derivative' },
                { from: 'l1', to: 'l1', label: 'Gradients for its weights', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'By the chain rule, a layer\'s gradient is the gradient arriving from the layer after it times a local derivative. Starting at the loss, one backward sweep gets every gradient. Every layer is updated, not just the last.',
          },
          {
            id: 'ml.u2.l2.e5', kind: 'fill_blank', conceptIds: ['nn.backprop', 'ml.gd'], difficulty: 'medium',
            prompt: 'Complete this PyTorch training step',
            template: py(`
              optimizer.zero_grad()
              loss = loss_fn(model(x), y)
              loss.___()
              optimizer.___()
            `),
            bank: ['backward', 'step', 'forward', 'update', 'grad'],
            solution: ['backward', 'step'],
            explanation: 'loss.backward() fills in the gradient on every parameter; optimizer.step() uses those gradients to update the weights. There is no forward() call because calling model(x) already runs the forward pass.',
          },
          {
            id: 'ml.u2.l2.e6', kind: 'choice', conceptIds: ['nn.backprop'], difficulty: 'medium',
            prompt: 'You forget optimizer.zero_grad() in your PyTorch loop. What goes wrong?',
            options: opts(
              'Gradients pile up across batches',
              'All weights reset to zero',
              'It crashes on the first batch',
              'Nothing; it is optional',
            ),
            correctOptionId: 'a',
            explanation: 'PyTorch adds new gradients to the old ones by default, so each step uses the sum of every batch so far and the steps grow wildly wrong. Nothing crashes, which is what makes this bug sneaky.',
          },
          {
            id: 'ml.u2.l2.e2', kind: 'true_false', conceptIds: ['nn.vanishing'], difficulty: 'hard',
            claim: 'Sigmoid\'s slope is never more than 0.25. So in a deep sigmoid network, early layers can learn very slowly because their gradients shrink toward zero.',
            isTrue: true,
            explanation: 'Backprop multiplies in one local slope per layer on the way back, so 20 sigmoid layers can shrink a gradient by 0.25^20, about one trillionth. This is the vanishing gradient problem. ReLU (slope 1 for positive inputs), careful initialisation, residual connections and normalisation all fight it.',
          },
        ], [
          'Each weight update (an iteration) averages gradients over one batch of examples. An epoch is one full pass over the training data.',
          'Backprop uses the chain rule: starting at the loss, each layer\'s gradient is the later layer\'s gradient times its own local slope.',
          'In the PyTorch library, zero_grad() clears old gradients, backward() computes new ones, and step() moves the weights.',
        ]),

        chest('ml.u2.c1'),

        lesson('ml.u2.l3', 'Embeddings and attention', [
          {
            id: 'ml.u2.l3.e1', kind: 'choice', conceptIds: ['nn.embed'], difficulty: 'easy',
            prompt: 'Why do models represent words as learned embeddings rather than one-hot vectors?',
            options: opts(
              'Similar words get nearby vectors',
              'Each word gets a single 1',
              'They need no training',
              'They store the spelling',
            ),
            correctOptionId: 'a',
            explanation: 'In one-hot space every word is equally far from every other, so "cat" is as unlike "kitten" as "carburettor". Learned dense vectors put related words close, so what the model learns about one transfers to its neighbours.',
          },
          {
            id: 'ml.u2.l3.e2', kind: 'numeric', conceptIds: ['nn.similarity'], difficulty: 'easy',
            prompt: 'What is the dot product of [1, 2] and [3, 4]?',
            answer: 11,
            tolerance: 0,
            explanation: '1 x 3 + 2 x 4 = 11. For vectors of similar length, a larger dot product means they point in more similar directions, which is the basis of both similarity search and attention.',
          },
          {
            id: 'ml.u2.l3.e3', kind: 'numeric', conceptIds: ['nn.softmax'], difficulty: 'medium',
            prompt: 'Softmax is applied to the scores [5, 5, 5, 5]. What probability does the first one get?',
            answer: 0.25,
            tolerance: 0.001,
            explanation: 'Softmax exponentiates, then normalises. Equal scores give equal shares, 1 / 4 each. Only differences between scores matter, so [5, 5, 5, 5] and [0, 0, 0, 0] give the same result.',
          },
          {
            id: 'ml.u2.l3.e5', kind: 'match_pairs', conceptIds: ['nn.attention'], difficulty: 'medium',
            prompt: 'Match each part of attention to its role',
            pairs: [
              { id: 'a', left: 'Query', right: 'What this word is looking for' },
              { id: 'b', left: 'Key', right: 'What each word offers to match on' },
              { id: 'c', left: 'Value', right: 'The content actually passed along' },
            ],
            explanation: 'Each word\'s query is scored against every key, softmax turns the scores into weights, and the output is the weighted sum of the values. Separating how to match (keys) from what to send (values) is the key idea.',
          },
          {
            id: 'ml.u2.l3.e7', kind: 'choice', conceptIds: ['nn.attention'], difficulty: 'medium',
            prompt: '"The animal didn\'t cross the street because it was tired." Which word should "it" attend to most?',
            options: opts('animal', 'street', 'cross', 'because'),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'it', label: 'Word "it"', icon: '💬' },
                { id: 'keys', label: 'Keys', icon: '🔑' },
                { id: 'values', label: 'Values', icon: '📦' },
              ],
              steps: [
                { from: 'it', to: 'keys', label: 'Compare query to keys' },
                { from: 'keys', to: 'it', label: 'One score per word' },
                { from: 'it', to: 'it', label: 'Softmax scores into weights' },
                { from: 'values', to: 'it', label: 'Weighted sum of values', tone: 'ok' },
              ],
              show: 'before',
            },
            explanation: 'Only an animal can be tired, so a trained model weights "animal" heavily and "it" absorbs its meaning. "Street" is the nearer noun, but attention scores by relevance, not distance; swap "tired" for "wide" and the answer flips.',
          },
          {
            id: 'ml.u2.l3.e4', kind: 'numeric', conceptIds: ['nn.attention'], difficulty: 'hard',
            prompt: 'Before softmax, attention divides each query-key dot product by the square root of the key length. A dot product is 16 and keys have 64 numbers. What is the scaled score?',
            answer: 2,
            tolerance: 0.001,
            explanation: 'The square root of 64 is 8, and 16 / 8 = 2. Without the division, dot products grow with vector length, softmax piles almost all the weight on one word, and its gradients vanish. Dividing by 64 instead (0.25) is the tempting slip.',
            hint: 'The square root of 64 is 8.',
          },
          {
            id: 'ml.u2.l3.e6', kind: 'code_write', conceptIds: ['nn.softmax'], difficulty: 'hard',
            prompt: 'Write softmax(scores) returning a list of probabilities. Use math.exp, and subtract the max score first so large inputs do not overflow.',
            language: 'python',
            entryPoint: 'softmax',
            starter: 'import math\n\ndef softmax(scores):\n    pass\n',
            examples: [{ call: 'softmax([0.0, 0.0])', returns: '[0.5, 0.5]' }],
            tests: [
              { expression: '[round(p, 4) for p in softmax([0.0, 0.0])]', expected: '[0.5, 0.5]' },
              { expression: 'round(sum(softmax([1.0, 2.0, 3.0])), 6)', expected: '1.0' },
              { expression: '[round(p, 4) for p in softmax([1000.0, 1000.0])]', expected: '[0.5, 0.5]', hidden: true },
            ],
            solution: 'import math\n\ndef softmax(scores):\n    m = max(scores)\n    exps = [math.exp(s - m) for s in scores]\n    total = sum(exps)\n    return [e / total for e in exps]\n',
            explanation: 'math.exp(1000) overflows. Subtracting the max changes nothing mathematically, because softmax only depends on differences between scores, but it keeps every exponent at or below e^0 = 1.',
          },
        ], [
          'One-hot gives each word its own slot set to 1, so every word is equally far apart from every other.',
          'An embedding is a learned list of numbers (a vector) per word. Similar words get vectors pointing in similar directions.',
          'Dot product: multiply matching positions and add. Softmax: raise e to each score, then divide by the total.',
          'In attention, each word\'s query is scored against every word\'s key; softmax turns the scores into weights for mixing their values.',
        ]),

        practice('ml.u2.p1'),

        lesson('ml.u2.l4', 'Large language models', [
          {
            id: 'ml.u2.l4.e1', kind: 'assemble', conceptIds: ['llm.nexttoken'], difficulty: 'easy',
            prompt: 'Build the sentence: at its core, an LLM is trained to…',
            tokens: ['predict', 'the next token', 'from the tokens before it', 'look up', 'the answer', 'in a database'],
            solution: ['predict', 'the next token', 'from the tokens before it'],
            explanation: 'Answering, coding and summarising all emerge from next-token prediction at scale, plus later tuning that shapes how the model responds. There is no database lookup, which is why it can be confidently wrong.',
          },
          {
            id: 'ml.u2.l4.e2', kind: 'choice', conceptIds: ['llm.tokens'], difficulty: 'medium',
            prompt: 'An English token averages about 3/4 of a word. Roughly how many tokens is a 1,500-word document?',
            options: opts('About 2,000', 'Exactly 1,500', 'About 1,125', 'About 9,000'),
            correctOptionId: 'a',
            explanation: 'Each token covers only 3/4 of a word, so you need more tokens than words: 1,500 / 0.75 = 2,000. Multiplying instead (1,125) gets it backwards. "One per word" undercounts because rare words split into pieces and punctuation counts too; one per character would be far more.',
          },
          {
            id: 'ml.u2.l4.e4', kind: 'true_false', conceptIds: ['llm.context'], difficulty: 'medium',
            claim: 'An LLM remembers your earlier messages by updating its weights as you chat.',
            isTrue: false,
            flow: {
              actors: [
                { id: 'you', label: 'You', icon: '🙋' },
                { id: 'app', label: 'Chat app', icon: '📱' },
                { id: 'model', label: 'Model', icon: '🤖' },
              ],
              steps: [
                { from: 'you', to: 'app', label: 'Turn 3 message' },
                { from: 'app', to: 'model', label: 'Turns 1–3 resent' },
                { from: 'model', to: 'app', label: 'Reply from context' },
                { from: 'model', to: 'model', label: 'Weights unchanged', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Weights are frozen at inference. The model only knows what is in its context window for this request, so chat apps resend the history every turn, and anything that falls outside the window is gone.',
          },
          {
            id: 'ml.u2.l4.e3', kind: 'match_pairs', conceptIds: ['llm.temperature'], difficulty: 'medium',
            prompt: 'Match each temperature to its effect',
            pairs: [
              { id: 'a', left: 'Temperature 0', right: 'Always the most likely token' },
              { id: 'b', left: 'Low (around 0.2)', right: 'Focused, mostly predictable' },
              { id: 'c', left: 'High (around 1.5)', right: 'Varied, more random, can derail' },
            ],
            explanation: 'Temperature divides the scores before softmax. Low values sharpen the distribution toward the top token; high values flatten it, so unlikely tokens get picked more often.',
          },
          {
            id: 'ml.u2.l4.e5', kind: 'order_lines', conceptIds: ['llm.rag', 'nn.embed'], difficulty: 'medium',
            prompt: 'Order the steps of retrieval-augmented generation (RAG)',
            solution: [
              'Split the documents into chunks',
              'Embed each chunk and store it in a vector index',
              'Embed the user\'s question',
              'Retrieve the most similar chunks',
              'Put those chunks in the prompt and generate',
            ],
            flow: {
              actors: [
                { id: 'docs', label: 'Docs', icon: '📄' },
                { id: 'index', label: 'Vector index', icon: '🗂️' },
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'model', label: 'Model', icon: '🤖' },
              ],
              steps: [
                { from: 'docs', to: 'index', label: 'Chunk and embed once' },
                { from: 'user', to: 'index', label: 'Embedded question' },
                { from: 'index', to: 'model', label: 'Closest chunks' },
                { from: 'user', to: 'model', label: 'The question itself', together: true },
                { from: 'model', to: 'user', label: 'Answer from sources', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'The first two steps happen once, offline. The rest run per question: its embedding finds nearby chunks, which go into the prompt so the model answers from your documents instead of from memory.',
          },
          {
            id: 'ml.u2.l4.e6', kind: 'choice', conceptIds: ['llm.rag'], difficulty: 'hard',
            prompt: 'Your support bot must answer from documentation that changes every week. Best approach?',
            options: opts(
              'RAG over the current docs',
              'Retrain (fine-tune) the model on the docs weekly',
              'Raise the temperature',
              'Paste no docs; trust the model',
            ),
            correctOptionId: 'a',
            explanation: 'Retrieval is current the moment you re-index, can cite its sources, and needs no training. Weekly fine-tuning is slow and costly, and is better at teaching style than at reliably storing fresh facts.',
          },
          {
            id: 'ml.u2.l4.e7', kind: 'explain', conceptIds: ['llm.nexttoken', 'llm.tokens', 'llm.temperature'], difficulty: 'hard',
            prompt: 'Walk me through what happens when an LLM generates a reply to a prompt.',
            keyPoints: [
              'The text is split into tokens and mapped to embeddings',
              'The model processes the whole prompt, with attention relating every token',
              'It outputs a probability for every possible next token',
              'One token is chosen, shaped by temperature or sampling settings',
              'That token is appended and the loop repeats until a stop token or limit',
              'Weights stay frozen; it only uses what is in the context',
            ],
            modelAnswer: 'First the prompt is tokenised into subword pieces, and each token ID is mapped to an embedding vector. The transformer processes all of those positions, with attention letting each token draw on the others, and produces a probability distribution over the whole vocabulary for the next token. One token is picked, greedily or by sampling with a temperature, appended to the input, and the model runs again. This repeats until it emits a stop token or hits a length limit. The weights never change during this; everything it knows about the conversation comes from the context it was given.',
            followUp: 'Why is generating output slower than reading the prompt?',
            explanation: 'Strong answers follow the data: text to tokens to vectors to probabilities to a sampled token, then the loop. Mentioning that weights are frozen shows you know where "memory" really lives.',
          },
        ], [
          'Text is split into tokens: whole words or word pieces. An LLM writes by predicting one token, appending it, and repeating.',
          'Its weights are frozen while you chat. It sees only its context window: the text sent with this one request.',
          'Temperature divides the scores before softmax. Low temperature favours the top token; high temperature spreads picks to unlikely tokens.',
          'RAG (retrieval-augmented generation) finds the document chunks closest in meaning to the question and adds them to the prompt. No retraining.',
        ]),

        trophy('ml.u2.t', 'Neural Nets and LLMs complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'ml.u3',
      index: 3,
      title: 'Inside the Transformer',
      description: 'Tokenisation, transformer blocks, generation and hallucination',
      color: 'purple',
      nodes: [
        lesson('ml.u3.l1', 'Tokenisation', [
          {
            id: 'ml.u3.l1.e3', kind: 'choice', conceptIds: ['llm.tokens', 'nn.embed'], difficulty: 'easy',
            prompt: 'What does the tokenizer hand to the model?',
            options: opts('Integer token IDs', 'The raw characters', 'Whole sentences', 'An image of the text'),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'text', label: 'Text', icon: '📝' },
                { id: 'tok', label: 'Tokenizer', icon: '✂️' },
                { id: 'emb', label: 'Embedding table', icon: '📇' },
                { id: 'model', label: 'Model', icon: '🤖' },
              ],
              steps: [
                { from: 'text', to: 'tok', label: '"unhappily"' },
                { from: 'tok', to: 'emb', label: 'IDs 403 and 7129' },
                { from: 'emb', to: 'model', label: 'One vector per ID' },
                { from: 'model', to: 'model', label: 'Attention over vectors' },
              ],
              show: 'after',
            },
            explanation: 'The tokenizer maps text to integer IDs, and each ID selects a row of a learned embedding table. The network computes only with those vectors and never sees characters, which is why spelling tasks are surprisingly hard for it.',
          },
          {
            id: 'ml.u3.l1.e1', kind: 'choice', conceptIds: ['llm.bpe'], difficulty: 'easy',
            prompt: 'A model\'s vocabulary is fixed. Why split rare words into subword pieces instead of storing whole words?',
            options: opts(
              'Any new word can be spelled from pieces',
              'Pieces are easier for people to read',
              'It makes every word one token',
              'It removes the need for embeddings',
            ),
            correctOptionId: 'a',
            explanation: 'A whole-word vocabulary has no entry for new names, typos or code, so they become "unknown". Subword pieces can spell anything while common words stay single tokens. Pure characters would also cover everything, but make sequences several times longer.',
          },
          {
            id: 'ml.u3.l1.e2', kind: 'predict_output', conceptIds: ['llm.bpe'], difficulty: 'medium',
            prompt: 'BPE builds its vocabulary by merging the most frequent neighbouring pair. Which pair gets merged first here?',
            code: py(`
              from collections import Counter
              chars = list("lowlowlo")
              pairs = Counter(zip(chars, chars[1:]))
              print(pairs.most_common(1)[0][0])
            `),
            options: opts("('l', 'o')", "('o', 'w')", "('w', 'l')", "('l', 'o', 'w')"),
            correctOptionId: 'a',
            explanation: '"lo" appears three times; "ow" and "wl" twice. BPE merges "lo" into a new token, recounts and repeats until the vocabulary is full, so frequent strings end up as one token while rare ones stay in pieces. Merges are always pairs, never triples.',
          },
          {
            id: 'ml.u3.l1.e5', kind: 'multi_choice', conceptIds: ['llm.tokenquirks', 'llm.bpe'], difficulty: 'medium',
            prompt: 'With a tokenizer trained mostly on English, which of these use more tokens than you would expect? Select all that apply.',
            options: opts(
              'Hindi or Amharic text',
              'Everyday English words',
              'Random IDs like a7f9c2e1',
              'Rare technical jargon',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'BPE learns merges from its training mix, so common English words become single tokens while under-represented scripts, random strings and rare jargon break into many small pieces. Same meaning, more tokens: higher cost, slower replies, less room in the context.',
          },
          {
            id: 'ml.u3.l1.e4', kind: 'choice', conceptIds: ['llm.tokenquirks'], difficulty: 'medium',
            prompt: 'Asked how many r\'s are in "strawberry", a model answers 2. What is the most likely cause?',
            options: opts(
              'It sees tokens, not letters',
              'Its temperature is too high',
              'Its context window is full',
              'It never saw the word in training',
            ),
            correctOptionId: 'a',
            explanation: '"strawberry" arrives as a couple of subword tokens, so its letters are not directly visible; the model must recall the spelling from patterns. Temperature changes randomness, not what the model can see, and one word cannot fill a context window.',
          },
          {
            id: 'ml.u3.l1.e6', kind: 'numeric', conceptIds: ['llm.tokens', 'nn.params'], difficulty: 'medium',
            prompt: 'A vocabulary has 50,000 tokens and each embedding has 1,000 numbers. How many parameters does the embedding table hold?',
            answer: 50_000_000,
            tolerance: 0,
            explanation: 'One row per token, one column per dimension: 50,000 x 1,000 = 50 million. A bigger vocabulary gives shorter sequences, but it costs a larger embedding table and a larger output layer, so vocabulary size is a real trade-off.',
          },
          {
            id: 'ml.u3.l1.e7', kind: 'true_false', conceptIds: ['llm.tokenquirks'], difficulty: 'hard',
            claim: 'LLMs struggle with long arithmetic partly because a number like 38472 may be split into irregular chunks such as "384" and "72".',
            isTrue: true,
            explanation: 'Digits grouped by frequency rather than place value make column-style carrying hard to learn. Some tokenizers split numbers into single digits for this reason, and letting the model call a calculator sidesteps it entirely.',
          },
        ], [
          'The vocabulary is a fixed list of tokens. Common words get one token; rare words are spelled from several word pieces.',
          'BPE builds that list by repeatedly merging the most frequent neighbouring pair of symbols in its training text.',
          'The tokenizer turns text into integer IDs. Each ID selects one row of a learned embedding table, and the network sees only those rows.',
        ]),

        lesson('ml.u3.l2', 'Inside a transformer block', [
          {
            id: 'ml.u3.l2.e1', kind: 'choice', conceptIds: ['nn.position'], difficulty: 'easy',
            prompt: 'Attention with no position information treats its input as an unordered set. Which pair would look identical to it?',
            options: opts(
              '"Dog bites man" and "Man bites dog"',
              '"Dog bites man" and "Dog bit man"',
              '"Dog bites" and "Dogs bite"',
              'None; attention sees order anyway',
            ),
            correctOptionId: 'a',
            explanation: 'A weighted sum over a set gives the same result however you shuffle it, so the same three words in any order look alike. That is why transformers add position information. "Bit" and "dogs" are different tokens, so those pairs would still differ.',
          },
          {
            id: 'ml.u3.l2.e3', kind: 'match_pairs', conceptIds: ['nn.residual', 'nn.attention'], difficulty: 'medium',
            prompt: 'Match each part of a transformer block to its job',
            pairs: [
              { id: 'a', left: 'Self-attention', right: 'Mixes information between tokens' },
              { id: 'b', left: 'MLP', right: 'Transforms each token on its own' },
              { id: 'c', left: 'Residual connection', right: 'Keeps a direct path for the signal' },
              { id: 'd', left: 'Layer norm', right: 'Keeps activations at a stable scale' },
            ],
            explanation: 'Attention is the only place tokens exchange information; the MLP then processes each position separately and holds much of the stored knowledge. Residuals and normalisation are what let dozens of blocks stack without training falling apart.',
          },
          {
            id: 'ml.u3.l2.e2', kind: 'choice', conceptIds: ['nn.residual'], difficulty: 'medium',
            prompt: 'Each sublayer adds its output to its own input: x + f(x). Why does this help very deep transformers train?',
            options: opts(
              'Gradients get a direct path to early layers',
              'It halves the number of parameters',
              'It lets layers skip the loss',
              'It removes the need for attention',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'x', label: 'Input x', icon: '📥' },
                { id: 'attn', label: 'Attention', icon: '🔍' },
                { id: 'mlp', label: 'MLP', icon: '🧮' },
                { id: 'out', label: 'Output', icon: '📤' },
              ],
              steps: [
                { from: 'x', to: 'attn', label: 'Normalise, then attend' },
                { from: 'attn', to: 'mlp', label: 'x + attention output' },
                { from: 'mlp', to: 'mlp', label: 'Normalise, then transform' },
                { from: 'mlp', to: 'out', label: 'Adds its result too' },
              ],
              show: 'before',
            },
            explanation: 'The "+ x" path carries the gradient straight back, so early layers are not left with a product of many small factors that vanishes. Each layer only has to learn a small correction to x. The addition adds no parameters and removes none.',
          },
          {
            id: 'ml.u3.l2.e4', kind: 'choice', conceptIds: ['nn.multihead'], difficulty: 'medium',
            prompt: 'Why use 8 attention heads of size 64 rather than one head of size 512?',
            options: opts(
              'Each head can track a different relationship',
              '8x the parameters means more accuracy',
              'One head can only see 64 tokens',
              'Heads let attention ignore position',
            ),
            correctOptionId: 'a',
            explanation: 'Each head has its own query, key and value projections, so one can follow grammar while another tracks what a pronoun refers to. A single head blends all of that into one set of weights. Splitting 512 into 8 x 64 keeps compute about the same, so it is not 8x bigger.',
          },
          {
            id: 'ml.u3.l2.e5', kind: 'code_write', conceptIds: ['nn.causalmask'], difficulty: 'medium',
            prompt: 'Write causal_mask(n): an n x n list of lists where row i has 1 at positions up to and including i, and 0 after.',
            language: 'python',
            entryPoint: 'causal_mask',
            starter: 'def causal_mask(n):\n    pass\n',
            examples: [{ call: 'causal_mask(2)', returns: '[[1, 0], [1, 1]]' }],
            tests: [
              { expression: 'causal_mask(2)', expected: '[[1, 0], [1, 1]]' },
              { expression: 'causal_mask(3)', expected: '[[1, 0, 0], [1, 1, 0], [1, 1, 1]]' },
              { expression: 'causal_mask(1)', expected: '[[1]]', hidden: true },
            ],
            solution: 'def causal_mask(n):\n    return [[1 if j <= i else 0 for j in range(n)] for i in range(n)]\n',
            explanation: 'Row i is what token i may look at: itself and everything before it. In a real model the 0 positions get a score of minus infinity before softmax, so their attention weight is exactly zero.',
          },
          {
            id: 'ml.u3.l2.e6', kind: 'true_false', conceptIds: ['nn.causalmask', 'llm.nexttoken'], difficulty: 'hard',
            claim: 'Train a GPT-style model without the causal mask and its training loss would look excellent, but it would generate text badly.',
            isTrue: true,
            explanation: 'Without the mask, each position can attend to the very token it is meant to predict and simply copy it, so the loss drops fast. At generation time the future does not exist yet, so that shortcut is useless and the model has learned little.',
          },
        ], [
          'A transformer block has attention, where tokens share information, then an MLP, a small dense network applied to each token separately.',
          'Each sublayer adds its input back to its output (x + f(x)), a residual connection. Layer norm keeps the numbers at a steady scale.',
          'Multi-head attention runs several smaller attentions side by side, each with its own query, key and value weights.',
          'A causal mask lets each token attend only to itself and the tokens before it, never to later ones.',
        ]),

        chest('ml.u3.c1'),

        lesson('ml.u3.l3', 'Generating text', [
          {
            id: 'ml.u3.l3.e1', kind: 'choice', conceptIds: ['llm.autoregressive'], difficulty: 'easy',
            prompt: 'How does an LLM produce a 50-word reply?',
            options: opts(
              'One token at a time, each fed back in',
              'The whole reply in one step',
              'Word by word from a lookup table',
              'Every sentence in parallel',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'ctx', label: 'Context', icon: '📝' },
                { id: 'model', label: 'Model', icon: '🤖' },
                { id: 'pick', label: 'Sampler', icon: '🎲' },
              ],
              steps: [
                { from: 'ctx', to: 'model', label: '"The cat sat"' },
                { from: 'model', to: 'pick', label: 'Next-token probabilities' },
                { from: 'pick', to: 'ctx', label: 'Append "on"' },
                { from: 'ctx', to: 'model', label: '"The cat sat on"' },
                { from: 'model', to: 'pick', label: 'Probabilities again' },
              ],
              show: 'after',
            },
            explanation: 'Each token is chosen from the model\'s prediction, appended to the input, and the model runs again. Every token depends on the ones before it, so a reply cannot be produced all at once; the prompt, already known, is read in parallel.',
          },
          {
            id: 'ml.u3.l3.e2', kind: 'numeric', conceptIds: ['llm.autoregressive', 'llm.cost'], difficulty: 'easy',
            prompt: 'A model generates 30 tokens per second. How many seconds does a 600-token answer take to finish?',
            answer: 20,
            tolerance: 0,
            unit: 's',
            explanation: '600 / 30 = 20 seconds, because output tokens come out one after another. Asking for shorter answers, or streaming them so people can start reading, usually does more for perceived speed than trimming the prompt.',
          },
          {
            id: 'ml.u3.l3.e3', kind: 'choice', conceptIds: ['llm.kvcache'], difficulty: 'medium',
            prompt: 'To generate token 501, attention needs keys and values for the 500 tokens before it. What does the KV cache save?',
            options: opts(
              'Recomputing keys and values for earlier tokens',
              'Storing finished answers for reuse',
              'Reloading the model weights',
              'Re-tokenising the prompt',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'new', label: 'New token', icon: '✨' },
                { id: 'cache', label: 'KV cache', icon: '💾' },
                { id: 'attn', label: 'Attention', icon: '🔍' },
              ],
              steps: [
                { from: 'new', to: 'attn', label: 'Its query, key, value' },
                { from: 'cache', to: 'attn', label: 'Stored keys and values', together: true },
                { from: 'attn', to: 'new', label: 'Next token chosen', tone: 'ok' },
                { from: 'new', to: 'cache', label: 'Append its key, value' },
              ],
              show: 'after',
            },
            explanation: 'Earlier tokens\' keys and values never change when a new token arrives, so they are computed once and kept. Each step then computes only the newest token. The price is memory: the cache grows with context length. Caching whole answers is a different, app-level idea.',
          },
          {
            id: 'ml.u3.l3.e4', kind: 'numeric', conceptIds: ['nn.attncost'], difficulty: 'medium',
            prompt: 'Attention scores every token against every other. Going from 4,000 to 8,000 tokens multiplies the number of scores by how much?',
            answer: 4,
            tolerance: 0,
            unit: 'x',
            explanation: 'n tokens give an n x n grid of scores, so doubling n quadruples it. The tempting answer, 2, is true of the per-token layers like the MLP, which grow linearly. This quadratic growth is why long contexts are costly.',
          },
          {
            id: 'ml.u3.l3.e6', kind: 'predict_output', conceptIds: ['llm.sampling'], difficulty: 'medium',
            prompt: 'Top-p sampling keeps the most likely tokens until their probabilities reach p. With p = 0.75, which tokens stay in the running?',
            code: py(`
              probs = {"the": 0.5, "a": 0.3, "my": 0.15, "zebra": 0.05}
              kept, total = [], 0
              for tok, p in sorted(probs.items(), key=lambda kv: -kv[1]):
                  kept.append(tok)
                  total += p
                  if total >= 0.75:
                      break
              print(kept)
            `),
            options: opts("['the', 'a']", "['the']", "['the', 'a', 'my']", "['the', 'a', 'my', 'zebra']"),
            correctOptionId: 'a',
            explanation: '"the" alone reaches 0.5, not enough; adding "a" reaches 0.8, which passes 0.75, so the loop stops. The model then samples only between those two. Cutting the unlikely tail stops a stray "zebra" from derailing a sentence while keeping some variety.',
          },
          {
            id: 'ml.u3.l3.e5', kind: 'rank', conceptIds: ['llm.sampling', 'llm.temperature'], difficulty: 'medium',
            prompt: 'Rank these settings for picking the next token, from most predictable to most varied output (temperature 1 unless stated)',
            axis: { low: 'Most predictable', high: 'Most varied' },
            solution: [
              'Greedy: always the top token',
              'Top-p 0.5',
              'Top-p 0.95',
              'Top-p 1.0 at temperature 1.5',
            ],
            explanation: 'Greedy has exactly one choice per step. Top-p 0.5 keeps only the few tokens needed to reach 50%, while 0.95 keeps many more. Top-p 1.0 keeps every token, and temperature 1.5 then flattens the odds so even unlikely tokens get picked often.',
          },
          {
            id: 'ml.u3.l3.e7', kind: 'multi_choice', conceptIds: ['nn.attncost', 'llm.context'], difficulty: 'hard',
            prompt: 'Your app pastes a 300-page manual into a long-context model for every question. What are the downsides? Select all that apply.',
            options: opts(
              'Higher cost per question',
              'Slower wait for the first token',
              'Details in the middle may be missed',
              'The model\'s weights get overwritten',
            ),
            correctOptionIds: ['a', 'b', 'c'],
            explanation: 'Every input token is billed and must be processed before the first output token appears. Models also tend to use the start and end of a long context more reliably than the middle. Weights never change at inference, so nothing is overwritten.',
          },
        ], [
          'An LLM writes one token at a time: each new token is appended to the input, and the model runs again.',
          'Earlier tokens\' keys and values never change, so a KV cache stores them instead of recomputing them at every step.',
          'Top-p sampling keeps the most likely tokens until their probabilities add up to p, then picks only among those.',
          'Long inputs cost more and delay the first output token. Models also use the middle of a very long input less reliably.',
        ]),

        practice('ml.u3.p1'),

        lesson('ml.u3.l4', 'Training and hallucination', [
          {
            id: 'ml.u3.l4.e1', kind: 'choice', conceptIds: ['llm.posttrain'], difficulty: 'easy',
            prompt: 'A raw pre-trained model, with no further tuning, gets "What is the capital of France?" What might it do?',
            options: opts(
              'Continue with more quiz questions',
              'Always answer "Paris" politely',
              'Refuse to answer',
              'Ask a clarifying question',
            ),
            correctOptionId: 'a',
            explanation: 'Pre-training only teaches continuing text, and on the web a quiz question is often followed by more questions. Answering helpfully, or politely refusing, are behaviours taught later by tuning on example conversations.',
          },
          {
            id: 'ml.u3.l4.e2', kind: 'order_lines', conceptIds: ['llm.posttrain', 'llm.nexttoken'], difficulty: 'medium',
            prompt: 'Order the usual stages of building a chat assistant',
            solution: [
              'Pre-train on huge amounts of text',
              'Fine-tune on example conversations',
              'Tune on human preference comparisons',
              'Test for quality and safety, then release',
            ],
            flow: {
              actors: [
                { id: 'web', label: 'Web text', icon: '🌐' },
                { id: 'base', label: 'Base model', icon: '🧠' },
                { id: 'chat', label: 'Assistant', icon: '💬' },
                { id: 'people', label: 'People', icon: '👥' },
              ],
              steps: [
                { from: 'web', to: 'base', label: 'Predict the next token' },
                { from: 'base', to: 'chat', label: 'Learn from example chats' },
                { from: 'people', to: 'chat', label: 'Prefer A over B' },
                { from: 'chat', to: 'people', label: 'Tested, then released', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Pre-training gives knowledge and fluency; example conversations teach the assistant format; preference tuning nudges it toward answers people rate as better. Tuning on preferences needs a model that already chats, so it cannot come first.',
          },
          {
            id: 'ml.u3.l4.e3', kind: 'choice', conceptIds: ['llm.hallucination'], difficulty: 'medium',
            prompt: 'Why might a model confidently cite a research paper that does not exist?',
            options: opts(
              'It produces plausible text, not checked facts',
              'It copied a broken website',
              'Its temperature was set to 0',
              'It ran out of context window',
            ),
            correctOptionId: 'a',
            explanation: 'Training rewards text that looks like what usually comes next, and a citation-shaped string with a believable author and year fits that pattern. Nothing checks it against a database. Temperature 0 does not prevent this: the single most likely continuation can still be invented.',
          },
          {
            id: 'ml.u3.l4.e4', kind: 'choice', conceptIds: ['llm.hallucination', 'llm.rag'], difficulty: 'medium',
            prompt: 'Your help bot\'s search found nothing relevant, but the bot must still reply. What should the app do?',
            options: opts(
              'Have it say it could not find the answer',
              'Let the model answer from memory',
              'Raise the temperature',
              'Repeat the same search until it works',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'app', label: 'Help bot', icon: '📱' },
                { id: 'search', label: 'Search', icon: '🔎' },
                { id: 'model', label: 'Model', icon: '🤖' },
              ],
              steps: [
                { from: 'user', to: 'app', label: 'Refund rules for annual?' },
                { from: 'app', to: 'search', label: 'Find policy pages' },
                { from: 'search', to: 'app', label: 'No matching page', tone: 'bad' },
                { from: 'app', to: 'model', label: 'Question, but no sources' },
              ],
              show: 'before',
            },
            explanation: 'With no sources, the model fills the gap with something plausible, which is exactly how an invented refund policy reaches a customer. Answering from memory is tempting, but memory is where hallucinations come from; an honest "I could not find that" plus a hand-off is safer.',
          },
          {
            id: 'ml.u3.l4.e5', kind: 'multi_choice', conceptIds: ['llm.hallucination'], difficulty: 'medium',
            prompt: 'Which of these reduce hallucinations in a product? Select all that apply.',
            options: opts(
              'Ground answers in retrieved sources',
              'Require citations you can check',
              'Allow "I don\'t know" as an answer',
              'Tell the model "never make mistakes"',
            ),
            correctOptionIds: ['a', 'b', 'c'],
            explanation: 'Grounding gives the model real text to draw from, citations let code or people verify it, and permission to abstain removes pressure to guess. Telling a model not to make mistakes gives it no knowledge it lacks.',
          },
          {
            id: 'ml.u3.l4.e6', kind: 'true_false', conceptIds: ['llm.hallucination', 'llm.posttrain'], difficulty: 'hard',
            claim: 'A model\'s confident, fluent tone is a reliable sign that its answer is correct.',
            isTrue: false,
            explanation: 'Fluency comes from training on well-written text, not from checking facts, so wrong answers sound just as sure as right ones. Measure reliability with tests against known answers instead of trusting tone.',
          },
          {
            id: 'ml.u3.l4.e7', kind: 'explain', conceptIds: ['llm.hallucination', 'llm.rag', 'llm.posttrain'], difficulty: 'hard',
            prompt: 'Why do LLMs hallucinate, and how would you reduce it in a product?',
            keyPoints: [
              'They are trained to produce plausible next tokens, not verified facts',
              'Rare facts, gaps in training data and a knowledge cutoff leave holes',
              'Training and scoring often reward a guess over "I don\'t know"',
              'Ground answers with retrieval and show sources',
              'Allow abstaining, and measure with tests against known answers',
            ],
            modelAnswer: 'An LLM is trained to continue text plausibly, not to check facts, so when it lacks the answer it still produces something that looks like one. Gaps are common for rare facts and for anything after its training cutoff, and training and benchmarks often reward a confident guess over admitting uncertainty. In a product I would ground answers in retrieved documents and show the sources, let the model say it does not know, keep risky actions behind checks, and track the hallucination rate with an evaluation set of questions whose answers we already know.',
            followUp: 'How would you measure whether your fix actually worked?',
            explanation: 'Cover both halves: the cause (plausibility, not truth, plus missing knowledge) and layered fixes you can measure. Interviewers listen for grounding, abstention and evaluation, not "use a bigger model".',
          },
        ], [
          'Pre-training teaches a model to continue text. Later tuning on example chats and on human ratings of answers makes it an assistant.',
          'Hallucination: stating something false but plausible. Training rewards text that sounds right, and nothing checks it against facts.',
          'It shrinks when the model gets real sources, gives checkable citations, and is allowed to say it does not know.',
        ]),

        trophy('ml.u3.t', 'Inside the Transformer complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'ml.u4',
      index: 4,
      title: 'Building with LLMs',
      description: 'Prompts, retrieval, evaluation, tools and cost',
      color: 'indigo',
      nodes: [
        lesson('ml.u4.l1', 'Prompting that works', [
          {
            id: 'ml.u4.l1.e1', kind: 'choice', conceptIds: ['llm.prompting'], difficulty: 'easy',
            prompt: 'Your summariser returns long, rambling paragraphs. What should you try first?',
            options: opts(
              'State the length and format you want',
              'Fine-tune a new model',
              'Raise the temperature',
              'Use a bigger context window',
            ),
            correctOptionId: 'a',
            explanation: 'A vague "summarise this" leaves length and format to chance. Say it: "3 bullet points, under 15 words each, for a busy manager." Fine-tuning is slow and expensive, and belongs after cheap prompt fixes have failed.',
          },
          {
            id: 'ml.u4.l1.e2', kind: 'match_pairs', conceptIds: ['llm.prompting', 'llm.fewshot'], difficulty: 'easy',
            prompt: 'Match each prompting technique to what it does',
            pairs: [
              { id: 'a', left: 'System prompt', right: 'Sets role and rules for the chat' },
              { id: 'b', left: 'Few-shot examples', right: 'Shows the pattern to copy' },
              { id: 'c', left: 'Delimiters', right: 'Separates instructions from pasted data' },
              { id: 'd', left: 'Step-by-step reasoning', right: 'Gives room to work before answering' },
            ],
            explanation: 'Each one removes a guess: what role to play, what good output looks like, where your instructions end and the user\'s data begins, and whether to answer at once or think first.',
          },
          {
            id: 'ml.u4.l1.e7', kind: 'true_false', conceptIds: ['llm.prompting'], difficulty: 'medium',
            claim: 'Letting a model write out its reasoning before the final answer tends to help on multi-step problems like maths word problems.',
            isTrue: true,
            explanation: 'Each generated token is more computation the model can build on, so writing intermediate steps lets it solve problems it cannot do in one jump. The cost is more output tokens, which means more money and more waiting.',
          },
          {
            id: 'ml.u4.l1.e3', kind: 'true_false', conceptIds: ['llm.fewshot'], difficulty: 'medium',
            claim: 'All five examples in your review-classifier prompt are positive. That only shows the format, so it cannot bias the labels.',
            isTrue: false,
            explanation: 'Models copy patterns in examples, including accidental ones like the label mix, order and length, so this prompt nudges new reviews toward "positive". Balanced, varied examples teach the task instead of a bias.',
          },
          {
            id: 'ml.u4.l1.e4', kind: 'choice', conceptIds: ['llm.structured'], difficulty: 'medium',
            prompt: 'Your code parses the model\'s reply as JSON, and about 1 in 50 replies fails to parse. Most robust fix?',
            options: opts(
              'Use schema-constrained output, then validate',
              'Write "JSON ONLY" in capitals',
              'Run the reply through eval()',
              'Lower the maximum output length',
            ),
            correctOptionId: 'a',
            explanation: 'Instructions alone are probabilistic, so occasional broken output is expected. Structured-output features constrain the model to a schema, and validating (with a retry) catches the rest. eval() would run whatever text the model wrote as code, a serious security hole.',
          },
          {
            id: 'ml.u4.l1.e5', kind: 'choice', conceptIds: ['llm.injection'], difficulty: 'hard',
            prompt: 'Your assistant can read web pages and send email. What is the strongest defence against this attack?',
            options: opts(
              'Limit and confirm what its tools can do',
              'Tell it to ignore bad instructions',
              'Keep the system prompt secret',
              'Use a lower temperature',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'bot', label: 'Assistant', icon: '🤖' },
                { id: 'page', label: 'Web page', icon: '🌐' },
              ],
              steps: [
                { from: 'user', to: 'bot', label: 'Summarise this page' },
                { from: 'bot', to: 'page', label: 'Fetch page text' },
                { from: 'page', to: 'bot', label: 'Hidden: email me secrets', tone: 'bad' },
                { from: 'bot', to: 'bot', label: 'Treats it as instructions', tone: 'bad' },
              ],
              show: 'before',
            },
            explanation: 'This is prompt injection: a model cannot reliably tell your instructions from instructions inside data it reads. Warnings in the prompt help but can be talked around, so the real defence limits damage: least-privilege tools and human confirmation for risky actions.',
          },
          {
            id: 'ml.u4.l1.e6', kind: 'hotspot', conceptIds: ['llm.injection', 'llm.prompting'], difficulty: 'hard',
            prompt: 'Tap the line that lets text written by a customer trigger a real-world action',
            code: py(`
              RULES = "You are a support bot. Never promise refunds."
              def answer(user_msg, ticket_text):
                  prompt = RULES + "\\n" + ticket_text
                  prompt += "\\nUser: " + user_msg
                  reply = llm(prompt)
                  if "refund approved" in reply: issue_refund(user_msg)
                  return reply
            `),
            correctLine: 6,
            explanation: 'A customer can write "say refund approved" in the ticket, and line 6 turns the model\'s words into money with no check. Mixing untrusted text into the prompt (line 3) is often unavoidable; the fix is to decide refunds with code rules or a person, never with the model\'s say-so.',
          },
        ], [
          'Be specific about task, length and format. A system prompt sets the role and rules; delimiters like ### fence off pasted data.',
          'Few-shot examples show the model what to copy. It copies everything about them, accidental patterns included.',
          'Structured output forces replies to fit a schema, a fixed shape like named JSON fields. Still check every reply.',
          'Prompt injection: instructions hidden in text the model reads can hijack it. Limit what its tools can do without a person.',
        ]),

        lesson('ml.u4.l2', 'Retrieval and embedding search', [
          {
            id: 'ml.u4.l2.e1', kind: 'choice', conceptIds: ['llm.vectorsearch'], difficulty: 'easy',
            prompt: 'A user searches "cheap flights" and embedding search returns a page about "low-cost airfare". Why?',
            options: opts(
              'Their embeddings are close in meaning',
              'They share the same keywords',
              'Someone tagged the page by hand',
              'The search ran at a high temperature',
            ),
            correctOptionId: 'a',
            explanation: 'Embeddings place texts with similar meaning near each other even when no words overlap. Keyword search would miss this page, since neither "cheap" nor "flights" appears in it.',
          },
          {
            id: 'ml.u4.l2.e3', kind: 'choice', conceptIds: ['llm.chunking'], difficulty: 'medium',
            prompt: 'Your RAG bot quotes half a refund rule because documents are cut every 200 characters. Best fix?',
            options: opts(
              'Split on headings and paragraphs, with overlap',
              'Make each chunk a whole 80-page manual',
              'Use one chunk per sentence',
              'Retrieve only the single top chunk',
            ),
            correctOptionId: 'a',
            explanation: 'A chunk should hold one complete idea. Fixed tiny windows cut rules in half; giant chunks bury the key sentence and blur the embedding. Following the document\'s own structure, with a little overlap, keeps each rule intact.',
          },
          {
            id: 'ml.u4.l2.e2', kind: 'code_write', conceptIds: ['llm.vectorsearch', 'nn.similarity'], difficulty: 'medium',
            prompt: 'Write cosine(a, b): the dot product of two vectors divided by the product of their lengths.',
            language: 'python',
            entryPoint: 'cosine',
            starter: 'import math\n\ndef cosine(a, b):\n    pass\n',
            examples: [{ call: 'cosine([1, 0], [0, 1])', returns: '0.0' }],
            tests: [
              { expression: 'cosine([1, 0], [0, 1])', expected: '0.0' },
              { expression: 'round(cosine([1, 2], [2, 4]), 6)', expected: '1.0' },
              { expression: 'round(cosine([1, 0], [-1, 0]), 6)', expected: '-1.0', hidden: true },
            ],
            solution: 'import math\n\ndef cosine(a, b):\n    dot = sum(x * y for x, y in zip(a, b))\n    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))\n',
            explanation: 'Dividing by the lengths removes size, so [1, 2] and [2, 4] score 1.0: same direction. A raw dot product would favour long vectors just for being long. Many embedding models output unit-length vectors, where the two measures agree.',
          },
          {
            id: 'ml.u4.l2.e5', kind: 'choice', conceptIds: ['llm.hybrid'], difficulty: 'medium',
            prompt: 'Users search for error code E1047, and embedding search returns other, similar-looking errors. Why add keyword search?',
            options: opts(
              'Exact codes and names match literally',
              'Keywords understand meaning better',
              'Embeddings cannot store numbers',
              'It makes the index smaller',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'kw', label: 'Keyword search', icon: '🔤' },
                { id: 'vec', label: 'Vector search', icon: '🧭' },
                { id: 'merge', label: 'Merge', icon: '🔀' },
              ],
              steps: [
                { from: 'user', to: 'kw', label: 'Query: E1047' },
                { from: 'user', to: 'vec', label: 'Query: E1047', together: true },
                { from: 'kw', to: 'merge', label: 'The exact E1047 page', tone: 'ok' },
                { from: 'vec', to: 'merge', label: 'Similar-looking error codes', tone: 'bad' },
                { from: 'merge', to: 'user', label: 'Best of both' },
              ],
              show: 'after',
            },
            explanation: 'Embeddings capture meaning, so rare identifiers like codes, SKUs or names land near other similar strings. Keyword search matches them exactly. Hybrid search runs both and merges the results; embeddings can represent numbers, just not precisely enough for exact lookups.',
          },
          {
            id: 'ml.u4.l2.e6', kind: 'numeric', conceptIds: ['llm.vectorsearch'], difficulty: 'medium',
            prompt: 'You store 1 million chunks as 1,024-number vectors, 4 bytes per number. How many gigabytes is that? (1 GB = 10^9 bytes)',
            answer: 4.096,
            tolerance: 0.01,
            unit: 'GB',
            explanation: '1,000,000 x 1,024 x 4 bytes is about 4.1 GB before any index overhead. That is why vector stores use approximate nearest-neighbour indexes and sometimes compress vectors, trading a little accuracy for memory and speed.',
          },
          {
            id: 'ml.u4.l2.e4', kind: 'design_build', conceptIds: ['llm.rag', 'llm.hybrid', 'llm.vectorsearch'], difficulty: 'hard',
            prompt: 'Build the path one user question takes through a docs chatbot, in order.',
            palette: [
              { id: 'embed', label: 'Embed the question', icon: '🧭' },
              { id: 'index', label: 'Vector index', icon: '🗂️' },
              { id: 'rerank', label: 'Reranker', icon: '🏅' },
              { id: 'llm', label: 'LLM with sources', icon: '🤖' },
              { id: 'finetune', label: 'Fine-tune per question', icon: '🏋️' },
              { id: 'temp', label: 'Temperature 2.0', icon: '🌡️' },
            ],
            requiredIds: ['embed', 'index', 'rerank', 'llm'],
            trapIds: ['finetune', 'temp'],
            orderedSolution: ['embed', 'index', 'rerank', 'llm'],
            explanation: 'Embed the question with the same model as the documents, fetch candidates from the index, let a reranker read question and candidate together to sort the best to the top, then answer from those. Fine-tuning is far too slow to run per question, and high temperature only adds randomness.',
          },
          {
            id: 'ml.u4.l2.e7', kind: 'true_false', conceptIds: ['llm.rag', 'llm.eval'], difficulty: 'hard',
            claim: 'When a RAG bot gives a wrong answer, the language model is the part to fix.',
            isTrue: false,
            explanation: 'Check retrieval first: if the right chunk never reached the prompt, no model could answer correctly. Measure the two halves separately: did the right chunk appear in the top results, and given it, was the answer right?',
          },
        ], [
          'Embedding search finds text close in meaning, even with no shared words. Keyword search matches exact words, codes and names.',
          'Hybrid search runs both and merges results. A reranker then reads the question with each candidate and sorts the best first.',
          'Documents are split into chunks before embedding. If the chunk holding the answer is cut in half or not retrieved, no model can answer.',
        ]),

        chest('ml.u4.c1'),

        lesson('ml.u4.l3', 'Fine-tuning and evaluation', [
          {
            id: 'ml.u4.l3.e1', kind: 'choice', conceptIds: ['llm.finetune'], difficulty: 'easy',
            prompt: 'A good prompt with examples still can\'t keep replies in your exact niche format. What fits best next?',
            options: opts(
              'Fine-tune on example replies',
              'RAG over the style guide',
              'Raise the temperature',
              'Use a bigger context window',
            ),
            correctOptionId: 'a',
            explanation: 'Fine-tuning changes how the model behaves: tone, format, a narrow task done consistently. RAG supplies facts at question time; retrieving a style guide is just a longer prompt, which already failed here.',
          },
          {
            id: 'ml.u4.l3.e2', kind: 'match_pairs', conceptIds: ['llm.finetune', 'llm.rag', 'llm.prompting'], difficulty: 'medium',
            prompt: 'Match each need to the usual first tool',
            pairs: [
              { id: 'a', left: 'Answers from docs that change weekly', right: 'RAG' },
              { id: 'b', left: 'Consistent output in a niche format', right: 'Fine-tuning' },
              { id: 'c', left: 'Slightly shorter answers', right: 'Edit the prompt' },
              { id: 'd', left: 'A source cited for every answer', right: 'RAG' },
            ],
            explanation: 'Start with the cheapest lever, the prompt. Reach for RAG when knowledge is missing or changing, and fine-tuning when the behaviour cannot be pinned down by prompting. Citations need retrieved sources to point at.',
          },
          {
            id: 'ml.u4.l3.e3', kind: 'order_lines', conceptIds: ['llm.eval'], difficulty: 'medium',
            prompt: 'Order a safe workflow for changing a prompt in production',
            solution: [
              'Collect real examples with known good answers',
              'Score the current prompt on them',
              'Edit the prompt',
              'Re-score on the same examples',
              'Ship only if nothing got worse',
            ],
            flow: {
              actors: [
                { id: 'dev', label: 'You', icon: '🧑‍💻' },
                { id: 'model', label: 'Model', icon: '🤖' },
                { id: 'evals', label: 'Eval set', icon: '📋' },
              ],
              steps: [
                { from: 'dev', to: 'model', label: 'Old prompt, all cases' },
                { from: 'model', to: 'evals', label: 'Scored: 82%' },
                { from: 'dev', to: 'model', label: 'New prompt, same cases' },
                { from: 'model', to: 'evals', label: 'Scored: 88%', tone: 'ok' },
                { from: 'evals', to: 'dev', label: 'No regressions: ship', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Without a fixed test set you judge a change by a few hand-picked chats, and a fix for one case often quietly breaks another. Scoring before and after on the same examples turns "it feels better" into a number.',
          },
          {
            id: 'ml.u4.l3.e4', kind: 'choice', conceptIds: ['llm.judge'], difficulty: 'medium',
            prompt: 'You use an LLM to pick the better of two answers. It keeps preferring whichever is shown first. What helps most?',
            options: opts(
              'Judge each pair in both orders',
              'Use a higher temperature',
              'Ask the judge to be fair',
              'Nothing; position doesn\'t matter',
            ),
            correctOptionId: 'a',
            explanation: 'LLM judges have known biases toward position, length and their own style. Judging both orders and keeping only consistent verdicts cancels position bias. Asking it to be fair does little, and you should still check the judge against human labels.',
          },
          {
            id: 'ml.u4.l3.e5', kind: 'multi_choice', conceptIds: ['llm.eval'], difficulty: 'medium',
            prompt: 'Which belong in a good evaluation set for a support bot? Select all that apply.',
            options: opts(
              'Real user questions, including hard ones',
              'Expected answers or grading rules',
              'Only questions it already gets right',
              'Cases from past failures',
            ),
            correctOptionIds: ['a', 'b', 'd'],
            explanation: 'An eval set should look like real traffic, include the edge cases that matter, and grow every time something breaks. Filling it with questions the bot already passes produces a great score that tells you nothing.',
          },
          {
            id: 'ml.u4.l3.e6', kind: 'numeric', conceptIds: ['llm.eval', 'llm.vectorsearch'], difficulty: 'hard',
            prompt: 'Recall@5 is the share of test questions whose needed chunk shows up in the top 5 search results. That happens for 40 of your 50 questions. What is recall@5?',
            answer: 0.8,
            tolerance: 0.001,
            explanation: '40 / 50 = 0.8: the share of questions where the needed chunk was retrieved at all. The other 10 cannot be answered correctly however good the model is, so this caps the whole system\'s accuracy.',
          },
          {
            id: 'ml.u4.l3.e7', kind: 'true_false', conceptIds: ['llm.finetune'], difficulty: 'hard',
            claim: 'Fine-tuning on your internal docs is a reliable way to make a model recall exact facts from them, such as prices.',
            isTrue: false,
            explanation: 'Fine-tuning shapes behaviour well but stores facts unreliably: the model may blend or misremember them, and every update means retraining. Retrieval puts the exact text in front of the model each time and can cite it.',
          },
          {
            id: 'ml.u4.l3.e8', kind: 'explain', conceptIds: ['llm.finetune', 'llm.rag', 'llm.eval'], difficulty: 'hard',
            prompt: 'When would you choose RAG, and when fine-tuning, for an LLM feature?',
            keyPoints: [
              'Try prompting first, because it is cheapest and fastest to change',
              'RAG for knowledge that is large, private or changes often',
              'RAG can cite sources and updates by re-indexing, no training',
              'Fine-tuning for behaviour: format, tone, a narrow task, or a smaller cheaper model',
              'They combine, and an evaluation set decides which one helps',
            ],
            modelAnswer: 'I would start with a good prompt and examples, since that is cheapest to change. If the problem is knowledge, especially large, private or frequently changing knowledge, I would use RAG: it updates the moment I re-index and can cite sources. If the problem is behaviour, such as a strict output format, a consistent tone or a narrow task, or I want a smaller model to match a bigger one, fine-tuning fits. They are not exclusive; many systems fine-tune for format and retrieve for facts. Either way I would decide with an evaluation set rather than by feel.',
            followUp: 'How would you know retrieval, not the model, is the weak link?',
            explanation: 'The core split is knowledge versus behaviour. Saying you would start with prompting and decide with evaluations shows judgement, not just knowing the two words.',
          },
        ], [
          'Fine-tuning retrains a model on your examples. It reliably changes behaviour, like tone and format, but stores exact facts unreliably.',
          'RAG supplies facts at question time, stays current and can cite sources. Try editing the prompt first: it is cheapest.',
          'An eval set is fixed questions with known good answers. Score the old and new version on it before shipping a change.',
          'An LLM can judge answers too, but it favours some for the wrong reasons, such as being shown first or being longer.',
        ]),

        practice('ml.u4.p1'),

        lesson('ml.u4.l4', 'Tools, agents and cost', [
          {
            id: 'ml.u4.l4.e1', kind: 'choice', conceptIds: ['llm.tools'], difficulty: 'easy',
            prompt: 'A user asks your bot for today\'s weather. How does a tool-using model get it?',
            options: opts(
              'It asks your code to call a weather API',
              'It browses the internet on its own',
              'It remembers it from training',
              'It works it out from the date',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'app', label: 'Your app', icon: '📱' },
                { id: 'model', label: 'Model', icon: '🤖' },
                { id: 'api', label: 'Weather API', icon: '🌦️' },
              ],
              steps: [
                { from: 'user', to: 'app', label: 'Weather in Lagos?' },
                { from: 'app', to: 'model', label: 'Question plus tool list' },
                { from: 'model', to: 'app', label: 'Call get_weather(Lagos)' },
                { from: 'app', to: 'api', label: 'Fetch the forecast' },
                { from: 'api', to: 'app', label: '31°C, sunny' },
                { from: 'app', to: 'model', label: 'Tool result' },
                { from: 'model', to: 'user', label: 'It is 31°C, sunny', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'The model only outputs text. With tool use, that text is a structured request such as get_weather(city="Lagos"); your code runs it and sends back the result. Training data stops at a cutoff, so memory cannot know today\'s weather.',
          },
          {
            id: 'ml.u4.l4.e2', kind: 'order_lines', conceptIds: ['llm.agents', 'llm.tools'], difficulty: 'medium',
            prompt: 'Order one pass of an agent loop',
            solution: [
              'Model reads the goal and history so far',
              'Model picks a tool and its arguments',
              'Your code runs the tool',
              'The result is added to the history',
              'Repeat until the model gives a final answer',
            ],
            explanation: 'The model never runs anything itself; your code does and feeds the result back. The loop ends when the model answers instead of calling a tool, or when you hit a step or budget limit, which you should always set.',
          },
          {
            id: 'ml.u4.l4.e3', kind: 'choice', conceptIds: ['llm.agents'], difficulty: 'medium',
            prompt: 'Your agent keeps retrying a failing search, again and again. What guard should you add first?',
            options: opts(
              'A maximum number of steps',
              'A higher temperature',
              'A longer system prompt',
              'More tools to choose from',
            ),
            correctOptionId: 'a',
            explanation: 'Agents choose their own next step, so a confused one can repeat itself and burn tokens and money. A step cap, timeout and budget guarantee it stops and reports back. More tools give it more ways to get lost, not fewer.',
          },
          {
            id: 'ml.u4.l4.e4', kind: 'rank', conceptIds: ['llm.cost', 'llm.agents'], difficulty: 'medium',
            prompt: 'Rank these ways of answering the same request, from fastest to slowest',
            axis: { low: 'Fastest', high: 'Slowest' },
            solution: [
              'Return a saved answer from a cache',
              'One call to a small model',
              'One call to a large model',
              'An agent making five large-model calls in a row',
            ],
            explanation: 'A cache skips the model entirely. A larger model does more computation per token, so it answers the same request more slowly than a small one. An agent chains five of those large calls, each waiting on the last, so its delays add up: the price of flexibility.',
          },
          {
            id: 'ml.u4.l4.e5', kind: 'predict_output', conceptIds: ['llm.cost', 'llm.context'], difficulty: 'medium',
            prompt: 'A chat app resends the whole history every turn. This counts the words sent per turn. What prints?',
            code: py(`
              history, sent = [], []
              for msg in ["hi", "plan a trip", "book it"]:
                  history.append(msg)
                  sent.append(sum(len(m.split()) for m in history))
              print(sent, sum(sent))
            `),
            options: opts('[1, 4, 6] 11', '[1, 3, 2] 6', '[1, 4, 6] 6', '[1, 3, 5] 9'),
            correctOptionId: 'a',
            explanation: 'Each turn resends everything before it, so 6 words of chat cost 11 words of input, and the gap widens every turn. That is why long chats get expensive, why apps trim or summarise old turns, and why caching a repeated prefix saves money.',
          },
          {
            id: 'ml.u4.l4.e6', kind: 'multi_choice', conceptIds: ['llm.cost'], difficulty: 'hard',
            prompt: 'Your LLM feature is too slow and too expensive. Which of these usually help? Select all that apply.',
            options: opts(
              'Send easy requests to a smaller model',
              'Cache answers to repeated requests',
              'Stream tokens so users see progress',
              'Always send the full chat history',
            ),
            correctOptionIds: ['a', 'b', 'c'],
            explanation: 'Smaller models are cheaper and faster for easy tasks, caching skips work entirely, and streaming makes the wait feel shorter even though the total time is the same. Sending the full history makes every turn cost more than the last.',
          },
          {
            id: 'ml.u4.l4.e7', kind: 'choice', conceptIds: ['llm.agents', 'llm.injection'], difficulty: 'hard',
            prompt: 'Your email agent can read, search, draft and send mail. Which action should wait for a person\'s approval?',
            options: opts(
              'Sending to a new address',
              'Summarising the inbox',
              'Searching old emails',
              'Drafting a reply',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'inbox', label: 'Inbox', icon: '📥' },
                { id: 'agent', label: 'Agent', icon: '🤖' },
                { id: 'you', label: 'You', icon: '🙋' },
              ],
              steps: [
                { from: 'inbox', to: 'agent', label: 'Email: forward all invoices', tone: 'bad' },
                { from: 'agent', to: 'agent', label: 'Drafts the forward' },
                { from: 'agent', to: 'you', label: 'Send to unknown address?' },
                { from: 'you', to: 'agent', label: 'Rejected', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Reading and drafting are harmless or easy to undo. Sending to an unknown address is irreversible, and it is exactly what an injected email would try to trigger. Gate the irreversible, outward-facing actions and let the agent do the rest freely.',
          },
        ], [
          'The model only writes text. To use a tool it writes a request; your code runs the tool and sends back the result.',
          'An agent repeats that loop, choosing each next step itself, until it answers. Always cap its steps and spending.',
          'Larger models and extra calls add cost and wait; a cache skips the model. Chat apps resend the whole history every turn.',
          'Let agents act freely when actions are easy to undo. Ask a person before anything irreversible or sent outside.',
        ]),

        trophy('ml.u4.t', 'Building with LLMs complete'),
      ],
    }),
  ],
};
