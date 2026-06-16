// Run with: node examples/basic.js
import split, { stripReasoning, hasReasoning } from '../src/index.js';

const samples = [
  '<think>2 + 2 = 4, simple addition.</think>The answer is 4.',
  'reasoning emitted without an opening tag</think>Canberra is the capital.',
  '<think>the stream got cut off mid-thought and never clos',
];

for (const raw of samples) {
  const r = split(raw);
  console.log('input:     ', JSON.stringify(raw));
  console.log('answer:    ', JSON.stringify(r.answer));
  console.log('reasoning: ', JSON.stringify(r.reasoning));
  console.log('truncated: ', r.truncated, '| hasReasoning:', hasReasoning(raw));
  console.log('---');
}

console.log('stripReasoning shortcut:', stripReasoning(samples[0]));
