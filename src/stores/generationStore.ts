'use client'
import { create } from 'zustand'

export type GenerationStatus =
  | 'idle'
  | 'analyzing'
  | 'structure'
  | 'chapters'
  | 'reviewing'
  | 'done'
  | 'error'
  | 'aborted'

interface GenerationStore {
  status: GenerationStatus
  currentChapterIndex: number
  totalChapters: number
  streamBuffer: string
  error: string | null
  abortController: AbortController | null

  // Actions
  startGeneration: () => void
  abortGeneration: () => void
  setStep: (status: GenerationStatus, chapterIndex?: number, totalChapters?: number) => void
  appendToBuffer: (text: string) => void
  clearBuffer: () => void
  resetGeneration: () => void
  setError: (error: string) => void
}

export const useGenerationStore = create<GenerationStore>((set, get) => ({
  status: 'idle',
  currentChapterIndex: 0,
  totalChapters: 0,
  streamBuffer: '',
  error: null,
  abortController: null,

  startGeneration: () => {
    const controller = new AbortController()
    set({
      status: 'analyzing',
      currentChapterIndex: 0,
      totalChapters: 0,
      streamBuffer: '',
      error: null,
      abortController: controller,
    })
  },

  abortGeneration: () => {
    const { abortController } = get()
    abortController?.abort()
    set({ status: 'aborted', abortController: null })
  },

  setStep: (status, chapterIndex, totalChapters) =>
    set((state) => ({
      status,
      currentChapterIndex: chapterIndex ?? state.currentChapterIndex,
      totalChapters: totalChapters ?? state.totalChapters,
      streamBuffer: '',
    })),

  appendToBuffer: (text) =>
    set((state) => ({
      streamBuffer: state.streamBuffer + text,
    })),

  clearBuffer: () => set({ streamBuffer: '' }),

  resetGeneration: () => {
    const { abortController } = get()
    abortController?.abort()
    set({
      status: 'idle',
      currentChapterIndex: 0,
      totalChapters: 0,
      streamBuffer: '',
      error: null,
      abortController: null,
    })
  },

  setError: (error) =>
    set({ error, status: 'error', abortController: null }),
}))
