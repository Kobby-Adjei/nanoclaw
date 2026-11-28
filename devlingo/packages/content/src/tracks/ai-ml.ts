import type { Track } from '@devlingo/core';
import { chest, codeOpts, lesson, opts, practice, py, trophy, unit } from '../builders.js';

/**
 * AI and machine learning.
 *
 * The goal is intuition that survives an interview or a code review: why a
 * model overfits, why accuracy lies on imbalanced data, why attention is scaled.
 * Maths appears only where computing one number by hand makes the idea stick.
 */
export const aiMlTrack: Track = {
  id: 'ai-ml',
  title: 'AI & ML',
  subtitle: 'From loss functions to transformers and LLMs',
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
            explanation: 'The difference is the training signal: supervised learning has the right answer for each example, unsupervised has none, and reinforcement learning gets delayed rewards for actions rather than answers.',
          },
          {
            id: 'ml.u1.l1.e2', kind: 'choice', conceptIds: ['ml.task'], difficulty: 'easy',
            prompt: 'Predicting tomorrow\'s temperature in degrees is which kind of task?',
            options: opts('Regression', 'Classification', 'Clustering', 'Reinforcement learning'),
            correctOptionId: 'a',
            explanation: 'Regression predicts a continuous number. Predicting "hot / mild / cold" instead would be classification, because the output is one of a fixed set of categories.',
          },
          {
            id: 'ml.u1.l1.e3', kind: 'multi_choice', conceptIds: ['ml.task'], difficulty: 'easy',
            prompt: 'Which of these are classification tasks? Select all that apply.',
            options: opts(
              'Is this email spam?',
              'How many minutes until the bus arrives?',
              'Which digit is in this image?',
              'Is this transaction fraudulent?',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'Spam, digit and fraud all pick a category from a fixed set. Minutes until arrival is a continuous quantity, so it is regression -- even though you might round it.',
          },
          {
            id: 'ml.u1.l1.e4', kind: 'choice', conceptIds: ['ml.features'], difficulty: 'easy',
            prompt: 'A model predicts whether a loan defaults from income, age and debt. What is "defaults or not"?',
            options: opts('The label', 'A feature', 'A hyperparameter', 'The loss'),
            correctOptionId: 'a',
            explanation: 'Features are the inputs (income, age, debt); the label is the target the model learns to predict. At prediction time you have the features and need the label.',
          },
          {
            id: 'ml.u1.l1.e5', kind: 'true_false', conceptIds: ['ml.paradigms'], difficulty: 'medium',
            claim: 'A large language model\'s pre-training is a form of supervised learning, even though nobody labels the text.',
            isTrue: true,
            explanation: 'It is self-supervised: the labels come from the data itself. Every position in the text supplies a target -- the next token -- so the internet becomes billions of labelled examples for free.',
          },
        ]),

        lesson('ml.u1.l2', 'Loss and gradient descent', [
          {
            id: 'ml.u1.l2.e1', kind: 'numeric', conceptIds: ['ml.mse', 'ml.loss'], difficulty: 'medium',
            prompt: 'Predictions are [2, 4] and the true values are [3, 6]. What is the mean squared error?',
            answer: 2.5,
            tolerance: 0.001,
            explanation: 'Errors are -1 and -2. Squared: 1 and 4. Mean: (1 + 4) / 2 = 2.5. Squaring makes every error positive and punishes big misses much more than small ones.',
            hint: 'Square each error, then average.',
          },
          {
            id: 'ml.u1.l2.e2', kind: 'numeric', conceptIds: ['ml.gd', 'ml.lr'], difficulty: 'medium',
            prompt: 'A weight is w = 5.0, its gradient is 2.0, and the learning rate is 0.1. What is w after one gradient descent step?',
            answer: 4.8,
            tolerance: 0.001,
            explanation: 'w_new = w - lr x gradient = 5.0 - 0.1 x 2.0 = 4.8. You step against the gradient, because the gradient points in the direction the loss increases fastest.',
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
            explanation: 'You cannot compute a loss without predictions, or gradients without a loss. The update uses those gradients, then the loop repeats on the next batch.',
          },
          {
            id: 'ml.u1.l2.e4', kind: 'match_pairs', conceptIds: ['ml.lr'], difficulty: 'medium',
            prompt: 'Match each learning rate to its symptom',
            pairs: [
              { id: 'a', left: 'Far too high', right: 'Loss explodes or bounces around' },
              { id: 'b', left: 'Far too low', right: 'Loss falls painfully slowly' },
              { id: 'c', left: 'About right', right: 'Loss falls steadily, then flattens' },
            ],
            explanation: 'A step that is too large overshoots the minimum and can diverge to NaN. One that is too small wastes compute. Schedules that start larger and decay get the benefit of both.',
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
            explanation: 'zip pairs each prediction with its target. Square each difference, sum them, divide by the count.',
          },
          {
            id: 'ml.u1.l2.e6', kind: 'true_false', conceptIds: ['ml.gd'], difficulty: 'hard',
            claim: 'Gradient descent is guaranteed to find the global minimum of a neural network\'s loss.',
            isTrue: false,
            explanation: 'Neural network losses are non-convex, so descent can settle in a local minimum or saddle region. In practice, in very high dimensions, most minima found are good enough -- but there is no guarantee.',
          },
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
              { id: 'b', left: 'Validation set', right: 'Tune hyperparameters, pick a model' },
              { id: 'c', left: 'Test set', right: 'One final, honest estimate' },
            ],
            explanation: 'If you tune against the test set, it quietly becomes a second validation set and its score stops being honest. Touch it once, at the end.',
          },
          {
            id: 'ml.u1.l3.e3', kind: 'multi_choice', conceptIds: ['ml.regularize', 'ml.overfit'], difficulty: 'medium',
            prompt: 'Which of these reduce overfitting? Select all that apply.',
            options: opts(
              'Collect more training data',
              'Add dropout',
              'Train for many more epochs',
              'Add L2 weight decay',
              'Stop early when validation loss rises',
            ),
            correctOptionIds: ['a', 'b', 'd', 'e'],
            explanation: 'More data, dropout, weight decay and early stopping all limit how much the model can memorise. Training longer does the opposite: past a point it is exactly how memorisation happens.',
          },
          {
            id: 'ml.u1.l3.e4', kind: 'match_pairs', conceptIds: ['ml.biasvar'], difficulty: 'hard',
            prompt: 'Match each model to its likely problem',
            pairs: [
              { id: 'a', left: 'Straight line through curved data', right: 'High bias' },
              { id: 'b', left: 'Degree-20 polynomial on 15 points', right: 'High variance' },
              { id: 'c', left: 'Train and validation both poor', right: 'High bias' },
              { id: 'd', left: 'Great on train, poor on validation', right: 'High variance' },
            ],
            explanation: 'Bias is error from a model too simple to fit the pattern. Variance is error from a model so flexible it fits the noise. Adding capacity lowers bias and raises variance -- that tension is the trade-off.',
          },
          {
            id: 'ml.u1.l3.e5', kind: 'hotspot', conceptIds: ['ml.leakage', 'ml.splits'], difficulty: 'hard',
            prompt: 'Tap the line that leaks test information into training',
            code: py(`
              X, y = load_data()
              scaler = StandardScaler()
              X = scaler.fit_transform(X)
              X_train, X_test, y_train, y_test = train_test_split(X, y)
              model.fit(X_train, y_train)
              print(model.score(X_test, y_test))
            `),
            correctLine: 3,
            explanation: 'The scaler learns its mean and variance from all the data, test rows included, before the split. Split first, fit the scaler on X_train only, then transform both. Leakage inflates scores that collapse in production.',
          },
          {
            id: 'ml.u1.l3.e6', kind: 'explain', conceptIds: ['ml.overfit', 'ml.regularize', 'ml.splits'], difficulty: 'medium',
            prompt: 'How would you tell if your model is overfitting, and what would you do about it?',
            keyPoints: [
              'Compare training and validation performance: a large gap signals overfitting',
              'Watch validation loss rise while training loss keeps falling',
              'Get more or more varied data, or use augmentation',
              'Regularize: weight decay, dropout, or a simpler model',
              'Stop early at the best validation score',
            ],
            modelAnswer: 'The tell is a gap: training performance keeps improving while validation performance stalls or gets worse, which shows up as validation loss rising while training loss falls. To fix it I would first get more or more varied data, since that helps most, then add regularization such as weight decay or dropout, or reduce model capacity, and use early stopping to keep the checkpoint with the best validation score. Throughout, the test set stays untouched until the end so the final number is honest.',
            followUp: 'And what does underfitting look like, by contrast?',
            explanation: 'Lead with how you detect it (the train/validation gap), then list fixes in order of impact. Mentioning that you keep the test set untouched shows you understand evaluation, not just the buzzwords.',
          },
        ]),

        practice('ml.u1.p1'),

        lesson('ml.u1.l4', 'Measuring a model', [
          {
            id: 'ml.u1.l4.e1', kind: 'choice', conceptIds: ['ml.metrics.acc'], difficulty: 'medium',
            prompt: '99% of transactions are legitimate. A model that always says "legitimate" has what accuracy?',
            options: opts('99%', '50%', '1%', '0%'),
            correctOptionId: 'a',
            explanation: '99% accuracy while catching zero fraud. On imbalanced data accuracy rewards ignoring the rare class, so use precision, recall, or PR-AUC instead.',
          },
          {
            id: 'ml.u1.l4.e2', kind: 'numeric', conceptIds: ['ml.metrics.pr'], difficulty: 'medium',
            prompt: 'A fraud model flags 10 transactions: 8 are really fraud (TP) and 2 are not (FP). What is its precision?',
            answer: 0.8,
            tolerance: 0.001,
            explanation: 'Precision = TP / (TP + FP) = 8 / 10 = 0.8. It answers: "when the model says fraud, how often is it right?"',
          },
          {
            id: 'ml.u1.l4.e3', kind: 'numeric', conceptIds: ['ml.metrics.pr'], difficulty: 'medium',
            prompt: 'There were 16 real frauds in total and the model caught 8 of them. What is its recall?',
            answer: 0.5,
            tolerance: 0.001,
            explanation: 'Recall = TP / (TP + FN) = 8 / (8 + 8) = 0.5. It answers: "of all the real fraud, how much did we catch?" This model is precise but misses half the fraud.',
          },
          {
            id: 'ml.u1.l4.e4', kind: 'numeric', conceptIds: ['ml.metrics.f1'], difficulty: 'hard',
            prompt: 'With precision 0.8 and recall 0.5, what is the F1 score? (Round to 3 decimals.)',
            answer: 0.615,
            tolerance: 0.002,
            explanation: 'F1 = 2PR / (P + R) = 2 x 0.8 x 0.5 / 1.3 = 0.615. It is a harmonic mean, which drags toward the weaker number: a model cannot hide terrible recall behind great precision.',
            hint: 'F1 = 2 x P x R / (P + R)',
          },
          {
            id: 'ml.u1.l4.e5', kind: 'match_pairs', conceptIds: ['ml.metrics.pr'], difficulty: 'hard',
            prompt: 'Match each situation to the metric you should prioritise',
            pairs: [
              { id: 'a', left: 'Cancer screening (missing a case is worst)', right: 'Recall' },
              { id: 'b', left: 'Spam filter (losing a real email is worst)', right: 'Precision' },
              { id: 'c', left: 'Fraud alerts reviewed by a small team', right: 'Precision' },
            ],
            explanation: 'Prioritise recall when false negatives are costly, and precision when false positives are. A tiny review team drowning in false alarms is a precision problem.',
          },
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
            id: 'ml.u2.l1.e1', kind: 'numeric', conceptIds: ['nn.activation'], difficulty: 'easy',
            prompt: 'The sigmoid function is 1 / (1 + e^-x). What is sigmoid(0)?',
            answer: 0.5,
            tolerance: 0.001,
            explanation: 'e^0 is 1, so sigmoid(0) = 1 / (1 + 1) = 0.5. Sigmoid squashes any number into (0, 1), centred on 0.5, which is why it is used for binary probabilities.',
          },
          {
            id: 'ml.u2.l1.e2', kind: 'numeric', conceptIds: ['nn.activation'], difficulty: 'intro',
            prompt: 'ReLU(x) = max(0, x). What is ReLU(-3)?',
            answer: 0,
            tolerance: 0,
            explanation: 'ReLU passes positive values through unchanged and clips negatives to 0. That simplicity, and the fact that its gradient does not shrink for positive inputs, made it the default for deep networks.',
          },
          {
            id: 'ml.u2.l1.e3', kind: 'true_false', conceptIds: ['nn.activation', 'nn.neuron'], difficulty: 'hard',
            claim: 'Stacking many linear layers with no activation function lets a network learn non-linear patterns.',
            isTrue: false,
            explanation: 'A linear function of a linear function is still linear, so any number of stacked linear layers collapses into one. Non-linear activations between layers are what give depth its power.',
          },
          {
            id: 'ml.u2.l1.e4', kind: 'numeric', conceptIds: ['nn.params'], difficulty: 'medium',
            prompt: 'A fully connected layer maps 100 inputs to 10 outputs, with one bias per output. How many parameters does it have?',
            answer: 1010,
            tolerance: 0,
            explanation: 'Each of the 10 outputs has a weight for each of the 100 inputs (1,000 weights), plus its own bias (10). Weights = inputs x outputs is the rule that explains why big dense layers get expensive fast.',
          },
          {
            id: 'ml.u2.l1.e5', kind: 'code_write', conceptIds: ['nn.activation'], difficulty: 'easy',
            prompt: 'Write relu(x) that returns x if it is positive, else 0.',
            language: 'python',
            entryPoint: 'relu',
            starter: 'def relu(x):\n    pass\n',
            examples: [{ call: 'relu(2.5)', returns: '2.5' }],
            tests: [
              { expression: 'relu(2.5)', expected: '2.5' },
              { expression: 'relu(-3) == 0', expected: 'True' },
              { expression: 'relu(0) == 0', expected: 'True', hidden: true },
            ],
            solution: 'def relu(x):\n    return max(0, x)\n',
            explanation: 'max(0, x) is the whole function. Returning 0 or 0.0 are both fine here.',
          },
          {
            id: 'ml.u2.l1.e6', kind: 'rank', conceptIds: ['nn.params'], difficulty: 'medium',
            prompt: 'Rank these models from fewest to most parameters',
            axis: { low: 'Fewest', high: 'Most' },
            solution: [
              'Logistic regression on 100 features',
              'ResNet-50',
              'BERT-base',
              'GPT-3',
            ],
            explanation: 'Roughly 101, 25 million, 110 million and 175 billion. Each jump is an order of magnitude or more -- and GPT-3 is about 1,600x the size of BERT-base.',
          },
        ]),

        lesson('ml.u2.l2', 'Backprop and training', [
          {
            id: 'ml.u2.l2.e1', kind: 'choice', conceptIds: ['nn.backprop'], difficulty: 'medium',
            prompt: 'Backpropagation computes gradients for every weight using which rule from calculus?',
            options: opts('The chain rule', 'The product rule', 'L\'Hopital\'s rule', 'The mean value theorem'),
            correctOptionId: 'a',
            explanation: 'A weight affects the loss through every layer after it. The chain rule multiplies the local derivatives along that path, and backprop reuses those products from the output backward so each is computed once.',
          },
          {
            id: 'ml.u2.l2.e2', kind: 'true_false', conceptIds: ['nn.vanishing'], difficulty: 'hard',
            claim: 'In a deep network using sigmoid activations, early layers can learn very slowly because their gradients shrink toward zero.',
            isTrue: true,
            explanation: 'Sigmoid\'s derivative is at most 0.25, and backprop multiplies one per layer, so 20 layers can shrink a gradient by 0.25^20. ReLU, careful initialisation, residual connections and normalisation all fight this.',
          },
          {
            id: 'ml.u2.l2.e3', kind: 'match_pairs', conceptIds: ['nn.batch'], difficulty: 'easy',
            prompt: 'Match each term to its meaning',
            pairs: [
              { id: 'a', left: 'Batch', right: 'Examples processed per weight update' },
              { id: 'b', left: 'Epoch', right: 'One full pass over the training set' },
              { id: 'c', left: 'Iteration', right: 'One weight update' },
            ],
            explanation: 'With 10,000 examples and a batch size of 100, one epoch is 100 iterations.',
          },
          {
            id: 'ml.u2.l2.e4', kind: 'numeric', conceptIds: ['nn.batch'], difficulty: 'easy',
            prompt: 'You have 50,000 training examples and a batch size of 250. How many weight updates happen in one epoch?',
            answer: 200,
            tolerance: 0,
            explanation: '50,000 / 250 = 200 batches, and each batch produces one update.',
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
            explanation: 'loss.backward() fills in .grad on every parameter; optimizer.step() uses those gradients to update the weights. zero_grad() comes first because PyTorch accumulates gradients by default.',
          },
        ]),

        chest('ml.u2.c1'),

        lesson('ml.u2.l3', 'Embeddings and attention', [
          {
            id: 'ml.u2.l3.e1', kind: 'choice', conceptIds: ['nn.embed'], difficulty: 'easy',
            prompt: 'What is an embedding?',
            options: opts(
              'A learned vector where similar items sit close together',
              'A compressed zip of the input text',
              'A one-hot vector with a single 1',
              'The model\'s final prediction',
            ),
            correctOptionId: 'a',
            explanation: 'Unlike one-hot vectors, where every word is equally far from every other, embeddings are dense and learned, so "cat" lands near "kitten" and far from "carburettor".',
          },
          {
            id: 'ml.u2.l3.e2', kind: 'numeric', conceptIds: ['nn.similarity'], difficulty: 'easy',
            prompt: 'What is the dot product of [1, 2] and [3, 4]?',
            answer: 11,
            tolerance: 0,
            explanation: '1 x 3 + 2 x 4 = 3 + 8 = 11. For vectors of similar length, a larger dot product means they point in more similar directions -- the basis of both similarity search and attention.',
          },
          {
            id: 'ml.u2.l3.e3', kind: 'numeric', conceptIds: ['nn.softmax'], difficulty: 'medium',
            prompt: 'Softmax is applied to the scores [1, 1, 1, 1]. What probability does the first one get?',
            answer: 0.25,
            tolerance: 0.001,
            explanation: 'Softmax exponentiates then normalises. Equal scores give equal exponentials, so each gets 1 / 4. Only differences between scores matter: [5, 5, 5, 5] gives the same result.',
          },
          {
            id: 'ml.u2.l3.e4', kind: 'numeric', conceptIds: ['nn.attention'], difficulty: 'hard',
            prompt: 'A query-key dot product is 16 and the key dimension d_k is 64. What is the scaled attention score, before softmax?',
            answer: 2,
            tolerance: 0.001,
            explanation: 'Scaled dot-product attention divides by sqrt(d_k) = 8, giving 16 / 8 = 2. Without it, dot products grow with dimension, softmax saturates toward one-hot, and gradients vanish.',
            hint: 'Divide by the square root of d_k.',
          },
          {
            id: 'ml.u2.l3.e5', kind: 'match_pairs', conceptIds: ['nn.attention'], difficulty: 'hard',
            prompt: 'Match each part of attention to its role',
            pairs: [
              { id: 'a', left: 'Query', right: 'What this token is looking for' },
              { id: 'b', left: 'Key', right: 'What each token offers to be matched on' },
              { id: 'c', left: 'Value', right: 'The content actually passed along' },
            ],
            explanation: 'Each token\'s query is scored against every key; softmax turns those scores into weights; the output is the weighted sum of the values. Separating "how to match" (keys) from "what to send" (values) is the key idea.',
          },
          {
            id: 'ml.u2.l3.e6', kind: 'code_write', conceptIds: ['nn.softmax'], difficulty: 'hard',
            prompt: 'Write softmax(scores) returning a list of probabilities. Use math.exp. Subtract the max score first so large inputs do not overflow.',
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
        ]),

        practice('ml.u2.p1'),

        lesson('ml.u2.l4', 'Large language models', [
          {
            id: 'ml.u2.l4.e1', kind: 'choice', conceptIds: ['llm.nexttoken'], difficulty: 'easy',
            prompt: 'At its core, what is an LLM trained to do?',
            options: opts(
              'Predict the next token given the tokens so far',
              'Look up answers in a database',
              'Translate text into logical rules',
              'Classify text as true or false',
            ),
            correctOptionId: 'a',
            explanation: 'Everything else -- answering, coding, summarising -- emerges from next-token prediction at scale, plus later fine-tuning that shapes how the model responds.',
          },
          {
            id: 'ml.u2.l4.e2', kind: 'choice', conceptIds: ['llm.tokens'], difficulty: 'medium',
            prompt: 'For typical English text, roughly how much is one token?',
            options: opts('About 3/4 of a word', 'Exactly one word', 'One character', 'One sentence'),
            correctOptionId: 'a',
            explanation: 'Common words are one token, rarer words split into pieces, and spaces and punctuation count too. About 4 characters, or 0.75 words, per token is the usual rule of thumb -- so 1,000 tokens is roughly 750 words.',
          },
          {
            id: 'ml.u2.l4.e3', kind: 'match_pairs', conceptIds: ['llm.temperature'], difficulty: 'medium',
            prompt: 'Match each temperature to its effect',
            pairs: [
              { id: 'a', left: 'Temperature 0', right: 'Always the most likely token' },
              { id: 'b', left: 'Low (around 0.2)', right: 'Focused, mostly predictable' },
              { id: 'c', left: 'High (around 1.5)', right: 'Varied, more random, can derail' },
            ],
            explanation: 'Temperature divides the logits before softmax. Low values sharpen the distribution toward the top token; high values flatten it so unlikely tokens get picked more often.',
          },
          {
            id: 'ml.u2.l4.e4', kind: 'true_false', conceptIds: ['llm.context'], difficulty: 'medium',
            claim: 'An LLM remembers your earlier conversations by updating its weights as you chat.',
            isTrue: false,
            explanation: 'Weights are frozen at inference. The model only "remembers" what is inside its context window for this request; chat apps resend the history each turn, and anything outside the window is simply gone.',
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
            explanation: 'The first two steps happen once, offline. The rest run per question: the question\'s embedding finds nearby chunks, which are pasted into the prompt so the model answers from your documents instead of from memory.',
          },
          {
            id: 'ml.u2.l4.e6', kind: 'choice', conceptIds: ['llm.rag'], difficulty: 'hard',
            prompt: 'Your support bot must answer from documentation that changes every week. Best approach?',
            options: opts(
              'RAG over the current docs',
              'Fine-tune the model on the docs every week',
              'Raise the temperature',
              'Use a larger context window and no retrieval',
            ),
            correctOptionId: 'a',
            explanation: 'Retrieval updates the moment you re-index, can cite its sources, and costs no training. Fine-tuning is better at teaching style or format than at reliably injecting fresh facts.',
          },
        ]),

        trophy('ml.u2.t', 'Neural Nets and LLMs complete'),
      ],
    }),
  ],
};
