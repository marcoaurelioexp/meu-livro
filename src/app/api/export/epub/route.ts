import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import JSZip from 'jszip'
import { prisma } from '@/lib/prisma'
import { TipTapContentSchema } from '@/lib/validators'
import { parseJsonField } from '@/lib/utils'
import { tiptapToText } from '@/lib/export'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function tiptapToHtml(content: unknown): string {
  // Import is valid as TipTapContentSchema already validated
  if (typeof content !== 'object' || content === null) return ''
  const doc = content as { content?: Array<{ type: string; attrs?: Record<string, unknown>; content?: unknown[]; text?: string; marks?: Array<{ type: string }> }> }
  const nodes = doc.content ?? []

  function renderNode(node: { type: string; attrs?: Record<string, unknown>; content?: unknown[]; text?: string; marks?: Array<{ type: string }> }): string {
    if (node.type === 'text') {
      let text = escapeXml(node.text ?? '')
      const marks = node.marks ?? []
      if (marks.some((m) => m.type === 'bold')) text = `<strong>${text}</strong>`
      if (marks.some((m) => m.type === 'italic')) text = `<em>${text}</em>`
      if (marks.some((m) => m.type === 'underline')) text = `<u>${text}</u>`
      return text
    }

    if (node.type === 'hardBreak') return '<br/>'

    const children = (node.content ?? []) as typeof doc.content
    const inner = (children ?? []).map(renderNode).join('')

    if (node.type === 'paragraph') return `<p>${inner}</p>\n`
    if (node.type === 'heading') {
      const level = (node.attrs?.level as number) ?? 1
      return `<h${level}>${inner}</h${level}>\n`
    }
    if (node.type === 'blockquote') return `<blockquote>${inner}</blockquote>\n`
    if (node.type === 'bulletList') return `<ul>${inner}</ul>\n`
    if (node.type === 'orderedList') return `<ol>${inner}</ol>\n`
    if (node.type === 'listItem') return `<li>${inner}</li>\n`
    if (node.type === 'horizontalRule') return `<hr/>\n`

    return inner
  }

  return nodes.map(renderNode).join('')
}

function buildContainerXml(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
}

function buildContentOpf(
  bookId: string,
  title: string,
  chapterIds: string[],
  date: string
): string {
  const manifestItems = chapterIds
    .map(
      (id, i) =>
        `<item id="chapter-${i + 1}" href="chapter-${i + 1}.xhtml" media-type="application/xhtml+xml"/>`
    )
    .join('\n    ')

  const spineItems = chapterIds
    .map((_, i) => `<itemref idref="chapter-${i + 1}"/>`)
    .join('\n    ')

  return `<?xml version="1.0" encoding="UTF-8"?>
<package version="2.0" xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:title>${escapeXml(title)}</dc:title>
    <dc:identifier id="bookid">urn:uuid:${bookId}</dc:identifier>
    <dc:language>pt-BR</dc:language>
    <dc:date>${date}</dc:date>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="css" href="styles.css" media-type="text/css"/>
    ${manifestItems}
  </manifest>
  <spine toc="ncx">
    ${spineItems}
  </spine>
</package>`
}

function buildTocNcx(
  bookId: string,
  title: string,
  chapters: Array<{ title: string; order: number }>
): string {
  const navPoints = chapters
    .map(
      (ch) =>
        `<navPoint id="navpoint-${ch.order}" playOrder="${ch.order}">
      <navLabel><text>${escapeXml(ch.title)}</text></navLabel>
      <content src="chapter-${ch.order}.xhtml"/>
    </navPoint>`
    )
    .join('\n    ')

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE ncx PUBLIC "-//NISO//DTD ncx 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">
<ncx version="2005-1" xmlns="http://www.daisy.org/z3986/2005/ncx/">
  <head>
    <meta name="dtb:uid" content="urn:uuid:${bookId}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${escapeXml(title)}</text></docTitle>
  <navMap>
    ${navPoints}
  </navMap>
</ncx>`
}

function buildChapterXhtml(title: string, bodyHtml: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="pt-BR">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <h1>${escapeXml(title)}</h1>
  ${bodyHtml}
</body>
</html>`
}

const EPUB_CSS = `body {
  font-family: serif;
  font-size: 1em;
  line-height: 1.6;
  margin: 2em;
  color: #1a1a1a;
}
h1, h2, h3 {
  font-family: serif;
  font-weight: bold;
  margin-top: 1.5em;
  margin-bottom: 0.5em;
}
h1 { font-size: 1.6em; text-align: center; }
h2 { font-size: 1.3em; }
h3 { font-size: 1.1em; }
p {
  text-indent: 1.5em;
  text-align: justify;
  margin: 0 0 0.3em 0;
}
blockquote {
  margin-left: 2.5em;
  margin-right: 1.5em;
  font-style: italic;
}
`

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

  // Safe filename slug
  const safeTitle = book.title.replace(/[^a-zA-Z0-9\u00C0-\u024F\s-]/g, '').trim()
  const slug = safeTitle.toLowerCase().replace(/\s+/g, '-').slice(0, 80) || 'livro'
  const date = new Date().toISOString().split('T')[0] ?? new Date().toISOString().slice(0, 10)

  const zip = new JSZip()

  // mimetype — MUST be first and uncompressed
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' })

  // META-INF/container.xml
  zip.folder('META-INF')?.file('container.xml', buildContainerXml())

  // OEBPS folder
  const oebps = zip.folder('OEBPS')
  if (!oebps) {
    return NextResponse.json({ error: 'Erro ao criar EPUB' }, { status: 500 })
  }

  // CSS
  oebps.file('styles.css', EPUB_CSS)

  // Process chapters
  const chapterData = book.chapters.map((ch) => {
    const raw = parseJsonField<unknown>(ch.content, null)
    const parsed = TipTapContentSchema.safeParse(raw)

    let bodyHtml = '<p><em>Conteúdo não disponível</em></p>'
    if (parsed.success) {
      bodyHtml = tiptapToHtml(parsed.data)
    }

    return { id: ch.id, title: ch.title, order: ch.order, bodyHtml }
  })

  // Chapter XHTML files
  for (const ch of chapterData) {
    oebps.file(
      `chapter-${ch.order}.xhtml`,
      buildChapterXhtml(ch.title, ch.bodyHtml)
    )
  }

  // content.opf
  oebps.file(
    'content.opf',
    buildContentOpf(bookId, book.title, chapterData.map((c) => c.id), date)
  )

  // toc.ncx
  oebps.file(
    'toc.ncx',
    buildTocNcx(bookId, book.title, chapterData.map((c) => ({ title: c.title, order: c.order })))
  )

  try {
    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 },
      mimeType: 'application/epub+zip',
    })
    const uint8 = new Uint8Array(buffer)

    return new NextResponse(uint8, {
      status: 200,
      headers: {
        'Content-Type': 'application/epub+zip',
        'Content-Disposition': `attachment; filename="${slug}.epub"`,
        'Content-Length': String(buffer.length),
      },
    })
  } catch (err) {
    console.error('[GET /api/export/epub]', err)
    return NextResponse.json({ error: 'Erro ao gerar EPUB' }, { status: 500 })
  }
}
