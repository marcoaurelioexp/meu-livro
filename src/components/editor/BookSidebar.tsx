'use client'

import { useState, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { useEditorStore } from '@/stores/editorStore'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  AlertCircle,
  FileText,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

type GenerationStatus = 'pending' | 'generating' | 'done' | 'error'

interface Chapter {
  id: string
  title: string
  order: number
  approved: boolean
  generationStatus: GenerationStatus
  wordCount: number
}

interface BookSidebarProps {
  bookId: string
  chapters: Chapter[]
  activeChapterId: string
  onChapterSelect: (chapterId: string) => void
  onChaptersUpdate?: () => void
}

const STATUS_ICON: Record<GenerationStatus, React.ReactNode> = {
  pending: <Clock className="h-3 w-3 text-[#6B667E]" />,
  generating: <Loader2 className="h-3 w-3 text-amber-400 animate-spin" />,
  done: <FileText className="h-3 w-3 text-[#A8A4C0]" />,
  error: <AlertCircle className="h-3 w-3 text-red-400" />,
}

export function BookSidebar({
  bookId,
  chapters,
  activeChapterId,
  onChapterSelect,
  onChaptersUpdate,
}: BookSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [approvingId, setApprovingId] = useState<string | null>(null)

  const wordCountByChapter = useEditorStore((s) => s.wordCountByChapter)

  // Usar wordCount do store se disponível (mais atualizado), senão do banco
  const totalWords = chapters.reduce((sum, ch) => {
    const storeCount = wordCountByChapter[ch.id]
    return sum + (storeCount !== undefined ? storeCount : ch.wordCount)
  }, 0)

  const approvedCount = chapters.filter((ch) => ch.approved).length

  const handleApprove = useCallback(
    async (chapterId: string, currentApproved: boolean) => {
      setApprovingId(chapterId)
      try {
        const res = await fetch(`/api/books/${bookId}/chapters/${chapterId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approved: !currentApproved }),
        })
        if (!res.ok) throw new Error('Falha ao atualizar aprovação')
        onChaptersUpdate?.()
        toast.success(!currentApproved ? 'Capítulo aprovado' : 'Aprovação removida')
      } catch {
        toast.error('Erro ao alterar aprovação')
      } finally {
        setApprovingId(null)
      }
    },
    [bookId, onChaptersUpdate]
  )

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-[#2A2A3E]">
        {!collapsed && (
          <span className="text-xs font-semibold text-[#A8A4C0] uppercase tracking-wider">
            Capítulos
          </span>
        )}
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="hidden md:flex h-6 w-6 items-center justify-center rounded text-[#6B667E] hover:text-[#A8A4C0] hover:bg-[#2A2A3E] transition-colors ml-auto"
          title={collapsed ? 'Expandir sidebar' : 'Recolher sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
        {/* Mobile close */}
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden h-6 w-6 flex items-center justify-center rounded text-[#6B667E] hover:text-[#A8A4C0]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Lista de capítulos */}
      <div className="flex-1 overflow-y-auto py-2">
        {chapters.map((chapter) => {
          const isActive = chapter.id === activeChapterId
          const storeWords = wordCountByChapter[chapter.id]
          const words = storeWords !== undefined ? storeWords : chapter.wordCount

          return (
            <div
              key={chapter.id}
              className={cn(
                'group relative',
                isActive && 'bg-amber-500/10'
              )}
            >
              <button
                onClick={() => {
                  onChapterSelect(chapter.id)
                  setMobileOpen(false)
                }}
                className={cn(
                  'w-full text-left px-3 py-2.5 transition-colors',
                  'hover:bg-[#1A1A2E]',
                  isActive ? 'text-[#F0EEF8]' : 'text-[#A8A4C0]'
                )}
              >
                {collapsed ? (
                  <div className="flex flex-col items-center gap-1">
                    <span
                      className={cn(
                        'text-xs font-bold',
                        isActive ? 'text-amber-400' : 'text-[#6B667E]'
                      )}
                    >
                      {chapter.order}
                    </span>
                    {chapter.approved && (
                      <CheckCircle2 className="h-3 w-3 text-green-400" />
                    )}
                  </div>
                ) : (
                  <div className="flex items-start gap-2 min-w-0">
                    <span
                      className={cn(
                        'text-xs font-bold shrink-0 mt-0.5 w-5 text-right',
                        isActive ? 'text-amber-400' : 'text-[#6B667E]'
                      )}
                    >
                      {chapter.order}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm truncate flex-1">{chapter.title}</span>
                        {chapter.approved && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-400 shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {STATUS_ICON[chapter.generationStatus as GenerationStatus]}
                        {words > 0 && (
                          <span className="text-[10px] text-[#6B667E]">
                            {words.toLocaleString('pt-BR')} palavras
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </button>

              {/* Botão de aprovação — visível no hover */}
              {!collapsed && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleApprove(chapter.id, chapter.approved)
                  }}
                  disabled={approvingId === chapter.id}
                  className={cn(
                    'absolute right-2 top-1/2 -translate-y-1/2',
                    'opacity-0 group-hover:opacity-100 transition-opacity',
                    'text-[10px] px-1.5 py-0.5 rounded border transition-colors',
                    chapter.approved
                      ? 'border-green-500/40 text-green-400 hover:bg-green-500/10'
                      : 'border-[#2A2A3E] text-[#6B667E] hover:text-amber-400 hover:border-amber-500/40'
                  )}
                >
                  {approvingId === chapter.id ? (
                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                  ) : chapter.approved ? (
                    'Aprovado'
                  ) : (
                    'Aprovar'
                  )}
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Rodapé: total de palavras + aprovados */}
      {!collapsed && (
        <div className="px-3 py-2.5 border-t border-[#2A2A3E] space-y-1">
          <div className="text-xs text-[#6B667E]">
            <span className="text-[#A8A4C0] font-medium">
              {totalWords.toLocaleString('pt-BR')}
            </span>{' '}
            palavras totais
          </div>
          <div className="text-xs text-[#6B667E]">
            <span
              className={cn(
                'font-medium',
                approvedCount === chapters.length && chapters.length > 0
                  ? 'text-green-400'
                  : 'text-[#A8A4C0]'
              )}
            >
              {approvedCount} de {chapters.length}
            </span>{' '}
            capítulos aprovados
          </div>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Mobile trigger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed bottom-4 left-4 z-40 h-10 w-10 rounded-full bg-[#1A1A2E] border border-[#2A2A3E] flex items-center justify-center text-amber-400 shadow-lg"
        title="Abrir lista de capítulos"
      >
        <FileText className="h-4 w-4" />
      </button>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <aside
        className={cn(
          'md:hidden fixed left-0 top-0 bottom-0 z-50',
          'w-72 bg-[#12121A] border-r border-[#2A2A3E]',
          'transform transition-transform duration-200',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {SidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col flex-shrink-0',
          'bg-[#12121A] border-r border-[#2A2A3E]',
          'transition-all duration-200',
          collapsed ? 'w-12' : 'w-60'
        )}
      >
        {SidebarContent}
      </aside>
    </>
  )
}
