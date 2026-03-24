import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  convertMillimetersToTwip,
} from 'docx'
import { prisma } from '@/lib/prisma'
import { TipTapContentSchema, BookConfigSchema } from '@/lib/validators'
import { parseJsonField } from '@/lib/utils'
import { getAbntConfig, BOOK_FORMATS } from '@/lib/abnt'
import { tiptapToDocxElements } from '@/lib/export'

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

  // Page size in twips (1 twip = 1/1440 inch; 1 mm = 56.7 twips)
  const formatInfo = BOOK_FORMATS[abnt.format as keyof typeof BOOK_FORMATS]
  const pageWidthTwip = formatInfo
    ? convertMillimetersToTwip(formatInfo.width)
    : convertMillimetersToTwip(148) // A5 default
  const pageHeightTwip = formatInfo
    ? convertMillimetersToTwip(formatInfo.height)
    : convertMillimetersToTwip(210)

  const marginTopTwip = convertMillimetersToTwip(abnt.marginTop)
  const marginBottomTwip = convertMillimetersToTwip(abnt.marginBottom)
  const marginInnerTwip = convertMillimetersToTwip(abnt.marginInner)
  const marginOuterTwip = convertMillimetersToTwip(abnt.marginOuter)

  const fontName = abnt.fontFamily === 'times' ? 'Times New Roman' : 'Arial'
  const fontSizeTwip = abnt.fontSize * 2 // half-points

  // Safe filename slug
  const safeTitle = book.title.replace(/[^a-zA-Z0-9\u00C0-\u024F\s-]/g, '').trim()
  const slug = safeTitle.toLowerCase().replace(/\s+/g, '-').slice(0, 80) || 'livro'

  // Cover section
  const coverParagraphs: Paragraph[] = [
    new Paragraph({
      children: [
        new TextRun({
          text: book.title,
          bold: true,
          size: fontSizeTwip * 2.2,
          font: fontName,
        }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { before: convertMillimetersToTwip(60), after: convertMillimetersToTwip(20) },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Modo: ${book.mode}`,
          size: fontSizeTwip,
          font: fontName,
          color: '555555',
        }),
      ],
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: new Date().toLocaleDateString('pt-BR'),
          size: fontSizeTwip * 0.9,
          font: fontName,
          color: '888888',
        }),
      ],
      alignment: AlignmentType.CENTER,
    }),
  ]

  // Table of contents
  const tocParagraphs: Paragraph[] = [
    new Paragraph({
      children: [new TextRun({ text: 'Sumário', bold: true, size: fontSizeTwip * 1.6, font: fontName })],
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { after: convertMillimetersToTwip(10) },
    }),
    ...book.chapters.map(
      (ch) =>
        new Paragraph({
          children: [
            new TextRun({
              text: `${String(ch.order).padStart(2, '0')}  ${ch.title}`,
              size: fontSizeTwip,
              font: fontName,
            }),
          ],
          spacing: { after: convertMillimetersToTwip(2) },
        })
    ),
  ]

  // Chapter sections
  const chapterParagraphs: Paragraph[] = []

  for (const ch of book.chapters) {
    const raw = parseJsonField<unknown>(ch.content, null)
    const parsed = TipTapContentSchema.safeParse(raw)

    // Chapter title
    chapterParagraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: ch.title,
            bold: true,
            size: fontSizeTwip * 1.6,
            font: fontName,
          }),
        ],
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        spacing: {
          before: convertMillimetersToTwip(20),
          after: convertMillimetersToTwip(10),
        },
        pageBreakBefore: ch.order > 1,
      })
    )

    if (parsed.success) {
      const elements = tiptapToDocxElements(parsed.data as import('@/lib/export').TiptapNode, abnt)
      chapterParagraphs.push(...elements)
    } else {
      chapterParagraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: '[Conteúdo não disponível]',
              italics: true,
              color: '888888',
              font: fontName,
            }),
          ],
        })
      )
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageWidthTwip,
              height: pageHeightTwip,
            },
            margin: {
              top: marginTopTwip,
              bottom: marginBottomTwip,
              left: marginInnerTwip,
              right: marginOuterTwip,
            },
          },
        },
        children: [...coverParagraphs, ...tocParagraphs, ...chapterParagraphs],
      },
    ],
  })

  try {
    const buffer = await Packer.toBuffer(doc)
    const uint8 = new Uint8Array(buffer)

    return new NextResponse(uint8, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${slug}.docx"`,
        'Content-Length': String(buffer.length),
      },
    })
  } catch (err) {
    console.error('[GET /api/export/docx]', err)
    return NextResponse.json({ error: 'Erro ao gerar DOCX' }, { status: 500 })
  }
}
