'use client'
import { useState } from 'react'
import { ChevronUp, ChevronDown, Trash2, Plus, BookOpen } from 'lucide-react'
import type { BookStructure, ChapterStructure } from '@/lib/validators'

interface StructureEditorProps {
  initialStructure: BookStructure
  onConfirm: (structure: BookStructure) => void
  isLoading?: boolean
}

export function StructureEditor({ initialStructure, onConfirm, isLoading = false }: StructureEditorProps) {
  const [title, setTitle] = useState(initialStructure.title)
  const [chapters, setChapters] = useState<ChapterStructure[]>(initialStructure.chapters)

  function updateChapter(index: number, field: keyof ChapterStructure, value: string | number) {
    setChapters((prev) =>
      prev.map((ch, i) => (i === index ? { ...ch, [field]: value } : ch))
    )
  }

  function moveChapter(index: number, direction: 'up' | 'down') {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= chapters.length) return

    setChapters((prev) => {
      const updated = [...prev]
      ;[updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]]
      // Reorder `order` fields
      return updated.map((ch, i) => ({ ...ch, order: i + 1 }))
    })
  }

  function removeChapter(index: number) {
    setChapters((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((ch, i) => ({ ...ch, order: i + 1 }))
    )
  }

  function addChapter() {
    const newChapter: ChapterStructure = {
      order: chapters.length + 1,
      title: `Capítulo ${chapters.length + 1}`,
      summary: '',
    }
    setChapters((prev) => [...prev, newChapter])
  }

  function handleConfirm() {
    const structure: BookStructure = {
      title: title.trim() || initialStructure.title,
      chapters: chapters.filter((ch) => ch.title.trim().length > 0),
    }
    onConfirm(structure)
  }

  const isValid = title.trim().length > 0 && chapters.length > 0

  return (
    <div className="space-y-6">
      {/* Book title */}
      <div>
        <label htmlFor="book-title" className="block text-[#F0EEF8] text-sm font-medium mb-2">
          Título do livro
        </label>
        <input
          id="book-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-4 py-3 outline-none focus:border-amber-400/60 transition-colors"
          placeholder="Título do livro"
        />
      </div>

      {/* Chapters */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-[#F0EEF8] text-sm font-medium">
            Capítulos ({chapters.length})
          </p>
          <button
            type="button"
            onClick={addChapter}
            className="flex items-center gap-1.5 text-amber-400 hover:text-amber-300 text-xs transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Adicionar capítulo
          </button>
        </div>

        <div className="space-y-3">
          {chapters.map((chapter, index) => (
            <div
              key={`chapter-${index}`}
              className="rounded-xl border border-[#3A3A58] bg-[#16161E] p-4 space-y-3"
            >
              <div className="flex items-center gap-2">
                {/* Order badge */}
                <span className="flex-shrink-0 h-6 w-6 rounded-full bg-amber-500/15 text-amber-400 text-xs flex items-center justify-center font-mono">
                  {chapter.order}
                </span>

                {/* Title input */}
                <input
                  type="text"
                  value={chapter.title}
                  onChange={(e) => updateChapter(index, 'title', e.target.value)}
                  className="flex-1 min-w-0 rounded-lg border border-[#2A2A3E] bg-[#1E1E2C] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60 transition-colors"
                  placeholder="Título do capítulo"
                  aria-label={`Título do capítulo ${chapter.order}`}
                />

                {/* Move up */}
                <button
                  type="button"
                  onClick={() => moveChapter(index, 'up')}
                  disabled={index === 0}
                  aria-label={`Mover capítulo ${chapter.order} para cima`}
                  className="text-[#6B667E] hover:text-[#F0EEF8] disabled:opacity-30 disabled:cursor-not-allowed transition-colors p-1"
                >
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                </button>

                {/* Move down */}
                <button
                  type="button"
                  onClick={() => moveChapter(index, 'down')}
                  disabled={index === chapters.length - 1}
                  aria-label={`Mover capítulo ${chapter.order} para baixo`}
                  className="text-[#6B667E] hover:text-[#F0EEF8] disabled:opacity-30 disabled:cursor-not-allowed transition-colors p-1"
                >
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </button>

                {/* Remove */}
                <button
                  type="button"
                  onClick={() => removeChapter(index)}
                  aria-label={`Remover capítulo ${chapter.order}`}
                  className="text-[#6B667E] hover:text-red-400 transition-colors p-1"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Summary textarea */}
              <textarea
                value={chapter.summary ?? ''}
                onChange={(e) => updateChapter(index, 'summary', e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-[#2A2A3E] bg-[#1E1E2C] text-[#A8A4C0] text-xs px-3 py-2 resize-none outline-none focus:border-amber-400/60 transition-colors placeholder:text-[#4A4A60]"
                placeholder="Resumo do capítulo (opcional)"
                aria-label={`Resumo do capítulo ${chapter.order}`}
              />
            </div>
          ))}
        </div>

        {chapters.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[#3A3A58] p-8 text-center">
            <BookOpen className="h-8 w-8 text-[#6B667E]" aria-hidden="true" />
            <p className="text-[#6B667E] text-sm">Nenhum capítulo. Adicione pelo menos um para continuar.</p>
          </div>
        )}
      </div>

      {/* Confirm button */}
      <button
        type="button"
        onClick={handleConfirm}
        disabled={!isValid || isLoading}
        className="w-full rounded-xl bg-amber-500 text-[#0F0F14] font-semibold text-sm py-3.5 px-6 transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? 'Gerando livro...' : `Confirmar e gerar livro (${chapters.length} capítulos)`}
      </button>
    </div>
  )
}
