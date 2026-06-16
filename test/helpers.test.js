import { test } from 'node:test';
import assert from 'node:assert/strict';
import split, { stripReasoning, extractReasoning, hasReasoning, DEFAULT_TAGS } from '../src/index.js';

const sample = '<think>let me add 2 and 2</think>The answer is 4.';

test('default export is the split function', () => {
  assert.equal(typeof split, 'function');
  assert.equal(split(sample).answer, 'The answer is 4.');
});

test('stripReasoning returns just the answer', () => {
  assert.equal(stripReasoning(sample), 'The answer is 4.');
});

test('extractReasoning returns just the reasoning', () => {
  assert.equal(extractReasoning(sample), 'let me add 2 and 2');
});

test('hasReasoning detects presence of reasoning blocks', () => {
  assert.equal(hasReasoning(sample), true);
  assert.equal(hasReasoning('just a plain answer'), false);
});

test('DEFAULT_TAGS includes the common reasoning tags', () => {
  assert.ok(DEFAULT_TAGS.includes('think'));
  assert.ok(DEFAULT_TAGS.includes('thinking'));
  assert.ok(DEFAULT_TAGS.includes('reasoning'));
});

test('non-string input throws a TypeError', () => {
  assert.throws(() => split(null), TypeError);
});
