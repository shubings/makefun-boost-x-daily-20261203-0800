// Entry program for the make.fun Boost bounty (Node 22, standard library only).
//
// The entry itself is the list of X posts in POSTS.json: up to four posts by
// @JuileZhaoli, each one a direct reply to a different recent @makefunai post,
// each carrying make.fun, the @makefunai tag and this round's play code, with
// the answered make.fun post liked by the same account. The house reads
// POSTS.json from the repository and scores the posts' reposts, quotes and
// likes as X shows them at the deadline.
//
// This program only has to hand POSTS.json to the grader unchanged. It still
// validates the list first (1 to 4 unique x.com status addresses) so a broken
// file fails loudly here instead of silently at grading time, and it writes
// the same bytes on every run.
//
// Run it outside the grader's container with:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const STATUS_PATTERN = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)\/?$/;

function loadPosts(): string[] {
  const raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== 'object' || parsed === null || !('posts' in parsed)) {
    throw new Error('POSTS.json must be an object with a "posts" list');
  }
  const posts = (parsed as { posts: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    throw new Error('POSTS.json must name between 1 and 4 posts');
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  let account: string | null = null;
  for (const item of posts) {
    if (typeof item !== 'string') {
      throw new Error('every post address must be a string');
    }
    const match = STATUS_PATTERN.exec(item.trim());
    if (!match) {
      throw new Error(`not an X status address: ${item}`);
    }
    // The bounty reads every named post as one entrant's work, so all of
    // them must belong to a single X account; mixed handles fail here
    // instead of at the site's entry check.
    const handle = match[3].toLowerCase();
    if (account === null) {
      account = handle;
    } else if (handle !== account) {
      throw new Error(`posts must all be from one X account: ${item} is not @${account}`);
    }
    const canonical = `https://x.com/${match[3]}/status/${match[4]}`;
    if (seen.has(match[4])) {
      throw new Error(`post ${match[4]} is named twice`);
    }
    seen.add(match[4]);
    cleaned.push(canonical);
  }
  return cleaned;
}

function main(): void {
  const posts = loadPosts();
  mkdirSync(outputDir, { recursive: true });
  const payload = `${JSON.stringify({ posts }, null, 2)}\n`;
  writeFileSync(join(outputDir, 'POSTS.json'), payload, 'utf8');
  console.log(`wrote ${posts.length} post address(es) to ${join(outputDir, 'POSTS.json')}`);
}

try {
  main();
} catch (err) {
  console.error(`boost entry failed: ${(err as Error).message}`);
  process.exit(1);
}
