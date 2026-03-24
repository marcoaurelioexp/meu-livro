import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { parseJsonField } from '@/lib/utils'
import { BookConfigSchema } from '@/lib/validators'
import { deleteUploadedFile } from '@/lib/upload'

const PatchBookSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  config: BookConfigSchema.partial().optional(),
})

type RouteParams = { params: Promise<{ bookId: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { bookId } = await params

    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: {
        chapters: {
          orderBy: { order: 'asc' },
        },
      },
    })

    if (!book) {
      return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
    }

    const rawConfig = parseJsonField<Record<string, unknown>>(book.config, {})
    const parsedConfig = BookConfigSchema.safeParse(rawConfig)
    if (!parsedConfig.success) {
      console.warn(`[GET /api/books/${bookId}] config inválida:`, parsedConfig.error.issues)
      return NextResponse.json({ error: 'Config inválida' }, { status: 422 })
    }

    return NextResponse.json({
      ...book,
      config: parsedConfig.data,
      structure: parseJsonField<unknown>(book.structure, null),
    })
  } catch (error) {
    console.error('[GET /api/books/[bookId]]', error)
    return NextResponse.json({ error: 'Erro ao buscar livro' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { bookId } = await params
    const body: unknown = await request.json()
    const parsed = PatchBookSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Dados invalidos' },
        { status: 400 }
      )
    }

    const existing = await prisma.book.findUnique({ where: { id: bookId } })
    if (!existing) {
      return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
    }

    const updateData: { title?: string; config?: string } = {}
    if (parsed.data.title !== undefined) {
      updateData.title = parsed.data.title
    }
    if (parsed.data.config !== undefined) {
      updateData.config = JSON.stringify(parsed.data.config)
    }

    const updated = await prisma.book.update({
      where: { id: bookId },
      data: updateData,
    })

    const rawConfig = parseJsonField<Record<string, unknown>>(updated.config, {})
    const parsedConfig = BookConfigSchema.safeParse(rawConfig)
    if (!parsedConfig.success) {
      console.warn(`[PATCH /api/books/${bookId}] config inválida após update:`, parsedConfig.error.issues)
      return NextResponse.json({ error: 'Config inválida' }, { status: 422 })
    }

    return NextResponse.json({
      ...updated,
      config: parsedConfig.data,
      structure: parseJsonField<unknown>(updated.structure, null),
    })
  } catch (error) {
    console.error('[PATCH /api/books/[bookId]]', error)
    return NextResponse.json({ error: 'Erro ao atualizar livro' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { bookId } = await params

    const existing = await prisma.book.findUnique({
      where: { id: bookId },
      include: {
        audioUploads: { select: { filePath: true } },
        manuscriptUploads: { select: { filePath: true } },
      },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
    }

    // Delete orphaned physical files before removing DB records
    const filePaths = [
      ...existing.audioUploads.map((u) => u.filePath),
      ...existing.manuscriptUploads.map((u) => u.filePath),
    ]

    await Promise.allSettled(
      filePaths.map((fp) =>
        deleteUploadedFile(fp).catch((err) =>
          console.warn(`[DELETE book] Falha ao deletar arquivo ${fp}:`, err)
        )
      )
    )

    await prisma.book.delete({ where: { id: bookId } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[DELETE /api/books/[bookId]]', error)
    return NextResponse.json({ error: 'Erro ao excluir livro' }, { status: 500 })
  }
}
