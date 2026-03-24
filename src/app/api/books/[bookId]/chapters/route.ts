import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { parseJsonField } from '@/lib/utils'

const CreateChapterSchema = z.object({
  title: z.string().min(1).max(200),
  order: z.number().int().min(1),
  content: z.unknown().optional(),
})

type RouteParams = { params: Promise<{ bookId: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { bookId } = await params

    const book = await prisma.book.findUnique({ where: { id: bookId } })
    if (!book) {
      return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
    }

    const chapters = await prisma.chapter.findMany({
      where: { bookId },
      orderBy: { order: 'asc' },
    })

    const result = chapters.map((ch) => ({
      ...ch,
      content: parseJsonField<unknown>(ch.content, {}),
      originalContent: ch.originalContent
        ? parseJsonField<unknown>(ch.originalContent, null)
        : null,
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('[GET /api/books/[bookId]/chapters]', error)
    return NextResponse.json({ error: 'Erro ao buscar capítulos' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  // Verificação CSRF — rejeitar se Origin não corresponde ao Host
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const { bookId } = await params

    const book = await prisma.book.findUnique({ where: { id: bookId } })
    if (!book) {
      return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
    }

    const body: unknown = await request.json()
    const parsed = CreateChapterSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' },
        { status: 400 }
      )
    }

    const contentStr =
      parsed.data.content !== undefined
        ? JSON.stringify(parsed.data.content)
        : '{}'

    const chapter = await prisma.chapter.create({
      data: {
        bookId,
        title: parsed.data.title,
        order: parsed.data.order,
        content: contentStr,
      },
    })

    return NextResponse.json(
      {
        ...chapter,
        content: parseJsonField<unknown>(chapter.content, {}),
        originalContent: null,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[POST /api/books/[bookId]/chapters]', error)
    return NextResponse.json({ error: 'Erro ao criar capítulo' }, { status: 500 })
  }
}
