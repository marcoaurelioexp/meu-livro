import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { saveAudioUpload, isUploadError } from '@/lib/upload'
import { openai } from '@/lib/openai'
import { isMockMode, getMockTranscription } from '@/lib/mock'
import { createReadStream } from 'fs'
import path from 'path'

const MAX_AUDIO_BYTES = 25 * 1024 * 1024 // 25MB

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

    // Size validation — 25MB limit
    if (file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: `Arquivo muito grande. Máximo permitido: 25MB` },
        { status: 413 }
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Save file (magic bytes validation happens inside saveAudioUpload)
    const uploadResult = await saveAudioUpload(buffer, file.name, file.type)

    if (isUploadError(uploadResult)) {
      // Distinguish MIME error from other errors
      if (uploadResult.error.includes('Tipo de arquivo não suportado')) {
        return NextResponse.json({ error: uploadResult.error }, { status: 415 })
      }
      return NextResponse.json({ error: uploadResult.error }, { status: 400 })
    }

    // Create AudioUpload record
    const audioUpload = await prisma.audioUpload.create({
      data: {
        bookId,
        fileName: file.name,
        filePath: uploadResult.filePath,
        mimeType: uploadResult.mimeType,
        fileSize: uploadResult.fileSize,
        transcriptionStatus: 'processing',
      },
    })

    let transcription: string

    if (isMockMode) {
      transcription = await getMockTranscription()
    } else {
      // Use OpenAI Whisper
      const audioStream = createReadStream(uploadResult.filePath)
      const ext = path.extname(uploadResult.filename).slice(1) || 'mp3'
      const response = await openai.audio.transcriptions.create({
        file: audioStream as Parameters<typeof openai.audio.transcriptions.create>[0]['file'],
        model: 'whisper-1',
        language: 'pt',
        response_format: 'text',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any)
      transcription = typeof response === 'string' ? response : (response as { text: string }).text
      void ext // suppress unused warning
    }

    // Update record with transcription
    await prisma.audioUpload.update({
      where: { id: audioUpload.id },
      data: {
        transcription,
        transcriptionStatus: 'done',
      },
    })

    return NextResponse.json({ transcription, uploadId: audioUpload.id })
  } catch (error) {
    console.error('[POST /api/transcribe]', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
