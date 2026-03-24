import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer, Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer'
import React from 'react'
import { prisma } from '@/lib/prisma'
import { TipTapContentSchema, BookConfigSchema } from '@/lib/validators'
import { parseJsonField } from '@/lib/utils'
import { getAbntConfig, getPageSizePt, mmToPt, BOOK_FORMATS } from '@/lib/abnt'
import { tiptapToPdfBlocks, headingFontSize } from '@/lib/export'

// ─── Styles ───────────────────────────────────────────────────────────────────

function createStyles(fontSize: number, lineSpacing: number, indent: number) {
  return StyleSheet.create({
    page: {
      fontFamily: 'Times-Roman',
      fontSize,
      lineHeight: lineSpacing,
      backgroundColor: '#FFFFFF',
    },
    coverPage: {
      fontFamily: 'Times-Roman',
      fontSize,
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: fontSize * 2.2,
      fontFamily: 'Times-Bold',
      textAlign: 'center',
      marginBottom: 20,
    },
    subtitle: {
      fontSize: fontSize * 1.1,
      fontFamily: 'Times-Roman',
      textAlign: 'center',
      color: '#555555',
      marginBottom: 8,
    },
    chapterTitle: {
      fontSize: fontSize * 1.6,
      fontFamily: 'Times-Bold',
      marginBottom: 16,
      marginTop: 8,
      textAlign: 'center',
    },
    heading1: {
      fontSize: fontSize * 1.6,
      fontFamily: 'Times-Bold',
      marginBottom: 10,
      marginTop: 16,
    },
    heading2: {
      fontSize: fontSize * 1.3,
      fontFamily: 'Times-Bold',
      marginBottom: 8,
      marginTop: 12,
    },
    heading3: {
      fontSize: fontSize * 1.1,
      fontFamily: 'Times-Bold',
      marginBottom: 6,
      marginTop: 10,
    },
    paragraph: {
      textIndent: mmToPt(indent),
      textAlign: 'justify',
      marginBottom: 4,
    },
    blockquote: {
      fontFamily: 'Times-Italic',
      marginLeft: mmToPt(40),
      marginRight: mmToPt(20),
      marginBottom: 8,
      marginTop: 8,
      textAlign: 'justify',
    },
    listItem: {
      marginBottom: 4,
      marginLeft: mmToPt(10),
    },
    separator: {
      borderBottom: '1pt solid #cccccc',
      marginTop: 8,
      marginBottom: 8,
    },
    tocEntry: {
      flexDirection: 'row',
      marginBottom: 4,
    },
    tocNumber: {
      width: 30,
      fontFamily: 'Times-Bold',
    },
    tocTitle: {
      flex: 1,
    },
    pageNumber: {
      position: 'absolute',
      fontSize: 9,
      color: '#888888',
    },
  })
}

// ─── Route Handler ────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const bookId = new URL(request.url).searchParams.get('bookId')

  if (!bookId) {
    return NextResponse.json({ error: 'bookId é obrigatório' }, { status: 400 })
  }

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: {
      chapters: { orderBy: { order: 'asc' } },
    },
  })

  if (!book) {
    return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
  }

  const rawBookConfig = parseJsonField<Record<string, unknown>>(book.config, {})
  const parsedBookConfig = BookConfigSchema.safeParse(rawBookConfig)
  const bookConfig = parsedBookConfig.success ? parsedBookConfig.data : {}
  const abnt = getAbntConfig(bookConfig)
  const pageSizePt = getPageSizePt(abnt)
  const styles = createStyles(abnt.fontSize, abnt.lineSpacing, abnt.paragraphIndent)

  const formatInfo = BOOK_FORMATS[abnt.format as keyof typeof BOOK_FORMATS]
  const pageSize: [number, number] = [pageSizePt.width, pageSizePt.height]

  const margins = {
    top: mmToPt(abnt.marginTop),
    bottom: mmToPt(abnt.marginBottom),
    left: mmToPt(abnt.marginInner),
    right: mmToPt(abnt.marginOuter),
  }

  // Safe filename slug
  const safeTitle = book.title.replace(/[^a-zA-Z0-9\u00C0-\u024F\s-]/g, '').trim()
  const slug = safeTitle.toLowerCase().replace(/\s+/g, '-').slice(0, 80) || 'livro'

  // Parse and validate chapter content
  const validChapters = book.chapters.map((ch) => {
    const raw = parseJsonField<unknown>(ch.content, null)
    const parsed = TipTapContentSchema.safeParse(raw)
    return {
      ...ch,
      parsedContent: parsed.success
        ? (parsed.data as import('@/lib/export').TiptapNode)
        : null,
    }
  })

  // Build PDF document
  const doc = React.createElement(
    Document,
    { title: book.title },
    // ── Cover page ──
    React.createElement(
      Page,
      { size: pageSize, style: { ...styles.coverPage, padding: mmToPt(30) } },
      React.createElement(View, { style: { flex: 1, justifyContent: 'center', alignItems: 'center' } },
        React.createElement(Text, { style: styles.title }, book.title),
        React.createElement(Text, { style: styles.subtitle }, `Modo: ${book.mode}`),
        React.createElement(Text, { style: { ...styles.subtitle, fontSize: abnt.fontSize * 0.9, color: '#888888' } },
          new Date().toLocaleDateString('pt-BR')
        ),
      ),
      abnt.pageNumbers
        ? React.createElement(Text, {
            style: { ...styles.pageNumber, bottom: mmToPt(10), left: 0, right: 0, textAlign: 'center' },
          }, '')
        : null,
    ),

    // ── Table of contents ──
    React.createElement(
      Page,
      { size: pageSize, style: { ...styles.page, padding: mmToPt(25) } },
      React.createElement(Text, { style: styles.chapterTitle }, 'Sumário'),
      React.createElement(View, { style: { marginTop: 16 } },
        ...book.chapters.map((ch) =>
          React.createElement(View, { key: ch.id, style: styles.tocEntry },
            React.createElement(Text, { style: styles.tocNumber }, String(ch.order).padStart(2, '0')),
            React.createElement(Text, { style: styles.tocTitle }, ch.title),
          )
        )
      ),
    ),

    // ── Chapters ──
    ...validChapters.map((ch) => {
      const blocks = ch.parsedContent ? tiptapToPdfBlocks(ch.parsedContent) : []

      return React.createElement(
        Page,
        { key: ch.id, size: pageSize, style: { ...styles.page, padding: margins.top, paddingTop: margins.top, paddingBottom: margins.bottom, paddingLeft: margins.left, paddingRight: margins.right } },
        React.createElement(Text, { style: styles.chapterTitle }, ch.title),
        ...blocks.map((block, i) => {
          const key = `${ch.id}-block-${i}`
          if (block.type === 'heading') {
            const headingStyle = block.level === 1 ? styles.heading1
              : block.level === 2 ? styles.heading2
              : styles.heading3
            return React.createElement(Text, { key, style: headingStyle }, block.text)
          }
          if (block.type === 'blockquote') {
            return React.createElement(Text, { key, style: styles.blockquote }, block.text)
          }
          if (block.type === 'listItem') {
            return React.createElement(Text, { key, style: styles.listItem }, block.text)
          }
          if (block.type === 'separator') {
            return React.createElement(View, { key, style: styles.separator })
          }
          return React.createElement(Text, { key, style: styles.paragraph }, block.text)
        }),
        abnt.pageNumbers
          ? React.createElement(Text, {
              style: {
                ...styles.pageNumber,
                bottom: mmToPt(10),
                ...(abnt.pageNumberPosition === 'bottom-center'
                  ? { left: 0, right: 0, textAlign: 'center' }
                  : { right: mmToPt(15), textAlign: 'right' }),
              },
              render: ({ pageNumber }: { pageNumber: number }) => String(pageNumber),
            })
          : null,
      )
    })
  )

  try {
    const buffer = await renderToBuffer(doc)
    const uint8 = new Uint8Array(buffer)

    return new NextResponse(uint8, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${slug}.pdf"`,
        'Content-Length': String(buffer.length),
      },
    })
  } catch (err) {
    console.error('[GET /api/export/pdf]', err)
    return NextResponse.json({ error: 'Erro ao gerar PDF' }, { status: 500 })
  }
}
