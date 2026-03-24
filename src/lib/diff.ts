// diff.ts — NÃO tem server-only (usado também no cliente pelo DiffViewer)

import * as Diff from 'diff'

export interface DiffSegment {
  type: 'equal' | 'added' | 'removed'
  text: string
  paragraphIndex: number
}

export function splitIntoParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
}

export function computeDiff(original: string, improved: string): DiffSegment[] {
  const origParas = splitIntoParagraphs(original)
  const imprParas = splitIntoParagraphs(improved)

  const diff = Diff.diffArrays(origParas, imprParas)
  const segments: DiffSegment[] = []
  let idx = 0

  for (const part of diff) {
    const type: DiffSegment['type'] = part.added
      ? 'added'
      : part.removed
        ? 'removed'
        : 'equal'
    for (const text of part.value as string[]) {
      segments.push({ type, text, paragraphIndex: idx++ })
    }
  }

  return segments
}
