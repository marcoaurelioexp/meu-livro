'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'next/navigation'
import { ChapterEditor } from '@/components/editor/ChapterEditor'
import { BookSidebar } from '@/components/editor/BookSidebar'
import { DiffViewer } from '@/components/diff/DiffViewer'
import { useEditorStore } from '@/stores/editorStore'
import { parseJsonField } from '@/lib/utils'
import { toast } from 'sonner'
import {
  Loader2,
  Sparkles,
  Image as ImageIcon,
  ChevronDown,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type GenerationStatus = 'pending' | 'generating' | 'done' | 'error'

interface Chapter {
  id: string
  title: string
  order: number
  approved: boolean
  generationStatus: GenerationStatus
  wordCount: number
  content: object | null
  originalContent: object | null
}

interface Book {
  id: string
  title: string
  mode: string
  config: Record<string, unknown>
}

type InterventionLevel = 'light' | 'moderate' | 'deep'

const INTERVENTION_LABELS: Record<InterventionLevel, string> = {
  light: 'Leve — apenas gramática',
  moderate: 'Moderado — fluidez e clareza',
  deep: 'Profundo — reescrita literária',
}

function tiptapJsonToText(content: object | null): string {
  if (!content) return ''
  try {
    const str = JSON.stringify(content)
    // Extrair somente os campos "text" do JSON TipTap
    const matches = str.match(/"text":"((?:[^"\\]|\\.)*)"/g) ?? []
    return matches
      .map((m) => m.replace(/^"text":"/, '').replace(/"$/, '').replace(/\\n/g, '\n').replace(/\\"/g, '"'))
      .join('\n\n')
  } catch {
    return ''
  }
}

function textToTiptapJson(text: string): object {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)

  return {
    type: 'doc',
    content: paragraphs.map((p) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: p }],
    })),
  }
}

export default function EditorPage() {
  const params = useParams<{ bookId: string }>()
  const bookId = params?.bookId ?? ''

  const [book, setBook] = useState<Book | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Editor state
  const { activeChapterId, setActiveChapter, hasUnsavedChanges } = useEditorStore()

  // Improve state
  const [showDiffViewer, setShowDiffViewer] = useState(false)
  const [diffOriginal, setDiffOriginal] = useState('')
  const [diffImproved, setDiffImproved] = useState('')
  const [improving, setImproving] = useState(false)
  const [interventionLevel, setInterventionLevel] = useState<InterventionLevel>('moderate')
  const [showInterventionMenu, setShowInterventionMenu] = useState(false)

  // Ref para o content do capítulo ativo (para Diff)
  const activeChapterContentRef = useRef<object | null>(null)

  const fetchBook = useCallback(async () => {
    try {
      const res = await fetch(`/api/books/${bookId}`)
      if (!res.ok) throw new Error('Livro não encontrado')
      const data = (await res.json()) as Book & { chapters?: Chapter[] }
      setBook(data)

      // Buscar capítulos
      const chapRes = await fetch(`/api/books/${bookId}/chapters`)
      if (!chapRes.ok) throw new Error('Erro ao carregar capítulos')
      const chaps = (await chapRes.json()) as Chapter[]
      setChapters(chaps)

      // Definir capítulo ativo (primeiro com conteúdo ou simplesmente o primeiro)
      if (!activeChapterId && chaps.length > 0) {
        setActiveChapter(chaps[0].id)
      }
    } catch (err) {
      console.error('[EditorPage] fetchBook:', err)
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
    } finally {
      setLoading(false)
    }
  }, [bookId, activeChapterId, setActiveChapter])

  useEffect(() => {
    void fetchBook()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId])

  const activeChapter = chapters.find((ch) => ch.id === activeChapterId) ?? null

  // Atualizar ref do content do capítulo ativo
  useEffect(() => {
    activeChapterContentRef.current = activeChapter?.content ?? null
  }, [activeChapter])

  const handleChapterSelect = useCallback(
    (chapterId: string) => {
      if (hasUnsavedChanges) {
        const confirm = window.confirm(
          'Há alterações não salvas. Deseja trocar de capítulo mesmo assim?'
        )
        if (!confirm) return
      }
      setActiveChapter(chapterId)
    },
    [hasUnsavedChanges, setActiveChapter]
  )

  const handleImprove = useCallback(async () => {
    if (!activeChapter || !bookId) return

    const contentText = tiptapJsonToText(activeChapter.content)
    if (!contentText.trim()) {
      toast.error('O capítulo está vazio. Adicione conteúdo antes de melhorar.')
      return
    }

    setImproving(true)
    setDiffOriginal(contentText)
    setDiffImproved('')

    try {
      const res = await fetch('/api/improve-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId,
          chapterId: activeChapter.id,
          content: contentText,
          interventionLevel,
        }),
      })

      if (!res.ok) {
        const errData = (await res.json()) as { error?: string }
        throw new Error(errData.error ?? 'Erro ao iniciar melhoria')
      }

      if (!res.body) throw new Error('Sem stream de resposta')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data:')) continue
          const data = line.slice(5).trim()
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data) as { text?: string; error?: string }
            if (parsed.error) throw new Error(parsed.error)
            if (parsed.text) {
              accumulated += parsed.text
              setDiffImproved(accumulated)
            }
          } catch {
            // ignorar linhas malformadas
          }
        }
      }

      if (!accumulated.trim()) throw new Error('Resposta vazia do serviço de melhoria')

      setShowDiffViewer(true)
    } catch (err) {
      console.error('[EditorPage] handleImprove:', err)
      toast.error(err instanceof Error ? err.message : 'Erro ao melhorar capítulo')
    } finally {
      setImproving(false)
    }
  }, [activeChapter, bookId, interventionLevel])

  const handleDiffAccept = useCallback(
    async (mergedText: string) => {
      if (!activeChapter) return

      const tiptapContent = textToTiptapJson(mergedText)

      try {
        const res = await fetch(`/api/books/${bookId}/chapters/${activeChapter.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: tiptapContent }),
        })
        if (!res.ok) throw new Error('Erro ao salvar conteúdo melhorado')

        // Atualizar local
        setChapters((prev) =>
          prev.map((ch) =>
            ch.id === activeChapter.id ? { ...ch, content: tiptapContent } : ch
          )
        )
        setShowDiffViewer(false)
        toast.success('Conteúdo melhorado aplicado com sucesso')
      } catch (err) {
        console.error('[EditorPage] handleDiffAccept:', err)
        toast.error('Erro ao aplicar conteúdo melhorado')
      }
    },
    [activeChapter, bookId]
  )

  // Loading state
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
          <p className="text-sm text-[#6B667E]">Carregando editor...</p>
        </div>
      </div>
    )
  }

  if (error || !book) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-red-400 text-sm">{error ?? 'Livro não encontrado'}</p>
      </div>
    )
  }

  if (chapters.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-[#A8A4C0] text-sm">
            Nenhum capítulo encontrado. Gere a estrutura do livro primeiro.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Sidebar de capítulos */}
      <BookSidebar
        bookId={bookId}
        chapters={chapters}
        activeChapterId={activeChapterId ?? chapters[0]?.id ?? ''}
        onChapterSelect={handleChapterSelect}
        onChaptersUpdate={fetchBook}
      />

      {/* Área do editor */}
      <main className="flex-1 overflow-hidden flex flex-col min-w-0">
        {activeChapter ? (
          <ChapterEditor
            key={activeChapter.id}
            chapterId={activeChapter.id}
            bookId={bookId}
            initialContent={parseJsonField<object | null>(activeChapter.content, null)}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-[#6B667E] text-sm">Selecione um capítulo para editar</p>
          </div>
        )}
      </main>

      {/* Painel direito */}
      <aside className="hidden lg:flex flex-col w-72 flex-shrink-0 bg-[#12121A] border-l border-[#2A2A3E]">
        {/* Seção de melhoria */}
        <div className="p-4 border-b border-[#2A2A3E]">
          <h3 className="text-xs font-semibold text-[#A8A4C0] uppercase tracking-wider mb-3">
            Melhorar capítulo
          </h3>

          {/* Seletor de nível de intervenção */}
          <div className="relative mb-3">
            <button
              onClick={() => setShowInterventionMenu((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[#2A2A3E] bg-[#0F0F14] text-sm text-[#A8A4C0] hover:border-[#3A3A58] transition-colors"
            >
              <span className="truncate text-xs">{INTERVENTION_LABELS[interventionLevel]}</span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 shrink-0 ml-1 transition-transform',
                  showInterventionMenu && 'rotate-180'
                )}
              />
            </button>

            {showInterventionMenu && (
              <div className="absolute top-full left-0 right-0 z-10 mt-1 rounded-lg border border-[#2A2A3E] bg-[#1A1A2E] shadow-xl overflow-hidden">
                {(Object.keys(INTERVENTION_LABELS) as InterventionLevel[]).map((level) => (
                  <button
                    key={level}
                    onClick={() => {
                      setInterventionLevel(level)
                      setShowInterventionMenu(false)
                    }}
                    className={cn(
                      'w-full text-left px-3 py-2 text-xs transition-colors',
                      level === interventionLevel
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'text-[#A8A4C0] hover:bg-[#2A2A3E] hover:text-[#F0EEF8]'
                    )}
                  >
                    {INTERVENTION_LABELS[level]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => void handleImprove()}
            disabled={improving || !activeChapter}
            className={cn(
              'w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              'bg-amber-500/15 text-amber-400 border border-amber-500/30',
              'hover:bg-amber-500/25 hover:border-amber-500/50',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {improving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Melhorando...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Melhorar capítulo
              </>
            )}
          </button>
        </div>

        {/* Placeholder de imagem (Sprint 7) */}
        <div className="p-4">
          <h3 className="text-xs font-semibold text-[#A8A4C0] uppercase tracking-wider mb-3">
            Geração de imagem
          </h3>
          <div className="rounded-lg border border-dashed border-[#2A2A3E] p-6 flex flex-col items-center gap-2 text-center">
            <ImageIcon className="h-8 w-8 text-[#3A3A58]" />
            <p className="text-xs text-[#6B667E]">
              Disponível na Sprint 7
            </p>
          </div>
        </div>
      </aside>

      {/* Modal do DiffViewer */}
      {showDiffViewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-5xl bg-[#12121A] border border-[#2A2A3E] rounded-xl shadow-2xl overflow-hidden">
            <DiffViewer
              original={diffOriginal}
              improved={diffImproved}
              onAccept={(merged) => void handleDiffAccept(merged)}
              onCancel={() => setShowDiffViewer(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
