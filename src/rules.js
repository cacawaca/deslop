import { PHRASES, WEAK } from './phrases.js';
import { sentencesOf, wordsOf } from './prose.js';

export const RULES = {
  chatbot: ['a chat reply left in the text', 'в тексте осталась реплика чат-бота'],
  opener: ['a stock opening that fits any topic', 'дежурное начало, которое подойдёт к любой теме'],
  filler: ['words before the thought', 'слова перед мыслью'],
  significance: ['claims importance instead of showing it', 'заявляет о важности, но не показывает её'],
  hype: ['a sales cliche', 'рекламный штамп'],
  office: ['office language: a stiff phrase for a simple word', 'канцелярит: официальный оборот вместо простого слова'],
  summary: ['announces a conclusion', 'объявляет вывод вместо самого вывода'],
  contrast: ['"not just X, but Y" denies something nobody said', '«не просто X, а Y» спорит с тем, чего никто не говорил'],
  'verbal-nouns': ['a chain of nouns made from verbs', 'цепочка отглагольных существительных'],
  overused: ['many overused words close together', 'много стёртых слов рядом'],
  triples: ['one list of three after another', 'тройки однородных слов одна за другой'],
  dashes: ['very many dashes', 'очень много тире'],
  bold: ['so much bold that nothing stands out', 'жирного так много, что он ничего не выделяет'],
  rhythm: ['sentences of the same length', 'предложения одинаковой длины'],
  emoji: ['emoji as bullets or heading icons', 'эмодзи вместо маркеров и значков в заголовках'],
};

const cyrillic = (text) => (text.match(/\p{Script=Cyrillic}/gu)?.length ?? 0) > (text.match(/[a-z]/gi)?.length ?? 0);

// Everything between the last sentence end and the phrase must be markup.
function startsSentence(text, index) {
  const before = text.slice(Math.max(0, index - 60), index);
  return /(?:^|\n[^\S\n]*\n|[.!?…:]["»”)*_]*\s)[\s*_#>("«“\[]*$/u.test(before) || /\n[^\S\n]*(?:#{1,6}|[-*+]|\d+[.)])\s[\s*_\uFFFC]*$/u.test(before) || !before.replace(/[\s*_#]/g, '');
}

export function phraseRules({ text }, report) {
  for (const { rule, lang, pattern, instead, start, unless } of PHRASES) {
    for (const m of text.matchAll(pattern)) {
      if (start && !startsSentence(text, m.index)) continue;
      if (unless?.test(text.slice(Math.max(0, m.index - 50), m.index + m[0].length + 50))) continue;
      report({ rule, lang, index: m.index, length: m[0].length, instead });
    }
  }
}

const CONTRAST = [
  ['en', /(?<!\p{L})(?:not (?:just|merely|simply)|(?:isn|aren|wasn|don|doesn)['’]t (?:just|merely|simply))\s[^.!?;:\n—–]{2,70}?(?:,? but (?!not\b)|\s?[—–]\s?(?:it|they|this|that)(?:['’]s|['’]re| is| are)?|[,;.] (?:it|they|this|that)(?:['’]s|['’]re| is| are) )/giu],
  ['en', /(?<!\p{L})(?:it|this)(?:['’]s not| isn['’]t| is not) (?:just |only )?about [^.!?\n]{2,60}[.;,—–] ?(?:it|this)(?:['’]s| is) about/giu],
  ['ru', /(?<!\p{L})не просто (?!так(?!\p{L}))[^.!?;:\n—–]{2,60}?(?:, (?:а|но и)(?!\p{L})|\s?[—–] (?:это|он|она|оно|они)(?!\p{L}))/giu],
];

export function contrastRule({ text }, report) {
  for (const [lang, pattern] of CONTRAST) {
    for (const m of text.matchAll(pattern)) report({ rule: 'contrast', lang, index: m.index, length: m[0].length, instead: lang === 'ru' ? 'скажите вторую половину' : 'say only the second half' });
  }
  // One "not only ... but also" is ordinary grammar; a habit of it is not.
  for (const [lang, pattern] of [['en', /(?<!\p{L})not only\s[^.!?\n]{2,90}?\sbut(?: also)?(?!\p{L})/giu], ['ru', /(?<!\p{L})не только\s[^.!?\n]{2,90}?,?\s?но и(?!\p{L})/giu]]) {
    const found = [...text.matchAll(pattern)];
    if (found.length < 3 || wordsOf(text).length / found.length > 200) continue;
    report({ rule: 'contrast', lang, index: found[0].index, length: found[0][0].length, count: found.length, instead: lang === 'ru' ? 'оставьте один такой оборот на текст' : 'keep one of these per text' });
  }
}

const VERBAL = /(?<!\p{L})(?:\p{L}{3,}(?:ени|ани|яни|ыти|ити|аци|яци)(?:е|я|ю|ем|и|й|ям|ями|ях|ей)(?!\p{L}))/iu;
const NOT_VERBAL = /^(?:врем|знам|плем|плам|стрем|компани|кампани|герман|испани|британи|румыни|албани|здани|нации|наци|станци|ситуаци|организаци|информаци|документаци|федераци|ассоциаци|корпораци|операци|функци|растени|населени|значени|отношени|решени|мнени|упражнени|предложени|приложени|уравнени|изображени|сообщени|событи|развити|знани|задани|внимани|желани|сознани|дыхани|имени|семени|темени|поколени|учреждени|помещени|отделени|управлени|образовани|питани|собрани|заседани|издани|основани|окончани|состояни|поведени|расстояни)/iu;
const PREPOSITION = /^(?:с|со|без|в|во|на|по|для|к|ко|от|до|из|о|об|за|при|над|под|и|или|а|но|не)$/iu;

export function verbalNounRule({ parts }, report) {
  for (const { text, start } of parts) {
    let chain = [];
    let skipped = 0;
    const finish = () => {
      if (chain.length >= 3) report({ rule: 'verbal-nouns', lang: 'ru', index: start + chain[0].index, length: chain.at(-1).index + chain.at(-1)[0].length - chain[0].index, instead: 'разверните в глаголы: кто что делает' });
      chain = [];
      skipped = 0;
    };
    let previousEnd = 0;
    for (const m of text.matchAll(/\p{L}+/gu)) {
      if (/[^\s]/.test(text.slice(previousEnd, m.index))) finish(); // punctuation breaks a chain
      previousEnd = m.index + m[0].length;
      if (VERBAL.test(m[0]) && !NOT_VERBAL.test(m[0])) { chain.push(m); skipped = 0; } else if (chain.length && (PREPOSITION.test(m[0]) || ++skipped > 1)) finish();
    }
    finish();
  }
}

// Weak words: reported only when at least five, of three kinds, stand within 100 words.
export function overusedRule({ text }, report) {
  const starts = [...text.matchAll(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)].map((m) => m.index);
  const wordNumber = (index) => { let low = 0; let high = starts.length; while (low < high) { const middle = (low + high) >> 1; if (starts[middle] < index) low = middle + 1; else high = middle; } return low; };
  for (const lang of ['en', 'ru']) {
    const hits = WEAK.filter((word) => word.lang === lang).flatMap(({ pattern }, kind) => [...text.matchAll(pattern)].map((m) => ({ index: m.index, word: m[0].toLowerCase().replace(/\s+/g, ' '), kind, at: wordNumber(m.index) }))).sort((a, b) => a.index - b.index);
    for (let from = 0; from < hits.length;) {
      let to = from;
      while (to + 1 < hits.length && hits[to + 1].at - hits[from].at <= 100) to++;
      const group = hits.slice(from, to + 1);
      if (group.length < 5 || new Set(group.map(({ kind }) => kind)).size < 3) { from++; continue; }
      report({ rule: 'overused', lang, index: group[0].index, length: group[0].word.length, words: group.map(({ word }) => word), instead: lang === 'ru' ? 'замените точным словом или удалите те, без которых смысл не меняется' : 'use the exact word, or delete those the sentence does not need' });
      from = to + 1;
    }
  }
}

export function rhythmRules({ text, parts }, report) {
  const prose = parts.filter(({ kind }) => kind === 'paragraph');
  const all = prose.map((part) => part.text).join('\n\n');
  const words = wordsOf(all).length;
  const ru = cyrillic(all);
  const lang = ru ? 'ru' : 'en';

  // Russian needs the dash where English has "is", and dialogue starts with it, so its limit is higher.
  const dashes = [...all.matchAll(/(?<=\S\s?)(?:—|\s–\s)/g)].length - [...all.matchAll(/(?:^|\n)\s*—|[,.!?…]\s—/g)].length;
  const [least, share] = ru ? [8, 18] : [6, 50];
  if (dashes >= least && words / dashes < share) report({ rule: 'dashes', lang, index: prose.find((part) => part.text.includes('—') || part.text.includes(' – ')).start, length: 0, count: dashes, note: `${dashes} / ${words}`, instead: ru ? 'часть замените точкой, запятой или двоеточием' : 'use a full stop, a comma or a colon for some of them' });

  const sentences = prose.flatMap((part) => sentencesOf(part.text)).map((sentence) => wordsOf(sentence).length).filter((n) => n > 0);
  if (sentences.length >= 12) {
    const mean = sentences.reduce((a, b) => a + b) / sentences.length;
    const deviation = Math.sqrt(sentences.reduce((sum, n) => sum + (n - mean) ** 2, 0) / sentences.length);
    if (mean >= 8 && deviation / mean < 0.22) report({ rule: 'rhythm', lang, index: prose[0].start, length: 0, count: sentences.length, note: `${Math.round(mean)} ± ${Math.round(deviation)}`, instead: ru ? 'чередуйте: короткое предложение после длинного' : 'mix them: a short sentence after a long one' });
  }

  // Exactly three: the look-behind skips the end of a longer list.
  const triples = [...all.matchAll(/(?<![\p{L}-])(?<!,\s?(?:\p{L}+ )?)[\p{L}-]+(?: \p{L}+)?, [\p{L}-]+(?: \p{L}+)?,? (?:and|и) [\p{L}-]+/gu)];
  if (triples.length >= 4 && sentences.length / triples.length < 3.5) report({ rule: 'triples', lang, index: text.indexOf(triples[0][0]), length: triples[0][0].length, count: triples.length, instead: ru ? 'оставьте в каждой столько пунктов, сколько нужно по смыслу' : 'keep as many items as the meaning needs, often one or two' });
}

export function lookRules({ text, parts }, source, report) {
  const lang = cyrillic(text) ? 'ru' : 'en';
  const words = wordsOf(text).length;
  // Bold names at the start of list items are a normal glossary; "**Label:** text" in every item is the tic.
  const bold = [...text.matchAll(/(\*\*|__)(?=\S)([^\n]+?)(?<=\S)\1(:?)/g)].filter((m) => !/(?:^|\n)[^\S\n]*(?:[-*+]|\d+[.)])[^\S\n]+$/.test(text.slice(Math.max(0, m.index - 40), m.index)) || m[3] || m[2].endsWith(':'));
  const boldWords = bold.reduce((sum, m) => sum + wordsOf(m[2]).length, 0);
  if (bold.length >= 8 && (words / bold.length < 20 || boldWords / words > 0.2)) report({ rule: 'bold', lang, index: bold[0].index, length: bold[0][0].length, count: bold.length, note: `${bold.length} / ${words}`, instead: lang === 'ru' ? 'оставьте жирным то, что нельзя пропустить' : 'keep bold for what must not be missed' });
  const decorated = parts.filter(({ kind, start, end }) => (kind === 'heading' || kind === 'list') && /^\s*(?:#{1,6}|[-*+])\s+(?:\*\*)?\p{Extended_Pictographic}/u.test(source.slice(start, end)));
  if (decorated.length >= 4) report({ rule: 'emoji', lang, index: decorated[0].start, length: 0, count: decorated.length, instead: lang === 'ru' ? 'хватит слов' : 'the words are enough' });
}
