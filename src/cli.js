#!/usr/bin/env node
// reasonsplit CLI — split reasoning-model output into reasoning and answer.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { split } from './index.js';

const VERSION = '1.0.0';

const HELP = `Usage: reasonsplit [options] [file]

Split reasoning-model output (DeepSeek R1, QwQ, thinking models, ...) into
the chain-of-thought reasoning and the final answer.

Reads from <file> if given, otherwise from stdin.

Options:
  -a, --answer        Print only the final answer (default)
  -r, --reasoning     Print only the extracted reasoning
  -j, --json          Print the full result as JSON
  -t, --tags <list>   Comma-separated reasoning tag names
                      (default: think,thinking,reasoning,reflection,scratchpad)
      --no-infer      Do not infer a missing opening tag from a stray </think>
  -h, --help          Show this help
  -v, --version       Show version

Examples:
  cat reply.txt | reasonsplit
  reasonsplit --reasoning reply.txt
  ollama run deepseek-r1 "9.11 or 9.9?" | reasonsplit --json
`;

function parseArgs(argv) {
  const opts = { mode: 'answer', tags: undefined, inferMissingOpen: true, file: undefined };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case '-h':
      case '--help':
        opts.mode = 'help';
        break;
      case '-v':
      case '--version':
        opts.mode = 'version';
        break;
      case '-a':
      case '--answer':
        opts.mode = 'answer';
        break;
      case '-r':
      case '--reasoning':
        opts.mode = 'reasoning';
        break;
      case '-j':
      case '--json':
        opts.mode = 'json';
        break;
      case '--no-infer':
        opts.inferMissingOpen = false;
        break;
      case '-t':
      case '--tags':
        opts.tags = (argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean);
        break;
      default:
        if (arg.startsWith('-')) {
          process.stderr.write(`reasonsplit: unknown option ${arg}\n`);
          process.exit(2);
        }
        opts.file = arg;
    }
  }
  return opts;
}

function readStdin() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

export function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);

  if (opts.mode === 'help') {
    process.stdout.write(HELP);
    return 0;
  }
  if (opts.mode === 'version') {
    process.stdout.write(VERSION + '\n');
    return 0;
  }

  const text = opts.file ? readFileSync(opts.file, 'utf8') : readStdin();
  const result = split(text, { tags: opts.tags, inferMissingOpen: opts.inferMissingOpen });

  if (opts.mode === 'json') {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } else if (opts.mode === 'reasoning') {
    process.stdout.write(result.reasoning + (result.reasoning ? '\n' : ''));
  } else {
    process.stdout.write(result.answer + (result.answer ? '\n' : ''));
  }
  return 0;
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) {
  process.exit(main());
}
