import { z } from 'zod'

// ─── ABNT sub-schema ──────────────────────────────────────────────────────────

export const abntSchema = z
  .object({
    format: z.enum(['a5', 'a4', '14x21', 'pocket', 'custom']).optional(),
    marginTop: z.number().min(10).max(50).optional(),
    marginBottom: z.number().min(10).max(50).optional(),
    marginInner: z.number().min(10).max(60).optional(),
    marginOuter: z.number().min(10).max(50).optional(),
    fontFamily: z.enum(['times', 'arial', 'calibri']).optional(),
    fontSize: z.number().min(8).max(18).optional(),
    lineSpacing: z.number().min(1).max(3).optional(),
    paragraphIndent: z.number().min(0).max(30).optional(),
    pageNumbers: z.boolean().optional(),
    pageNumberPosition: z.enum(['top-outer', 'bottom-center']).optional(),
    author: z.string().max(200).optional(),
    subtitle: z.string().max(300).optional(),
    publisher: z.string().max(200).optional(),
    city: z.string().max(100).optional(),
    edition: z.string().max(50).optional(),
  })
  .optional()

export type AbntSchemaInput = z.infer<typeof abntSchema>

// ─── Book Config ──────────────────────────────────────────────────────────────

export const BookConfigSchema = z.object({
  // Campos do formulário de configuração (config/page.tsx)
  writingStyle: z.string().optional(),
  tone: z.string().optional(),
  languageType: z.string().optional(),
  targetAudience: z.string().optional(),
  ageRange: z.string().optional(),
  estimatedLength: z.string().optional(),
  format: z.string().optional(),
  abntEnabled: z.boolean().optional(),
  abntSettings: z.object({
    marginTop: z.number().optional(),
    marginBottom: z.number().optional(),
    marginInner: z.number().optional(),
    marginOuter: z.number().optional(),
    fontFamily: z.string().optional(),
    fontSize: z.number().optional(),
    lineSpacing: z.number().optional(),
  }).optional(),
  // Campos legados / de uso interno
  title: z.string().min(1).max(200).optional(),
  genre: z.string().optional(),
  language: z.string().optional().default('pt-BR'),
  chapterCount: z.number().int().min(1).max(50).optional(),
  targetWordCount: z.number().int().min(1000).max(500000).optional(),
  style: z.string().optional(),
  additionalInstructions: z.string().max(2000).optional(),
  abnt: abntSchema,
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
