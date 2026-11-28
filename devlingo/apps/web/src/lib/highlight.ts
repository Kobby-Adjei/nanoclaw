/**
 * A small Python highlighter. Good enough for lesson snippets, and about 1% the
 * size of a real one -- highlighting only has to help the eye find structure.
 */

export interface Token {
  text: string;
  cls?: string;
}

const KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue',
  'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in',
  'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
]);
const BUILTINS = new Set([
  'print', 'len', 'range', 'type', 'int', 'str', 'float', 'bool', 'list', 'dict', 'set', 'tuple',
  'sum', 'min', 'max', 'sorted', 'enumerate', 'zip', 'map', 'filter', 'abs', 'round', 'repr', 'isinstance',
]);

const PATTERN =
  /(#[^\n]*)|([rbfRBF]{0,2}"(?:[^"\\\n]|\\.)*"|[rbfRBF]{0,2}'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|([^\w#"']+|.)/g;

export function highlightPython(line: string): Token[] {
  const out: Token[] = [];
  for (const m of line.matchAll(PATTERN)) {
    const [text, comment, string, number, ident] = m;
    if (comment) out.push({ text, cls: 'tok-com' });
    else if (string) out.push({ text, cls: 'tok-str' });
    else if (number) out.push({ text, cls: 'tok-num' });
    else if (ident) {
      const after = line.slice((m.index ?? 0) + text.length);
      if (KEYWORDS.has(ident)) out.push({ text, cls: 'tok-kw' });
      else if (BUILTINS.has(ident)) out.push({ text, cls: 'tok-builtin' });
      else if (after.startsWith('(')) out.push({ text, cls: 'tok-fn' });
      else out.push({ text });
    } else out.push({ text });
  }
  return out;
}
