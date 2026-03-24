import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { randomUUID } from 'crypto'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import os from 'os'
import { prisma } from '@/lib/prisma'
import { generateImage } from '@/lib/falai'
import { sanitizePromptInjection } from '@/lib/prompts'
import { isMockMode } from '@/lib/mock'

// ─── Constants ────────────────────────────────────────────────────────────────

const UPLOAD_BASE = path.join(os.homedir(), '.bookcraft', 'uploads')
const MAX_IMAGES_PER_BOOK = parseInt(process.env.MAX_IMAGES_PER_BOOK ?? '20', 10)

// 1x1 transparent PNG placeholder for mock mode
const PLACEHOLDER_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
)

// ─── Request schema ───────────────────────────────────────────────────────────

const RequestSchema = z.object({
  bookId: z.string().min(1),
  chapterId: z.string().optional(),
  prompt: z.string().min(3).max(1000),
  style: z.string().min(1).max(100).default('photorealistic'),
  position: z.enum(['cover', 'chapter', 'inline', 'closing']).default('inline'),
})

// ─── Route handler ────────────────────────────────────────────────────────────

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

  const { bookId, chapterId, style, position } = parsed.data
  const prompt = sanitizePromptInjection(parsed.data.prompt)

  // Verify book exists
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: { _count: { select: { images: true } } },
  })

  if (!book) {
    return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
  }

  // Check image limit
  if (book._count.images >= MAX_IMAGES_PER_BOOK) {
    return NextResponse.json(
      { error: `Limite de ${MAX_IMAGES_PER_BOOK} imagens por livro atingido` },
      { status: 429 }
    )
  }

  // Ensure uploads directory exists
  await mkdir(UPLOAD_BASE, { recursive: true })

  try {
    const uuid = randomUUID()
    const filename = `${uuid}.png`
    const filePath = path.resolve(UPLOAD_BASE, filename)

    // Path confinement check
    if (!filePath.startsWith(path.resolve(UPLOAD_BASE))) {
      return NextResponse.json({ error: 'Caminho inválido' }, { status: 400 })
    }

    let originalUrl: string | null = null
    let width = 1024
    let height = 768

    if (isMockMode) {
      // Write placeholder PNG
      await writeFile(filePath, PLACEHOLDER_PNG)
      originalUrl = null
    } else {
      // Generate image with fal.ai
      const result = await generateImage(prompt, style)
      originalUrl = result.url
      width = result.width
      height = result.height

      // Download image from URL
      const imageResponse = await fetch(result.url)
      if (!imageResponse.ok) {
        throw new Error(`Falha ao baixar imagem: ${imageResponse.statusText}`)
      }
      const imageBuffer = Buffer.from(await imageResponse.arrayBuffer())
      await writeFile(filePath, imageBuffer)
    }

    // Save to database
    const bookImage = await prisma.bookImage.create({
      data: {
        bookId,
        chapterId: chapterId ?? null,
        prompt,
        optimizedPrompt: prompt,
        style,
        filename,
        originalUrl,
        position,
        width,
        height,
      },
    })

    return NextResponse.json({ imageId: bookImage.id, filename })
  } catch (err) {
    console.error('[POST /api/generate-image]', err)
    return NextResponse.json(
      { error: 'Erro ao gerar imagem. Tente novamente.' },
      { status: 500 }
    )
  }
}
