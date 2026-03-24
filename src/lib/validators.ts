import { z } from 'zod'

// ─── Book Config ──────────────────────────────────────────────────────────────

export const BookConfigSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório').max(200, 'Título muito longo'),
  genre: z.string().optional(),
  targetAudience: z.string().optional(),
  tone: z.enum(['formal', 'informal', 'technical', 'literary', 'didactic']).optional(),
  language: z.string().optional().default('pt-BR'),
  chapterCount: z.number().int().min(1).max(50).optional(),
  targetWordCount: z.number().int().min(1000).max(500000).optional(),
  style: z.string().optional(),
  additionalInstructions: z.string().max(2000).optional(),
})

export type BookConfig = z.infer<typeof BookConfigSchema>

// ─── Book Structure ───────────────────────────────────────────────────────────

export const ChapterStructureSchema = z.object({
  order: z.number().int().min(1),
  title: z.string().min(1, 'Título do capítulo é obrigatório'),
  summary: z.string().optional(),
  targetWordCount: z.number().int().min(100).optional(),
})

export const BookStructureSchema = z.object({
  title: z.string().min(1),
  chapters: z.array(ChapterStructureSchema).min(1, 'O livro precisa de pelo menos 1 capítulo'),
})

export type BookStructure = z.infer<typeof BookStructureSchema>
export type ChapterStructure = z.infer<typeof ChapterStructureSchema>

// ─── TipTap Content ───────────────────────────────────────────────────────────

const TipTapMarkSchema: z.ZodType<unknown> = z.lazy(() =>
  z.object({
    type: z.string(),
    attrs: z.record(z.string(), z.unknown()).optional(),
  })
)

const TipTapNodeSchema: z.ZodType<unknown> = z.lazy(() =>
  z.object({
    type: z.string(),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(TipTapNodeSchema).optional(),
    marks: z.array(TipTapMarkSchema).optional(),
    text: z.string().optional(),
  })
)

export const TipTapContentSchema = z.object({
  type: z.literal('doc'),
  content: z.array(TipTapNodeSchema).optional(),
})

export type TipTapContent = z.infer<typeof TipTapContentSchema>

// ─── API request validators ───────────────────────────────────────────────────

export const CreateBookSchema = z.object({
  title: z.string().min(1).max(200),
  mode: z.enum(['scratch', 'audio', 'manuscript']),
  config: BookConfigSchema.optional(),
})

export type CreateBookInput = z.infer<typeof CreateBookSchema>

export const GenerateStructureSchema = z.object({
  bookId: z.string().cuid(),
  config: BookConfigSchema,
})

export type GenerateStructureInput = z.infer<typeof GenerateStructureSchema>

export const GenerateChapterSchema = z.object({
  bookId: z.string().cuid(),
  chapterId: z.string().cuid(),
})

export type GenerateChapterInput = z.infer<typeof GenerateChapterSchema>

export const GenerateImageSchema = z.object({
  bookId: z.string().cuid(),
  chapterId: z.string().cuid().optional(),
  prompt: z.string().min(10).max(1000),
  style: z.string().optional(),
  position: z.enum(['cover', 'chapter', 'inline']).default('inline'),
})

export type GenerateImageInput = z.infer<typeof GenerateImageSchema>

// ─── File upload validators ───────────────────────────────────────────────────

export const AudioUploadSchema = z.object({
  bookId: z.string().cuid(),
  fileName: z.string().min(1),
  mimeType: z.enum([
    'audio/mpeg',
    'audio/mp3',
    'audio/mp4',
    'audio/wav',
    'audio/webm',
    'audio/ogg',
    'audio/flac',
    'audio/x-m4a',
  ]),
  fileSize: z.number().int().positive().max(500 * 1024 * 1024, 'Arquivo muito grande (máx. 500MB)'),
})

export const ManuscriptUploadSchema = z.object({
  bookId: z.string().cuid(),
  fileName: z.string().min(1),
  mimeType: z.enum([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain',
  ]),
  fileSize: z.number().int().positive().max(50 * 1024 * 1024, 'Arquivo muito grande (máx. 50MB)'),
})
