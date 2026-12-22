import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BIN = fileURLToPath(new URL('../bin/deslop.js', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'deslop-'));
after(() => rmSync(dir, { recursive: true, force: true }));
const run = (args, input) => spawnSync(process.execPath, [BIN, ...args], { cwd: dir, input, encoding: 'utf8' });

test('exit codes, files, stdin, settings', () => {
  mkdirSync(join(dir, 'docs/node_modules'), { recursive: true });
  writeFileSync(join(dir, 'docs/a.md'), 'We utilize it.\n');
  writeFileSync(join(dir, 'docs/b.txt'), '    We delve into it.\n');
  writeFileSync(join(dir, 'docs/node_modules/c.md'), 'We utilize it.\n');
  const { status, stdout } = run(['docs', '--json']);
  assert.equal(status, 1);
  assert.equal(JSON.parse(stdout).total, 2);
  assert.equal(run(['docs', '--max', '2']).status, 0);
  assert.equal(run(['docs', '--disable', 'office,hype']).status, 0);
  assert.equal(run(['-'], 'Кошка спит.').status, 0);
  assert.match(run(['-'], 'Отдел осуществляет контроль.').stdout, /1:7 .*осуществляет/);
  writeFileSync(join(dir, '.desloprc.json'), '{"disable": ["office"], "allow": ["delve into"]}');
  assert.equal(run(['docs']).status, 0);
  writeFileSync(join(dir, '.desloprc.json'), '{"disable": "office"}');
  assert.equal(run(['docs']).status, 2);
  rmSync(join(dir, '.desloprc.json'));
  for (const args of [[], ['gone.md'], ['docs', '--nope'], ['docs', '--disable', 'nope'], ['docs', '--max', 'x']]) {
    const result = run(args);
    assert.equal(result.status, 2);
    assert.doesNotMatch(result.stderr, /\n\s+at /);
  }
  assert.match(run(['--help']).stdout, /NOT an AI detector/);
});
