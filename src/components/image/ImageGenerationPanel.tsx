'use client'

import { useState, useCallback } from 'react'
import { Sparkles, Image, RotateCcw, Check, X, Loader2, Images } from 'lucide-react'
import { toast } from 'sonner'
import { ImageGallery, type BookImage } from './ImageGallery'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Chapter {
  id: string
  title: string
  order: number
}

interface ImageGenerationPanelProps {
  bookId: string
  chapterId?: string
  chapterContent?: string
  bookConfig?: Record<string, unknown>
  images: BookImage[]
  totalImages: number
  maxImages?: number
  chapters?: Chapter[]
  onInsert?: (filename: string, position: string) => void
  onImageGenerated?: (image: BookImage) => void
}

// ─── Options ──────────────────────────────────────────────────────────────────

const STYLE_OPTIONS = [
  { value: 'photorealistic', label: 'Fotorrealista' },
  { value: 'watercolor', label: 'Aquarela' },
  { value: 'oil-painting', label: 'Pintura a óleo' },
  { value: 'sketch', label: 'Esboço / Nanquim' },
  { value: 'minimalist', label: 'Minimalista' },
  { value: 'vintage', label: 'Vintage / Retrô' },
  { value: 'sci-fi', label: 'Arte Conceitual Sci-Fi' },
  { value: 'fantasy', label: 'Arte Conceitual Fantasia' },
]

const POSITION_OPTIONS = [
  { value: 'cover', label: 'Capa' },
  { value: 'chapter', label: 'Abertura de capítulo' },
  { value: 'inline', label: 'Ilustração inline' },
  { value: 'closing', label: 'Encerramento' },
]

// ─── Component ────────────────────────────────────────────────────────────────

export function ImageGenerationPanel({
  bookId,
  chapterId,
  chapterContent = '',
  bookConfig = {},
  images: initialImages,
  totalImages,
  maxImages = 20,
  chapters = [],
  onInsert,
  onImageGenerated,
}: ImageGenerationPanelProps) {
  const [activeTab, setActiveTab] = useState<'generate' | 'gallery'>('generate')
  const [style, setStyle] = useState('photorealistic')
  const [position, setPosition] = useState('inline')
  const [prompt, setPrompt] = useState('')
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedFilename, setGeneratedFilename] = useState<string | null>(null)
  const [generatedImageId, setGeneratedImageId] = useState<string | null>(null)
  const [images, setImages] = useState<BookImage[]>(initialImages)

  const imageCount = totalImages + images.length - initialImages.length

  // ─── Optimize prompt ────────────────────────────────────────────────────────

  const handleOptimize = useCallback(async () => {
    if (!chapterContent && !prompt) {
      toast.error('Escreva um prompt ou gere a partir do conteúdo do capítulo')
      return
    }

    setIsOptimizing(true)
    try {
      const response = await fetch('/api/optimize-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapterContent: prompt || chapterContent,
          style,
          bookConfig,
        }),
      })

      if (!response.ok) {
        throw new Error('Falha ao otimizar prompt')
      }

      const data = await response.json() as { optimizedPrompt?: string }
      if (data.optimizedPrompt) {
        setPrompt(data.optimizedPrompt)
        toast.success('Prompt otimizado com IA')
      }
    } catch {
      toast.error('Erro ao otimizar prompt')
    } finally {
      setIsOptimizing(false)
    }
  }, [chapterContent, prompt, style, bookConfig])

  // ─── Generate image ─────────────────────────────────────────────────────────

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      toast.error('Escreva um prompt para gerar a imagem')
      return
    }

    if (imageCount >= maxImages) {
      toast.error(`Limite de ${maxImages} imagens por livro atingido`)
      return
    }

    setIsGenerating(true)
    setGeneratedFilename(null)
    setGeneratedImageId(null)

    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId,
          chapterId,
          prompt,
          style,
          position,
        }),
      })

      if (!response.ok) {
        const errData = await response.json() as { error?: string }
        throw new Error(errData.error ?? 'Falha ao gerar imagem')
      }

      const data = await response.json() as { imageId: string; filename: string }
      setGeneratedFilename(data.filename)
      setGeneratedImageId(data.imageId)
      toast.success('Imagem gerada com sucesso!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao gerar imagem')
    } finally {
      setIsGenerating(false)
    }
  }, [prompt, style, position, bookId, chapterId, imageCount, maxImages])

  // ─── Accept generated image ─────────────────────────────────────────────────

  function handleAccept() {
    if (!generatedFilename || !generatedImageId) return

    const newImage: BookImage = {
      id: generatedImageId,
      bookId,
      chapterId: chapterId ?? null,
      prompt,
      style,
      filename: generatedFilename,
      position,
      width: 1024,
      height: 768,
      createdAt: new Date().toISOString(),
    }

    setImages((prev) => [newImage, ...prev])
    onImageGenerated?.(newImage)
    onInsert?.(generatedFilename, position)
    setGeneratedFilename(null)
    setGeneratedImageId(null)
    toast.success('Imagem adicionada ao editor')
  }

  // ─── Discard generated image ────────────────────────────────────────────────

  async function handleDiscard() {
    if (!generatedImageId) return
    try {
      await fetch(`/api/books/${bookId}/images/${generatedImageId}`, {
        method: 'DELETE',
      })
    } catch {
      // Silent — image will remain in DB but won't be shown
    }
    setGeneratedFilename(null)
    setGeneratedImageId(null)
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-[#0D0D1A] border-l border-white/10">
      {/* Tabs */}
      <div className="flex border-b border-white/10">
        <button
          onClick={() => setActiveTab('generate')}
          className={`flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'generate'
              ? 'text-amber-400 border-b-2 border-amber-400'
              : 'text-[#A8A4C0] hover:text-white'
          }`}
        >
          <Sparkles size={14} />
          Gerar
        </button>
        <button
          onClick={() => setActiveTab('gallery')}
          className={`flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${
            activeTab === 'gallery'
              ? 'text-amber-400 border-b-2 border-amber-400'
              : 'text-[#A8A4C0] hover:text-white'
          }`}
        >
          <Images size={14} />
          Galeria
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'generate' ? (
          <div className="space-y-4">
            {/* Image counter */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#A8A4C0]">
                {imageCount} de {maxImages} imagens usadas
              </span>
              <div className="h-1.5 w-24 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all"
                  style={{ width: `${Math.min((imageCount / maxImages) * 100, 100)}%` }}
                />
              </div>
            </div>

            {/* Style select */}
            <div className="space-y-1.5">
              <label className="text-xs text-[#A8A4C0] font-medium">Estilo</label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full bg-[#1A1A2E] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                {STYLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Position select */}
            <div className="space-y-1.5">
              <label className="text-xs text-[#A8A4C0] font-medium">Posição</label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full bg-[#1A1A2E] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                {POSITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Prompt textarea */}
            <div className="space-y-1.5">
              <label className="text-xs text-[#A8A4C0] font-medium">Prompt</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Descreva a imagem que deseja gerar..."
                rows={4}
                className="w-full bg-[#1A1A2E] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-[#A8A4C0]/50 focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none"
              />
            </div>

            {/* Optimize button */}
            <button
              onClick={handleOptimize}
              disabled={isOptimizing || isGenerating}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 border border-amber-500/50 text-amber-400 text-sm rounded-lg hover:bg-amber-500/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isOptimizing ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Otimizando...
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  Otimizar com IA
                </>
              )}
            </button>

            {/* Generate button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating || isOptimizing || !prompt.trim() || imageCount >= maxImages}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-black text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Gerando imagem...
                </>
              ) : (
                <>
                  <Image size={14} />
                  Gerar imagem
                </>
              )}
            </button>

            {/* Preview */}
            {generatedFilename && (
              <div className="space-y-3">
                <p className="text-xs text-[#A8A4C0] font-medium">Prévia</p>
                <div className="relative rounded-lg overflow-hidden border border-white/10 bg-[#0D0D1A]">
                  <img
                    src={`/api/images/${generatedFilename}`}
                    alt="Imagem gerada"
                    className="w-full object-cover"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleAccept}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-sm rounded-lg border border-emerald-500/30 transition-colors"
                  >
                    <Check size={14} />
                    Aceitar
                  </button>
                  <button
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-sm rounded-lg border border-blue-500/30 transition-colors disabled:opacity-50"
                  >
                    <RotateCcw size={14} />
                    Regenerar
                  </button>
                  <button
                    onClick={handleDiscard}
                    className="flex items-center justify-center p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg border border-red-500/30 transition-colors"
                    title="Descartar"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <ImageGallery
            bookId={bookId}
            images={images}
            chapters={chapters}
            onInsert={onInsert}
            onDelete={(imageId) => {
              setImages((prev) => prev.filter((img) => img.id !== imageId))
            }}
          />
        )}
      </div>
    </div>
  )
}
