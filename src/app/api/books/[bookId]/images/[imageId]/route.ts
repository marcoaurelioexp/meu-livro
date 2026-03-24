import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import os from 'os'
import { unlink } from 'fs/promises'
import { prisma } from '@/lib/prisma'

const UPLOAD_BASE = path.join(os.homedir(), '.bookcraft', 'uploads')

type RouteParams = { params: Promise<{ bookId: string; imageId: string }> }

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { bookId, imageId } = await params

    const image = await prisma.bookImage.findFirst({
      where: { id: imageId, bookId },
    })

    if (!image) {
      return NextResponse.json({ error: 'Imagem não encontrada' }, { status: 404 })
    }

    // Delete physical file (path confinement)
    const filePath = path.resolve(UPLOAD_BASE, image.filename)
    const resolvedBase = path.resolve(UPLOAD_BASE)

    if (filePath.startsWith(resolvedBase + path.sep) || filePath === resolvedBase) {
      await unlink(filePath).catch((err: NodeJS.ErrnoException) => {
        if (err.code !== 'ENOENT') {
          console.warn(`[DELETE image] Falha ao deletar arquivo ${filePath}:`, err)
        }
      })
    }

    // Delete DB record
    await prisma.bookImage.delete({ where: { id: imageId } })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[DELETE /api/books/[bookId]/images/[imageId]]', err)
    return NextResponse.json({ error: 'Erro ao deletar imagem' }, { status: 500 })
  }
}
