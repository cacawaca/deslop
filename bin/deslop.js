#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { RULES, lint } from '../src/index.js';

const USAGE = `deslop - find cliches and office language in English and Russian prose

Usage:
  deslop <file, folder or -> ...    Markdown and plain text (.md, .markdown, .mdx, .txt)

Options:
  --disable <rules>   skip these rules (comma separated)
  --allow <text>      accept findings that contain this word or phrase (repeatable)
  --max <n>           exit 0 while there are at most n findings (default 0)
  --config <file>     settings file (default: .desloprc.json here or in a parent folder)
  --json              machine-readable output
  --version, --help

Rules:
${Object.entries(RULES).map(([name, [reason]]) => `  ${name.padEnd(14)}${reason}`).join('\n')}

Settings file: { "disable": ["dashes"], "allow": ["robust"] }
In Markdown, <!-- deslop: ignore --> covers its line, or the paragraph below when it
stands alone. "ignore hype,office" limits it to rules; "ignore-file" covers the file.
Code, links, quotations and block quotes are not checked.

This is a style linter, NOT an AI detector: people use all of these phrases too.
Do not use it to accuse anyone.
Exit codes: 0 ok, 1 findings, 2 bad usage or unreadable input.
`;
const SKIPPED = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', 'vendor']);
const TEXT = new Set(['.md', '.markdown', '.mdx', '.txt']);

class UsageError extends Error {}

function options() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        disable: { type: 'string', default: '' }, allow: { type: 'string', multiple: true, default: [] }, max: { type: 'string', default: '0' }, config: { type: 'string' },
        json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' },
      },
    });
  } catch (error) { throw new UsageError(`${error.message}\n\n${USAGE}`); }
}

function* textFiles(path) {
  if (path === '-') { yield path; return; }
  let stat;
  try { stat = statSync(path); } catch { throw new UsageError(`Cannot read ${path}: no such file or folder`); }
  if (!stat.isDirectory()) { yield path; return; }
  for (const entry of readdirSync(path, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (entry.isDirectory() ? !SKIPPED.has(entry.name) : TEXT.has(extname(entry.name).toLowerCase())) yield* textFiles(join(path, entry.name));
  }
}

function findConfig() {
  for (let folder = resolve('.'); ; folder = dirname(folder)) {
    const file = join(folder, '.desloprc.json');
    if (existsSync(file)) return file;
    if (dirname(folder) === folder) return undefined;
  }
}

function settings(values) {
  const file = values.config ?? findConfig();
  let saved = {};
  if (file) {
    try { saved = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch (error) { throw new UsageError(`Cannot read settings from ${file}: ${error.message}`); }
    const isList = (value) => value === undefined || (Array.isArray(value) && value.every((item) => typeof item === 'string'));
    if (!isList(saved?.disable) || !isList(saved?.allow)) throw new UsageError(`${file}: "disable" and "allow" must be lists of strings`);
  }
  const disable = [...(saved.disable ?? []), ...values.disable.split(',').map((rule) => rule.trim()).filter(Boolean)];
  const unknown = disable.find((rule) => !(rule in RULES));
  if (unknown) throw new UsageError(`Unknown rule "${unknown}". Rules: ${Object.keys(RULES).join(', ')}`);
  return { disable, allow: [...(saved.allow ?? []), ...values.allow].filter(Boolean) };
}

const cut = (text, length = 60) => (text.length > length ? `${text.slice(0, length - 1)}…` : text);

function print(file, { findings }) {
  if (!findings.length) return;
  console.log(file === '-' ? 'stdin' : file);
  for (const { line, column, rule, text, reason, instead, words, note } of findings) {
    const what = words ? words.join(', ') : note ?? `"${cut(text)}"`;
    console.log(`  ${`${line}:${column}`.padEnd(8)}${rule.padEnd(14)}${what ? `${what}` : ''}\n          ${reason} → ${instead}`);
  }
  console.log('');
}

function main() {
  const { values, positionals } = options();
  if (values.help) { process.stdout.write(USAGE); return 0; }
  if (values.version) { console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version); return 0; }
  if (!positionals.length) { process.stderr.write(USAGE); return 2; }
  const max = Number(values.max);
  if (!Number.isInteger(max) || max < 0) throw new UsageError(`--max must be a whole number, not "${values.max}"`);
  const chosen = settings(values);
  const files = [...new Set(positionals.flatMap((path) => [...textFiles(path)]))];
  if (!files.length) throw new UsageError('No Markdown or text files found.');
  const results = files.map((file) => ({ file, ...lint(readFileSync(file === '-' ? 0 : file, 'utf8'), { ...chosen, markdown: extname(file).toLowerCase() !== '.txt' }) }));
  const total = results.reduce((sum, { findings }) => sum + findings.length, 0);
  const words = results.reduce((sum, result) => sum + result.words, 0);
  if (values.json) console.log(JSON.stringify({ words, total, files: results }, null, 2));
  else {
    for (const result of results) print(result.file, result);
    console.log(`${total} finding${total === 1 ? '' : 's'} in ${words} words, ${files.length} file${files.length === 1 ? '' : 's'}.${total ? ' Style hints, not proof of who wrote the text.' : ''}`);
  }
  return total > max ? 1 : 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error instanceof UsageError ? error.message : `deslop: ${error.message}`);
  process.exitCode = 2;
}
