import { test } from 'node:test';
import assert from 'node:assert/strict';
import { split } from '../src/index.js';

test('empty string yields empty answer and reasoning', () => {
  const r = split('');
  assert.equal(r.answer, '');
  assert.equal(r.reasoning, '');
  assert.equal(r.truncated, false);
});

test('output that is only reasoning leaves an empty answer', () => {
  const r = split('<think>just thinking, no answer yet</think>');
  assert.equal(r.answer, '');
  assert.equal(r.reasoning, 'just thinking, no answer yet');
});

test('multiple inferred-open closings split into multiple blocks', () => {
  const r = split('first thought</think>answer one<think>second</think>answer two');
  assert.equal(r.blocks.length, 2);
  assert.equal(r.blocks[0].inferredOpen, true);
  assert.equal(r.reasoning, 'first thought\n\nsecond');
  assert.equal(r.answer, 'answer oneanswer two');
});

test('reasoning blocks containing JSON do not corrupt the answer JSON', () => {
  const raw = '<think>I will return {"k": 1}</think>{"result": "ok"}';
  const r = split(raw);
  assert.equal(r.answer, '{"result": "ok"}');
  assert.equal(JSON.parse(r.answer).result, 'ok');
});

test('different default tags are all recognized', () => {
  assert.equal(split('<reflection>r</reflection>a').reasoning, 'r');
  assert.equal(split('<reasoning>r</reasoning>a').reasoning, 'r');
  assert.equal(split('<scratchpad>r</scratchpad>a').reasoning, 'r');
});

test('block content and offsets are preserved untrimmed in blocks[]', () => {
  const r = split('<think>  raw spacing  </think>x');
  assert.equal(r.blocks[0].content, '  raw spacing  ');
  assert.equal(r.reasoning, 'raw spacing');
});
