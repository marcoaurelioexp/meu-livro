'use client'
import { create } from 'zustand'

type SaveStatus = 'saved' | 'saving' | 'error' | 'idle'

interface EditorStore {
  activeChapterId: string | null
  hasUnsavedChanges: boolean
  saveStatus: SaveStatus
  wordCountByChapter: Record<string, number>
  setActiveChapter: (id: string | null) => void
  setHasUnsavedChanges: (v: boolean) => void
  setSaveStatus: (s: SaveStatus) => void
  updateWordCount: (chapterId: string, count: number) => void
  getTotalWordCount: () => number
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  activeChapterId: null,
  hasUnsavedChanges: false,
  saveStatus: 'idle',
  wordCountByChapter: {},

  setActiveChapter: (id) => set({ activeChapterId: id }),
  setHasUnsavedChanges: (v) => set({ hasUnsavedChanges: v }),
  setSaveStatus: (s) => set({ saveStatus: s }),

  updateWordCount: (chapterId, count) =>
    set((state) => ({
      wordCountByChapter: { ...state.wordCountByChapter, [chapterId]: count },
    })),

  getTotalWordCount: () => {
    const counts = Object.values(get().wordCountByChapter)
    return counts.reduce((sum, c) => sum + c, 0)
  },
}))
