import 'server-only'
import { randomUUID } from 'crypto'
import { writeFile, mkdir, unlink, access } from 'fs/promises'
import os from 'os'
import path from 'path'

// ─── Constants ────────────────────────────────────────────────────────────────

const UPLOAD_BASE_DIR = path.join(os.homedir(), '.bookcraft', 'uploads')

const MAX_AUDIO_SIZE = 500 * 1024 * 1024   // 500 MB
const MAX_MANUSCRIPT_SIZE = 50 * 1024 * 1024  // 50 MB

// ─── MIME type validation by magic bytes ─────────────────────────────────────

interface MagicSignature {
  mimeType: string
  signature: number[]
  offset?: number
}

const ALLOWED_AUDIO_SIGNATURES: MagicSignature[] = [
  { mimeType: 'audio/mpeg', signature: [0xff, 0xfb] },
  { mimeType: 'audio/mpeg', signature: [0xff, 0xf3] },
  { mimeType: 'audio/mpeg', signature: [0xff, 0xf2] },
  { mimeType: 'audio/mpeg', signature: [0x49, 0x44, 0x33] }, // ID3 tag
  { mimeType: 'audio/mp4', signature: [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70] }, // ftyp box
  { mimeType: 'audio/mp4', signature: [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70] },
  { mimeType: 'audio/wav', signature: [0x52, 0x49, 0x46, 0x46] }, // RIFF
  { mimeType: 'audio/ogg', signature: [0x4f, 0x67, 0x67, 0x53] }, // OggS
  { mimeType: 'audio/flac', signature: [0x66, 0x4c, 0x61, 0x43] }, // fLaC
  { mimeType: 'audio/webm', signature: [0x1a, 0x45, 0xdf, 0xa3] }, // EBML
]

const ALLOWED_MANUSCRIPT_SIGNATURES: MagicSignature[] = [
  { mimeType: 'application/pdf', signature: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  {
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    signature: [0x50, 0x4b, 0x03, 0x04], // PK (ZIP — DOCX)
  },
  { mimeType: 'application/msword', signature: [0xd0, 0xcf, 0x11, 0xe0] }, // DOC
  { mimeType: 'text/plain', signature: [] }, // Text files — no reliable magic bytes
]

function checkMagicBytes(buffer: Buffer, signatures: MagicSignature[]): string | null {
  for (const sig of signatures) {
    if (sig.signature.length === 0) return sig.mimeType // text/plain — accept any

    const offset = sig.offset ?? 0
    const matches = sig.signature.every(
      (byte, i) => buffer[offset + i] === byte
    )

    if (matches) return sig.mimeType
  }
  return null
}

// ─── Path confinement ─────────────────────────────────────────────────────────

function getSafeUploadPath(subDir: string, filename: string): string {
  const resolvedBase = path.resolve(UPLOAD_BASE_DIR)
  const resolvedPath = path.resolve(UPLOAD_BASE_DIR, subDir, filename)

  if (!resolvedPath.startsWith(resolvedBase)) {
    throw new Error('Path traversal detectado — operação bloqueada')
  }

  return resolvedPath
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface UploadResult {
  filename: string
  filePath: string
  fileSize: number
  mimeType: string
}

export interface UploadError {
  error: string
}

export async function saveAudioUpload(
  buffer: Buffer,
  originalName: string,
  _declaredMimeType: string
): Promise<UploadResult | UploadError> {
  // Size check
  if (buffer.length > MAX_AUDIO_SIZE) {
    return { error: `Arquivo muito grande. Máximo: ${MAX_AUDIO_SIZE / 1024 / 1024}MB` }
  }

  // Magic bytes validation
  const detectedMimeType = checkMagicBytes(buffer, ALLOWED_AUDIO_SIGNATURES)
  if (!detectedMimeType) {
    return { error: 'Tipo de arquivo não suportado. Use MP3, MP4, WAV, OGG, FLAC ou WebM.' }
  }

  // Generate safe filename with UUID
  const ext = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.mp3'
  const safeFilename = `${randomUUID()}${ext}`
  const subDir = 'audio'

  try {
    const targetPath = getSafeUploadPath(subDir, safeFilename)
    await mkdir(path.dirname(targetPath), { recursive: true })
    await writeFile(targetPath, buffer)

    return {
      filename: safeFilename,
      filePath: targetPath,
      fileSize: buffer.length,
      mimeType: detectedMimeType,
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Path traversal')) {
      return { error: err.message }
    }
    return { error: 'Erro ao salvar arquivo' }
  }
}

export async function saveManuscriptUpload(
  buffer: Buffer,
  originalName: string,
  _declaredMimeType: string
): Promise<UploadResult | UploadError> {
  // Size check
  if (buffer.length > MAX_MANUSCRIPT_SIZE) {
    return { error: `Arquivo muito grande. Máximo: ${MAX_MANUSCRIPT_SIZE / 1024 / 1024}MB` }
  }

  // Magic bytes validation — always run; text/plain is accepted via empty signature
  const detectedMimeType = checkMagicBytes(buffer, ALLOWED_MANUSCRIPT_SIGNATURES)
  if (!detectedMimeType) {
    return { error: 'Tipo de arquivo não suportado. Use PDF, DOCX, DOC ou TXT.' }
  }

  // Generate safe filename with UUID
  const ext = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.pdf'
  const safeFilename = `${randomUUID()}${ext}`
  const subDir = 'manuscripts'

  try {
    const targetPath = getSafeUploadPath(subDir, safeFilename)
    await mkdir(path.dirname(targetPath), { recursive: true })
    await writeFile(targetPath, buffer)

    return {
      filename: safeFilename,
      filePath: targetPath,
      fileSize: buffer.length,
      mimeType: detectedMimeType,
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Path traversal')) {
      return { error: err.message }
    }
    return { error: 'Erro ao salvar arquivo' }
  }
}

export function isUploadError(result: UploadResult | UploadError): result is UploadError {
  return 'error' in result
}

// ─── Delete uploaded file ──────────────────────────────────────────────────

/**
 * Safely deletes an uploaded file with path confinement.
 * Returns true if deleted, false if file did not exist.
 * Throws if path traversal is detected.
 */
export async function deleteUploadedFile(filePath: string): Promise<boolean> {
  const resolvedBase = path.resolve(UPLOAD_BASE_DIR)
  const resolvedPath = path.resolve(filePath)

  if (!resolvedPath.startsWith(resolvedBase)) {
    throw new Error('Path traversal detectado — operação de exclusão bloqueada')
  }

  try {
    await access(resolvedPath)
    await unlink(resolvedPath)
    return true
  } catch (err) {
    if (err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT') {
      return false
    }
    throw err
  }
}
