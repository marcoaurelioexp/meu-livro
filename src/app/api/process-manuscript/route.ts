import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { saveManuscriptUpload, isUploadError } from '@/lib/upload'
import mammoth from 'mammoth'
// convertToMarkdown exists at runtime but is missing from @types/mammoth
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mammothAny = mammoth as any
import * as pdfParseModule from 'pdf-parse'
// pdf-parse v2 uses named exports in ESM; handle both CJS and ESM interop
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pdfParse: (buffer: Buffer) => Promise<{ text: string }> = (pdfParseModule as any).default ?? pdfParseModule

const MAX_MANUSCRIPT_BYTES = 50 * 1024 * 1024 // 50MB
const MAX_TXT_CHARS = 500_000
const PDF_TIMEOUT_MS = 30_000

const VALID_MIME_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/pdf',
  'text/plain',
]

async function extractFromDocx(buffer: Buffer): Promise<string> {
  // extractRawText for plain content, convertToMarkdown to preserve headings
  const [rawResult, mdResult] = await Promise.all([
    mammoth.extractRawText({ buffer }),
    mammothAny.convertToMarkdown({ buffer }) as Promise<{ value: string }>,
  ])

  // Prefer markdown version (preserves headings) if it has content
  const mdText = mdResult.value?.trim()
  const rawText = rawResult.value?.trim()

  return mdText && mdText.length > 0 ? mdText : (rawText ?? '')
}

async function extractFromPdf(buffer: Buffer): Promise<string> {
  const pdfPromise = pdfParse(buffer).then((data) => data.text)
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('PDF_TIMEOUT')), PDF_TIMEOUT_MS)
  )

  return Promise.race([pdfPromise, timeoutPromise])
}

function extractFromTxt(buffer: Buffer): string {
  const text = buffer.toString('utf-8')
  return text.slice(0, MAX_TXT_CHARS)
}

export async function POST(request: NextRequest) {
  // CSRF: verificar Origin contra Host
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const contentType = request.headers.get('content-type') ?? ''
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json({ error: 'Content-Type deve ser multipart/form-data' }, { status: 400 })
    }

    let formData: FormData
    try {
      formData = await request.formData()
    } catch {
      return NextResponse.json({ error: 'Erro ao processar formulário' }, { status: 400 })
    }

    const file = formData.get('file')
    const bookId = formData.get('bookId')
    const interventionLevel = formData.get('interventionLevel')

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Campo "file" é obrigatório' }, { status: 400 })
    }

    if (!bookId || typeof bookId !== 'string') {
      return NextResponse.json({ error: 'Campo "bookId" é obrigatório' }, { status: 400 })
    }

    // Validate book exists
    const book = await prisma.book.findUnique({ where: { id: bookId } })
    if (!book) {
      return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 })
    }

    // Size validation — 50MB limit
    if (file.size > MAX_MANUSCRIPT_BYTES) {
      return NextResponse.json(
        { error: 'Arquivo muito grande. Máximo permitido: 50MB' },
        { status: 413 }
      )
    }

    // Validate declared MIME type
    const declaredMime = file.type
    const isValidMime = VALID_MIME_TYPES.includes(declaredMime) ||
      // Some browsers report empty type for txt
      file.name.endsWith('.txt') ||
      file.name.endsWith('.docx') ||
      file.name.endsWith('.pdf')

    if (!isValidMime) {
      return NextResponse.json(
        { error: 'Tipo de arquivo não suportado. Use DOCX, PDF ou TXT.' },
        { status: 415 }
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Save file (magic bytes validation inside saveManuscriptUpload)
    const uploadResult = await saveManuscriptUpload(buffer, file.name, file.type)

    if (isUploadError(uploadResult)) {
      if (uploadResult.error.includes('Tipo de arquivo não suportado')) {
        return NextResponse.json({ error: uploadResult.error }, { status: 415 })
      }
      return NextResponse.json({ error: uploadResult.error }, { status: 400 })
    }

    // Extract text content based on MIME type
    let extractedContent: string

    try {
      const detectedMime = uploadResult.mimeType

      if (detectedMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        extractedContent = await extractFromDocx(buffer)
      } else if (detectedMime === 'application/pdf') {
        extractedContent = await extractFromPdf(buffer)
      } else {
        // text/plain or fallback
        extractedContent = extractFromTxt(buffer)
      }
    } catch (extractError) {
      if (extractError instanceof Error && extractError.message === 'PDF_TIMEOUT') {
        return NextResponse.json(
          { error: 'Processamento do PDF expirou. Tente novamente.' },
          { status: 408 }
        )
      }
      console.error('[process-manuscript] extract error:', extractError)
      return NextResponse.json({ error: 'Erro ao extrair conteúdo do arquivo' }, { status: 500 })
    }

    // Create ManuscriptUpload record
    const manuscriptUpload = await prisma.manuscriptUpload.create({
      data: {
        bookId,
        fileName: file.name,
        filePath: uploadResult.filePath,
        mimeType: uploadResult.mimeType,
        fileSize: uploadResult.fileSize,
        extractedContent,
        interventionLevel: typeof interventionLevel === 'string' ? interventionLevel : null,
        processingStatus: 'done',
      },
    })

    return NextResponse.json({ extractedContent, uploadId: manuscriptUpload.id })
  } catch (error) {
    console.error('[POST /api/process-manuscript]', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
