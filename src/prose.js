// Finds the author's own prose. Everything else (code, quotes, links, markup) is replaced character by character,
// so every index in the result is also an index in the original text.

const SPACE = (s) => s.replace(/[^\n]/g, ' ');
const OBJECT = (s) => s.replace(/[^\n]/g, '\uFFFC'); // "something stands here": not a word and not a space

export function extractProse(source, { markdown = true } = {}) {
  let text = source.replace(/^\uFEFF/, ' ').replace(/\r/g, ' ');
  const ignored = [];
  if (markdown) {
    text = text.replace(/^\s*---[ \t]*\n[\s\S]*?\n(?:---|\.\.\.)[ \t]*(?=\n|$)/, (m) => (/^[\w-]+\s*:/m.test(m) ? SPACE(m) : m));
    text = maskCode(text);
    for (const m of text.matchAll(/<!--([\s\S]*?)(?:-->|$)/g)) {
      const rule = /^\s*deslop:\s*(ignore-file|ignore)\b\s*([\w,\s-]*)$/.exec(m[1]);
      if (rule) ignored.push({ index: m.index, end: m.index + m[0].length, file: rule[1] === 'ignore-file', rules: rule[2].split(/[\s,]+/).filter(Boolean) });
    }
    text = text
      .replace(/<!--[\s\S]*?(?:-->|$)/g, SPACE)
      .replace(/^[ \t]*\[[^\]\n]+\]:[ \t]*\S.*$/gm, SPACE)
      .replace(/(`+)(?!`)((?:[^`\n]|\n(?!\s*\n))+?|(?:(?!\1)[^\n])+?)\1(?!`)/g, OBJECT)
      .replace(/!\[[^\]\n]*\](?:\([^)\n]*\)|\[[^\]\n]*\])/g, OBJECT)
      .replace(/\]\([^)\n]*\)/g, (m) => `]${SPACE(m.slice(1))}`)
      .replace(/<\/?[a-zA-Z][^>\n]*>/g, SPACE)
      .replace(/^[ \t]*>.*$/gm, SPACE);
  }
  text = text
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"'«»]+/g, OBJECT)
    .replace(/«[^«»]{1,600}?»/g, quote)
    .replace(/[“„][^“”„]{1,600}?[”“]/g, quote)
    .replace(/(?<![\p{L}\p{N}"])"(?=\S)[^"]{1,600}?(?<=\S)"(?![\p{L}\p{N}"])/gu, quote);
  return { text, ignored, parts: splitParts(text, markdown) };
}

// A quotation never runs over an empty line; then the mark was something else (inches, a typo).
const quote = (m) => (/\n\s*\n/.test(m) ? m : OBJECT(m));

function maskCode(text) {
  const lines = text.split('\n');
  let fence = null;
  let inList = false;
  let blank = true;
  return lines.map((line) => {
    if (fence) {
      if (new RegExp(`^[\\s>]*\\${fence[0]}{${fence.length},}\\s*$`).test(line)) fence = null;
      blank = false;
      return SPACE(line);
    }
    const open = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)*(`{3,}|~{3,})[^`]*$/.exec(line);
    if (open) { fence = open[1]; return SPACE(line); }
    if (!line.trim()) { blank = true; return line; }
    if (/^\s*(?:[-*+]|\d+[.)])\s/.test(line)) inList = true;
    else if (blank && !/^\s{2,}/.test(line)) inList = false;
    if (blank && !inList && /^(?: {4}|\t)/.test(line)) return SPACE(line); // stays "blank" for the next code line
    blank = false;
    return line;
  }).join('\n');
}

// Paragraphs, list items, headings and table rows with their place in the text.
function splitParts(text, markdown) {
  const parts = [];
  let index = 0;
  let open = null;
  for (const line of text.split('\n')) {
    const end = index + line.length;
    const kind = !markdown ? 'paragraph' : /^\s{0,3}#{1,6}\s/.test(line) ? 'heading' : /^\s*(?:[-*+]|\d+[.)])\s/.test(line) ? 'list' : /^\s*\|/.test(line) ? 'table' : 'paragraph';
    if (!line.trim()) open = null;
    else if (open && kind === 'paragraph') open.end = end;
    else {
      parts.push({ kind, start: index, end });
      open = kind === 'heading' || kind === 'table' ? null : parts.at(-1);
    }
    index = end + 1;
  }
  return parts.map((part) => ({ ...part, text: text.slice(part.start, part.end) }));
}

const SHORT = new Set('mr mrs ms dr prof st vs etc fig no e.g i.e г гг в вв ул д стр им проф рис табл см ср напр др пр т т.е т.к т.д т.п тыс млн млрд руб'.split(' '));

export function sentencesOf(text) {
  const found = [];
  let start = 0;
  for (const m of text.matchAll(/[.!?…]+["»”')*_\]]*\s+(?=["«“(*_—–-]*\s*[\p{Lu}\p{N}\uFFFC])/gu)) {
    const word = /([\p{L}\p{N}.]+)$/u.exec(text.slice(Math.max(0, m.index - 20), m.index))?.[1] ?? '';
    if (text[m.index] === '.' && (/^\p{Lu}$/u.test(word) || SHORT.has(word.toLowerCase()))) continue;
    found.push(text.slice(start, m.index + 1));
    start = m.index + m[0].length;
  }
  if (text.slice(start).trim()) found.push(text.slice(start));
  return found;
}

export const wordsOf = (text) => text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
