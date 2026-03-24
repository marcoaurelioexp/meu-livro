import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { sanitizePromptInjection, buildImprovementPrompt } from '@/lib/prompts'
import { anthropic } from '@/lib/anthropic'
import { parseJsonField } from '@/lib/utils'
import { isMockMode } from '@/lib/mock'
import { BookConfigSchema } from '@/lib/validators'

const ImproveContentSchema = z.object({
  bookId: z.string().cuid(),
  chapterId: z.string().cuid(),
  content: z.string().min(1, 'Conteúdo é obrigatório'),
  interventionLevel: z.enum(['light', 'moderate', 'deep']).default('moderate'),
})

// Mock: versão levemente melhorada do texto de entrada
function generateMockImprovement(content: string): string {
  const lines = content.split('\n')
  const improved = lines.map((line) => {
    if (!line.trim()) return line
    // Simular pequenas melhorias pontuais no texto mock
    return line
      .replace(/\bbom\b/gi, 'excelente')
      .replace(/\bgrande\b/gi, 'magnífico')
      .replace(/\bpessoa\b/gi, 'indivíduo')
      .replace(/\bcasa\b/gi, 'residência')
      .replace(/\bver\b/gi, 'contemplar')
      .replace(/\bfalar\b/gi, 'expressar')
  })
  return improved.join('\n')
}

export async function POST(request: NextRequest) {
  // CSRF: verificar Origin contra Host
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body: unknown = await request.json()
    const parsed = ImproveContentSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' },
        { status: 400 }
      )
    }

    const { bookId, chapterId, content, interventionLevel } = parsed.data

    // Verificar se o livro existe
    const book = await prisma.book.findUnique({ where: { id: bookId } })
    if (!book) {
      return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
    }

    // Verificar se o capítulo pertence ao livro
    const chapter = await prisma.chapter.findFirst({
      where: { id: chapterId, bookId },
    })
    if (!chapter) {
      return NextResponse.json({ error: 'Capítulo não encontrado' }, { status: 404 })
    }

    // Sanitizar conteúdo
    const safeContent = sanitizePromptInjection(content)

    // Buscar e validar config do livro com Zod
    const rawConfig = parseJsonField<Record<string, unknown>>(book.config, {})
    const parsedBookConfig = BookConfigSchema.safeParse(rawConfig)
    const config = parsedBookConfig.success ? parsedBookConfig.data : {}

    // Mock mode
    if (isMockMode) {
      const mockImproved = generateMockImprovement(safeContent)
      // Retornar como SSE stream
      const encoder = new TextEncoder()
      const stream = new ReadableStream({
        async start(controller) {
          const words = mockImproved.split(' ')
          for (const word of words) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: word + ' ' })}\n\n`))
            await new Promise((r) => setTimeout(r, 30))
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        },
      })
      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      })
    }

    // Construir prompt
    const prompt = buildImprovementPrompt(safeContent, interventionLevel, config)

    // Stream via Claude
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const claudeStream = anthropic.messages.stream({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 8192,
            messages: [{ role: 'user', content: prompt }],
          })

          for await (const chunk of claudeStream) {
            if (
              chunk.type === 'content_block_delta' &&
              chunk.delta.type === 'text_delta'
            ) {
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`
                )
              )
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        } catch (err) {
          console.error('[improve-content] Erro no stream Claude:', err)
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: 'Erro ao processar conteúdo' })}\n\n`
            )
          )
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    console.error('[POST /api/improve-content]', error)
    return NextResponse.json({ error: 'Erro ao melhorar conteúdo' }, { status: 500 })
  }
}
