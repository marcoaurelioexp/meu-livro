/**
 * Mock module — controlled by MOCK_MODE=true env var.
 * Enables local development without real AI API keys.
 */

export const isMockMode = process.env.MOCK_MODE === 'true'

// ─── Mock data ────────────────────────────────────────────────────────────────

export const mockBookStructure = {
  title: 'Meu Livro de Exemplo',
  chapters: [
    { order: 1, title: 'Introdução', summary: 'Apresentação do tema principal e contexto geral da obra.' },
    { order: 2, title: 'O Começo de Tudo', summary: 'Desenvolvimento inicial da narrativa com apresentação dos personagens.' },
    { order: 3, title: 'O Desenvolvimento', summary: 'Aprofundamento dos temas centrais e conflitos principais.' },
    { order: 4, title: 'O Clímax', summary: 'Ponto culminante da história com resolução dos conflitos.' },
    { order: 5, title: 'Conclusão', summary: 'Encerramento da narrativa e reflexões finais.' },
  ],
}

export const mockChapterContent = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'Capítulo de Exemplo' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Este é um capítulo gerado pelo modo mock para desenvolvimento. O conteúdo real será gerado pelo Claude AI quando as chaves de API estiverem configuradas.',
        },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.',
        },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
        },
      ],
    },
  ],
}

export const mockTranscription =
  'Esta é uma transcrição de exemplo gerada pelo modo mock. O texto real será extraído pelo Whisper da OpenAI quando as chaves de API estiverem configuradas. O áudio contém uma narrativa sobre o tema principal do livro.'

export const mockImageUrl =
  'https://placehold.co/1024x1024/1A1A1A/FFC300?text=Imagem+Mock'

export const mockBooks = [
  {
    id: 'mock-book-1',
    title: 'Meu Primeiro Livro',
    mode: 'scratch',
    status: 'draft',
    wordCount: 12500,
    tokenUsage: 45000,
    estimatedCost: 0.54,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-20'),
  },
  {
    id: 'mock-book-2',
    title: 'Memórias de Viagem',
    mode: 'audio',
    status: 'completed',
    wordCount: 34200,
    tokenUsage: 120000,
    estimatedCost: 1.44,
    createdAt: new Date('2024-02-01'),
    updatedAt: new Date('2024-02-15'),
  },
]

// ─── Mock API responses ───────────────────────────────────────────────────────

export async function mockDelay(ms = 500): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function getMockStructure(): Promise<typeof mockBookStructure> {
  await mockDelay(800)
  return mockBookStructure
}

export async function getMockChapterContent(): Promise<typeof mockChapterContent> {
  await mockDelay(1200)
  return mockChapterContent
}

export async function getMockTranscription(): Promise<string> {
  await mockDelay(1500)
  return mockTranscription
}

export async function getMockImageUrl(): Promise<string> {
  await mockDelay(600)
  return mockImageUrl
}
