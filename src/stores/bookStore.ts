'use client'
import { create } from 'zustand'

type BookMode = 'create' | 'improve'
type BookStatus = 'draft' | 'generating' | 'ready' | 'exported'

interface BookConfig {
  writingStyle?: string
  tone?: string
  languageType?: string
  targetAudience?: string
  ageRange?: string
  estimatedLength?: string
  format?: string
  abntEnabled?: boolean
  abntSettings?: {
    marginTop: number
    marginBottom: number
    marginInner: number
    marginOuter: number
    fontFamily: string
    fontSize: number
    lineSpacing: number
  }
}

interface Book {
  id: string
  title: string
  mode: BookMode
  config: BookConfig
  structure: { chapters: Array<{ title: string; summary: string; estimatedPages: number }> } | null
  status: BookStatus
  wordCount: number
  createdAt: string
  updatedAt: string
}

interface FileMeta {
  name: string
  size: number
}

interface DraftContent {
  text?: string
  audioUploadId?: string
  // Metadata do arquivo de áudio antes do upload (Sprint 3 fará o upload real)
  audioMeta?: FileMeta
  // Metadata do manuscrito antes do upload (Sprint 3 fará o upload real)
  manuscriptMeta?: FileMeta
  // Nível de intervenção selecionado no fluxo de melhorar manuscrito
  interventionLevel?: string
  // Transcrição do áudio (Sprint 3)
  transcription?: string
  // Conteúdo extraído do manuscrito (Sprint 3)
  extractedContent?: string
}

interface BookStore {
  books: Book[]
  currentBook: Book | null
  isLoading: boolean
  error: string | null
  // Draft para criação de novo livro (antes de salvar no banco)
  draftMode: BookMode | null
  draftContent: DraftContent | null
  draftConfig: BookConfig
  // Actions
  setBooks: (books: Book[]) => void
  setCurrentBook: (book: Book | null) => void
  setIsLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setDraftMode: (mode: BookMode | null) => void
  setDraftContent: (content: DraftContent | null) => void
  setDraftConfig: (config: Partial<BookConfig>) => void
  resetDraft: () => void
}

export const useBookStore = create<BookStore>((set) => ({
  books: [],
  currentBook: null,
  isLoading: false,
  error: null,
  draftMode: null,
  draftContent: null,
  draftConfig: {},
  setBooks: (books) => set({ books }),
  setCurrentBook: (book) => set({ currentBook: book }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  setDraftMode: (mode) => set({ draftMode: mode }),
  setDraftContent: (content) => set({ draftContent: content }),
  setDraftConfig: (config) =>
    set((state) => ({ draftConfig: { ...state.draftConfig, ...config } })),
  resetDraft: () => set({ draftMode: null, draftContent: null, draftConfig: {} }),
}))
