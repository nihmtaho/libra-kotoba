import { Rating } from 'ts-fsrs';
import { toHiragana } from 'wanakana';
import type { Language } from '../db/types.ts';
import type { Grade } from './srs.ts';

export type TypingMode = 'cells' | 'free';
export type CellState = 'correct' | 'wrong' | 'typing' | 'empty';

export interface TypingAnswer {
  expression: string;
  reading: string;
}

export type AnswerInput = TypingAnswer | string;

export interface TypingCell {
  char: string;
  typeable: boolean;
}

const LETTER = /\p{L}/u;
const ASCII_LETTER = /^[A-Za-z]$/;

function answerParts(answer: AnswerInput): TypingAnswer {
  return typeof answer === 'string' ? { expression: answer, reading: answer } : answer;
}

function sameChar(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

export function buildCells(
  answer: AnswerInput,
  language: Language,
  mode: TypingMode = 'cells',
): TypingCell[] {
  const parts = answerParts(answer);
  const source = language === 'ja'
    ? (mode === 'free' ? parts.expression : parts.reading || parts.expression)
    : (parts.expression || parts.reading);
  const chars = Array.from(source.normalize('NFKC'));
  if (language === 'ja') {
    return Array.from(toHiragana(source.normalize('NFKC'))).map((char) => ({
      char,
      typeable: true,
    }));
  }
  return chars.map((char) => ({ char, typeable: LETTER.test(char) }));
}

export function romajiToKana(buffer: string): string {
  const kana = toHiragana(buffer.normalize('NFKC'));
  // wanakana turns "nn" into "んん"; the PRD wants a single ん for n/nn/n'.
  const normalized = /[A-Za-z]/.test(buffer) ? kana.replace(/ん{2,}/g, 'ん') : kana;
  return normalized.replace(/-/g, 'ー');
}

export function matchCells(cells: readonly TypingCell[], typedKana: string): CellState[] {
  const states = cells.map((cell): CellState => (cell.typeable ? 'empty' : 'correct'));
  const prefilled = new Set(cells.filter((cell) => !cell.typeable).map((cell) => cell.char));
  const typed = Array.from(typedKana.normalize('NFKC')).filter((char) => !prefilled.has(char));
  const target: number[] = [];
  for (let index = 0; index < cells.length; index += 1) {
    if (cells[index].typeable) target.push(index);
  }

  let matched = 0;
  while (
    matched < target.length
    && matched < typed.length
    && sameChar(typed[matched], cells[target[matched]].char)
  ) {
    states[target[matched]] = 'correct';
    matched += 1;
  }

  if (matched < target.length) {
    const cell = cells[target[matched]];
    const char = typed[matched];
    if (char === undefined) {
      if (typed.length > 0) states[target[matched]] = 'typing';
    } else if (ASCII_LETTER.test(char) && !ASCII_LETTER.test(cell.char)) {
      // A raw romaji syllable is still being converted.
      states[target[matched]] = 'typing';
    } else {
      states[target[matched]] = 'wrong';
    }
  }

  return states;
}

export function checkTyping(
  input: string,
  answer: AnswerInput,
  altAnswer: string | null | undefined,
  language: Language,
  mode: TypingMode = 'cells',
): boolean {
  const parts = answerParts(answer);
  const typed = input.normalize('NFKC').trim();
  if (!typed) return false;

  if (mode === 'cells' && language === 'en') {
    const letters = (value: string): string => (
      value.normalize('NFKC').replace(/[^\p{L}]/gu, '').toLowerCase()
    );
    return letters(typed) === letters(parts.expression || parts.reading);
  }

  if (mode === 'cells') {
    const target = toHiragana((parts.reading || parts.expression).normalize('NFKC').trim());
    return romajiToKana(typed) === target;
  }

  const accepted = [parts.expression, parts.reading];
  if (altAnswer) accepted.push(altAnswer);
  return accepted.some((candidate) => {
    const normalized = candidate.normalize('NFKC').trim();
    return language === 'en'
      ? typed.toLowerCase() === normalized.toLowerCase()
      : typed === normalized;
  });
}

export function typingRating(correct: boolean, hintUsed: boolean): Grade {
  if (!correct) return Rating.Again;
  return hintUsed ? Rating.Hard : Rating.Good;
}

export function nextHint(cells: readonly TypingCell[], revealed: number): number | null {
  let seen = 0;
  for (let index = 0; index < cells.length; index += 1) {
    if (!cells[index].typeable) continue;
    if (seen === revealed) return index;
    seen += 1;
  }
  return null;
}
