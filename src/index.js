import { extractProse, wordsOf } from './prose.js';
import { RULES, contrastRule, lookRules, overusedRule, phraseRules, rhythmRules, verbalNounRule } from './rules.js';

export { RULES } from './rules.js';

/**
 * Find cliches in English and Russian prose. This judges style; it cannot tell who wrote a text.
 * disable: rule names to skip. allow: words or phrases that are fine in this project.
 */
export function lint(source, { markdown = true, disable = [], allow = [] } = {}) {
  const prose = extractProse(source, { markdown });
  const found = [];
  const report = (finding) => { if (!disable.includes(finding.rule)) found.push(finding); };
  phraseRules(prose, report);
  contrastRule(prose, report);
  verbalNounRule(prose, report);
  overusedRule(prose, report);
  rhythmRules(prose, report);
  if (markdown) lookRules(prose, source, report);

  const allowed = allow.map((text) => text.toLowerCase());
  const ignored = ignoredRanges(prose);
  const findings = longestOnly(found)
    .map((finding) => ({ ...finding, text: source.slice(finding.index, finding.index + finding.length).replace(/\s+/g, ' ') }))
    .filter(({ text, index, rule }) => !allowed.some((word) => text.toLowerCase().includes(word)) && !ignored(rule, index))
    .sort((a, b) => a.index - b.index)
    .map(({ rule, lang, index, length, text, instead, count, words, note }) => ({
      rule, lang, ...place(source, index), index, length, text, reason: RULES[rule][lang === 'ru' ? 1 : 0], instead, ...(count && { count }), ...(words && { words }), ...(note && { note }),
    }));
  return { words: wordsOf(prose.text).length, findings };
}

// Where two phrases overlap, the longer one explains more; the reader needs one remark, not two.
function longestOnly(findings) {
  const isPhrase = ({ length, count, words }) => length > 0 && !count && !words;
  const kept = [];
  for (const finding of findings.filter(isPhrase).sort((a, b) => b.length - a.length)) {
    if (!kept.some(({ index, length }) => finding.index < index + length && index < finding.index + finding.length)) kept.push(finding);
  }
  return [...kept, ...findings.filter((finding) => !isPhrase(finding))];
}

function place(source, index) {
  const before = source.slice(0, index).split('\n');
  return { line: before.length, column: before.at(-1).length + 1 };
}

// <!-- deslop: ignore --> covers its own line, or the paragraph or list below when it stands alone.
function ignoredRanges({ text, ignored }) {
  const ranges = ignored.map(({ index, end, file, rules }) => {
    if (file) return { from: 0, to: Infinity, rules };
    const lineStart = text.lastIndexOf('\n', index) + 1;
    const lineEnd = text.indexOf('\n', end) < 0 ? text.length : text.indexOf('\n', end);
    if (text.slice(lineStart, lineEnd).trim()) return { from: lineStart, to: lineEnd, rules };
    const rest = text.slice(end);
    const begin = rest.search(/\S/);
    const stop = begin < 0 ? -1 : rest.slice(begin).search(/\n[^\S\n]*\n/);
    return { from: index, to: stop < 0 ? text.length : end + begin + stop, rules };
  });
  return (rule, index) => ranges.some(({ from, to, rules }) => index >= from && index <= to && (!rules.length || rules.includes(rule)));
}
