'use client'

import { useState } from 'react'
import { X, Trash2, ZoomIn } from 'lucide-react'
import { toast } from 'sonner'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BookImage {
  id: string
  bookId: string
  chapterId: string | null
  prompt: string
  style: string
  filename: string
  position: string
  width: number
  height: number
  createdAt: string
}

interface Chapter {
  id: string
  title: string
  order: number
}

interface ImageGalleryProps {
  bookId: string
  images: BookImage[]
  chapters?: Chapter[]
  onInsert?: (filename: string, position: string) => void
  onDelete?: (imageId: string) => void
}

// ─── Position labels ──────────────────────────────────────────────────────────

const POSITION_LABELS: Record<string, string> = {
  cover: 'Capa',
  chapter: 'Abertura',
  inline: 'Inline',
  closing: 'Encerramento',
}

const POSITION_COLORS: Record<string, string> = {
  cover: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  chapter: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  inline: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  closing: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
}

// ─── Lightbox ────────────────────────────────────────────────────────────────

interface LightboxProps {
  image: BookImage
  onClose: () => void
  onInsert?: (filename: string, position: string) => void
}

function Lightbox({ image, onClose, onInsert }: LightboxProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-3xl w-full bg-[#1A1A2E] rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <span className="text-sm text-[#A8A4C0]">
            {POSITION_LABELS[image.position] ?? image.position} — {image.style}
          </span>
          <button
            onClick={onClose}
            className="text-[#A8A4C0] hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Image */}
        <div className="relative bg-[#0D0D1A]">
          <img
            src={`/api/images/${image.filename}`}
            alt={image.prompt}
            className="w-full object-contain max-h-[60vh]"
          />
        </div>

        {/* Footer */}
        <div className="px-4 py-3 space-y-2">
          <p className="text-xs text-[#A8A4C0] line-clamp-2">{image.prompt}</p>
          {onInsert && (
            <button
              onClick={() => {
                onInsert(image.filename, image.position)
                onClose()
              }}
              className="w-full py-2 px-4 bg-amber-500 hover:bg-amber-400 text-black text-sm font-medium rounded-lg transition-colors"
            >
              Inserir no editor
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── ImageGallery ─────────────────────────────────────────────────────────────

export function ImageGallery({
  bookId,
  images: initialImages,
  chapters = [],
  onInsert,
  onDelete,
}: ImageGalleryProps) {
  const [images, setImages] = useState<BookImage[]>(initialImages)
  const [lightboxImage, setLightboxImage] = useState<BookImage | null>(null)
  const [chapterFilter, setChapterFilter] = useState<string>('all')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const filteredImages = chapterFilter === 'all'
    ? images
    : chapterFilter === 'none'
    ? images.filter((img) => img.chapterId === null)
    : images.filter((img) => img.chapterId === chapterFilter)

  async function handleDelete(imageId: string) {
    setDeletingId(imageId)
    try {
      const response = await fetch(
        `/api/books/${bookId}/images/${imageId}`,
        { method: 'DELETE' }
      )

      if (!response.ok) {
        throw new Error('Falha ao deletar imagem')
      }

      setImages((prev) => prev.filter((img) => img.id !== imageId))
      onDelete?.(imageId)
      toast.success('Imagem removida')
    } catch {
      toast.error('Erro ao remover imagem')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Filter */}
      {chapters.length > 0 && (
        <div className="flex items-center gap-2">
          <label htmlFor="chapter-filter" className="text-xs text-[#A8A4C0] shrink-0">
            Filtrar por capítulo:
          </label>
          <select
            id="chapter-filter"
            value={chapterFilter}
            onChange={(e) => setChapterFilter(e.target.value)}
            className="flex-1 bg-[#1A1A2E] border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            <option value="all">Todos os capítulos</option>
            <option value="none">Sem capítulo</option>
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                Cap. {ch.order} — {ch.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Empty state */}
      {filteredImages.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-[#A8A4C0] text-sm">Nenhuma imagem gerada ainda.</p>
          <p className="text-[#A8A4C0] text-xs mt-1">
            Use o painel de geração para criar imagens para o seu livro.
          </p>
        </div>
      )}

      {/* Grid */}
      {filteredImages.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {filteredImages.map((image) => (
            <div
              key={image.id}
              className="relative group aspect-video bg-[#0D0D1A] rounded-lg overflow-hidden border border-white/10 hover:border-amber-500/50 transition-colors"
            >
              {/* Thumbnail */}
              <img
                src={`/api/images/${image.filename}`}
                alt={image.prompt}
                className="w-full h-full object-cover"
              />

              {/* Position badge */}
              <span
                className={`absolute top-1.5 left-1.5 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${POSITION_COLORS[image.position] ?? 'bg-gray-500/20 text-gray-300'}`}
              >
                {POSITION_LABELS[image.position] ?? image.position}
              </span>

              {/* Actions overlay */}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => setLightboxImage(image)}
                  className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  title="Ver imagem"
                >
                  <ZoomIn size={16} className="text-white" />
                </button>

                {onInsert && (
                  <button
                    onClick={() => onInsert(image.filename, image.position)}
                    className="px-2 py-1.5 bg-amber-500 hover:bg-amber-400 rounded-lg text-xs font-medium text-black transition-colors"
                    title="Inserir no editor"
                  >
                    Inserir
                  </button>
                )}

                <button
                  onClick={() => handleDelete(image.id)}
                  disabled={deletingId === image.id}
                  className="p-2 bg-red-500/20 hover:bg-red-500/40 rounded-lg transition-colors disabled:opacity-50"
                  title="Deletar imagem"
                >
                  <Trash2 size={16} className="text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxImage && (
        <Lightbox
          image={lightboxImage}
          onClose={() => setLightboxImage(null)}
          onInsert={onInsert}
        />
      )}
    </div>
  )
}
