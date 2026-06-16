// reasonsplit — separate chain-of-thought reasoning from the final answer
// produced by reasoning LLMs (DeepSeek R1, QwQ, thinking models, ...).
//
// Zero dependencies. Pure functions, safe to use in any runtime.

/** Tag names treated as reasoning by default (case-insensitive). */
export const DEFAULT_TAGS = ['think', 'thinking', 'reasoning', 'reflection', 'scratchpad'];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTagRegex(tags) {
  const alt = tags.map(escapeRegExp).join('|');
  // group 1: optional leading slash (closing tag)
  // group 2: tag name
  // optional attributes are tolerated on opening tags
  return new RegExp(`<\\s*(/?)\\s*(${alt})(?:\\s[^>]*)?>`, 'gi');
}

/**
 * Split reasoning-model text into reasoning and the final answer.
 *
 * @param {string} text raw model output
 * @param {object} [opts]
 * @param {string[]} [opts.tags] tag names to treat as reasoning (default: DEFAULT_TAGS)
 * @param {boolean} [opts.inferMissingOpen=true] treat a stray closing tag as if a block opened at the start of the pending text (DeepSeek often omits the opening <think>)
 * @returns {{answer: string, reasoning: string, blocks: Array<{tag: string, content: string, closed: boolean, inferredOpen?: boolean}>, truncated: boolean}}
 */
export function split(text, opts = {}) {
  if (typeof text !== 'string') {
    throw new TypeError('reasonsplit: text must be a string');
  }
  const tags = Array.isArray(opts.tags) && opts.tags.length ? opts.tags : DEFAULT_TAGS;
  const inferMissingOpen = opts.inferMissingOpen !== false;
  const re = buildTagRegex(tags);

  const answerParts = [];
  const blocks = [];
  let depth = 0;
  let cursor = 0; // start of unconsumed text (answer territory)
  let blockContentStart = 0;
  let blockTag = null;
  let truncated = false;

  let m;
  while ((m = re.exec(text)) !== null) {
    const isClose = m[1] === '/';
    const tag = m[2].toLowerCase();
    const tokenStart = m.index;
    const tokenEnd = re.lastIndex;

    if (!isClose) {
      if (depth === 0) {
        answerParts.push(text.slice(cursor, tokenStart));
        blockContentStart = tokenEnd;
        blockTag = tag;
      }
      depth++;
    } else if (depth > 0) {
      depth--;
      if (depth === 0) {
        blocks.push({ tag: blockTag, content: text.slice(blockContentStart, tokenStart), closed: true });
        cursor = tokenEnd;
      }
    } else if (inferMissingOpen) {
      // Closing tag with no matching open at depth 0: the pending text was reasoning.
      blocks.push({ tag, content: text.slice(cursor, tokenStart), closed: true, inferredOpen: true });
      cursor = tokenEnd;
    }
    // else: stray closing tag left as literal answer text
  }

  if (depth > 0) {
    truncated = true;
    blocks.push({ tag: blockTag, content: text.slice(blockContentStart), closed: false });
  } else {
    answerParts.push(text.slice(cursor));
  }

  const answer = answerParts.join('').trim();
  const reasoning = blocks
    .map((b) => b.content.trim())
    .filter(Boolean)
    .join('\n\n');

  return { answer, reasoning, blocks, truncated };
}

/** Return only the final answer with reasoning removed. */
export function stripReasoning(text, opts) {
  return split(text, opts).answer;
}

/** Return only the extracted reasoning (chain-of-thought). */
export function extractReasoning(text, opts) {
  return split(text, opts).reasoning;
}

/** True when the text contains at least one reasoning block. */
export function hasReasoning(text, opts) {
  return split(text, opts).blocks.length > 0;
}

export default split;
