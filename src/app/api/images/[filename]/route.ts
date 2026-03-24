import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import path from 'path'
import os from 'os'

const FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i

const UPLOAD_BASE = path.join(os.homedir(), '.bookcraft', 'uploads')

const MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

type RouteParams = { params: Promise<{ filename: string }> }

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { filename } = await params

  // Validate filename format
  if (!FILENAME_REGEX.test(filename)) {
    return NextResponse.json({ error: 'Nome de arquivo inválido' }, { status: 400 })
  }

  // Resolve absolute path and verify path confinement
  const resolvedBase = path.resolve(UPLOAD_BASE)
  const filePath = path.resolve(UPLOAD_BASE, filename)

  if (!filePath.startsWith(resolvedBase + path.sep) && filePath !== resolvedBase) {
    return NextResponse.json({ error: 'Acesso negado' }, { status: 400 })
  }

  try {
    const fileBuffer = await readFile(filePath)
    const ext = path.extname(filename).slice(1).toLowerCase()
    const contentType = MIME_MAP[ext] ?? 'application/octet-stream'

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (err) {
    if (err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT') {
      return NextResponse.json({ error: 'Arquivo não encontrado' }, { status: 404 })
    }
    console.error('[GET /api/images/[filename]]', err)
    return NextResponse.json({ error: 'Erro ao ler arquivo' }, { status: 500 })
  }
}
