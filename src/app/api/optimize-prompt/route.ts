import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { sanitizePromptInjection, buildImagePrompt } from '@/lib/prompts'
import { anthropic } from '@/lib/anthropic'
import { isMockMode } from '@/lib/mock'

const RequestSchema = z.object({
  chapterContent: z.string().max(10000),
  style: z.string().min(1).max(100),
  bookConfig: z.record(z.string(), z.unknown()).optional().default({}),
})

export async function POST(request: NextRequest) {
  // Verificação CSRF — rejeitar se Origin não corresponde ao Host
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

  const { chapterContent, style, bookConfig } = parsed.data

  // Sanitize user input against prompt injection
  const sanitizedContent = sanitizePromptInjection(chapterContent)

  // Extract context info from bookConfig
  const title = typeof bookConfig.title === 'string' ? bookConfig.title : ''
  const tone = typeof bookConfig.tone === 'string' ? bookConfig.tone : ''

  // Build base image prompt
  const basePrompt = buildImagePrompt(
    sanitizedContent.slice(0, 500),
    style,
    title ? `Livro: ${title}, tom: ${tone}` : undefined
  )

  if (isMockMode) {
    return NextResponse.json({
      optimizedPrompt: `[MOCK] ${basePrompt}`,
    })
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: `Você é um especialista em prompts para geração de imagens com IA. Melhore o prompt abaixo para gerar uma imagem de livro de alta qualidade. Mantenha-o conciso (máximo 150 palavras), descritivo e eficaz para o estilo solicitado.

Prompt original: ${basePrompt}

Retorne APENAS o prompt otimizado, sem explicações, sem aspas.`,
        },
      ],
    })

    const optimizedPrompt =
      message.content[0]?.type === 'text'
        ? message.content[0].text.trim()
        : basePrompt

    return NextResponse.json({ optimizedPrompt })
  } catch (err) {
    console.error('[POST /api/optimize-prompt]', err)
    // Fallback to base prompt on AI error
    return NextResponse.json({ optimizedPrompt: basePrompt })
  }
}
