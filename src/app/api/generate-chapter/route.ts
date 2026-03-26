import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { anthropic } from '@/lib/anthropic'
import { buildChapterPrompt, sanitizePromptInjection } from '@/lib/prompts'
import { TipTapContentSchema, BookConfigSchema } from '@/lib/validators'
import { parseJsonField } from '@/lib/utils'
import { isMockMode, mockChapterContent } from '@/lib/mock'

const RequestSchema = z.object({
  bookId: z.string().min(1),
  chapterIndex: z.number().int().min(0),
  chapterTitle: z.string().min(1),
  previousSummary: z.string().max(2000).optional(),
})

type SSEChunk =
  | { type: 'chunk'; text: string }
  | { type: 'done'; wordCount: number }
  | { type: 'error'; message: string }

function encodeSSE(data: SSEChunk): string {
  return `data: ${JSON.stringify(data)}\n\n`
}

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache',
  'Connection': 'keep-alive',
  'X-Accel-Buffering': 'no',
}

function markdownToTipTap(text: string): object {
  const paragraphs = text.split('\n\n').filter(Boolean)
  return {
    type: 'doc',
    content: paragraphs.map((p) => {
      if (p.startsWith('# '))
        return { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: p.slice(2) }] }
      if (p.startsWith('## '))
        return { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: p.slice(3) }] }
      if (p.startsWith('### '))
        return { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: p.slice(4) }] }
      return { type: 'paragraph', content: [{ type: 'text', text: p }] }
    }),
  }
}

function countWords(content: object): number {
  const json = JSON.stringify(content)
  // Extract all text values and count words
  const texts: string[] = []
  const textRegex = /"text":"([^"\\]|\\.)*"/g
  let match: RegExpExecArray | null

  while ((match = textRegex.exec(json)) !== null) {
    // Parse the text value properly
    try {
      const parsed = JSON.parse(`{${match[0]}}`) as { text: string }
      texts.push(parsed.text)
    } catch {
      // skip
    }
  }

  return texts.join(' ').split(/\s+/).filter((w) => w.length > 0).length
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

  const { bookId, chapterIndex, chapterTitle, previousSummary } = parsed.data

  // Fetch book with config
  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) {
    return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
  }

  // Get or create chapter record
  let chapter = await prisma.chapter.findFirst({
    where: { bookId, order: chapterIndex + 1 },
  })

  if (!chapter) {
    chapter = await prisma.chapter.create({
      data: {
        bookId,
        order: chapterIndex + 1,
        title: chapterTitle,
        generationStatus: 'generating',
      },
    })
  } else {
    await prisma.chapter.update({
      where: { id: chapter.id },
      data: { title: chapterTitle, generationStatus: 'generating' },
    })
  }

  const chapterId = chapter.id
  const sanitizedTitle = sanitizePromptInjection(chapterTitle)
  const sanitizedPrevSummary = previousSummary
    ? sanitizePromptInjection(previousSummary)
    : undefined

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()

      function send(chunk: SSEChunk) {
        controller.enqueue(encoder.encode(encodeSSE(chunk)))
      }

      try {
        let finalContent: object

        if (isMockMode) {
          // Simulate streaming with mock content
          const json = JSON.stringify(mockChapterContent)
          const CHUNK_SIZE = 50
          const DELAY_MS = 40

          for (let i = 0; i < json.length; i += CHUNK_SIZE) {
            await new Promise<void>((r) => setTimeout(r, DELAY_MS))
            send({ type: 'chunk', text: json.slice(i, i + CHUNK_SIZE) })
          }

          finalContent = mockChapterContent
        } else {
          // Real Claude streaming
          const structureData = parseJsonField<{ chapters?: Array<{ order: number; title: string; summary?: string; targetWordCount?: number }> }>(
            book.structure,
            {}
          )
          const chapterStructure = structureData.chapters?.find((c) => c.order === chapterIndex + 1)

          // Validar config do livro com Zod antes de passar para o prompt
          const rawBookConfig = parseJsonField<Record<string, unknown>>(book.config, {})
          const parsedBookConfig = BookConfigSchema.safeParse(rawBookConfig)
          const validBookConfig = parsedBookConfig.success ? parsedBookConfig.data : {}

          const prompt = buildChapterPrompt(
            {
              title: sanitizedTitle,
              summary: chapterStructure?.summary,
              order: chapterIndex + 1,
              targetWordCount: chapterStructure?.targetWordCount,
            },
            { title: book.title, mode: book.mode, config: JSON.stringify(validBookConfig) },
            sanitizedPrevSummary,
          )

          let fullText = ''

          const claudeStream = anthropic.messages.stream({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 8192,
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

          // Try to parse as TipTap JSON first
          const jsonMatch = fullText.match(/\{[\s\S]*\}/)
          if (jsonMatch) {
            try {
              const candidate = JSON.parse(jsonMatch[0]) as unknown
              const validated = TipTapContentSchema.safeParse(candidate)
              if (validated.success) {
                finalContent = validated.data
              } else {
                // Fallback: convert text as markdown to TipTap
                finalContent = markdownToTipTap(fullText)
              }
            } catch {
              finalContent = markdownToTipTap(fullText)
            }
          } else {
            finalContent = markdownToTipTap(fullText)
          }
        }

        const wordCount = countWords(finalContent)

        // Save chapter content
        await prisma.chapter.update({
          where: { id: chapterId },
          data: {
            content: JSON.stringify(finalContent),
            generationStatus: 'done',
            wordCount,
          },
        })

        // Update book token usage and word count
        await prisma.book.update({
          where: { id: bookId },
          data: {
            tokenUsage: { increment: 1000 }, // approximate — real usage tracked by Anthropic SDK
            wordCount: { increment: wordCount },
          },
        })

        send({ type: 'done', wordCount })
      } catch (err) {
        console.error('[generate-chapter] stream error:', err)

        // Mark chapter as failed
        await prisma.chapter.update({
          where: { id: chapterId },
          data: { generationStatus: 'error' },
        }).catch(() => void 0)

        send({ type: 'error', message: 'Erro interno ao gerar capítulo' })
      } finally {
        controller.close()
      }
    },
  })

  return new NextResponse(stream, { headers: SSE_HEADERS })
}
