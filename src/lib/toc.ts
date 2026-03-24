// toc.ts — NÃO tem server-only (usado no cliente e no servidor)

import type { JSONContent } from '@tiptap/react'

export interface TocEntry {
  level: 1 | 2 | 3
  title: string
  chapterIndex: number
  numbering: string // "1", "1.1", "1.1.2"
}

export function generateTableOfContents(
  chapters: Array<{ title: string; content: string }>
): TocEntry[] {
  const entries: TocEntry[] = []
  const counters = [0, 0, 0]

  for (let ci = 0; ci < chapters.length; ci++) {
    const chapter = chapters[ci]
    let content: JSONContent
    try {
      content = JSON.parse(chapter.content) as JSONContent
    } catch {
      continue
    }

    // Add chapter title as H1
    counters[0]++
    counters[1] = 0
    counters[2] = 0
    entries.push({
      level: 1,
      title: chapter.title,
      chapterIndex: ci,
      numbering: `${counters[0]}`,
    })

    // Extract H2 and H3 headings from content
    if (content.content) {
      for (const node of content.content) {
        if (node.type === 'heading') {
          const level = (node.attrs?.level as number) || 1
          const text =
            node.content?.map((n: JSONContent) => n.text || '').join('') || ''
          if (level === 2) {
            counters[1]++
            counters[2] = 0
            entries.push({
              level: 2,
              title: text,
              chapterIndex: ci,
              numbering: `${counters[0]}.${counters[1]}`,
            })
          } else if (level === 3) {
            counters[2]++
            entries.push({
              level: 3,
              title: text,
              chapterIndex: ci,
              numbering: `${counters[0]}.${counters[1]}.${counters[2]}`,
            })
          }
        }
      }
    }
  }

  return entries
}
