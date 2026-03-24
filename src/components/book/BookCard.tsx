'use client'
import { useState } from 'react'
import Link from 'next/link'
import { BookOpen, Trash2, Pencil, FileText } from 'lucide-react'
import { toast } from 'sonner'

type BookMode = 'create' | 'improve'
type BookStatus = 'draft' | 'generating' | 'ready' | 'exported'

interface BookCardProps {
  id: string
  title: string
  mode: BookMode
  status: BookStatus
  wordCount: number
  createdAt: string
  updatedAt: string
  onDelete?: (id: string) => void
}

const MODE_LABELS: Record<BookMode, string> = {
  create: 'Criar',
  improve: 'Melhorar',
}

const MODE_COLORS: Record<BookMode, string> = {
  create: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  improve: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
}

const STATUS_LABELS: Record<BookStatus, string> = {
  draft: 'Rascunho',
  generating: 'Gerando...',
  ready: 'Pronto',
  exported: 'Exportado',
}

const STATUS_COLORS: Record<BookStatus, string> = {
  draft: 'bg-[#252536] text-[#A8A4C0] border-[#3A3A58]',
  generating: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  ready: 'bg-green-500/15 text-green-400 border-green-500/30',
  exported: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
}

function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr))
}

function formatWordCount(count: number): string {
  if (count === 0) return 'Sem palavras'
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k palavras`
  return `${count} palavras`
}

export function BookCard({
  id,
  title,
  mode,
  status,
  wordCount,
  updatedAt,
  onDelete,
}: BookCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }

    setDeleting(true)
    try {
      const response = await fetch(`/api/books/${id}`, { method: 'DELETE' })
      if (!response.ok) {
        throw new Error('Falha ao excluir')
      }
      toast.success('Livro excluído com sucesso')
      onDelete?.(id)
    } catch {
      toast.error('Erro ao excluir o livro')
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  function handleCancelDelete() {
    setConfirmDelete(false)
  }

  const ModeIcon = mode === 'create' ? Pencil : FileText

  return (
    <div className="group relative rounded-xl border border-[#3A3A58] bg-[#16161E] p-5 transition-all duration-200 hover:border-amber-400/60 hover:bg-[#1E1E2C]">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-shrink-0 h-9 w-9 rounded-lg bg-amber-500/10 flex items-center justify-center">
            <BookOpen className="h-4 w-4 text-amber-400" />
          </div>
          <h3 className="text-[#F0EEF8] font-semibold text-sm leading-tight line-clamp-2 min-w-0">
            {title}
          </h3>
        </div>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap gap-2 mb-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${MODE_COLORS[mode]}`}
        >
          <ModeIcon className="h-3 w-3" />
          {MODE_LABELS[mode]}
        </span>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[status]}`}
        >
          {STATUS_LABELS[status]}
        </span>
      </div>

      {/* Meta */}
      <div className="flex items-center justify-between text-xs text-[#6B667E] mb-4">
        <span>{formatWordCount(wordCount)}</span>
        <span>Atualizado {formatDate(updatedAt)}</span>
      </div>

      {/* Actions */}
      {confirmDelete ? (
        <div className="flex gap-2">
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex-1 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-medium py-2 px-3 transition-colors hover:bg-red-500/30 disabled:opacity-50"
          >
            {deleting ? 'Excluindo...' : 'Confirmar exclusao'}
          </button>
          <button
            onClick={handleCancelDelete}
            className="rounded-lg bg-[#252536] border border-[#3A3A58] text-[#A8A4C0] text-xs font-medium py-2 px-3 transition-colors hover:bg-[#2A2A3E]"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Link
            href={`/book/${id}/editor`}
            className="flex-1 inline-flex items-center justify-center rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-medium py-2 px-3 transition-colors hover:bg-amber-500/25"
          >
            Abrir
          </Link>
          <button
            onClick={handleDelete}
            aria-label="Excluir livro"
            className="rounded-lg bg-[#252536] border border-[#3A3A58] text-[#A8A4C0] p-2 transition-colors hover:bg-red-500/20 hover:border-red-500/40 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
