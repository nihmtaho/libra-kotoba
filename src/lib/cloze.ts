import { Rating } from 'ts-fsrs';
import type { Language } from '../db/types.ts';
import type { Grade } from './srs.ts';

export interface ClozeParts {
  before: string;
  answer: string;
  after: string;
}

const CLOZE = /\{\{c(\d+)::([^{}]*)\}\}/g;
const BLANK = '____';

export function parseCloze(text: string): ClozeParts | null {
  const matches = Array.from(text.matchAll(CLOZE));
  if (matches.length !== 1) return null;

  const [match] = matches;
  if (!match || match[1] !== '1') return null;

  const answer = (match[2] ?? '').trim();
  if (!answer) return null;

  const start = match.index ?? 0;
  const before = text.slice(0, start);
  const after = text.slice(start + match[0].length);
  // Nested or stray markers around the one valid cloze are malformed.
  if (/\{\{|\}\}/.test(before + after)) return null;

  return { before, answer, after };
}

export function renderCloze(parts: ClozeParts, filled: boolean): string {
  return `${parts.before}${filled ? parts.answer : BLANK}${parts.after}`;
}

function normalize(value: string, language: Language): string {
  const normalized = value.normalize('NFKC').trim();
  return language === 'en' ? normalized.toLowerCase() : normalized;
}

export function checkCloze(
  input: string,
  answer: string,
  reading: string,
  language: Language,
): boolean {
  const typed = normalize(input, language);
  if (!typed) return false;
  if (typed === normalize(answer, language)) return true;
  return language === 'ja'
    && reading.trim() !== ''
    && typed === normalize(reading, language);
}

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

export function buildChoices(
  correct: string,
  pool: readonly string[],
  seed: number | string,
  language: Language,
): string[] | null {
  const seen = new Set([normalize(correct, language)]);
  const distractors: string[] = [];

  for (const option of pool) {
    const key = normalize(option, language);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    distractors.push(option.trim());
  }

  if (distractors.length < 3) return null;

  const order = (option: string): number => hash(`${seed}\u0000${option}`);
  const bySeed = (left: string, right: string): number => (
    order(left) - order(right) || left.localeCompare(right)
  );

  const chosen = distractors.sort(bySeed).slice(0, 3);
  return [correct, ...chosen].sort(bySeed);
}

export function clozeRating(correct: boolean): Grade {
  return correct ? Rating.Good : Rating.Again;
}
