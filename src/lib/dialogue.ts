export interface DialogueParts {
  context: string[];
  answer: string;
}

export function normalizeTurn(line: string): string {
  return line.trim().replace(/\s+/g, ' ');
}

export function parseDialogue(text: string): DialogueParts | null {
  const lines = text
    .split(/\r?\n/)
    .map(normalizeTurn)
    .filter((line) => line !== '');

  if (lines.length < 2) return null;

  const answer = lines[lines.length - 1];
  return { context: lines.slice(0, -1), answer };
}
