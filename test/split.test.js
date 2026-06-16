import { test } from 'node:test';
import assert from 'node:assert/strict';
import { split } from '../src/index.js';

test('plain text with no reasoning is returned as answer', () => {
  const r = split('The capital of France is Paris.');
  assert.equal(r.answer, 'The capital of France is Paris.');
  assert.equal(r.reasoning, '');
  assert.deepEqual(r.blocks, []);
  assert.equal(r.truncated, false);
});

test('extracts a single <think> block and keeps the answer', () => {
  const r = split('<think>The user asks for 2+2. That is 4.</think>The answer is 4.');
  assert.equal(r.answer, 'The answer is 4.');
  assert.equal(r.reasoning, 'The user asks for 2+2. That is 4.');
  assert.equal(r.blocks.length, 1);
  assert.equal(r.blocks[0].tag, 'think');
  assert.equal(r.blocks[0].closed, true);
});

test('handles reasoning that comes after the answer', () => {
  const r = split('Final: 42.<think>Because 6 times 7 is 42.</think>');
  assert.equal(r.answer, 'Final: 42.');
  assert.equal(r.reasoning, 'Because 6 times 7 is 42.');
});

test('joins multiple reasoning blocks with a blank line', () => {
  const r = split('<think>step one</think>middle<thinking>step two</thinking>end');
  assert.equal(r.answer, 'middleend');
  assert.equal(r.reasoning, 'step one\n\nstep two');
  assert.equal(r.blocks.length, 2);
  assert.equal(r.blocks[0].tag, 'think');
  assert.equal(r.blocks[1].tag, 'thinking');
});

test('tag matching is case-insensitive', () => {
  const r = split('<THINK>hmm</Think>done');
  assert.equal(r.answer, 'done');
  assert.equal(r.reasoning, 'hmm');
});

test('opening tags with attributes are recognized', () => {
  const r = split('<think id="1">pondering</think>ok');
  assert.equal(r.answer, 'ok');
  assert.equal(r.reasoning, 'pondering');
});

test('nested tags of the same name are treated as one outer block', () => {
  const r = split('<think>outer <think>inner</think> outer-end</think>ANSWER');
  assert.equal(r.answer, 'ANSWER');
  assert.equal(r.reasoning, 'outer <think>inner</think> outer-end');
  assert.equal(r.blocks.length, 1);
});

test('an unclosed block marks the result as truncated', () => {
  const r = split('<think>still reasoning and the stream cut o');
  assert.equal(r.truncated, true);
  assert.equal(r.answer, '');
  assert.equal(r.reasoning, 'still reasoning and the stream cut o');
  assert.equal(r.blocks[0].closed, false);
});

test('infers a missing opening tag (DeepSeek style closing-only)', () => {
  const r = split('Let me work through this carefully.</think>The result is 7.');
  assert.equal(r.answer, 'The result is 7.');
  assert.equal(r.reasoning, 'Let me work through this carefully.');
  assert.equal(r.blocks[0].inferredOpen, true);
});

test('inferMissingOpen=false leaves a stray closing tag in the answer', () => {
  const r = split('text</think>more', { inferMissingOpen: false });
  assert.equal(r.reasoning, '');
  assert.equal(r.answer, 'text</think>more');
});

test('custom tag list is honored and defaults are ignored', () => {
  const r = split('<scratch>notes</scratch><think>kept</think>answer', { tags: ['scratch'] });
  assert.equal(r.reasoning, 'notes');
  assert.equal(r.answer, '<think>kept</think>answer');
});

test('whitespace around blocks and answer is trimmed', () => {
  const r = split('  <think>  spaced  </think>   the answer   ');
  assert.equal(r.answer, 'the answer');
  assert.equal(r.reasoning, 'spaced');
});
