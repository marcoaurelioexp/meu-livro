import 'server-only'
import {
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  convertMillimetersToTwip,
} from 'docx'
import type { AbntConfig } from './abnt'
import { mmToPt } from './abnt'

// ─── Shared TipTap node type ─────────────────────────────────────────────────

/**
 * Loosely typed TipTap node — compatible with both TiptapNode (tiptap/react)
 * and TipTapContent (our Zod schema with z.lazy/unknown children).
 */
export interface TiptapNode {
  type?: string
  text?: string
  attrs?: Record<string, unknown>
  content?: TiptapNode[]
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>
}

// ─── TipTap → Plain text ──────────────────────────────────────────────────────

/**
 * Recursively extracts plain text from a TipTap node.
 */
export function tiptapToText(content: TiptapNode): string {
  if (!content) return ''

  if (content.type === 'text') {
    return content.text ?? ''
  }

  const children = content.content ?? []
  const childText = children.map(tiptapToText).join('')

  if (content.type === 'paragraph') {
    return childText + '\n\n'
  }

  if (content.type?.startsWith('heading')) {
    return childText + '\n\n'
  }

  if (content.type === 'hardBreak') {
    return '\n'
  }

  return childText
}

// ─── TipTap → docx Paragraphs ─────────────────────────────────────────────────

function extractTextNodes(node: TiptapNode): TextRun[] {
  if (node.type === 'text') {
    const marks = node.marks ?? []
    const isBold = marks.some((m) => m.type === 'bold')
    const isItalic = marks.some((m) => m.type === 'italic')
    const isUnderline = marks.some((m) => m.type === 'underline')

    return [
      new TextRun({
        text: node.text ?? '',
        bold: isBold,
        italics: isItalic,
        underline: isUnderline ? {} : undefined,
      }),
    ]
  }

  if (node.type === 'hardBreak') {
    return [new TextRun({ break: 1 })]
  }

  const children = node.content ?? []
  return children.flatMap(extractTextNodes)
}

/**
 * Converts TipTap TiptapNode to docx Paragraph array with ABNT formatting.
 */
export function tiptapToDocxElements(content: TiptapNode, abnt: AbntConfig): Paragraph[] {
  const nodes = content.content ?? []
  const paragraphs: Paragraph[] = []

  const fontName = abnt.fontFamily === 'times' ? 'Times New Roman' : 'Arial'
  const fontSizeTwip = abnt.fontSize * 2 // docx uses half-points
  const lineSpacingTwip = Math.round(abnt.lineSpacing * 240) // 240 twips = single line

  for (const node of nodes) {
    if (node.type === 'paragraph') {
      const runs = extractTextNodes(node)
      paragraphs.push(
        new Paragraph({
          children: runs,
          indent: {
            firstLine: convertMillimetersToTwip(abnt.paragraphIndent),
          },
          spacing: {
            line: lineSpacingTwip,
            lineRule: 'auto' as const,
            after: 0,
          },
          run: {
            font: fontName,
            size: fontSizeTwip,
          },
        })
      )
    } else if (node.type === 'heading') {
      const level = (node.attrs?.level as number) ?? 1
      const runs = extractTextNodes(node)

      const headingLevelMap: Record<number, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
        1: HeadingLevel.HEADING_1,
        2: HeadingLevel.HEADING_2,
        3: HeadingLevel.HEADING_3,
        4: HeadingLevel.HEADING_4,
        5: HeadingLevel.HEADING_5,
        6: HeadingLevel.HEADING_6,
      }

      paragraphs.push(
        new Paragraph({
          children: runs,
          heading: headingLevelMap[level] ?? HeadingLevel.HEADING_1,
          alignment: AlignmentType.LEFT,
          spacing: {
            before: convertMillimetersToTwip(6),
            after: convertMillimetersToTwip(3),
          },
          run: {
            font: fontName,
          },
        })
      )
    } else if (node.type === 'blockquote') {
      const innerParagraphs = node.content ?? []
      for (const inner of innerParagraphs) {
        const runs = extractTextNodes(inner)
        paragraphs.push(
          new Paragraph({
            children: runs,
            indent: {
              left: convertMillimetersToTwip(40),
            },
            spacing: {
              line: lineSpacingTwip,
              lineRule: 'auto' as const,
            },
            run: {
              font: fontName,
              size: fontSizeTwip,
              italics: true,
            },
          })
        )
      }
    } else if (node.type === 'horizontalRule') {
      paragraphs.push(
        new Paragraph({
          children: [new TextRun({ text: '' })],
          spacing: { before: convertMillimetersToTwip(6), after: convertMillimetersToTwip(6) },
        })
      )
    }
    // bullet-list and ordered-list
    else if (node.type === 'bulletList' || node.type === 'orderedList') {
      const items = node.content ?? []
      for (const item of items) {
        const itemContent = item.content ?? []
        for (const inner of itemContent) {
          const runs = extractTextNodes(inner)
          paragraphs.push(
            new Paragraph({
              children: runs,
              bullet: { level: 0 },
              run: {
                font: fontName,
                size: fontSizeTwip,
              },
            })
          )
        }
      }
    }
  }

  return paragraphs
}

// ─── TipTap → React PDF content ───────────────────────────────────────────────

/**
 * Converts TipTap TiptapNode to a flat array of React PDF style objects.
 * Returns data structure — actual JSX is created in the route handler
 * to avoid importing React in a server-only module.
 */
export interface PdfTextBlock {
  type: 'heading' | 'paragraph' | 'blockquote' | 'listItem' | 'separator'
  level?: number
  text: string
  bold?: boolean
  italic?: boolean
}

function extractPlainText(node: TiptapNode): string {
  if (node.type === 'text') return node.text ?? ''
  if (node.type === 'hardBreak') return '\n'
  return (node.content ?? []).map(extractPlainText).join('')
}

export function tiptapToPdfBlocks(content: TiptapNode): PdfTextBlock[] {
  const nodes = content.content ?? []
  const blocks: PdfTextBlock[] = []

  for (const node of nodes) {
    if (node.type === 'paragraph') {
      const text = extractPlainText(node)
      if (text.trim()) {
        blocks.push({ type: 'paragraph', text })
      }
    } else if (node.type === 'heading') {
      const level = (node.attrs?.level as number) ?? 1
      blocks.push({ type: 'heading', level, text: extractPlainText(node) })
    } else if (node.type === 'blockquote') {
      const text = (node.content ?? []).map(extractPlainText).join('\n')
      if (text.trim()) {
        blocks.push({ type: 'blockquote', text, italic: true })
      }
    } else if (node.type === 'bulletList' || node.type === 'orderedList') {
      const items = node.content ?? []
      for (const item of items) {
        const text = (item.content ?? []).map(extractPlainText).join(' ')
        if (text.trim()) {
          blocks.push({ type: 'listItem', text: `• ${text}` })
        }
      }
    } else if (node.type === 'horizontalRule') {
      blocks.push({ type: 'separator', text: '' })
    }
  }

  return blocks
}

// ─── PDF style helpers ────────────────────────────────────────────────────────

/**
 * Returns font size in pt for a heading level.
 */
export function headingFontSize(level: number, baseFontSize: number): number {
  const scale = [2.0, 1.6, 1.3, 1.1, 1.0, 1.0]
  return Math.round(baseFontSize * (scale[level - 1] ?? 1.0))
}

/**
 * Converts pt to the React PDF unit (which uses pt natively).
 */
export function ptToReactPdf(pt: number): number {
  return pt
}

/**
 * Returns margin object for React PDF Page.
 */
export function getPageMargins(abnt: AbntConfig, pageNumber: number): {
  top: number
  bottom: number
  left: number
  right: number
} {
  // Odd pages: inner margin on left; even pages: inner margin on right
  const isOdd = pageNumber % 2 !== 0
  return {
    top: mmToPt(abnt.marginTop),
    bottom: mmToPt(abnt.marginBottom),
    left: isOdd ? mmToPt(abnt.marginInner) : mmToPt(abnt.marginOuter),
    right: isOdd ? mmToPt(abnt.marginOuter) : mmToPt(abnt.marginInner),
  }
}
