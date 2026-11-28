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
            explanation: 'Any number literal with a decimal point is a float, even when the fractional part is zero. 3 is an int; 3.0 is a float.',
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
            explanation: 'Quotes make a string no matter what is inside them. True and False are bool, and None is the single value of NoneType.',
          },
          {
            id: 'py.u1.l1.e3', kind: 'true_false', conceptIds: ['py.dynamic'], difficulty: 'easy',
            claim: 'This code raises an error because x changes type.',
            code: py(`
              x = 5
              x = "five"
            `),
            isTrue: false,
            explanation: 'Python is dynamically typed: a variable is a name bound to a value, and the name can be re-bound to a value of any type. The type belongs to the value, not to x.',
          },
          {
            id: 'py.u1.l1.e4', kind: 'predict_output', conceptIds: ['py.arith'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`print(7 // 2, 7 % 2)`),
            options: opts('3.5 1', '3 1', '3 0.5', '4 1'),
            correctOptionId: 'b',
            explanation: '// is floor division, so 7 // 2 is 3. % is the remainder, so 7 % 2 is 1. Together they satisfy 2 * 3 + 1 == 7.',
          },
          {
            id: 'py.u1.l1.e5', kind: 'predict_output', conceptIds: ['py.arith', 'py.types'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`print(type(4 / 2).__name__)`),
            options: codeOpts('int', 'float'),
            correctOptionId: 'b',
            explanation: 'In Python 3, / is true division and always returns a float, even when the result is a whole number. 4 / 2 is 2.0. Use // when you want an int.',
          },
          {
            id: 'py.u1.l1.e6', kind: 'assemble', conceptIds: ['py.fstring'], difficulty: 'medium',
            prompt: 'Build an f-string that prints: Hi, Ada!',
            code: py(`name = "Ada"`),
            mono: true,
            tokens: ['print(', 'f"Hi, ', '{name}', '!")', '"Hi, ', '{{name}}', '+name'],
            solution: ['print(', 'f"Hi, ', '{name}', '!")'],
            explanation: 'An f-string starts with f before the quote, and anything in {braces} is evaluated. Doubled braces {{ }} produce literal braces, so {{name}} would print {name}.',
          },
          {
            id: 'py.u1.l1.e7', kind: 'predict_output', conceptIds: ['py.types'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`print("ab" * 3)`),
            expectedOutput: 'ababab',
            explanation: 'Multiplying a string by an int repeats it. "ab" * 3 is "ababab". The same works for lists: [0] * 3 is [0, 0, 0].',
          },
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
            explanation: 'Indexing starts at 0, so s[0] is the first character. Negative indices count from the end: s[-1] is the last character.',
          },
          {
            id: 'py.u1.l2.e2', kind: 'predict_output', conceptIds: ['py.str.slice'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`
              s = "devlingo"
              print(s[1:4])
            `),
            expectedOutput: 'evl',
            explanation: 'A slice s[start:stop] includes start and excludes stop. Indices 1, 2 and 3 are e, v and l. The exclusive stop is why s[0:len(s)] is the whole string.',
          },
          {
            id: 'py.u1.l2.e3', kind: 'choice', conceptIds: ['py.str.slice'], difficulty: 'medium',
            prompt: 'Which expression reverses the string s?',
            options: codeOpts('s[::-1]', 's[-1:]', 's.reverse()', 's[::1]'),
            correctOptionId: 'a',
            explanation: 'The third slice value is the step. A step of -1 walks backwards across the whole string. Strings have no .reverse() method; that exists only on lists, and it reverses in place.',
          },
          {
            id: 'py.u1.l2.e4', kind: 'true_false', conceptIds: ['py.str.immutable'], difficulty: 'medium',
            claim: 'This code changes the first letter of s to "J".',
            code: py(`
              s = "java"
              s[0] = "J"
            `),
            isTrue: false,
            explanation: 'Strings are immutable, so item assignment raises TypeError. To get "Java", build a new string: s = "J" + s[1:], or s.capitalize().',
          },
          {
            id: 'py.u1.l2.e5', kind: 'match_pairs', conceptIds: ['py.str.methods'], difficulty: 'easy',
            prompt: 'Match each call to its result',
            mono: true,
            pairs: [
              { id: 'a', left: '"Hi".upper()', right: '"HI"' },
              { id: 'b', left: '"  hi ".strip()', right: '"hi"' },
              { id: 'c', left: '"a,b".split(",")', right: '["a", "b"]' },
              { id: 'd', left: '"-".join(["a", "b"])', right: '"a-b"' },
            ],
            explanation: 'split turns one string into a list on a separator; join is its inverse and is called on the separator, not the list. strip removes whitespace from both ends only.',
          },
          {
            id: 'py.u1.l2.e6', kind: 'fill_blank', conceptIds: ['py.str.slice'], difficulty: 'medium',
            prompt: 'Take the first three characters of word',
            template: py(`first_three = word[___:___]`),
            bank: ['0', '3', '2', '1', '-3'],
            solution: ['0', '3'],
            explanation: 'Stop is exclusive, so word[0:3] gives indices 0, 1 and 2. You will often see this written word[:3], since a missing start defaults to 0.',
          },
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
            explanation: 'append adds one item to the end, so the list grows from three items to four. len counts items; it does not sum them.',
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
            explanation: 'b = a does not copy the list. It makes b a second name for the same list object, so mutating through b is visible through a. Use a.copy() or list(a) for an independent copy.',
            hint: 'Does "b = a" create a new list?',
          },
          {
            id: 'py.u1.l3.e3', kind: 'choice', conceptIds: ['py.aliasing'], difficulty: 'medium',
            prompt: 'Which line makes b an independent copy of a?',
            options: codeOpts('b = a', 'b = a.copy()', 'b == a', 'b = [a]'),
            correctOptionId: 'b',
            explanation: '.copy() creates a new list holding the same items. [a] is a new list too, but one whose single item is a itself. Note .copy() is shallow: nested lists inside are still shared.',
          },
          {
            id: 'py.u1.l3.e4', kind: 'multi_choice', conceptIds: ['py.list.mutation'], difficulty: 'medium',
            prompt: 'Which of these modify the list in place? Select all that apply.',
            options: codeOpts('nums.sort()', 'sorted(nums)', 'nums.append(1)', 'nums + [1]'),
            correctOptionIds: ['a', 'c'],
            explanation: 'Methods like sort and append change the list and return None. sorted() and + build and return a new list, leaving the original untouched.',
          },
          {
            id: 'py.u1.l3.e5', kind: 'hotspot', conceptIds: ['py.list.basics'], difficulty: 'medium',
            prompt: 'Tap the line that crashes',
            code: py(`
              def last(items):
                  return items[len(items)]

              print(last([1, 2, 3]))
            `),
            correctLine: 2,
            explanation: 'Valid indices run from 0 to len(items) - 1, so items[len(items)] is always one past the end and raises IndexError. Use items[-1] for the last item.',
          },
          {
            id: 'py.u1.l3.e6', kind: 'predict_output', conceptIds: ['py.list.basics', 'py.str.slice'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`print([1, 2, 3, 4, 5][-2:])`),
            expectedOutput: '[4, 5]',
            explanation: 'Slicing works on lists exactly as on strings. [-2:] starts two from the end and runs to the end.',
          },
        ]),

        practice('py.u1.p1'),

        lesson('py.u1.l4', 'Decisions and loops', [
          {
            id: 'py.u1.l4.e1', kind: 'predict_output', conceptIds: ['py.truthy'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`print(bool(""), bool([0]))`),
            options: codeOpts('False False', 'False True', 'True False', 'True True'),
            correctOptionId: 'b',
            explanation: 'Empty containers and empty strings are falsy. [0] is not empty -- it holds one item -- so it is truthy, even though that item is itself falsy.',
          },
          {
            id: 'py.u1.l4.e2', kind: 'multi_choice', conceptIds: ['py.truthy'], difficulty: 'medium',
            prompt: 'Which values are falsy? Select all that apply.',
            options: codeOpts('0', '"0"', 'None', '[]', '" "'),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'Zero, None and empty containers are falsy. "0" and " " are non-empty strings, so they are truthy -- a common source of bugs when parsing input.',
          },
          {
            id: 'py.u1.l4.e3', kind: 'predict_output', conceptIds: ['py.for'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`print(list(range(2, 8, 2)))`),
            expectedOutput: '[2, 4, 6]',
            explanation: 'range(start, stop, step) stops before stop, just like slicing. 8 is excluded.',
          },
          {
            id: 'py.u1.l4.e4', kind: 'order_lines', conceptIds: ['py.for', 'py.if'], difficulty: 'medium',
            prompt: 'Order the lines to print only the even numbers from 0 to 9',
            mono: true,
            solution: ['for n in range(10):', '    if n % 2 == 0:', '        print(n)'],
            explanation: 'The loop header comes first, the condition is indented inside it, and the print is indented inside the condition. Indentation is the block structure in Python.',
          },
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
            explanation: 'Python spells it elif, not else if. Branches are tested top to bottom and only the first true one runs, which is why the higher threshold must come first.',
          },
          {
            id: 'py.u1.l4.e6', kind: 'code_write', conceptIds: ['py.for', 'py.if'], difficulty: 'medium',
            prompt: 'Write count_vowels(s) that returns how many vowels (a, e, i, o, u) are in s. Treat upper and lower case the same.',
            language: 'python',
            entryPoint: 'count_vowels',
            starter: 'def count_vowels(s):\n    # your code here\n    pass\n',
            examples: [{ call: 'count_vowels("Hello")', returns: '2' }],
            tests: [
              { expression: 'count_vowels("Hello")', expected: '2' },
              { expression: 'count_vowels("")', expected: '0' },
              { expression: 'count_vowels("AEIOU")', expected: '5', hidden: true },
              { expression: 'count_vowels("rhythm")', expected: '0', hidden: true },
            ],
            solution: 'def count_vowels(s):\n    count = 0\n    for ch in s.lower():\n        if ch in "aeiou":\n            count += 1\n    return count\n',
            explanation: 'Lowercase once with s.lower(), then test each character with `in "aeiou"`. A one-line version: return sum(ch in "aeiou" for ch in s.lower()).',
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
            explanation: 'Nothing inside the loop changes n, so n > 0 stays true forever. A while loop needs its body to move toward making the condition false -- here, n -= 1.',
          },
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
            id: 'py.u2.l1.e2', kind: 'assemble', conceptIds: ['py.func.def'], difficulty: 'easy',
            prompt: 'Define a function that returns the square of n',
            mono: true,
            tokens: ['def', 'square(n):', 'return', 'n * n', 'print', 'square n:', 'func'],
            solution: ['def', 'square(n):', 'return', 'n * n'],
            explanation: 'A function starts with def, then the name, parameters in parentheses, and a colon. return sends the value back to the caller.',
          },
          {
            id: 'py.u2.l1.e3', kind: 'predict_output', conceptIds: ['py.func.defaults'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`
              def greet(name, greeting="Hello"):
                  return f"{greeting}, {name}"

              print(greet("Ada", "Hi"))
            `),
            expectedOutput: 'Hi, Ada',
            explanation: 'A default is only used when the caller omits that argument. Here "Hi" is passed explicitly, so it replaces "Hello".',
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
            explanation: 'Default values are evaluated once, when def runs -- not on each call. Every call that omits items shares that one list, so it accumulates. Use items=None and create the list inside the function.',
            hint: 'When is the default [] created?',
          },
          {
            id: 'py.u2.l1.e5', kind: 'hotspot', conceptIds: ['py.func.mutable_default'], difficulty: 'hard',
            prompt: 'Tap the line that causes a bug across calls',
            code: py(`
              def tag(word, seen=set()):
                  seen.add(word)
                  return len(seen)

              tag("a")
              print(tag("b"))
            `),
            correctLine: 1,
            explanation: 'seen=set() is evaluated once at definition time, so every call shares one set. The fix is seen=None, then `if seen is None: seen = set()` inside.',
          },
          {
            id: 'py.u2.l1.e6', kind: 'code_write', conceptIds: ['py.func.def', 'py.func.return'], difficulty: 'medium',
            prompt: 'Write reverse_words(s) that returns the words of s in reverse order, separated by single spaces.',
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
            explanation: 'split() with no argument splits on any run of whitespace and drops empties. Reverse the list with [::-1], then join it back with " ".',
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
        ]),

        lesson('py.u2.l2', 'Dicts and sets', [
          {
            id: 'py.u2.l2.e1', kind: 'predict_output', conceptIds: ['py.dict.get'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`
              stock = {"apples": 3}
              print(stock.get("pears", 0))
            `),
            options: codeOpts('0', 'None', 'KeyError', '3'),
            correctOptionId: 'a',
            explanation: 'get returns the default you pass when the key is missing. stock["pears"] would raise KeyError; get(key) with no default returns None.',
          },
          {
            id: 'py.u2.l2.e2', kind: 'predict_output', conceptIds: ['py.set'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`print(len({1, 1, 2, 3, 3}))`),
            expectedOutput: '3',
            explanation: 'A set holds each value at most once, so duplicates collapse. {1, 1, 2, 3, 3} is {1, 2, 3}.',
          },
          {
            id: 'py.u2.l2.e3', kind: 'choice', conceptIds: ['py.set', 'py.dict'], difficulty: 'medium',
            prompt: 'You need to check "is this user id banned?" millions of times. Which structure for the banned ids?',
            options: opts('list', 'set', 'tuple', 'str'),
            correctOptionId: 'b',
            explanation: 'Membership in a set is a hash lookup, O(1) on average. In a list or tuple it is a linear scan, O(n), which adds up fast at millions of checks.',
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
            explanation: '`in` on a dict checks keys, not values. items() is what you loop over when you need both: for k, v in d.items().',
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
            explanation: 'counts.get(word, 0) + 1 handles the first sighting of a word without a KeyError. collections.Counter(text.split()) does the same in one line.',
          },
          {
            id: 'py.u2.l2.e6', kind: 'true_false', conceptIds: ['py.dict'], difficulty: 'medium',
            claim: 'A list can be used as a dictionary key.',
            isTrue: false,
            explanation: 'Keys must be hashable, and a list is mutable, so it is not. If its contents changed, its hash would change and the dict could no longer find it. Use a tuple instead.',
          },
        ]),

        chest('py.u2.c1'),

        lesson('py.u2.l3', 'Comprehensions', [
          {
            id: 'py.u2.l3.e1', kind: 'predict_output', conceptIds: ['py.comp.list'], difficulty: 'easy',
            prompt: 'What does this print?',
            code: py(`print([n * 10 for n in range(3)])`),
            expectedOutput: '[0, 10, 20]',
            explanation: 'A list comprehension applies the expression on the left to every item the for clause produces, collecting the results into a new list.',
          },
          {
            id: 'py.u2.l3.e2', kind: 'predict_output', conceptIds: ['py.comp.filter'], difficulty: 'medium',
            prompt: 'What does this print?',
            code: py(`print([x * x for x in range(5) if x % 2 == 0])`),
            options: codeOpts('[0, 4, 16]', '[1, 9]', '[0, 1, 4, 9, 16]', '[4, 16]'),
            correctOptionId: 'a',
            explanation: 'The if clause filters first -- keeping 0, 2 and 4 -- then the expression squares what survives. 0 is even, so it stays.',
          },
          {
            id: 'py.u2.l3.e3', kind: 'assemble', conceptIds: ['py.comp.filter'], difficulty: 'medium',
            prompt: 'Build a comprehension of the words in words longer than 3 characters',
            mono: true,
            tokens: ['[w', 'for w in words', 'if len(w) > 3]', 'if w > 3]', 'while len(w) > 3]', '[len(w)'],
            solution: ['[w', 'for w in words', 'if len(w) > 3]'],
            explanation: 'The shape is [expression for item in iterable if condition]. The expression is just w because you want the words themselves, not their lengths.',
          },
          {
            id: 'py.u2.l3.e4', kind: 'fill_blank', conceptIds: ['py.comp.dict'], difficulty: 'medium',
            prompt: 'Build a dict mapping each name to its length',
            template: py(`lengths = {___: ___ for name in names}`),
            bank: ['name', 'len(name)', 'names', 'name:', 'len'],
            solution: ['name', 'len(name)'],
            explanation: 'A dict comprehension uses key: value on the left. {name: len(name) for name in names} turns ["Ada", "Linus"] into {"Ada": 3, "Linus": 5}.',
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
            explanation: 'n % 2 == 0 is true for even numbers, including 0 and negatives: in Python -2 % 2 is 0.',
          },
          {
            id: 'py.u2.l3.e6', kind: 'choice', conceptIds: ['py.comp.list'], difficulty: 'hard',
            prompt: 'What does [[0] * 3 for _ in range(2)] produce that [[0] * 3] * 2 does not?',
            options: opts(
              'Two independent rows',
              'A list of length 6',
              'Rows filled with None',
              'Nothing, they are identical',
            ),
            correctOptionId: 'a',
            explanation: 'Multiplying the outer list repeats a reference to one inner list, so changing grid[0][0] changes every row. The comprehension evaluates [0] * 3 freshly each iteration, giving independent rows.',
          },
        ]),

        practice('py.u2.p1'),

        lesson('py.u2.l4', 'Errors and exceptions', [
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
            explanation: 'The exception at 1 / 0 skips the rest of the try block, so "x" never prints. The matching except runs, and finally runs no matter what.',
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
            explanation: 'ValueError means the type was right but the value was not usable; TypeError means the type itself was wrong. That distinction decides which one you should catch.',
          },
          {
            id: 'py.u2.l4.e3', kind: 'choice', conceptIds: ['py.exc.try'], difficulty: 'medium',
            prompt: 'Why is a bare `except:` usually a bad idea?',
            options: opts(
              'It also catches KeyboardInterrupt and real bugs, hiding them',
              'It is a syntax error in Python 3',
              'It runs slower than a named except',
              'It only catches the first exception type',
            ),
            correctOptionId: 'a',
            explanation: 'A bare except swallows everything, including Ctrl-C and typos like a NameError. Catch the specific exception you expect, and let the unexpected ones surface.',
          },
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
            explanation: 'Python uses raise, not throw. Raising ValueError tells the caller the argument was the right type but an invalid value.',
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
            explanation: 'else runs only if the try block raised nothing, and must come after every except. finally always comes last and always runs.',
          },
        ]),

        trophy('py.u2.t', 'Functions and Data complete'),
      ],
    }),
  ],
};
