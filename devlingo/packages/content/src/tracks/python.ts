import type { Track } from '@devlingo/core';
import { chest, codeOpts, lesson, opts, practice, py, trophy, unit } from '../builders.js';

/**
 * Python fundamentals.
 *
 * Ordered so each lesson only leans on what came before. Explanations target the
 * specific misconception a wrong answer reveals, not a restatement of the rule.
 */
export const pythonTrack: Track = {
  id: 'python',
  title: 'Python',
  subtitle: 'From first variable to clean, idiomatic code',
  icon: '🐍',
  color: 'purple',
  concepts: [
    { id: 'py.types', name: 'Built-in types' },
    { id: 'py.dynamic', name: 'Dynamic typing' },
    { id: 'py.fstring', name: 'f-strings' },
    { id: 'py.arith', name: 'Arithmetic operators' },
    { id: 'py.str.index', name: 'String indexing', prerequisites: ['py.types'] },
    { id: 'py.str.slice', name: 'Slicing', prerequisites: ['py.str.index'] },
    { id: 'py.str.immutable', name: 'String immutability' },
    { id: 'py.str.methods', name: 'String methods' },
    { id: 'py.list.basics', name: 'List basics' },
    { id: 'py.list.mutation', name: 'List mutation' },
    { id: 'py.aliasing', name: 'References and aliasing', prerequisites: ['py.list.mutation'] },
    { id: 'py.if', name: 'Conditionals' },
    { id: 'py.truthy', name: 'Truthiness' },
    { id: 'py.for', name: 'for loops and range' },
    { id: 'py.while', name: 'while loops' },
    { id: 'py.func.def', name: 'Defining functions' },
    { id: 'py.func.return', name: 'return vs print' },
    { id: 'py.func.defaults', name: 'Default arguments' },
    { id: 'py.func.mutable_default', name: 'Mutable default trap', prerequisites: ['py.func.defaults', 'py.aliasing'] },
    { id: 'py.dict', name: 'Dictionaries' },
    { id: 'py.dict.get', name: 'dict.get and missing keys' },
    { id: 'py.set', name: 'Sets' },
    { id: 'py.comp.list', name: 'List comprehensions' },
    { id: 'py.comp.filter', name: 'Filtering in comprehensions', prerequisites: ['py.comp.list'] },
    { id: 'py.comp.dict', name: 'Dict comprehensions', prerequisites: ['py.comp.list', 'py.dict'] },
    { id: 'py.exc.try', name: 'try / except' },
    { id: 'py.exc.finally', name: 'finally' },
    { id: 'py.exc.raise', name: 'Raising exceptions' },
    { id: 'py.exc.types', name: 'Common exception types' },
    // Unit 3
    { id: 'py.tuple', name: 'Tuples and immutability', prerequisites: ['py.list.basics'] },
    { id: 'py.unpack', name: 'Unpacking', prerequisites: ['py.tuple'] },
    { id: 'py.bigo', name: 'Cost of common operations', prerequisites: ['py.list.basics'] },
    { id: 'py.hash', name: 'Hashing and fast lookup', prerequisites: ['py.dict', 'py.set'] },
    { id: 'py.set.ops', name: 'Set operations', prerequisites: ['py.set'] },
    { id: 'py.sort.key', name: 'Sorting with key', prerequisites: ['py.list.mutation'] },
    { id: 'py.sort.stable', name: 'Stable and multi-key sorts', prerequisites: ['py.sort.key', 'py.tuple'] },
    { id: 'py.counter', name: 'Counter', prerequisites: ['py.dict'] },
    { id: 'py.defaultdict', name: 'defaultdict', prerequisites: ['py.dict.get'] },
    { id: 'py.deque', name: 'deque', prerequisites: ['py.bigo'] },
    // Unit 4
    { id: 'py.identity', name: 'is vs ==', prerequisites: ['py.aliasing'] },
    { id: 'py.args.sharing', name: 'How arguments are passed', prerequisites: ['py.aliasing', 'py.func.def'] },
    { id: 'py.copy', name: 'Shallow vs deep copy', prerequisites: ['py.aliasing'] },
    { id: 'py.ctx', name: 'Context managers', prerequisites: ['py.exc.finally'] },
    { id: 'py.exc.custom', name: 'Custom exceptions and chaining', prerequisites: ['py.exc.raise'] },
    { id: 'py.iter', name: 'Iterators', prerequisites: ['py.for'] },
    { id: 'py.gen', name: 'Generators', prerequisites: ['py.iter'] },
    { id: 'py.typehints', name: 'Type hints', prerequisites: ['py.func.def'] },
    { id: 'py.testing', name: 'Testing basics', prerequisites: ['py.func.return'] },
  ],
  units: [
    // =====================================================================
    unit({
      id: 'py.u1',
      index: 1,
      title: 'Python Basics',
      description: 'Values, strings, lists and making decisions',
      color: 'purple',
      nodes: [
        lesson('py.u1.l1', 'Values and types', [
          {
            id: 'py.u1.l1.e1', kind: 'choice', conceptIds: ['py.types'], difficulty: 'intro',
            prompt: 'What type is the value 3.0?',
            options: codeOpts('int', 'float', 'str', 'decimal'),
            correctOptionId: 'b',
            explanation: 'The decimal point makes it a float, even when the fractional part is zero: 3 is an int, 3.0 is a float. decimal is a standard-library module, not a built-in type.',
          },
          {
            id: 'py.u1.l1.e2', kind: 'match_pairs', conceptIds: ['py.types'], difficulty: 'intro',
            prompt: 'Match each value to its type',
            mono: true,
            pairs: [
              { id: 'a', left: '42', right: 'int' },
              { id: 'b', left: '"42"', right: 'str' },
              { id: 'c', left: 'True', right: 'bool' },
              { id: 'd', left: 'None', right: 'NoneType' },
            ],
            explanation: 'Quotes make a string no matter what is inside them, so "42" is text, not a number. True and False are bool, and None is the single value of NoneType.',
          },
          {
            id: 'py.u1.l1.e3', kind: 'true_false', conceptIds: ['py.dynamic'], difficulty: 'easy',
            claim: 'This code raises an error because x changes type.',
            code: py(`
              x = 5
              x = "five"
            `),
            isTrue: false,
            flow: {
              actors: [
                { id: 'x', label: 'Name x', icon: '🏷️' },
                { id: 'i', label: 'int 5', icon: '🔢' },
                { id: 's', label: 'str "five"', icon: '🔤' },
              ],
              steps: [
                { from: 'x', to: 'i', label: 'x points to 5' },
                { from: 'x', to: 's', label: 'x now points here', tone: 'ok' },
                { from: 'i', to: 'i', label: 'unused, freed later' },
              ],
              show: 'after',
              caption: 'Types live on values, not names',
            },
            explanation: 'A variable is just a name pointing at a value. Re-binding x to a string is fine, because the type belongs to the value, not to the name. Languages like Java fix a type per variable; Python does not.',
          },
          {
            id: 'py.u1.l1.e4', kind: 'predict_output', conceptIds: ['py.arith'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`print(7 // 2, 7 % 2)`),
            options: opts('3.5 1', '3 1', '3 0.5', '4 1'),
            correctOptionId: 'b',
            explanation: '// is floor division, so 7 // 2 is 3, and % is the remainder, 1. They always fit together: 2 * 3 + 1 == 7. 3.5 is what plain / would give.',
          },
          {
            id: 'py.u1.l1.e5', kind: 'true_false', conceptIds: ['py.arith', 'py.types'], difficulty: 'easy',
            claim: '4 / 2 gives the int 2.',
            isTrue: false,
            explanation: 'In Python 3, / always returns a float, so 4 / 2 is 2.0. That way the result type never depends on whether the numbers happen to divide evenly. Use // when you want whole-number division.',
          },
          {
            id: 'py.u1.l1.e6', kind: 'assemble', conceptIds: ['py.fstring'], difficulty: 'medium',
            prompt: 'An f-string has f before the quote, and {name} inside it is replaced by the value of name. Build one that prints: Hi, Ada!',
            code: py(`name = "Ada"`),
            mono: true,
            tokens: ['print(', 'f"Hi, ', '{name}', '!")', '"Hi, ', '{{name}}', '+name'],
            solution: ['print(', 'f"Hi, ', '{name}', '!")'],
            explanation: 'An f-string starts with f before the quote, and anything in {braces} is evaluated. Doubled braces {{ }} produce literal braces, so {{name}} would print {name}, not Ada.',
          },
          {
            id: 'py.u1.l1.e7', kind: 'choice', conceptIds: ['py.arith', 'py.types'], difficulty: 'medium',
            prompt: 'Why is 0.1 + 0.2 == 0.3 False in Python?',
            options: opts(
              'Floats are binary, so 0.1 is approximate',
              'Python rounds sums to one decimal place',
              '== cannot compare floats',
              'It is a bug in Python',
            ),
            correctOptionId: 'a',
            explanation: 'Most decimals, like 0.1, have no exact binary form, so the sum is 0.30000000000000004. Every language using standard floats does this; it is not a Python bug. Compare with math.isclose, or use Decimal for money.',
          },
          {
            id: 'py.u1.l1.e8', kind: 'predict_output', conceptIds: ['py.arith'], difficulty: 'hard',
            prompt: 'What does this print?',
            code: py(`print(-7 // 2)`),
            options: opts('-3', '-4', '-3.5', '3'),
            correctOptionId: 'b',
            explanation: '// rounds down toward negative infinity, not toward zero, so -3.5 becomes -4. That keeps (a // b) * b + a % b == a true, which is why -7 % 2 is 1. Answering -3 means you assumed truncation, as in C or Java.',
          },
        ], [
          'Every value has a type: 5 is int, 5.0 is float, "5" is str (text), True is bool, None is NoneType.',
          'A variable is a name pointing at a value. The same name can later point at a value of another type.',
          '/ always gives a float (6 / 3 is 2.0). // divides and rounds down to a whole number; % gives the remainder.',
          'Floats are stored in binary, so most decimals, like 0.1, are stored slightly off. Tiny errors can show up in sums.',
        ]),

        lesson('py.u1.l2', 'Strings and slicing', [
          {
            id: 'py.u1.l2.e1', kind: 'predict_output', conceptIds: ['py.str.index'], difficulty: 'intro',
            prompt: 'What does this print?',
            code: py(`
              s = "python"
              print(s[0], s[-1])
            `),
            options: opts('p n', 'y o', 'p o', 'n p'),
            correctOptionId: 'a',
            explanation: 'Indexing starts at 0, so s[0] is the first character. Negative indices count from the end, so s[-1] is the last. Starting at 1 is the mistake behind "y o".',
          },
          {
            id: 'py.u1.l2.e2', kind: 'predict_output', conceptIds: ['py.str.slice'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`
              s = "devlingo"
              print(s[1:4])
            `),
            expectedOutput: 'evl',
            explanation: 'A slice s[start:stop] includes start and excludes stop, so you get indices 1, 2 and 3: e, v and l. The exclusive stop means stop - start is always the length of the slice.',
          },
          {
            id: 'py.u1.l2.e6', kind: 'fill_blank', conceptIds: ['py.str.slice'], difficulty: 'medium',
            prompt: 'Take the first three characters of word',
            template: py(`first_three = word[___:___]`),
            bank: ['0', '3', '2', '1', '-3'],
            solution: ['0', '3'],
            explanation: 'Stop is exclusive, so word[0:3] gives indices 0, 1 and 2. Picking 2 as the stop is the classic off-by-one. Most people write word[:3], since a missing start defaults to 0.',
          },
          {
            id: 'py.u1.l2.e3', kind: 'choice', conceptIds: ['py.str.slice'], difficulty: 'medium',
            prompt: 'Which expression reverses the string s?',
            options: codeOpts('s[::-1]', 's[-1:]', 's.reverse()', 's[::1]'),
            correctOptionId: 'a',
            explanation: 'The third slice value is the step, and -1 walks backwards over the whole string. Strings have no .reverse(); only lists do, and it reverses in place, which a string cannot allow.',
          },
          {
            id: 'py.u1.l2.e7', kind: 'true_false', conceptIds: ['py.str.slice', 'py.str.index'], difficulty: 'medium',
            claim: 'With s = "python", s[2:100] is an error, because s has only 6 characters.',
            isTrue: false,
            explanation: 'A slice stops quietly at the end of the string, so s[2:100] is just "thon". Only a single index past the end, like s[100], is an error (IndexError). That makes s[:3] safe even on a string shorter than 3.',
          },
          {
            id: 'py.u1.l2.e4', kind: 'true_false', conceptIds: ['py.str.immutable'], difficulty: 'medium',
            claim: 'This code changes the first letter of s to "J".',
            code: py(`
              s = "java"
              s[0] = "J"
            `),
            isTrue: false,
            explanation: 'Strings are immutable, so item assignment raises TypeError. Build a new string instead: s = "J" + s[1:]. Immutability is what lets strings be dict keys and be shared safely.',
          },
          {
            id: 'py.u1.l2.e5', kind: 'match_pairs', conceptIds: ['py.str.methods'], difficulty: 'easy',
            prompt: 'Match each call to its result. strip trims spaces from the ends, split cuts text into a list, and join glues a list together.',
            mono: true,
            pairs: [
              { id: 'a', left: '"Hi".upper()', right: '"HI"' },
              { id: 'b', left: '"  hi ".strip()', right: '"hi"' },
              { id: 'c', left: '"a,b".split(",")', right: '["a", "b"]' },
              { id: 'd', left: '"-".join(["a", "b"])', right: '"a-b"' },
            ],
            explanation: 'split turns one string into a list on a separator; join is its inverse and is called on the separator, not the list. Every method returns a new string, since strings never change.',
          },
          {
            id: 'py.u1.l2.e8', kind: 'choice', conceptIds: ['py.str.immutable'], difficulty: 'hard',
            prompt: 'An interviewer asks why "".join(parts) beats s += part in a long loop. Best answer?',
            options: opts(
              'Each += may copy the whole string so far',
              'join runs on several CPU cores',
              '+= is not allowed on strings',
              'join compresses the text',
            ),
            correctOptionId: 'a',
            explanation: 'Strings are immutable, so s += part builds a new string and can copy everything built so far, which is quadratic over a long loop. join sizes the result once and copies each part once. CPython sometimes speeds up +=, but you cannot rely on it.',
          },
        ], [
          'Indexes start at 0, so s[1] is the second character. Negative indexes count from the end: s[-2] is second-to-last.',
          's[a:b] takes index a up to, but not including, b. Leave a or b out to mean the very start or end.',
          'A third number is the step: s[::2] takes every other character, and a negative step walks backwards.',
          'Strings can\'t be changed in place; + and methods build new strings. A slice past the end stops there; an index past it errors.',
        ]),

        chest('py.u1.c1'),

        lesson('py.u1.l3', 'Lists', [
          {
            id: 'py.u1.l3.e1', kind: 'predict_output', conceptIds: ['py.list.basics'], difficulty: 'intro',
            prompt: 'What does this print?',
            code: py(`
              nums = [10, 20, 30]
              nums.append(40)
              print(len(nums))
            `),
            options: opts('3', '4', '40', '100'),
            correctOptionId: 'b',
            explanation: 'append adds one item to the end, so the list grows from three items to four. len counts items; it does not sum them, which is where 100 comes from.',
          },
          {
            id: 'py.u1.l3.e5', kind: 'hotspot', conceptIds: ['py.list.basics'], difficulty: 'medium',
            prompt: 'Tap the line that crashes',
            code: py(`
              items = [1, 2, 3]
              last = items[len(items)]
              print(last)
            `),
            correctLine: 2,
            explanation: 'len(items) is 3, but indexes start at 0, so the valid ones are 0, 1 and 2. items[3] is one past the end, which is an error (IndexError). Line 3 never gets to run. Use items[-1] for the last item.',
          },
          {
            id: 'py.u1.l3.e4', kind: 'multi_choice', conceptIds: ['py.list.mutation'], difficulty: 'medium',
            prompt: 'Which of these modify the list in place? Select all that apply.',
            options: codeOpts('nums.sort()', 'sorted(nums)', 'nums.append(1)', 'nums + [1]'),
            correctOptionIds: ['a', 'c'],
            explanation: 'sort and append change the list and return None, so nums = nums.sort() wipes out your list. sorted() and + build and return a new list, leaving the original untouched.',
          },
          {
            id: 'py.u1.l3.e2', kind: 'predict_output', conceptIds: ['py.aliasing', 'py.list.mutation'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`
              a = [1, 2]
              b = a
              b.append(3)
              print(a)
            `),
            options: codeOpts('[1, 2]', '[1, 2, 3]', '[3]', 'Error'),
            correctOptionId: 'b',
            flow: {
              actors: [
                { id: 'a', label: 'Name a', icon: '🏷️' },
                { id: 'b', label: 'Name b', icon: '🏷️' },
                { id: 'l', label: 'The list', icon: '📋' },
              ],
              steps: [
                { from: 'a', to: 'l', label: 'points to [1, 2]' },
                { from: 'b', to: 'l', label: 'points to same list' },
                { from: 'b', to: 'l', label: 'append(3)' },
                { from: 'l', to: 'a', label: 'a sees [1, 2, 3]', tone: 'ok' },
              ],
              show: 'after',
              caption: 'One list, two names',
            },
            explanation: 'b = a copies no data. It makes b a second name for the same list, so a change through b shows through a. That is why [1, 2] is wrong. Use a.copy() or list(a) for an independent list.',
            hint: 'Does "b = a" create a new list?',
          },
          {
            id: 'py.u1.l3.e3', kind: 'choice', conceptIds: ['py.aliasing'], difficulty: 'medium',
            prompt: 'Which line makes b an independent copy of a?',
            options: codeOpts('b = a', 'b = a.copy()', 'b == a', 'b = [a]'),
            correctOptionId: 'b',
            explanation: '.copy() creates a new list holding the same items. [a] is a new list too, but its single item is a itself, so changes still leak. Note .copy() is shallow: nested lists inside stay shared.',
          },
          {
            id: 'py.u1.l3.e6', kind: 'true_false', conceptIds: ['py.list.basics', 'py.str.slice', 'py.aliasing'], difficulty: 'medium',
            claim: 'After this code, a is [1, 2, 3, 9].',
            code: py(`
              a = [1, 2, 3]
              b = a[:]
              b.append(9)
            `),
            isTrue: false,
            explanation: 'A slice always builds a new list, so a[:] is a quick copy and only b gets the 9. Compare b = a, which would share one list. Like .copy(), the slice is shallow.',
          },
        ], [
          'A list holds items in order, like [10, 20]. Indexes and slices work as on strings; len(nums) counts the items.',
          'Lists can change: nums.append(x) adds x to the end and nums.sort() reorders nums itself. sorted(nums) and nums + [x] return new lists.',
          'y = x does not copy a list: both names point at the same list, so a change made through y shows in x.',
          'For a separate list, copy it: x.copy() builds a new list with the same items, and so does any slice.',
        ]),

        practice('py.u1.p1'),

        lesson('py.u1.l4', 'Decisions and loops', [
          {
            id: 'py.u1.l4.e5', kind: 'fill_blank', conceptIds: ['py.if'], difficulty: 'easy',
            prompt: 'Complete the grading logic',
            template: py(`
              if score >= 90:
                  grade = "A"
              ___ score >= 80:
                  grade = "B"
              ___:
                  grade = "C"
            `),
            bank: ['elif', 'else', 'if', 'else if', 'then'],
            solution: ['elif', 'else'],
            explanation: 'Python spells it elif, not else if. Branches are tested top to bottom and only the first true one runs, so a plain second if would also be checked for a 95 and is the wrong tool here.',
          },
          {
            id: 'py.u1.l4.e3', kind: 'predict_output', conceptIds: ['py.for'], difficulty: 'easy',
            prompt: 'list() collects the numbers a range gives into a list. What does this print?',
            code: py(`print(list(range(2, 8, 2)))`),
            expectedOutput: '[2, 4, 6]',
            explanation: 'range(start, stop, step) stops before stop, just like slicing, so 8 is excluded. The same rule means range(n) gives exactly n numbers.',
          },
          {
            id: 'py.u1.l4.e4', kind: 'order_lines', conceptIds: ['py.for', 'py.if'], difficulty: 'medium',
            prompt: 'Order the lines to print only the even numbers from 0 to 9',
            mono: true,
            solution: ['for n in range(10):', '    if n % 2 == 0:', '        print(n)'],
            explanation: 'The loop header comes first, the condition sits inside it, and the print sits inside the condition. In Python, indentation is the block structure, not just style.',
          },
          {
            id: 'py.u1.l4.e1', kind: 'predict_output', conceptIds: ['py.truthy'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`print(bool(""), bool([0]))`),
            options: codeOpts('False False', 'False True', 'True False', 'True True'),
            correctOptionId: 'b',
            explanation: 'Empty strings and containers are falsy. [0] is not empty, it holds one item, so it is truthy even though that item is falsy. Truthiness asks "is there anything here?", not "is the content zero?".',
          },
          {
            id: 'py.u1.l4.e2', kind: 'multi_choice', conceptIds: ['py.truthy'], difficulty: 'medium',
            prompt: 'Which values are falsy? Select all that apply.',
            options: codeOpts('0', '"0"', 'None', '[]', '" "'),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'Zero, None and empty containers are falsy. "0" and " " are non-empty strings, so they are truthy, a common bug when reading user input. Convert with int() before testing.',
          },
          {
            id: 'py.u1.l4.e7', kind: 'true_false', conceptIds: ['py.while'], difficulty: 'easy',
            claim: 'This loop runs forever.',
            code: py(`
              n = 3
              while n > 0:
                  print(n)
            `),
            isTrue: true,
            explanation: 'Nothing inside the loop changes n, so n > 0 stays true forever. A while loop body must move toward making its condition false; here that is n -= 1.',
          },
          {
            id: 'py.u1.l4.e6', kind: 'code_write', conceptIds: ['py.for', 'py.if'], difficulty: 'medium',
            prompt: 'Finish count_vowels(s) so it counts the vowels (a, e, i, o, u) in s, upper or lower case. Tips: s.lower() gives a lowercase copy, ch in "aeiou" is True when ch is a vowel, and count += 1 adds 1 to count.',
            language: 'python',
            entryPoint: 'count_vowels',
            starter: 'def count_vowels(s):\n    count = 0\n    # add 1 to count for each vowel in s\n    return count\n',
            examples: [{ call: 'count_vowels("Hello")', returns: '2' }],
            tests: [
              { expression: 'count_vowels("Hello")', expected: '2' },
              { expression: 'count_vowels("")', expected: '0' },
              { expression: 'count_vowels("AEIOU")', expected: '5', hidden: true },
              { expression: 'count_vowels("rhythm")', expected: '0', hidden: true },
            ],
            solution: 'def count_vowels(s):\n    count = 0\n    for ch in s.lower():\n        if ch in "aeiou":\n            count += 1\n    return count\n',
            explanation: 'Lowercase once with s.lower(), then test each character with `in "aeiou"`. Forgetting the lowercase step is why "AEIOU" fails. One-line version: return sum(ch in "aeiou" for ch in s.lower()).',
          },
          {
            id: 'py.u1.l4.e8', kind: 'predict_output', conceptIds: ['py.for', 'py.list.mutation'], difficulty: 'hard',
            prompt: 'nums.remove(2) deletes the first 2 in nums. This loop tries to remove every 2. What does it print?',
            code: py(`
              nums = [1, 2, 2, 3]
              for n in nums:
                  if n == 2:
                      nums.remove(n)
              print(nums)
            `),
            options: codeOpts('[1, 3]', '[1, 2, 3]', '[1, 2, 2, 3]', 'Error'),
            correctOptionId: 'b',
            flow: {
              actors: [
                { id: 'loop', label: 'for loop', icon: '🔁' },
                { id: 'list', label: 'The list', icon: '📋' },
              ],
              steps: [
                { from: 'loop', to: 'list', label: 'index 0: reads 1' },
                { from: 'loop', to: 'list', label: 'index 1: reads 2' },
                { from: 'loop', to: 'list', label: 'removes first 2' },
                { from: 'list', to: 'list', label: 'items shift left', tone: 'bad' },
                { from: 'loop', to: 'list', label: 'index 2: reads 3' },
                { from: 'loop', to: 'loop', label: 'second 2 skipped', tone: 'bad' },
              ],
              show: 'after',
            },
            explanation: 'The loop walks by position. At position 1 it removes the first 2, the rest shift left to [1, 2, 3], and the loop moves on to position 2, which now holds 3. The second 2 slid into position 1, already visited, so it is skipped. Build a new list instead.',
            hint: 'After a removal, every later item moves one position left.',
          },
        ], [
          'if / elif / else: only the first true branch runs. while repeats its block as long as its condition stays true.',
          'for x in items runs its indented block once per item, walking the list by position. Strings work too, one character at a time.',
          'range(a, b, step) counts from a in jumps of step, stopping before b. range(n) alone counts 0 up to n - 1.',
          'In a condition, 0, None and empty strings or lists count as false; everything else counts as true. bool(x) shows which.',
        ]),

        trophy('py.u1.t', 'Python Basics complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'py.u2',
      index: 2,
      title: 'Functions and Data',
      description: 'Functions, dicts, comprehensions and errors',
      color: 'blue',
      nodes: [
        lesson('py.u2.l1', 'Functions', [
          {
            id: 'py.u2.l1.e2', kind: 'assemble', conceptIds: ['py.func.def'], difficulty: 'easy',
            prompt: 'Define a function that returns the square of n',
            mono: true,
            tokens: ['def', 'square(n):', 'return', 'n * n', 'print', 'square n:', 'func'],
            solution: ['def', 'square(n):', 'return', 'n * n'],
            explanation: 'A function starts with def, then the name, parameters in parentheses, and a colon. return hands the value back; print would only show it, leaving the caller with None.',
          },
          {
            id: 'py.u2.l1.e1', kind: 'predict_output', conceptIds: ['py.func.return'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`
              def double(x):
                  print(x * 2)

              result = double(5)
              print(result)
            `),
            options: opts('10 then 10', '10 then None', 'None then 10', '10 only'),
            correctOptionId: 'b',
            explanation: 'double prints 10 but has no return statement, so it returns None. Printing shows a value to a human; returning hands it back to the caller. They are not interchangeable.',
          },
          {
            id: 'py.u2.l1.e3', kind: 'multi_choice', conceptIds: ['py.func.defaults'], difficulty: 'easy',
            prompt: 'Given def greet(name, greeting="Hello"), which calls work?',
            options: codeOpts('greet("Ada")', 'greet("Ada", "Hi")', 'greet(greeting="Hi")', 'greet(name="Ada", greeting="Hi")'),
            correctOptionIds: ['a', 'b', 'd'],
            explanation: 'name has no default, so every call must supply it, by position or by keyword. greet(greeting="Hi") leaves name missing and raises TypeError. A default fills in only what the caller leaves out.',
          },
          {
            id: 'py.u2.l1.e6', kind: 'code_write', conceptIds: ['py.func.def', 'py.func.return'], difficulty: 'medium',
            prompt: 'Write reverse_words(s) that returns the words of s in reverse order, separated by single spaces. Tip: s.split() with nothing in the brackets splits on any run of spaces.',
            language: 'python',
            entryPoint: 'reverse_words',
            starter: 'def reverse_words(s):\n    pass\n',
            examples: [{ call: 'reverse_words("hello big world")', returns: "'world big hello'" }],
            tests: [
              { expression: 'reverse_words("hello big world")', expected: "'world big hello'" },
              { expression: 'reverse_words("one")', expected: "'one'" },
              { expression: 'reverse_words("a  b")', expected: "'b a'", hidden: true },
            ],
            solution: 'def reverse_words(s):\n    return " ".join(s.split()[::-1])\n',
            explanation: 'split() with no argument splits on any run of whitespace and drops empties; split(" ") would keep an empty word for the double space. Reverse with [::-1], then join with " ".',
          },
          {
            id: 'py.u2.l1.e7', kind: 'explain', conceptIds: ['py.func.return'], difficulty: 'medium',
            prompt: 'What is the difference between a function that prints a value and one that returns it? When does it matter?',
            keyPoints: [
              'print shows text to a person; return hands a value back to the caller',
              'A function with no return statement returns None',
              'Only a returned value can be stored, tested, or passed to other code',
              'Returning keeps functions reusable and testable; printing is a side effect',
            ],
            modelAnswer: 'print writes text to the screen for a human, while return gives a value back to whoever called the function. A function without a return statement returns None, so result = f() is None even if f printed something. That matters as soon as code needs the result: you can only store, compare, test or pass on a returned value. Returning also keeps functions pure and easy to test, while printing is a side effect best left to the edge of a program.',
            followUp: 'So how would you unit-test a function that only prints?',
            explanation: 'Interviewers ask this to see whether you separate computing a value from displaying it. Mention None explicitly: it is the concrete bug this misunderstanding causes.',
          },
          {
            id: 'py.u2.l1.e4', kind: 'predict_output', conceptIds: ['py.func.mutable_default'], difficulty: 'hard',
            prompt: 'What does this print?',
            code: py(`
              def add(x, items=[]):
                  items.append(x)
                  return items

              add(1)
              print(add(2))
            `),
            options: codeOpts('[2]', '[1, 2]', '[1]', 'Error'),
            correctOptionId: 'b',
            flow: {
              actors: [
                { id: 'def', label: 'def add', icon: '📝' },
                { id: 'list', label: 'Default list', icon: '📋' },
                { id: 'c1', label: 'Call 1', icon: '1️⃣' },
                { id: 'c2', label: 'Call 2', icon: '2️⃣' },
              ],
              steps: [
                { from: 'def', to: 'list', label: 'creates [] once' },
                { from: 'c1', to: 'list', label: 'appends 1' },
                { from: 'c2', to: 'list', label: 'appends 2' },
                { from: 'list', to: 'c2', label: 'returns [1, 2]', tone: 'bad' },
              ],
              show: 'after',
            },
            explanation: 'Defaults are evaluated once, when def runs, not on each call. Every call that omits items shares that one list, so it accumulates, which is why [2] is wrong. Use items=None and create the list inside.',
            hint: 'When is the default [] created?',
          },
          {
            id: 'py.u2.l1.e5', kind: 'hotspot', conceptIds: ['py.func.mutable_default'], difficulty: 'hard',
            prompt: 'Tap the line that causes a bug across calls',
            code: py(`
              def log(msg, history=[]):
                  history.append(msg)
                  return len(history)

              log("a")
              print(log("b"))
            `),
            correctLine: 1,
            explanation: 'history=[] is created once, when def runs, so every call shares one list and this prints 2, not 1. Line 2 only looks guilty: appending is fine on a fresh list. The fix is history=None, then `if history is None: history = []` inside.',
          },
        ], [
          'def f(x): starts a function whose indented body runs each time you call it. Pass values in order, or by name: f(x=1).',
          'return hands a value back to the caller. print only shows text, and a function with no return gives back None.',
          'In def f(x, y=0), y defaults to 0 when left out. x has no default, so every call must give it.',
          'A default value is created once, when def runs, and every call that leaves it out shares that same value.',
        ]),

        lesson('py.u2.l2', 'Dicts and sets', [
          {
            id: 'py.u2.l2.e2', kind: 'true_false', conceptIds: ['py.set'], difficulty: 'easy',
            claim: 'len({1, 1, 2, 3, 3}) is 5.',
            isTrue: false,
            explanation: 'A set holds each value at most once, so duplicates collapse and {1, 1, 2, 3, 3} is {1, 2, 3}: length 3. len(set(items)) is the quick way to count distinct values.',
          },
          {
            id: 'py.u2.l2.e1', kind: 'predict_output', conceptIds: ['py.dict.get'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`
              stock = {"apples": 3}
              print(stock.get("pears", 0))
            `),
            options: codeOpts('0', 'None', 'KeyError', '3'),
            correctOptionId: 'a',
            explanation: 'get returns the default you pass when the key is missing. stock["pears"] would raise KeyError, and get with no default returns None. That is why get suits optional keys.',
          },
          {
            id: 'py.u2.l2.e4', kind: 'match_pairs', conceptIds: ['py.dict'], difficulty: 'medium',
            prompt: 'Match each dict operation to what it gives back',
            mono: true,
            pairs: [
              { id: 'a', left: 'd.keys()', right: 'the keys' },
              { id: 'b', left: 'd.items()', right: '(key, value) pairs' },
              { id: 'c', left: '"k" in d', right: 'True / False' },
              { id: 'd', left: 'd.pop("k")', right: 'removed value' },
            ],
            explanation: '`in` on a dict checks keys, not values, which is why it is fast. items() is what you loop over when you need both: for k, v in d.items().',
          },
          {
            id: 'py.u2.l2.e6', kind: 'true_false', conceptIds: ['py.dict'], difficulty: 'medium',
            claim: 'A list can be used as a dictionary key.',
            isTrue: false,
            explanation: 'Keys must be hashable, and a list is mutable, so it is not. If its contents changed, its hash would change and the dict could no longer find it. Use a tuple instead.',
          },
          {
            id: 'py.u2.l2.e3', kind: 'choice', conceptIds: ['py.set', 'py.dict'], difficulty: 'medium',
            prompt: 'You need to check "is this user id banned?" millions of times. Which structure for the banned ids?',
            options: opts('list', 'set', 'tuple', 'str'),
            correctOptionId: 'b',
            flow: {
              actors: [
                { id: 'code', label: 'Your code', icon: '🧑‍💻' },
                { id: 'set', label: 'Banned set', icon: '🗄️' },
              ],
              steps: [
                { from: 'code', to: 'set', label: 'is 4417 in?' },
                { from: 'set', to: 'set', label: 'hash picks one slot' },
                { from: 'set', to: 'code', label: 'yes, one check', tone: 'ok' },
              ],
              show: 'after',
              caption: 'A list would compare against every id',
            },
            explanation: 'Checking a set takes about one step, however many ids it holds. A list or tuple is checked item by item, so one lookup among a million ids can mean a million comparisons, and you do it millions of times. Unit 3 shows why sets are this fast.',
          },
          {
            id: 'py.u2.l2.e5', kind: 'code_write', conceptIds: ['py.dict', 'py.for'], difficulty: 'medium',
            prompt: 'Write word_freq(text) returning a dict mapping each word to how many times it appears. Split on whitespace.',
            language: 'python',
            entryPoint: 'word_freq',
            starter: 'def word_freq(text):\n    counts = {}\n    # your code here\n    return counts\n',
            examples: [{ call: 'word_freq("a b a")', returns: "{'a': 2, 'b': 1}" }],
            tests: [
              { expression: 'word_freq("a b a")', expected: "{'a': 2, 'b': 1}" },
              { expression: 'word_freq("")', expected: '{}' },
              { expression: 'word_freq("x x x")["x"]', expected: '3', hidden: true },
            ],
            solution: 'def word_freq(text):\n    counts = {}\n    for word in text.split():\n        counts[word] = counts.get(word, 0) + 1\n    return counts\n',
            explanation: 'counts.get(word, 0) + 1 handles the first sighting of a word, where counts[word] += 1 would raise KeyError. collections.Counter(text.split()) does the same in one line.',
          },
        ], [
          'A dict maps keys to values: with d = {"tea": 2}, d["tea"] is 2. d[k] with a missing key k is an error.',
          'd.get(k, default) returns default when k is missing. "k" in d checks the keys. d.pop(k) removes k and returns its value.',
          'A set, like {1, 2}, holds each value at most once. x in a set is one quick step; a list checks each item.',
          'Dict keys must be values that can\'t change, like strings and numbers. A list can change, so it can\'t be a key.',
        ]),

        chest('py.u2.c1'),

        lesson('py.u2.l3', 'Comprehensions', [
          {
            id: 'py.u2.l3.e1', kind: 'true_false', conceptIds: ['py.comp.list'], difficulty: 'easy',
            claim: '[n * 10 for n in range(3)] gives [0, 10, 20].',
            isTrue: true,
            explanation: 'A list comprehension applies the expression on the left to every item the for clause produces and collects the results in a new list. range(3) is 0, 1, 2, so 30 never appears.',
          },
          {
            id: 'py.u2.l3.e2', kind: 'predict_output', conceptIds: ['py.comp.filter'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`print([x * x for x in range(5) if x % 2 == 0])`),
            options: codeOpts('[0, 4, 16]', '[1, 9]', '[0, 1, 4, 9, 16]', '[4, 16]'),
            correctOptionId: 'a',
            explanation: 'The if clause filters first, keeping 0, 2 and 4, then the expression squares what survives. 0 is even, so it stays; dropping it gives the tempting [4, 16].',
          },
          {
            id: 'py.u2.l3.e3', kind: 'assemble', conceptIds: ['py.comp.filter'], difficulty: 'medium',
            prompt: 'Build a list of the words in words that are longer than 3 characters',
            mono: true,
            tokens: ['[w', 'for w in words', 'if len(w) > 3]', 'if w > 3]', 'while len(w) > 3]', '[len(w)'],
            solution: ['[w', 'for w in words', 'if len(w) > 3]'],
            explanation: 'The shape is [expression for item in iterable if condition]. The expression is w because you want the words, not their lengths, and comprehensions have no while clause.',
          },
          {
            id: 'py.u2.l3.e5', kind: 'code_write', conceptIds: ['py.comp.filter'], difficulty: 'easy',
            prompt: 'Write evens(nums) that returns a new list of only the even numbers, using a list comprehension.',
            language: 'python',
            entryPoint: 'evens',
            starter: 'def evens(nums):\n    return []\n',
            examples: [{ call: 'evens([1, 2, 3, 4])', returns: '[2, 4]' }],
            tests: [
              { expression: 'evens([1, 2, 3, 4])', expected: '[2, 4]' },
              { expression: 'evens([])', expected: '[]' },
              { expression: 'evens([-2, -1, 0])', expected: '[-2, 0]', hidden: true },
            ],
            solution: 'def evens(nums):\n    return [n for n in nums if n % 2 == 0]\n',
            explanation: 'n % 2 == 0 is true for even numbers, including 0 and negatives: in Python -2 % 2 is 0. Checking n % 2 == 1 for odds would also work for negatives, since -1 % 2 is 1.',
          },
          {
            id: 'py.u2.l3.e4', kind: 'fill_blank', conceptIds: ['py.comp.dict'], difficulty: 'medium',
            prompt: 'Build a dict mapping each name to its length',
            template: py(`lengths = {___: ___ for name in names}`),
            bank: ['name', 'len(name)', 'names', 'name:', 'len'],
            solution: ['name', 'len(name)'],
            explanation: 'A dict comprehension puts key: value on the left. {name: len(name) for name in names} turns ["Ada", "Linus"] into {"Ada": 3, "Linus": 5}.',
          },
          {
            id: 'py.u2.l3.e6', kind: 'predict_output', conceptIds: ['py.comp.list', 'py.aliasing'], difficulty: 'hard',
            prompt: 'You build a 2 x 3 grid and set one cell. What does this print?',
            code: py(`
              grid = [[0] * 3] * 2
              grid[0][0] = 1
              print(grid)
            `),
            options: codeOpts('[[1, 0, 0], [0, 0, 0]]', '[[1, 0, 0], [1, 0, 0]]', '[[1, 1, 1], [0, 0, 0]]', 'Error'),
            correctOptionId: 'b',
            flow: {
              actors: [
                { id: 'grid', label: 'grid', icon: '📋' },
                { id: 'row', label: 'One row', icon: '📦' },
              ],
              steps: [
                { from: 'grid', to: 'row', label: 'slot 0 points here' },
                { from: 'grid', to: 'row', label: 'slot 1 points here' },
                { from: 'grid', to: 'row', label: 'grid[0][0] = 1' },
                { from: 'row', to: 'grid', label: 'both rows show 1', tone: 'bad' },
              ],
              show: 'after',
            },
            explanation: 'Multiplying the outer list repeats a reference to one inner list, so both rows are the same object. The comprehension [[0] * 3 for _ in range(2)] builds a fresh row on each pass, giving independent rows.',
          },
        ], [
          '[x * 2 for x in items] builds a new list holding x * 2 for each item x.',
          'Add an if at the end to filter: [x for x in items if x > 0] keeps only the items that pass.',
          'Write key: value before the for, inside braces, to build a dict: {x: x * 2 for x in items}.',
          '[0] * 3 is [0, 0, 0]. But [row] * 2 puts the same row list in twice, not two copies.',
        ]),

        practice('py.u2.p1'),

        lesson('py.u2.l4', 'Errors and exceptions', [
          {
            id: 'py.u2.l4.e4', kind: 'fill_blank', conceptIds: ['py.exc.raise'], difficulty: 'easy',
            prompt: 'Reject negative ages',
            template: py(`
              def set_age(age):
                  if age < 0:
                      ___ ValueError("age must be non-negative")
                  return age
            `),
            bank: ['raise', 'throw', 'return', 'except'],
            solution: ['raise'],
            explanation: 'Python uses raise, not throw. Returning the error object would hand it back silently instead of stopping the caller. ValueError says the type was right but the value was not.',
          },
          {
            id: 'py.u2.l4.e2', kind: 'match_pairs', conceptIds: ['py.exc.types'], difficulty: 'medium',
            prompt: 'Match each line to the exception it raises',
            mono: true,
            pairs: [
              { id: 'a', left: '{}["k"]', right: 'KeyError' },
              { id: 'b', left: '[1][5]', right: 'IndexError' },
              { id: 'c', left: 'int("hi")', right: 'ValueError' },
              { id: 'd', left: '"a" + 1', right: 'TypeError' },
            ],
            explanation: 'ValueError means the type was right but the value was unusable; TypeError means the type itself was wrong. That distinction decides which one you should catch.',
          },
          {
            id: 'py.u2.l4.e1', kind: 'predict_output', conceptIds: ['py.exc.try', 'py.exc.finally'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`
              try:
                  print("a")
                  1 / 0
                  print("x")
              except ZeroDivisionError:
                  print("b")
              finally:
                  print("c")
            `),
            expectedOutput: 'a\nb\nc',
            flow: {
              actors: [
                { id: 'try', label: 'try', icon: '🧪' },
                { id: 'exc', label: 'except', icon: '🛟' },
                { id: 'fin', label: 'finally', icon: '🧹' },
              ],
              steps: [
                { from: 'try', to: 'try', label: 'prints a' },
                { from: 'try', to: 'try', label: '1 / 0 raises', tone: 'bad' },
                { from: 'try', to: 'exc', label: 'jumps, skipping x' },
                { from: 'exc', to: 'exc', label: 'prints b' },
                { from: 'exc', to: 'fin', label: 'always runs' },
                { from: 'fin', to: 'fin', label: 'prints c', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'The exception at 1 / 0 abandons the rest of the try block, so "x" never prints. Python jumps to the matching except, and finally runs no matter how the block ended.',
          },
          {
            id: 'py.u2.l4.e5', kind: 'code_write', conceptIds: ['py.exc.try'], difficulty: 'medium',
            prompt: 'Write safe_div(a, b) that returns a / b, or None if b is zero.',
            language: 'python',
            entryPoint: 'safe_div',
            starter: 'def safe_div(a, b):\n    pass\n',
            examples: [{ call: 'safe_div(6, 3)', returns: '2.0' }],
            tests: [
              { expression: 'safe_div(6, 3)', expected: '2.0' },
              { expression: 'safe_div(1, 0)', expected: 'None' },
              { expression: 'safe_div(0, 5)', expected: '0.0', hidden: true },
            ],
            solution: 'def safe_div(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None\n',
            explanation: 'Wrap the division in try and catch ZeroDivisionError specifically. Checking `if b == 0` first also works; the try version is the "easier to ask forgiveness" style Python favours.',
          },
          {
            id: 'py.u2.l4.e6', kind: 'order_lines', conceptIds: ['py.exc.try', 'py.exc.finally'], difficulty: 'medium',
            prompt: 'Order the blocks of a complete try statement',
            mono: true,
            solution: ['try:', 'except ValueError:', 'else:', 'finally:'],
            explanation: 'else runs only if try raised nothing, so it must come after every except. finally comes last and always runs. Code in else is not protected by the excepts, which keeps them from catching too much.',
          },
          {
            id: 'py.u2.l4.e3', kind: 'choice', conceptIds: ['py.exc.try'], difficulty: 'medium',
            prompt: 'Why is a bare `except:` usually a bad idea?',
            options: opts(
              'It also hides Ctrl-C and real bugs',
              'It is a syntax error in Python 3',
              'It runs slower than a named except',
              'It only catches the first exception type',
            ),
            correctOptionId: 'a',
            explanation: 'A bare except swallows everything, including KeyboardInterrupt and typos like a NameError. It is valid syntax, which is why it slips through review. Catch the exception you expect and let the rest surface.',
          },
        ], [
          'Errors have names: a missing dict key raises KeyError, and an index past the end raises IndexError.',
          'TypeError means the wrong type. ValueError means the right type but an unusable value. raise ValueError("why") signals one yourself.',
          'In a try block, an error skips the rest of the block and jumps to the matching except block.',
          'Order: try, except, else (runs only if nothing was raised), finally (always runs). A bare except: catches everything, even Ctrl-C.',
        ]),

        trophy('py.u2.t', 'Functions and Data complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'py.u3',
      index: 3,
      title: 'Data Structures That Matter',
      description: 'Tuples, hashing, sorting and the collections toolbox',
      color: 'teal',
      nodes: [
        lesson('py.u3.l1', 'Lists vs tuples', [
          {
            id: 'py.u3.l1.e1', kind: 'choice', conceptIds: ['py.tuple'], difficulty: 'intro',
            prompt: 'You store a point as p = (3, 4). What can you NOT do with it?',
            options: opts('Read p[0]', 'Set p[0] = 5', 'Unpack x, y = p', 'Use p as a dict key'),
            correctOptionId: 'b',
            explanation: 'Tuples are immutable: no item assignment, append or remove. Reading, unpacking and using it as a key all work, and being unchangeable is exactly what makes it safe as a key.',
          },
          {
            id: 'py.u3.l1.e2', kind: 'choice', conceptIds: ['py.tuple'], difficulty: 'easy',
            prompt: 'Which is the best fit for a tuple rather than a list?',
            options: opts('An RGB color like (255, 128, 0)', 'A shopping cart users add to', 'Search results you will re-sort', 'A queue of pending jobs'),
            correctOptionId: 'a',
            explanation: 'Use a tuple for a fixed-size record where each position has a meaning: red, green, blue. Use a list for a collection that grows, shrinks or gets reordered, like a cart or a queue.',
          },
          {
            id: 'py.u3.l1.e4', kind: 'predict_output', conceptIds: ['py.unpack'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`
              a, b = 1, 2
              a, b = b, a
              print(a, b)
            `),
            options: opts('2 1', '1 2', '2 2', 'Error'),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'rhs', label: 'Right side', icon: '📦' },
                { id: 'lhs', label: 'a, b', icon: '🏷️' },
              ],
              steps: [
                { from: 'rhs', to: 'rhs', label: 'reads b, a first' },
                { from: 'rhs', to: 'rhs', label: 'builds tuple (2, 1)' },
                { from: 'rhs', to: 'lhs', label: 'unpacks into a, b', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Python evaluates the whole right side first, building the tuple (2, 1), and only then assigns. That is why no temp variable is needed. "2 2" is what you would get by assigning a = b, then b = a, one at a time.',
          },
          {
            id: 'py.u3.l1.e5', kind: 'fill_blank', conceptIds: ['py.unpack'], difficulty: 'medium',
            prompt: 'Split off the first item and keep the rest as a list',
            template: py(`
              first, ___ = [1, 2, 3, 4]
              # first is 1, rest is [2, 3, 4]
            `),
            bank: ['*rest', 'rest', '**rest', '...rest'],
            solution: ['*rest'],
            explanation: 'The star collects "everything else" into a list. Without it, Python expects exactly two values on the right and raises ValueError: too many values to unpack. ** is for dicts in calls, not unpacking.',
          },
          {
            id: 'py.u3.l1.e3', kind: 'true_false', conceptIds: ['py.tuple', 'py.aliasing'], difficulty: 'medium',
            claim: 'This runs without error, and t becomes (1, [2, 3, 4]).',
            code: py(`
              t = (1, [2, 3])
              t[1].append(4)
            `),
            isTrue: true,
            explanation: 'A tuple fixes which objects it points to, not what those objects contain. Slot 1 still holds the same list; the list itself changed. That is also why hash(t) fails: a tuple is hashable only if everything inside is.',
          },
          {
            id: 'py.u3.l1.e6', kind: 'multi_choice', conceptIds: ['py.tuple', 'py.dict'], difficulty: 'medium',
            prompt: 'Which of these can be dict keys?',
            options: codeOpts('(1, 2)', '[1, 2]', '"12"', '(1, [2])'),
            correctOptionIds: ['a', 'c'],
            explanation: 'Keys must be hashable. A tuple of immutable values is; a tuple holding a list is not, because its hash would depend on contents that can change. Lists are never hashable.',
          },
          {
            id: 'py.u3.l1.e7', kind: 'code_write', conceptIds: ['py.tuple', 'py.unpack'], difficulty: 'medium',
            prompt: 'Write min_max(nums) that returns a tuple (smallest, largest) in a single pass. nums is never empty.',
            language: 'python',
            entryPoint: 'min_max',
            starter: 'def min_max(nums):\n    pass\n',
            examples: [{ call: 'min_max([3, 1, 4])', returns: '(1, 4)' }],
            tests: [
              { expression: 'min_max([3, 1, 4, 1, 5])', expected: '(1, 5)' },
              { expression: 'min_max([7])', expected: '(7, 7)' },
              { expression: 'min_max([-2, -9, 0])', expected: '(-9, 0)', hidden: true },
            ],
            solution: 'def min_max(nums):\n    lo = hi = nums[0]\n    for n in nums[1:]:\n        if n < lo:\n            lo = n\n        elif n > hi:\n            hi = n\n    return lo, hi\n',
            explanation: 'return lo, hi builds a tuple, and the caller unpacks it with lo, hi = min_max(nums). Starting both at nums[0] avoids made-up sentinels. min() plus max() also works but walks the list twice.',
          },
        ], [
          'A tuple, such as (2, 5), works like a list that can\'t change. Use one for a fixed record like (x, y).',
          'x, y = p unpacks p into x and y; the whole right side is worked out first. *rest collects leftovers into a list.',
          'Commas make a tuple: return lo, hi gives back the tuple (lo, hi).',
          'A list inside a tuple can still change, so that tuple can\'t be a dict key.',
        ]),

        lesson('py.u3.l2', 'Why dict and set lookups are fast', [
          {
            id: 'py.u3.l2.e1', kind: 'true_false', conceptIds: ['py.bigo'], difficulty: 'easy',
            claim: 'Checking x in my_list gets slower as the list grows.',
            isTrue: true,
            explanation: 'in on a list compares x with each item from the start until it finds a match, so the work grows with the length: O(n). A set jumps straight to where x would be, so its time stays flat on average.',
          },
          {
            id: 'py.u3.l2.e4', kind: 'numeric', conceptIds: ['py.bigo'], difficulty: 'medium',
            prompt: 'A list holds 1,000,000 distinct items. If x is at a random position, about how many comparisons does x in lst make on average?',
            answer: 500000,
            tolerance: 1000,
            unit: 'comparisons',
            explanation: 'The scan stops at the match, and a random position is halfway on average, so about n / 2. If x is absent, it checks all million. A set needs one hash and usually one comparison either way.',
          },
          {
            id: 'py.u3.l2.e2', kind: 'choice', conceptIds: ['py.hash'], difficulty: 'medium',
            prompt: 'A set finds "ada" among a million names in about one step. What makes that possible?',
            options: opts(
              'The hash says which slot to check',
              'It keeps the names sorted',
              'It checks every slot in parallel',
              'It caches the last lookup',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'code', label: 'Your code', icon: '🧑‍💻' },
                { id: 'hash', label: 'hash()', icon: '🔢' },
                { id: 'table', label: 'Hash table', icon: '🗄️' },
              ],
              steps: [
                { from: 'code', to: 'hash', label: 'hash("ada")' },
                { from: 'hash', to: 'code', label: 'a big number' },
                { from: 'code', to: 'table', label: 'go to that slot' },
                { from: 'table', to: 'code', label: 'compare one key: match', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'hash turns the key into a number that picks a slot in an array, so the set compares against only the key or two stored there. Sorting would allow binary search, but that is still about 20 steps for a million.',
          },
          {
            id: 'py.u3.l2.e3', kind: 'rank', conceptIds: ['py.bigo', 'py.hash'], difficulty: 'medium',
            prompt: 'Rank by average time to check if a value is among 1 million items',
            axis: { low: 'Fastest', high: 'Slowest' },
            solution: ['x in a set', 'Binary search on a sorted list', 'x in an unsorted list'],
            explanation: 'A set lookup is O(1) on average. Binary search halves the range each step, O(log n): about 20 steps. A plain list scan is O(n): up to a million comparisons.',
          },
          {
            id: 'py.u3.l2.e5', kind: 'match_pairs', conceptIds: ['py.set.ops'], difficulty: 'medium',
            prompt: 'Match each set operation to what it keeps. Read | as "or", & as "and", - as "minus".',
            pairs: [
              { id: 'a', left: 'a | b', right: 'In either set' },
              { id: 'b', left: 'a & b', right: 'In both sets' },
              { id: 'c', left: 'a - b', right: 'In a but not b' },
              { id: 'd', left: 'a ^ b', right: 'In exactly one' },
            ],
            explanation: 'These run in time proportional to the sets, not their product, because each item is checked by hash. "Find the common items of two lists" is set(a) & set(b), not a nested loop.',
          },
          {
            id: 'py.u3.l2.e7', kind: 'code_write', conceptIds: ['py.hash', 'py.set'], difficulty: 'medium',
            prompt: 'Interview classic: write has_pair_sum(nums, target), True if two different items add up to target. Aim for one pass.',
            language: 'python',
            entryPoint: 'has_pair_sum',
            starter: 'def has_pair_sum(nums, target):\n    return False\n',
            examples: [{ call: 'has_pair_sum([2, 7, 11], 9)', returns: 'True' }],
            tests: [
              { expression: 'has_pair_sum([2, 7, 11], 9)', expected: 'True' },
              { expression: 'has_pair_sum([1, 2], 5)', expected: 'False' },
              { expression: 'has_pair_sum([5], 10)', expected: 'False', hidden: true },
              { expression: 'has_pair_sum([5, 5], 10)', expected: 'True', hidden: true },
            ],
            solution: 'def has_pair_sum(nums, target):\n    seen = set()\n    for n in nums:\n        if target - n in seen:\n            return True\n        seen.add(n)\n    return False\n',
            explanation: 'For each n, ask whether its partner target - n has already appeared. The set makes each check O(1), so the whole thing is O(n) instead of O(n²) nested loops. Adding n after the check stops one item pairing with itself.',
          },
          {
            id: 'py.u3.l2.e6', kind: 'predict_output', conceptIds: ['py.hash', 'py.dict'], difficulty: 'hard',
            prompt: 'Why does this dict end up so small? What does it print?',
            code: py(`
              d = {1: "int", 1.0: "float", True: "bool"}
              print(len(d), d[1])
            `),
            options: opts('3 int', '1 bool', '1 int', '3 bool'),
            correctOptionId: 'b',
            explanation: 'A dict treats keys as the same when they are equal and hash alike. 1 == 1.0 == True, with equal hashes, so all three are one key, and each later value overwrites the earlier. The first key object, 1, is kept.',
          },
          {
            id: 'py.u3.l2.e8', kind: 'explain', conceptIds: ['py.hash'], difficulty: 'hard',
            prompt: 'How does a Python dict find a key so quickly, and what must a key guarantee?',
            keyPoints: [
              'hash(key) is turned into a slot in an internal array',
              'On a collision it probes other slots and compares keys with ==',
              'Average O(1); worst case O(n) if many keys collide',
              'A key must be hashable: its hash cannot change while it is in the dict',
              'Equal keys must have equal hashes',
            ],
            modelAnswer: 'A dict is a hash table. Python calls hash(key), maps that number to a slot in an array and looks there. If another key already sits in that slot, it probes other slots and compares with == until it finds the key or an empty slot. With a good hash this is O(1) on average, but it degrades toward O(n) if many keys collide. That is why keys must be hashable: the hash must never change while the key is stored, so mutable lists are rejected, and equal keys must hash equally, or a lookup would search the wrong slot.',
            followUp: 'What happens to performance if every key hashes to the same value?',
            explanation: 'The two halves interviewers listen for: how the slot is found (hash, then compare on collision) and why keys must be immutable. Mentioning the worst case shows you know O(1) is an average.',
          },
        ], [
          'x in a list compares x with each item in turn, so the work grows with the list\'s length.',
          'A set or dict runs hash(x) to get a number that names one slot, then checks just that slot: about one step.',
          'Binary search on a sorted list halves the range each step: about 20 steps for a million items.',
          'A dict treats equal keys as one key, and in Python 1 == 1.0 == True.',
        ]),

        chest('py.u3.c1'),

        lesson('py.u3.l3', 'Sorting with key', [
          {
            id: 'py.u3.l3.e1', kind: 'hotspot', conceptIds: ['py.sort.key', 'py.list.mutation'], difficulty: 'easy',
            prompt: 'top_three crashes with TypeError. Tap the line with the real bug.',
            code: py(`
              def top_three(scores):
                  ranked = scores.sort(reverse=True)
                  return ranked[:3]
            `),
            correctLine: 2,
            explanation: 'list.sort() sorts in place and returns None on purpose, so ranked is None and line 3 crashes on None[:3]. Line 3 is only where it shows. Use sorted(scores, reverse=True) to get a new list back.',
          },
          {
            id: 'py.u3.l3.e2', kind: 'predict_output', conceptIds: ['py.sort.key'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`
              words = ["kiwi", "fig", "banana"]
              print(sorted(words, key=len))
            `),
            options: codeOpts("['fig', 'kiwi', 'banana']", "['banana', 'fig', 'kiwi']", '[3, 4, 6]', "['banana', 'kiwi', 'fig']"),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'words', label: 'words', icon: '📋' },
                { id: 'key', label: 'key=len', icon: '🔑' },
                { id: 'sort', label: 'sorted()', icon: '⚙️' },
              ],
              steps: [
                { from: 'words', to: 'key', label: 'len of each, once' },
                { from: 'key', to: 'sort', label: '4, 3, 6' },
                { from: 'sort', to: 'sort', label: 'orders by those numbers' },
                { from: 'sort', to: 'words', label: 'returns the words', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'key is called once per item, and items are ordered by what it returns: 3, 4, 6. You get the words back, not the lengths, which rules out [3, 4, 6]. Without key it would be alphabetical, banana first.',
          },
          {
            id: 'py.u3.l3.e3', kind: 'fill_blank', conceptIds: ['py.sort.key'], difficulty: 'medium',
            prompt: 'Sort users oldest first',
            template: py(`
              users = [("ana", 31), ("bo", 25)]
              oldest = sorted(users, key=lambda u: ___, reverse=___)
            `),
            bank: ['u[1]', 'u[0]', 'True', 'False', '-u'],
            solution: ['u[1]', 'True'],
            explanation: 'lambda u: u[1] pulls the age out of each tuple, and reverse=True makes it descending. u[0] would sort by name. A lambda is just a small unnamed function used where a key is needed.',
          },
          {
            id: 'py.u3.l3.e4', kind: 'true_false', conceptIds: ['py.sort.key'], difficulty: 'medium',
            claim: 'sorted([3, "a", 1]) returns a sorted list.',
            isTrue: false,
            explanation: 'Sorting compares items with <, and Python 3 refuses to compare int with str, so it raises TypeError rather than guess. If you really must, give a key that makes everything comparable, like key=str.',
          },
          {
            id: 'py.u3.l3.e5', kind: 'choice', conceptIds: ['py.sort.stable'], difficulty: 'hard',
            prompt: 'You sort employees by name, then sort that result by department. Within each department, names are…',
            options: opts(
              'Alphabetical, because the sort is stable',
              'In random order',
              'Back in their original input order',
              'Reverse alphabetical',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'data', label: 'Employees', icon: '👥' },
                { id: 's1', label: 'By name', icon: '🔤' },
                { id: 's2', label: 'By dept', icon: '🏢' },
              ],
              steps: [
                { from: 'data', to: 's1', label: 'sort by name' },
                { from: 's1', to: 's2', label: 'alphabetical list' },
                { from: 's2', to: 's2', label: 'ties keep their order' },
                { from: 's2', to: 'data', label: 'dept, then name', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Python\'s sort is stable: items with equal keys keep their relative order. So sorting by the secondary key first, then the primary, gives a multi-key sort. One pass with key=lambda e: (e.dept, e.name) does the same.',
          },
          {
            id: 'py.u3.l3.e6', kind: 'predict_output', conceptIds: ['py.sort.stable', 'py.tuple'], difficulty: 'hard',
            prompt: 'Highest score first, ties by name. What does this print?',
            code: py(`
              scores = [("bo", 90), ("al", 85), ("cy", 90)]
              ranked = sorted(scores, key=lambda s: (-s[1], s[0]))
              print([name for name, _ in ranked])
            `),
            options: codeOpts("['bo', 'cy', 'al']", "['cy', 'bo', 'al']", "['al', 'bo', 'cy']", "['al', 'cy', 'bo']"),
            correctOptionId: 'a',
            explanation: 'Tuples compare item by item: first -score, so higher scores come first, then name to break ties. bo and cy tie at 90, so b before c. Negating a number makes one key descending while the other stays ascending.',
          },
          {
            id: 'py.u3.l3.e7', kind: 'code_write', conceptIds: ['py.sort.key', 'py.sort.stable'], difficulty: 'medium',
            prompt: 'Write top_k(words, k): the k longest words, longest first, ties in alphabetical order.',
            language: 'python',
            entryPoint: 'top_k',
            starter: 'def top_k(words, k):\n    return words[:k]\n',
            examples: [{ call: 'top_k(["a", "ccc", "bb"], 2)', returns: "['ccc', 'bb']" }],
            tests: [
              { expression: 'top_k(["a", "ccc", "bb"], 2)', expected: "['ccc', 'bb']" },
              { expression: 'top_k(["ab", "cd", "a"], 1)', expected: "['ab']" },
              { expression: 'top_k([], 3)', expected: '[]', hidden: true },
              { expression: 'top_k(["bb", "aa", "c"], 2)', expected: "['aa', 'bb']", hidden: true },
            ],
            solution: 'def top_k(words, k):\n    return sorted(words, key=lambda w: (-len(w), w))[:k]\n',
            explanation: 'The key (-len(w), w) puts longer words first and breaks ties alphabetically. Slicing [:k] is safe even when k exceeds the length. reverse=True would also flip the alphabetical tie-break, which is the trap.',
          },
        ], [
          'nums.sort() reorders nums itself and returns None; sorted(nums) returns a new sorted list. reverse=True puts largest first.',
          'key=f sorts by f(item) instead of the item: key=len sorts by length. lambda x: x[1] is a tiny function returning x[1].',
          'Sorting compares items with <. Tuples compare item by item, left to right; a number and a string can\'t be compared.',
          'Python\'s sort is stable: items with equal keys keep the order they already had.',
        ]),

        practice('py.u3.p1'),

        lesson('py.u3.l4', 'Counter, defaultdict and deque', [
          {
            id: 'py.u3.l4.e1', kind: 'choice', conceptIds: ['py.counter'], difficulty: 'easy',
            prompt: 'You need the 3 most common words in a big list. Which tool is built for this?',
            options: codeOpts('collections.Counter', 'collections.deque', 'set', 'tuple'),
            correctOptionId: 'a',
            explanation: 'Counter tallies hashable items and has most_common(3) built in. A set throws the counts away, and deque is a queue, not a tally.',
          },
          {
            id: 'py.u3.l4.e2', kind: 'predict_output', conceptIds: ['py.counter'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`
              from collections import Counter
              c = Counter("banana")
              print(c["a"], c["z"])
            `),
            options: opts('3 0', '3 None', '1 0', '3 KeyError'),
            correctOptionId: 'a',
            explanation: 'Counter counts each character, so "a" appears 3 times. A missing key reads as 0 instead of raising KeyError, which is why c[x] += 1 works with no setup.',
          },
          {
            id: 'py.u3.l4.e3', kind: 'hotspot', conceptIds: ['py.defaultdict', 'py.dict.get'], difficulty: 'medium',
            prompt: 'Tap the line that crashes',
            code: py(`
              counts = {}
              for ch in "hello":
                  counts[ch] += 1
              print(counts)
            `),
            correctLine: 3,
            explanation: 'counts[ch] += 1 must read counts[ch] first, and the first time a letter appears there is nothing to read: KeyError. Fix it with counts.get(ch, 0) + 1, defaultdict(int) or Counter.',
          },
          {
            id: 'py.u3.l4.e4', kind: 'predict_output', conceptIds: ['py.defaultdict'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`
              from collections import defaultdict
              groups = defaultdict(list)
              for word in ["ant", "bee", "ape"]:
                  groups[word[0]].append(word)
              print(dict(groups))
            `),
            options: codeOpts("{'a': ['ant', 'ape'], 'b': ['bee']}", "{'a': ['ape'], 'b': ['bee']}", "{'a': 'ape', 'b': 'bee'}", 'KeyError'),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'code', label: 'Your code', icon: '🧑‍💻' },
                { id: 'dd', label: 'defaultdict', icon: '📚' },
              ],
              steps: [
                { from: 'code', to: 'dd', label: 'groups["a"]?' },
                { from: 'dd', to: 'dd', label: 'missing: calls list()' },
                { from: 'dd', to: 'code', label: 'new empty list' },
                { from: 'code', to: 'dd', label: 'append "ant"', tone: 'ok' },
                { from: 'code', to: 'dd', label: 'groups["a"] again' },
                { from: 'dd', to: 'code', label: 'same list: append "ape"', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'defaultdict(list) calls list() to create an empty list the first time a key is missing, then reuses it. So append just works and nothing is overwritten. With a plain dict, the first append raises KeyError.',
          },
          {
            id: 'py.u3.l4.e5', kind: 'choice', conceptIds: ['py.deque', 'py.bigo'], difficulty: 'medium',
            prompt: 'A job queue takes from the front and adds to the back, thousands of times a second. Why is list.pop(0) a poor choice?',
            options: opts(
              'It shifts every remaining item left',
              'It removes from the back',
              'It sorts the list first',
              'It fails on lists of one item',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'w', label: 'Worker', icon: '👷' },
                { id: 'q', label: 'List queue', icon: '📋' },
              ],
              steps: [
                { from: 'w', to: 'q', label: 'pop(0): job 1' },
                { from: 'q', to: 'q', label: 'shift 9,999 items', tone: 'bad' },
                { from: 'w', to: 'q', label: 'pop(0): job 2' },
                { from: 'q', to: 'q', label: 'shift 9,998 items', tone: 'bad' },
              ],
              show: 'after',
              caption: 'deque.popleft() skips the shifting',
            },
            explanation: 'A list is one contiguous array, so removing index 0 moves all the other items down: O(n) per pop. collections.deque is built for both ends, so popleft() and append() are O(1).',
          },
          {
            id: 'py.u3.l4.e6', kind: 'match_pairs', conceptIds: ['py.counter', 'py.defaultdict', 'py.deque'], difficulty: 'medium',
            prompt: 'Match each tool to the job it is best at',
            pairs: [
              { id: 'a', left: 'Counter', right: 'Tally how often items appear' },
              { id: 'b', left: 'defaultdict(list)', right: 'Group items under a key' },
              { id: 'c', left: 'deque', right: 'Fast adds and removes at both ends' },
              { id: 'd', left: 'set', right: 'Drop duplicates, fast membership' },
            ],
            explanation: 'Each one replaces a hand-written pattern: Counter replaces get(k, 0) + 1, defaultdict replaces "if key not in d", deque replaces pop(0). Naming the right one is a quick win in an interview.',
          },
          {
            id: 'py.u3.l4.e7', kind: 'code_write', conceptIds: ['py.counter'], difficulty: 'medium',
            prompt: 'Write first_unique(s): the index of the first character that appears exactly once in s, or -1 if none. Tip: for i, ch in enumerate(s) gives each index with its character.',
            language: 'python',
            entryPoint: 'first_unique',
            starter: 'def first_unique(s):\n    pass\n',
            examples: [{ call: 'first_unique("leetcode")', returns: '0' }],
            tests: [
              { expression: 'first_unique("leetcode")', expected: '0' },
              { expression: 'first_unique("aabb")', expected: '-1' },
              { expression: 'first_unique("loveleetcode")', expected: '2', hidden: true },
              { expression: 'first_unique("")', expected: '-1', hidden: true },
            ],
            solution: 'from collections import Counter\n\ndef first_unique(s):\n    counts = Counter(s)\n    for i, ch in enumerate(s):\n        if counts[ch] == 1:\n            return i\n    return -1\n',
            explanation: 'Two passes: count everything once, then walk s in order and return the first index whose count is 1. That is O(n). Calling s.count(ch) inside the loop rescans the string each time, which is O(n²).',
          },
        ], [
          'Counter(items) counts how often each item appears. A missing item counts as 0, and .most_common(n) gives the top n.',
          'On a plain dict, d[k] += 1 fails the first time, because there is no d[k] to read yet.',
          'defaultdict(list) creates an empty list the first time a missing key is used, so d[k].append(x) just works.',
          'list.pop(0) removes the first item and shifts every other item left. A deque adds and removes at both ends without shifting.',
        ]),

        trophy('py.u3.t', 'Data Structures That Matter complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'py.u4',
      index: 4,
      title: 'Writing Real Python',
      description: 'Copies, cleanup, generators, type hints and tests',
      color: 'orange',
      nodes: [
        lesson('py.u4.l1', 'Names, objects and copies', [
          {
            id: 'py.u4.l1.e1', kind: 'choice', conceptIds: ['py.identity'], difficulty: 'easy',
            prompt: 'a = [1, 2] and b = [1, 2]. What are a == b and a is b?',
            options: opts('True and False', 'True and True', 'False and False', 'False and True'),
            correctOptionId: 'a',
            explanation: '== asks "same value?" and is asks "same object?". Two list literals build two separate lists with equal contents, so == is True and is is False.',
          },
          {
            id: 'py.u4.l1.e5', kind: 'multi_choice', conceptIds: ['py.identity'], difficulty: 'medium',
            prompt: 'Which of these checks are reliable?',
            options: codeOpts('x is None', 'a == b for two lists', 's is "hello"', 'n is 1000'),
            correctOptionIds: ['a', 'b'],
            explanation: 'There is only one None, so is None is exact and idiomatic. Whether two equal strings or numbers are the same object is an interpreter detail; CPython caches some, so is can pass in a test and fail in production. Compare values with ==.',
          },
          {
            id: 'py.u4.l1.e2', kind: 'predict_output', conceptIds: ['py.args.sharing'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`
              def reset(cart):
                  cart.append("pen")
                  cart = []

              c = ["book"]
              reset(c)
              print(c)
            `),
            options: codeOpts("['book', 'pen']", '[]', "['book']", "['pen']"),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'c', label: 'Name c', icon: '🏷️' },
                { id: 'cart', label: 'Name cart', icon: '🏷️' },
                { id: 'list', label: 'The list', icon: '📋' },
                { id: 'new', label: 'New list', icon: '🆕' },
              ],
              steps: [
                { from: 'c', to: 'list', label: 'points to ["book"]' },
                { from: 'cart', to: 'list', label: 'same list, shared' },
                { from: 'cart', to: 'list', label: 'append "pen"' },
                { from: 'cart', to: 'new', label: 'cart rebinds to []' },
                { from: 'list', to: 'c', label: 'c unchanged by rebind', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'The function receives the same list object, so append changes what the caller sees. cart = [] only points the local name at a new list; c still points at the old one. Mutating is shared, rebinding is not.',
          },
          {
            id: 'py.u4.l1.e3', kind: 'true_false', conceptIds: ['py.copy'], difficulty: 'medium',
            claim: 'After this code, a is still [[1, 2], [3, 4]].',
            code: py(`
              a = [[1, 2], [3, 4]]
              b = a.copy()
              b[0][0] = 99
            `),
            isTrue: false,
            flow: {
              actors: [
                { id: 'a', label: 'List a', icon: '📋' },
                { id: 'b', label: 'List b', icon: '📋' },
                { id: 'in', label: 'Inner list', icon: '📦' },
              ],
              steps: [
                { from: 'a', to: 'in', label: 'slot 0 points here' },
                { from: 'b', to: 'in', label: 'slot 0 points here' },
                { from: 'b', to: 'in', label: 'sets [0] to 99' },
                { from: 'in', to: 'a', label: 'a sees 99', tone: 'bad' },
              ],
              show: 'after',
            },
            explanation: '.copy() is shallow: a new outer list whose slots point to the same inner lists. b[0][0] = 99 edits an inner list that a also holds, so a becomes [[99, 2], [3, 4]]. copy.deepcopy copies the inner lists too.',
          },
          {
            id: 'py.u4.l1.e4', kind: 'choice', conceptIds: ['py.copy'], difficulty: 'medium',
            prompt: 'Which gives a fully independent copy of a list of lists?',
            options: codeOpts('copy.deepcopy(a)', 'a.copy()', 'a[:]', 'list(a)'),
            correctOptionId: 'a',
            explanation: 'a.copy(), a[:] and list(a) are all shallow, so the inner lists stay shared. deepcopy walks the whole structure and copies every mutable piece. It is slower, so reach for it only when nesting is involved.',
          },
          {
            id: 'py.u4.l1.e6', kind: 'predict_output', conceptIds: ['py.identity', 'py.tuple'], difficulty: 'hard',
            prompt: 'Same operator, two types. What does this print?',
            code: py(`
              a = [1]
              b = a
              a += [2]
              x = (1,)
              y = x
              x += (2,)
              print(b, y)
            `),
            options: codeOpts('[1, 2] (1,)', '[1] (1,)', '[1, 2] (1, 2)', '[1] (1, 2)'),
            correctOptionId: 'a',
            explanation: 'For a list, += extends it in place, so b, the same list, sees [1, 2]. A tuple cannot change, so x += (2,) builds a new tuple and rebinds x, leaving y at (1,). Mutability decides what += means.',
          },
          {
            id: 'py.u4.l1.e7', kind: 'code_write', conceptIds: ['py.func.mutable_default', 'py.aliasing'], difficulty: 'hard',
            prompt: 'This function leaks items between calls. Fix it so each call without items starts from an empty list. Tip: default to None and make the list inside.',
            language: 'python',
            entryPoint: 'append_to',
            starter: 'def append_to(item, items=[]):\n    items.append(item)\n    return items\n',
            examples: [{ call: 'append_to("a")', returns: "['a']" }],
            tests: [
              { expression: 'append_to("a")', expected: "['a']" },
              { expression: 'append_to("b")', expected: "['b']" },
              { expression: 'append_to("c", ["x"])', expected: "['x', 'c']", hidden: true },
            ],
            solution: 'def append_to(item, items=None):\n    if items is None:\n        items = []\n    items.append(item)\n    return items\n',
            explanation: 'The default list is made once, at def time, so the second call sees "a" too. Defaulting to None and creating the list inside gives every call a fresh one. Use is None, not "if not items", so a caller\'s empty list is still honoured.',
          },
        ], [
          '== asks "same value?", is asks "same object?". Use is only for None. Each [...] you write builds a new list.',
          'A function gets the caller\'s object itself: changing it shows outside, but assigning the parameter something new only moves the local name.',
          'a.copy() is shallow: a new outer list whose slots point at the same inner lists. copy.deepcopy(a) copies the insides too.',
          'On a list, += changes the list itself. A tuple can\'t change, so += builds a new tuple and moves the name to it.',
        ]),

        lesson('py.u4.l2', 'Exceptions and context managers', [
          {
            id: 'py.u4.l2.e1', kind: 'choice', conceptIds: ['py.ctx'], difficulty: 'easy',
            prompt: 'Why write with open(path) as f: instead of f = open(path)?',
            options: opts(
              'The file closes even if an error happens',
              'It reads the file faster',
              'It locks the file from other programs',
              'It loads the whole file into memory',
            ),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'code', label: 'Your code', icon: '🧑‍💻' },
                { id: 'with', label: 'with block', icon: '🔐' },
                { id: 'file', label: 'File', icon: '📄' },
              ],
              steps: [
                { from: 'with', to: 'file', label: 'opens it' },
                { from: 'code', to: 'code', label: 'error mid-block', tone: 'bad' },
                { from: 'with', to: 'file', label: 'closes it anyway', tone: 'ok' },
                { from: 'with', to: 'code', label: 'error keeps propagating' },
              ],
              show: 'after',
            },
            explanation: 'with guarantees cleanup: when the block ends, normally or by exception, the file is closed. With a bare open, an exception before f.close() leaves the file open. It does not change speed or locking.',
          },
          {
            id: 'py.u4.l2.e2', kind: 'true_false', conceptIds: ['py.exc.finally', 'py.ctx'], difficulty: 'easy',
            claim: 'Calling f() still prints "cleanup".',
            code: py(`
              def f():
                  try:
                      return "done"
                  finally:
                      print("cleanup")
            `),
            isTrue: true,
            explanation: 'finally runs on every way out of try: falling off the end, an exception, return or break. That guarantee is what with is built on, and why both are safe for releasing locks, files and connections.',
          },
          {
            id: 'py.u4.l2.e3', kind: 'order_lines', conceptIds: ['py.ctx'], difficulty: 'medium',
            prompt: 'Order what Python does when it runs a with block',
            solution: [
              'Evaluate the expression after with',
              'Call its __enter__ method',
              'Run the indented block',
              'Call __exit__, even if the block raised',
            ],
            flow: {
              actors: [
                { id: 'code', label: 'Your code', icon: '🧑‍💻' },
                { id: 'cm', label: 'Manager', icon: '🔐' },
              ],
              steps: [
                { from: 'code', to: 'cm', label: 'builds the manager' },
                { from: 'code', to: 'cm', label: 'calls __enter__' },
                { from: 'cm', to: 'code', label: 'resource for as' },
                { from: 'code', to: 'code', label: 'runs the block' },
                { from: 'code', to: 'cm', label: 'calls __exit__', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: '__enter__ sets things up and its return value is what as binds. __exit__ always runs, and it receives any exception, so it can clean up and even decide whether to suppress it.',
          },
          {
            id: 'py.u4.l2.e4', kind: 'predict_output', conceptIds: ['py.ctx', 'py.gen'], difficulty: 'medium',
            prompt: '@contextmanager turns a function into a with-manager: code before yield runs on entering the block, code after yield on leaving it. What does this print?',
            code: py(`
              from contextlib import contextmanager
              @contextmanager
              def tag(name):
                  print(f"<{name}>")
                  yield
                  print(f"</{name}>")
              with tag("b"):
                  print("hi")
            `),
            options: opts('<b> then hi then </b>', 'hi then <b> then </b>', '<b> then </b> then hi', '<b> then hi'),
            correctOptionId: 'a',
            explanation: 'Code before yield is the setup, the with block runs while the function is paused at yield, and code after yield is the teardown. Real versions wrap yield in try/finally, or teardown is skipped when the block raises.',
          },
          {
            id: 'py.u4.l2.e6', kind: 'choice', conceptIds: ['py.exc.custom'], difficulty: 'medium',
            prompt: 'Why define class PaymentError(Exception) instead of raising a plain Exception?',
            options: opts(
              'Callers can catch just your errors',
              'Custom exceptions run faster',
              'Plain Exception cannot carry a message',
              'Python requires a custom class',
            ),
            correctOptionId: 'a',
            explanation: 'except PaymentError catches your failures without also swallowing unrelated bugs, which except Exception would. Plain Exception carries messages fine; the point is a name callers can target.',
          },
          {
            id: 'py.u4.l2.e7', kind: 'fill_blank', conceptIds: ['py.exc.custom', 'py.exc.raise'], difficulty: 'medium',
            prompt: 'Turn a low-level error into a clear one, keeping the original cause',
            template: py(`
              try:
                  port = int(raw)
              except ValueError ___ err:
                  ___ ConfigError("port must be a number") from err
            `),
            bank: ['as', 'raise', 'from', 'return', 'with'],
            solution: ['as', 'raise'],
            explanation: 'as err binds the caught exception, and raise ... from err marks it as the direct cause, so the traceback shows your clear message and the original ValueError. return would hand back the error instead of signalling failure.',
          },
          {
            id: 'py.u4.l2.e5', kind: 'predict_output', conceptIds: ['py.exc.try', 'py.exc.types'], difficulty: 'hard',
            prompt: 'KeyError is a kind of LookupError. What does this print?',
            code: py(`
              try:
                  {}["k"]
              except LookupError:
                  print("lookup")
              except KeyError:
                  print("key")
            `),
            options: opts('lookup', 'key', 'lookup then key', 'Error'),
            correctOptionId: 'a',
            explanation: 'except clauses are tried top to bottom and the first match wins. KeyError is a subclass of LookupError, so the broad clause catches it and the KeyError branch can never run. Put specific exceptions first.',
          },
        ], [
          'with open(path) as f: closes the file when the block ends, even if an error happened inside it.',
          'with x as y: calls x.__enter__() before the block, naming its result y, and x.__exit__() after, even on error.',
          'except clauses are tried top to bottom and the first match wins. A general error class also catches its more specific kinds.',
          'class MyError(Exception): defines your own error. except E as err names the caught error; raise X from err records it as the cause.',
        ]),

        chest('py.u4.c1'),

        lesson('py.u4.l3', 'Iterators and generators', [
          {
            id: 'py.u4.l3.e1', kind: 'choice', conceptIds: ['py.gen'], difficulty: 'easy',
            prompt: 'What does yield do that return does not?',
            options: opts(
              'Pauses the function, keeping its state',
              'Ends the function for good',
              'Prints the value',
              'Returns every value as a list',
            ),
            correctOptionId: 'a',
            explanation: 'yield hands one value out and freezes the function, local variables included, until the next value is asked for. return ends the function. That pause is what makes a generator lazy.',
          },
          {
            id: 'py.u4.l3.e2', kind: 'predict_output', conceptIds: ['py.gen'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`
              def count_up(n):
                  print("start")
                  for i in range(n):
                      yield i

              g = count_up(3)
              print("made")
              print(next(g))
            `),
            options: opts('made then start then 0', 'start then made then 0', 'start then 0 then made', 'made then 0'),
            correctOptionId: 'a',
            flow: {
              actors: [
                { id: 'caller', label: 'Caller', icon: '🧑‍💻' },
                { id: 'gen', label: 'Generator', icon: '⚙️' },
              ],
              steps: [
                { from: 'caller', to: 'gen', label: 'count_up(3)' },
                { from: 'gen', to: 'caller', label: 'object, body not run' },
                { from: 'caller', to: 'caller', label: 'prints made' },
                { from: 'caller', to: 'gen', label: 'next(g)' },
                { from: 'gen', to: 'gen', label: 'prints start' },
                { from: 'gen', to: 'caller', label: 'yields 0, pauses', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Calling a generator function runs none of its body; it only returns a generator object. The body starts on the first next(), runs to the first yield and pauses. That is why "start" comes after "made".',
          },
          {
            id: 'py.u4.l3.e3', kind: 'predict_output', conceptIds: ['py.iter', 'py.gen'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`
              nums = (n * n for n in range(4))
              print(sum(nums))
              print(sum(nums))
            `),
            options: opts('14 then 0', '14 then 14', '14 then Error', '0 then 14'),
            correctOptionId: 'a',
            explanation: 'A generator is a one-pass iterator. The first sum consumes it; the second finds it already empty and sums nothing, with no error. Use a list if you need to read the data twice.',
          },
          {
            id: 'py.u4.l3.e4', kind: 'multi_choice', conceptIds: ['py.gen', 'py.iter'], difficulty: 'medium',
            prompt: 'Which of these produce items on demand instead of building them all up front?',
            options: codeOpts('range(10**9)', '(x for x in data)', '[x for x in data]', 'map(str, data)', 'sorted(data)'),
            correctOptionIds: ['a', 'b', 'd'],
            explanation: 'range, generator expressions and map hand out values one at a time, so they use tiny memory even for huge inputs. A list comprehension builds the full list, and sorted must see every item before it can return the smallest.',
          },
          {
            id: 'py.u4.l3.e5', kind: 'order_lines', conceptIds: ['py.iter'], difficulty: 'medium',
            prompt: 'Order what a for loop really does under the hood',
            solution: [
              'Call iter() on the object',
              'Call next() on the iterator',
              'Run the body with that value',
              'Keep calling next() until StopIteration',
              'Leave the loop without an error',
            ],
            flow: {
              actors: [
                { id: 'loop', label: 'for loop', icon: '🔁' },
                { id: 'it', label: 'Iterator', icon: '⚙️' },
              ],
              steps: [
                { from: 'loop', to: 'it', label: 'iter(obj)' },
                { from: 'loop', to: 'it', label: 'next()' },
                { from: 'it', to: 'loop', label: 'a value' },
                { from: 'loop', to: 'loop', label: 'runs the body' },
                { from: 'loop', to: 'it', label: 'next()' },
                { from: 'it', to: 'loop', label: 'StopIteration: done', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Every for loop is iter() once, then next() repeatedly. StopIteration is the normal "no more items" signal, and the loop catches it for you. Lists, files, dicts and generators all follow this protocol.',
          },
          {
            id: 'py.u4.l3.e6', kind: 'code_write', conceptIds: ['py.gen'], difficulty: 'medium',
            prompt: 'Write a generator chunks(items, size) that yields slices of at most size items, like batching images for a model.',
            language: 'python',
            entryPoint: 'chunks',
            starter: 'def chunks(items, size):\n    # yield one batch at a time\n    pass\n',
            examples: [{ call: 'list(chunks([1, 2, 3, 4, 5], 2))', returns: '[[1, 2], [3, 4], [5]]' }],
            tests: [
              { expression: 'list(chunks([1, 2, 3, 4, 5], 2))', expected: '[[1, 2], [3, 4], [5]]' },
              { expression: 'list(chunks([], 3))', expected: '[]' },
              { expression: 'next(chunks("abcd", 3))', expected: "'abc'", hidden: true },
              { expression: 'type(chunks([1], 1)).__name__', expected: "'generator'", hidden: true },
            ],
            solution: 'def chunks(items, size):\n    for i in range(0, len(items), size):\n        yield items[i:i + size]\n',
            explanation: 'range with a step jumps to the start of each chunk, and a slice never runs past the end, so the last chunk is just shorter. Because it yields, the caller holds one batch at a time instead of all of them.',
          },
          {
            id: 'py.u4.l3.e7', kind: 'explain', conceptIds: ['py.gen', 'py.iter'], difficulty: 'hard',
            prompt: 'When would you use a generator instead of returning a list?',
            keyPoints: [
              'A generator produces items one at a time, on demand',
              'Memory stays small even for huge or endless data',
              'The first item is ready before the rest are computed',
              'It can be consumed only once',
              'A list is better when you need len, indexing or several passes',
            ],
            modelAnswer: 'A generator yields items one at a time, only when the consumer asks for the next one. So memory stays flat no matter how big the data is, which matters for a huge log file, a stream of video frames or an endless sequence, and the first result is available immediately instead of after everything is computed. The trade-off is that it is single-pass: once consumed it is empty, and it has no len or indexing. When the data is small, or I need random access or several passes, I return a list.',
            followUp: 'How would you read a 50 GB log file and count error lines?',
            explanation: 'The strong answer names both sides: memory and latency on the plus side, single-pass and no indexing on the minus side. A concrete case, like streaming frames or log lines, makes it convincing.',
          },
        ], [
          'A function with yield is a generator: calling it runs nothing yet. Like range and map, it makes items only when asked.',
          'Each next(g) runs the body up to the next yield, hands out that value and pauses, keeping its variables.',
          'Generators are one-pass: once used up, they yield nothing more. (x * 2 for x in data), in round brackets, is a generator too.',
          'A for loop calls iter(obj) once, then next() again and again until StopIteration says the items ran out; then it ends quietly.',
        ]),

        practice('py.u4.p1'),

        lesson('py.u4.l4', 'Type hints and testing', [
          {
            id: 'py.u4.l4.e1', kind: 'true_false', conceptIds: ['py.typehints'], difficulty: 'easy',
            claim: 'This code raises an error because "ab" is not an int.',
            code: py(`
              def double(x: int) -> int:
                  return x * 2

              print(double("ab"))
            `),
            isTrue: false,
            explanation: 'Hints are not checked when the code runs, so this happily prints abab. Tools such as mypy, pyright and your editor read them and flag the mismatch before you run anything.',
          },
          {
            id: 'py.u4.l4.e2', kind: 'match_pairs', conceptIds: ['py.typehints'], difficulty: 'easy',
            prompt: 'Match each hint to what it means',
            pairs: [
              { id: 'a', left: 'list[int]', right: 'A list of ints' },
              { id: 'b', left: 'dict[str, float]', right: 'str keys, float values' },
              { id: 'c', left: 'int | None', right: 'An int, or None' },
              { id: 'd', left: 'tuple[int, int]', right: 'Exactly two ints' },
            ],
            explanation: 'Container hints name what is inside, and | means "either". tuple[int, int] is a fixed pair, while a tuple of any length is written tuple[int, ...].',
          },
          {
            id: 'py.u4.l4.e3', kind: 'choice', conceptIds: ['py.typehints'], difficulty: 'medium',
            prompt: 'A lookup is hinted def find(user_id: int) -> User | None. What does that hint push callers to do?',
            options: opts(
              'Handle the case where nothing is found',
              'Pass only positive ids',
              'Call it inside a try block',
              'Convert the result to a string',
            ),
            correctOptionId: 'a',
            explanation: 'The return hint documents that lookup can fail. A type checker then flags find(7).name with no None check, catching the classic AttributeError before it ships. Hints say nothing about the sign of an int.',
          },
          {
            id: 'py.u4.l4.e4', kind: 'fill_blank', conceptIds: ['py.testing'], difficulty: 'easy',
            prompt: 'Complete the pytest test',
            template: py(`
              def test_slugify():
                  ___ slugify("Hello World") == "hello-world"
            `),
            bank: ['assert', 'print', 'return', 'check'],
            solution: ['assert'],
            explanation: 'pytest runs every function named test_*, and a failing assert marks the test failed and shows both sides of the comparison. print would only show output; the test would pass even when the result is wrong.',
          },
          {
            id: 'py.u4.l4.e5', kind: 'multi_choice', conceptIds: ['py.testing'], difficulty: 'medium',
            prompt: 'You test is_valid_email(s). Beyond one normal address, which cases are worth adding?',
            options: opts('An empty string', 'An address with no @', 'The same valid address 100 times', 'Leading or trailing spaces'),
            correctOptionIds: ['a', 'b', 'd'],
            explanation: 'Good tests probe boundaries and likely mistakes: empty input, missing parts, stray whitespace. Repeating a case that already passes adds run time but no new information.',
          },
          {
            id: 'py.u4.l4.e6', kind: 'order_lines', conceptIds: ['py.testing'], difficulty: 'medium',
            prompt: 'A user reports a bug. Order the steps of a solid fix.',
            solution: [
              'Write a test that reproduces the bug',
              'Run it and watch it fail',
              'Fix the code',
              'Run the whole test suite',
              'Commit the fix and the test together',
            ],
            flow: {
              actors: [
                { id: 'you', label: 'You', icon: '🧑‍💻' },
                { id: 'tests', label: 'Tests', icon: '🧪' },
                { id: 'code', label: 'Code', icon: '📄' },
              ],
              steps: [
                { from: 'you', to: 'tests', label: 'add a repro test' },
                { from: 'tests', to: 'you', label: 'red: bug confirmed', tone: 'bad' },
                { from: 'you', to: 'code', label: 'fix the bug' },
                { from: 'you', to: 'tests', label: 'run everything' },
                { from: 'tests', to: 'you', label: 'green, nothing else broke', tone: 'ok' },
              ],
              show: 'after',
            },
            explanation: 'Seeing the test fail first proves it actually catches the bug; one that passes before the fix tests the wrong thing. The full suite catches anything the fix broke, and committing the test keeps the bug from returning.',
          },
          {
            id: 'py.u4.l4.e7', kind: 'code_write', conceptIds: ['py.testing', 'py.typehints'], difficulty: 'medium',
            prompt: 'This median() looks right on a quick check but fails the tests. Fix it: sort first, and average the middle two for even lengths.',
            language: 'python',
            entryPoint: 'median',
            starter: 'def median(nums: list[float]) -> float:\n    return nums[len(nums) // 2]\n',
            examples: [{ call: 'median([4, 1, 3, 2])', returns: '2.5' }],
            tests: [
              { expression: 'median([3, 1, 2])', expected: '2' },
              { expression: 'median([4, 1, 3, 2])', expected: '2.5' },
              { expression: 'median([5])', expected: '5', hidden: true },
              { expression: 'median([1, 1, 9])', expected: '1', hidden: true },
            ],
            solution: 'def median(nums: list[float]) -> float:\n    s = sorted(nums)\n    mid = len(s) // 2\n    if len(s) % 2:\n        return s[mid]\n    return (s[mid - 1] + s[mid]) / 2\n',
            explanation: 'The starter only works on sorted, odd-length input, which is exactly what a quick manual check tends to try. Unsorted and even-length tests catch both bugs. sorted() makes a copy, so the caller\'s list keeps its order.',
          },
        ], [
          'Type hints like def f(x: int) -> str: describe types. Python ignores them when running; tools like mypy check them beforehand.',
          'list[int] means a list of ints, and X | None means an X or None. Container hints name what is inside.',
          'pytest runs every function named test_..., and assert fails the test when its condition is false.',
          'Good tests try unusual inputs where code tends to break. For a bug, first write a test that fails, then fix the code.',
        ]),

        trophy('py.u4.t', 'Writing Real Python complete'),
      ],
    }),
  ],
};
