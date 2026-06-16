import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.js', import.meta.url));

function run(args, input) {
  return execFileSync('node', [CLI, ...args], {
    input: input ?? '',
    encoding: 'utf8',
  });
}

const SAMPLE = '<think>reasoning here</think>The final answer.';

test('default reads stdin and prints the answer', () => {
  const out = run([], SAMPLE);
  assert.equal(out.trim(), 'The final answer.');
});

test('--reasoning prints the reasoning', () => {
  const out = run(['--reasoning'], SAMPLE);
  assert.equal(out.trim(), 'reasoning here');
});

test('--json prints the full structured result', () => {
  const out = run(['--json'], SAMPLE);
  const parsed = JSON.parse(out);
  assert.equal(parsed.answer, 'The final answer.');
  assert.equal(parsed.reasoning, 'reasoning here');
  assert.equal(parsed.truncated, false);
});

test('--tags overrides the recognized tag names', () => {
  const out = run(['--tags', 'scratch'], '<scratch>note</scratch><think>kept</think>done');
  assert.equal(out.trim(), '<think>kept</think>done');
});

test('--help prints usage and exits 0', () => {
  const out = run(['--help']);
  assert.match(out, /Usage: reasonsplit/);
});

test('--version prints a semver string', () => {
  const out = run(['--version']);
  assert.match(out.trim(), /^\d+\.\d+\.\d+$/);
});
