// A small notation for phrases, so that the lists stay readable:
//   *      any ending (word forms):   осуществля*  ->  осуществляет, осуществляются, ...
//   ~      up to three words between: играет~ роль ->  играет здесь очень важную роль
//   (a|b)  alternatives, ? optional, a space also matches a line break inside a paragraph
// JavaScript's \b and \w know only Latin letters, hence the \p{L} look-arounds.
const GAP = '(?:[^\\S\\n]|\\n(?![^\\S\\n]*\\n))';

export function compile(phrase) {
  let body = '';
  for (const char of phrase) {
    if (char === ' ') body += `${GAP}+`;
    else if (char === '*') body += '\\p{L}*';
    else if (char === '~') body += `(?:${GAP}+[\\p{L}-]+){0,3}?`;
    else if (char === '(') body += '(?:';
    else if (char === '\'') body += "['’]";
    else if (char === 'е' || char === 'ё') body += '[её]';
    else if (char === '-') body += '[-‑]';
    else if (char === '—') body += '[—–-]';
    else body += char;
  }
  const before = /^\p{L}|^\(/u.test(phrase) ? '(?<![\\p{L}\\p{N}_-])' : ''; // ", highlighting" follows a letter
  return new RegExp(`${before}(?:${body})(?![\\p{L}\\p{N}_])`, 'giu');
}
