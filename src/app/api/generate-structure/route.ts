import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { anthropic } from '@/lib/anthropic'
import { buildStructurePrompt, sanitizePromptInjection } from '@/lib/prompts'
import { BookConfigSchema, BookStructureSchema } from '@/lib/validators'
import { isMockMode, mockBookStructure } from '@/lib/mock'

const RequestSchema = z.object({
  bookId: z.string().min(1),
  userContent: z.string().max(10000).optional().default(''),
  config: BookConfigSchema,
})

type SSEChunk = { type: 'chunk'; text: string } | { type: 'done'; structure: unknown } | { type: 'error'; message: string }

function encodeSSE(data: SSEChunk): string {
  return `data: ${JSON.stringify(data)}\n\n`
}

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache',
  'Connection': 'keep-alive',
  'X-Accel-Buffering': 'no',
}

export async function POST(request: NextRequest) {
  // CSRF: verificar Origin contra Host
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body JSON inválido' }, { status: 400 })
  }

  const parsed = RequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' },
      { status: 400 }
    )
  }

  const { bookId, userContent, config } = parsed.data

  // Validate book exists
  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) {
    return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
  }

  const sanitizedContent = sanitizePromptInjection(userContent)

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()

      function send(chunk: SSEChunk) {
        controller.enqueue(encoder.encode(encodeSSE(chunk)))
      }

      try {
        let fullText = ''

        if (isMockMode) {
          // Simulated streaming with mock data
          const mockStructure = mockBookStructure
          const json = JSON.stringify(mockStructure)

          const CHUNK_SIZE = 50
          const DELAY_MS = 50

          for (let i = 0; i < json.length; i += CHUNK_SIZE) {
            await new Promise<void>((r) => setTimeout(r, DELAY_MS))
            const chunk = json.slice(i, i + CHUNK_SIZE)
            fullText += chunk
            send({ type: 'chunk', text: chunk })
          }

          // Validate and save
          const validated = BookStructureSchema.safeParse(mockStructure)
          if (!validated.success) {
            send({ type: 'error', message: 'Estrutura gerada é inválida' })
            controller.close()
            return
          }

          await prisma.book.update({
            where: { id: bookId },
            data: { structure: JSON.stringify(validated.data) },
          })

          send({ type: 'done', structure: validated.data })
        } else {
          // Real Claude streaming
          const prompt = buildStructurePrompt(config, sanitizedContent)

          const claudeStream = anthropic.messages.stream({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 4096,
            messages: [{ role: 'user', content: prompt }],
          })

          for await (const event of claudeStream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta.type === 'text_delta'
            ) {
              const chunk = event.delta.text
              fullText += chunk
              send({ type: 'chunk', text: chunk })
            }
          }

          // Parse and validate the complete JSON response
          let structure: unknown
          try {
            // Extract JSON from potential surrounding text
            const jsonMatch = fullText.match(/\{[\s\S]*\}/)
            if (!jsonMatch) throw new Error('Nenhum JSON encontrado na resposta')
            structure = JSON.parse(jsonMatch[0])
          } catch {
            send({ type: 'error', message: 'Falha ao parsear estrutura gerada' })
            controller.close()
            return
          }

          const validated = BookStructureSchema.safeParse(structure)
          if (!validated.success) {
            send({ type: 'error', message: `Estrutura inválida: ${validated.error.issues[0]?.message}` })
            controller.close()
            return
          }

          await prisma.book.update({
            where: { id: bookId },
            data: { structure: JSON.stringify(validated.data) },
          })

          send({ type: 'done', structure: validated.data })
        }
      } catch (err) {
        console.error('[generate-structure] stream error:', err)
        send({ type: 'error', message: 'Erro interno ao gerar estrutura' })
      } finally {
        controller.close()
      }
    },
  })

  return new NextResponse(stream, { headers: SSE_HEADERS })
}
