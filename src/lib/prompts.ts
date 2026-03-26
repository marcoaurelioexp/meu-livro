import 'server-only'
import type { BookConfig, BookStructure } from '@/lib/validators'

// ─── Prompt injection sanitizer ───────────────────────────────────────────────

/**
 * Sanitizes user input to prevent prompt injection attacks.
 * Removes or escapes patterns commonly used in injection attempts.
 */
export function sanitizePromptInjection(input: string): string {
  if (!input || typeof input !== 'string') return ''

  return input
    // Remove instruction-override patterns
    .replace(/ignore\s+(?:all\s+)?(?:previous|above|prior)\s+(instructions?|prompts?|context)/gi, '[removido]')
    .replace(/ignore\s+all\s+(instructions?|prompts?|context)/gi, '[removido]')
    .replace(/disregard\s+(?:all\s+)?(?:previous|above|prior)\s+(instructions?|prompts?|context)/gi, '[removido]')
    .replace(/forget\s+(?:all\s+)?(?:previous|above|prior)\s+(instructions?|prompts?|context)/gi, '[removido]')
    // Remove role injection patterns
    .replace(/you\s+are\s+now\s+(a|an|the)\s+/gi, '[removido] ')
    .replace(/act\s+as\s+(a|an|the)\s+/gi, '[removido] ')
    .replace(/pretend\s+(to\s+be|you\s+are)\s+/gi, '[removido] ')
    // Remove jailbreak markers
    .replace(/\[INST\]|\[\/INST\]|<\|im_start\|>|<\|im_end\|>|<\|system\|>/gi, '')
    .replace(/###\s*(system|human|assistant|user|instruction):/gi, '')
    // Remove excessive angle brackets (XML-like injection)
    .replace(/<(system|prompt|instruction|override)[^>]*>/gi, '')
    // Limit length to prevent context overflow
    .slice(0, 5000)
    .trim()
}

// ─── Structure prompt ─────────────────────────────────────────────────────────

export function buildStructurePrompt(config: BookConfig, transcription?: string): string {
  const safeTitle = sanitizePromptInjection(config.title ?? '')
  const safeGenre = sanitizePromptInjection(config.genre ?? '')
  const safeAudience = sanitizePromptInjection(config.targetAudience ?? '')
  const safeStyle = sanitizePromptInjection(config.style ?? '')
  const safeInstructions = sanitizePromptInjection(config.additionalInstructions ?? '')
  const safeTranscription = transcription ? sanitizePromptInjection(transcription) : null

  const chapterCount = config.chapterCount ?? 10
  const targetWords = config.targetWordCount ?? 50000
  const tone = config.tone ?? 'informal'
  const language = config.language ?? 'pt-BR'

  return `Você é um especialista em estruturação de livros. Sua tarefa é criar a estrutura completa de um livro em JSON.

## Informações do livro

- **Título:** ${safeTitle}
- **Gênero:** ${safeGenre || 'Não especificado'}
- **Público-alvo:** ${safeAudience || 'Adultos em geral'}
- **Tom:** ${tone}
- **Idioma:** ${language}
- **Número de capítulos:** ${chapterCount}
- **Meta de palavras total:** ${targetWords.toLocaleString()}
- **Estilo:** ${safeStyle || 'Não especificado'}
${safeInstructions ? `- **Instruções adicionais:** ${safeInstructions}` : ''}
${safeTranscription ? `\n## Material de base (transcrição de áudio)\n\n${safeTranscription.slice(0, 3000)}` : ''}

## Instrução

Retorne **apenas** um objeto JSON válido com a seguinte estrutura, sem markdown, sem explicações:

{
  "title": "Título definitivo do livro",
  "chapters": [
    {
      "order": 1,
      "title": "Título do capítulo",
      "summary": "Resumo de 1-3 frases do que será abordado neste capítulo",
      "targetWordCount": 5000
    }
  ]
}

Crie exatamente ${chapterCount} capítulos. Os capítulos devem ter uma progressão lógica e coerente. A soma dos targetWordCount deve ser próxima de ${targetWords}.`
}

// ─── Chapter prompt ───────────────────────────────────────────────────────────

export function buildChapterPrompt(
  chapter: { title: string; summary?: string; order: number; targetWordCount?: number },
  book: { title: string; mode: string; config: string },
  previousChapterSummary?: string,
  transcription?: string
): string {
  const safeChapterTitle = sanitizePromptInjection(chapter.title)
  const safeChapterSummary = sanitizePromptInjection(chapter.summary ?? '')
  const safeBookTitle = sanitizePromptInjection(book.title)
  const safePrevSummary = previousChapterSummary
    ? sanitizePromptInjection(previousChapterSummary)
    : null
  const safeTranscription = transcription ? sanitizePromptInjection(transcription) : null

  let configObj: Partial<BookConfig> = { title: book.title }
  try {
    configObj = JSON.parse(book.config) as BookConfig
  } catch (e) { console.error('[prompts]', e) }

  const targetWords = chapter.targetWordCount ?? 3000
  const tone = configObj.tone ?? 'informal'
  const language = configObj.language ?? 'pt-BR'

  return `Você é um escritor profissional. Escreva o capítulo ${chapter.order} do livro "${safeBookTitle}".

## Dados do capítulo

- **Título:** ${safeChapterTitle}
- **Resumo:** ${safeChapterSummary || 'Desenvolva o tema conforme o contexto do livro'}
- **Meta de palavras:** ${targetWords}
- **Tom:** ${tone}
- **Idioma:** ${language}
${safePrevSummary ? `\n## Resumo do capítulo anterior\n\n${safePrevSummary}` : ''}
${safeTranscription ? `\n## Material de base (transcrição)\n\n${safeTranscription.slice(0, 2000)}` : ''}

## Instrução

Escreva o capítulo completo em formato JSON TipTap. Retorne **apenas** o JSON válido, sem markdown, sem explicações.

O JSON deve ter a estrutura:
{
  "type": "doc",
  "content": [
    { "type": "heading", "attrs": { "level": 1 }, "content": [{ "type": "text", "text": "Título do Capítulo" }] },
    { "type": "paragraph", "content": [{ "type": "text", "text": "Conteúdo..." }] }
  ]
}

Use paragraphs para o texto principal. Use heading level 2 para subseções quando apropriado. Escreva pelo menos ${Math.floor(targetWords * 0.9)} palavras.`
}

// ─── Improvement prompt ───────────────────────────────────────────────────────

export function buildImprovementPrompt(
  originalContent: string,
  interventionLevel: 'light' | 'moderate' | 'deep',
  config: Partial<BookConfig>
): string {
  const safeContent = sanitizePromptInjection(originalContent)

  const levelInstructions = {
    light: 'Faça apenas correções gramaticais, ortográficas e de pontuação. Preserve ao máximo a voz e estilo do autor.',
    moderate: 'Melhore a clareza, fluidez e coesão do texto. Reestruture frases confusas. Mantenha a voz do autor.',
    deep: 'Reescreva o texto com qualidade literária profissional. Enriqueça o vocabulário, melhore a estrutura narrativa e a profundidade das descrições. Mantenha a essência da história.',
  }

  return `Você é um editor literário experiente. Melhore o texto fornecido seguindo as instruções abaixo.

## Nível de intervenção: ${interventionLevel.toUpperCase()}

${levelInstructions[interventionLevel]}

## Texto original

${safeContent.slice(0, 8000)}

## Instrução

Retorne o texto melhorado em formato JSON TipTap, seguindo a mesma estrutura do texto original.
Retorne **apenas** o JSON válido, sem markdown, sem explicações.`
}

// ─── Image prompt ─────────────────────────────────────────────────────────────

export function buildImagePrompt(
  userPrompt: string,
  style: string,
  bookContext?: string
): string {
  const safePrompt = sanitizePromptInjection(userPrompt)
  const safeStyle = sanitizePromptInjection(style)
  const safeContext = bookContext ? sanitizePromptInjection(bookContext) : null

  const styleMap: Record<string, string> = {
    realistic: 'photorealistic, highly detailed, professional photography',
    illustration: 'digital illustration, clean lines, vibrant colors, book illustration style',
    watercolor: 'watercolor painting, soft brushstrokes, artistic, warm palette',
    minimalist: 'minimalist design, simple shapes, limited color palette, clean composition',
    fantasy: 'fantasy art, magical atmosphere, ethereal lighting, detailed environment',
    noir: 'noir style, high contrast black and white, dramatic shadows, moody atmosphere',
  }

  const styleDescription = styleMap[safeStyle] ?? safeStyle

  return [
    safePrompt,
    styleDescription,
    safeContext ? `Context: ${safeContext.slice(0, 200)}` : null,
    'high quality, book cover quality, no text, no watermarks',
  ]
    .filter(Boolean)
    .join(', ')
}
