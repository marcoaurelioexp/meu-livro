import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { parseJsonField } from '@/lib/utils'
import { BookConfigSchema } from '@/lib/validators'

// Schema de criação local — mode segue os valores usados pelo frontend (create | improve)
const CreateBookSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório').max(200),
  mode: z.enum(['create', 'improve']),
  config: BookConfigSchema.partial().optional(),
})

export async function GET() {
  try {
    const books = await prisma.book.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        chapters: {
          select: { id: true, title: true, order: true },
          orderBy: { order: 'asc' },
        },
      },
    })

    const result = []
    for (const book of books) {
      const rawConfig = parseJsonField<Record<string, unknown>>(book.config, {})
      const parsedConfig = BookConfigSchema.safeParse(rawConfig)
      if (!parsedConfig.success) {
        console.warn(`[GET /api/books] config inválida no livro ${book.id}:`, parsedConfig.error.issues)
        return NextResponse.json({ error: 'Config inválida' }, { status: 422 })
      }

      result.push({
        ...book,
        config: parsedConfig.data,
        structure: parseJsonField<unknown>(book.structure, null),
      })
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('[GET /api/books]', error)
    return NextResponse.json({ error: 'Erro ao buscar livros' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  // Verificação CSRF — rejeitar se Origin não corresponde ao Host
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body: unknown = await request.json()
    const parsed = CreateBookSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Dados invalidos' },
        { status: 400 }
      )
    }

    const { title, mode, config } = parsed.data

    const book = await prisma.book.create({
      data: {
        title,
        mode,
        config: JSON.stringify(config ?? {}),
        status: 'draft',
      },
    })

    return NextResponse.json(
      {
        ...book,
        config: config ?? {},
        structure: null,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[POST /api/books]', error)
    return NextResponse.json({ error: 'Erro ao criar livro' }, { status: 500 })
  }
}
