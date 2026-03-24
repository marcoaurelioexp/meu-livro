import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { parseJsonField } from '@/lib/utils'
import { TipTapContentSchema } from '@/lib/validators'

const PatchChapterSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.unknown().optional(),
  approved: z.boolean().optional(),
})

type RouteParams = { params: Promise<{ bookId: string; chapterId: string }> }

function countWords(content: object): number {
  const text = JSON.stringify(content)
    .replace(/"type":"[^"]*"/g, '')
    .replace(/[^a-zA-ZÀ-ÿ\s]/g, '')
    .trim()
  return text.split(/\s+/).filter(Boolean).length
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { bookId, chapterId } = await params

    const chapter = await prisma.chapter.findFirst({
      where: { id: chapterId, bookId },
    })

    if (!chapter) {
      return NextResponse.json({ error: 'Capítulo não encontrado' }, { status: 404 })
    }

    return NextResponse.json({
      ...chapter,
      content: parseJsonField<unknown>(chapter.content, {}),
      originalContent: chapter.originalContent
        ? parseJsonField<unknown>(chapter.originalContent, null)
        : null,
    })
  } catch (error) {
    console.error('[GET /api/books/[bookId]/chapters/[chapterId]]', error)
    return NextResponse.json({ error: 'Erro ao buscar capítulo' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { bookId, chapterId } = await params

    const existing = await prisma.chapter.findFirst({
      where: { id: chapterId, bookId },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Capítulo não encontrado' }, { status: 404 })
    }

    const body: unknown = await request.json()
    const parsed = PatchChapterSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' },
        { status: 400 }
      )
    }

    const updateData: {
      title?: string
      content?: string
      wordCount?: number
      approved?: boolean
      originalContent?: string
    } = {}

    if (parsed.data.title !== undefined) {
      updateData.title = parsed.data.title
    }

    if (parsed.data.content !== undefined) {
      // Validar com TipTapContentSchema
      const contentValidation = TipTapContentSchema.safeParse(parsed.data.content)
      if (!contentValidation.success) {
        return NextResponse.json(
          { error: 'Conteúdo TipTap inválido', details: contentValidation.error.issues },
          { status: 422 }
        )
      }

      // Preservar originalContent: se ainda vazio e o conteúdo atual é não-vazio
      const currentContent = parseJsonField<object>(existing.content, {})
      const hasCurrentContent =
        existing.content && existing.content !== '{}' && JSON.stringify(currentContent) !== '{}'

      const hasOriginal =
        existing.originalContent &&
        existing.originalContent !== 'null' &&
        existing.originalContent !== ''

      if (hasCurrentContent && !hasOriginal) {
        updateData.originalContent = existing.content
      }

      updateData.content = JSON.stringify(contentValidation.data)
      updateData.wordCount = countWords(contentValidation.data)
    }

    if (parsed.data.approved !== undefined) {
      updateData.approved = parsed.data.approved
    }

    const updated = await prisma.chapter.update({
      where: { id: chapterId },
      data: updateData,
    })

    return NextResponse.json({
      ...updated,
      content: parseJsonField<unknown>(updated.content, {}),
      originalContent: updated.originalContent
        ? parseJsonField<unknown>(updated.originalContent, null)
        : null,
    })
  } catch (error) {
    console.error('[PATCH /api/books/[bookId]/chapters/[chapterId]]', error)
    return NextResponse.json({ error: 'Erro ao atualizar capítulo' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { bookId, chapterId } = await params

    const existing = await prisma.chapter.findFirst({
      where: { id: chapterId, bookId },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Capítulo não encontrado' }, { status: 404 })
    }

    await prisma.chapter.delete({ where: { id: chapterId } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[DELETE /api/books/[bookId]/chapters/[chapterId]]', error)
    return NextResponse.json({ error: 'Erro ao deletar capítulo' }, { status: 500 })
  }
}
