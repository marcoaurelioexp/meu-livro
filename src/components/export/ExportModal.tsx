'use client'

import { useState } from 'react'
import { X, FileText, BookOpen, FileDown, Loader2, Check } from 'lucide-react'
import { toast } from 'sonner'
import type { AbntConfig } from '@/lib/abnt'
import { BOOK_FORMATS, ABNT_DEFAULTS } from '@/lib/abnt'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExportModalProps {
  bookId: string
  bookTitle: string
  abntConfig?: Partial<AbntConfig>
  isOpen: boolean
  onClose: () => void
}

type ExportFormat = 'pdf' | 'docx' | 'epub'

interface FormatConfig {
  id: ExportFormat
  label: string
  description: string
  icon: React.ReactNode
  mimeType: string
  extension: string
}

// ─── Format definitions ───────────────────────────────────────────────────────

const FORMATS: FormatConfig[] = [
  {
    id: 'pdf',
    label: 'PDF',
    description: 'Ideal para impressão e leitura digital. Preserva a formatação exata.',
    icon: <FileText size={20} />,
    mimeType: 'application/pdf',
    extension: 'pdf',
  },
  {
    id: 'docx',
    label: 'Word (DOCX)',
    description: 'Para edição posterior no Microsoft Word ou Google Docs.',
    icon: <FileDown size={20} />,
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    extension: 'docx',
  },
  {
    id: 'epub',
    label: 'EPUB',
    description: 'Formato universal para e-readers (Kindle, Kobo, etc.).',
    icon: <BookOpen size={20} />,
    mimeType: 'application/epub+zip',
    extension: 'epub',
  },
]

const FORMAT_LABELS: Record<ExportFormat, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
  epub: 'EPUB',
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ExportModal({
  bookId,
  bookTitle,
  abntConfig = {},
  isOpen,
  onClose,
}: ExportModalProps) {
  const [activeTab, setActiveTab] = useState<ExportFormat>('pdf')
  const [loading, setLoading] = useState<ExportFormat | null>(null)
  const [done, setDone] = useState<ExportFormat | null>(null)

  const config: AbntConfig = { ...ABNT_DEFAULTS, ...abntConfig }

  const formatLabel = BOOK_FORMATS[config.format as keyof typeof BOOK_FORMATS]?.label ?? config.format

  if (!isOpen) return null

  async function handleExport(format: ExportFormat) {
    setLoading(format)
    setDone(null)

    try {
      const url = `/api/export/${format}?bookId=${encodeURIComponent(bookId)}`
      const response = await fetch(url)

      if (!response.ok) {
        let errorMsg = `Erro ao exportar ${FORMAT_LABELS[format]}`
        try {
          const err = await response.json() as { error?: string }
          if (err.error) errorMsg = err.error
        } catch {
          // ignore
        }
        throw new Error(errorMsg)
      }

      const blob = await response.blob()
      const objectUrl = URL.createObjectURL(blob)

      // Trigger browser download
      const safeTitle = bookTitle.replace(/[^a-zA-Z0-9\u00C0-\u024F\s-]/g, '').trim()
      const slug = safeTitle.toLowerCase().replace(/\s+/g, '-').slice(0, 60) || 'livro'
      const formatConfig = FORMATS.find((f) => f.id === format)
      const filename = `${slug}.${formatConfig?.extension ?? format}`

      const link = document.createElement('a')
      link.href = objectUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      // Cleanup object URL after short delay
      setTimeout(() => URL.revokeObjectURL(objectUrl), 5000)

      setDone(format)
      toast.success(`${FORMAT_LABELS[format]} exportado com sucesso!`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao exportar')
    } finally {
      setLoading(null)
    }
  }

  const activeFormat = FORMATS.find((f) => f.id === activeTab)!

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-[#1A1A2E] rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="text-white font-semibold">Exportar livro</h2>
          <button
            onClick={onClose}
            className="text-[#A8A4C0] hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Format tabs */}
        <div className="flex border-b border-white/10">
          {FORMATS.map((fmt) => (
            <button
              key={fmt.id}
              onClick={() => setActiveTab(fmt.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors ${
                activeTab === fmt.id
                  ? 'text-amber-400 border-b-2 border-amber-400'
                  : 'text-[#A8A4C0] hover:text-white'
              }`}
            >
              {fmt.icon}
              {fmt.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Format description */}
          <p className="text-sm text-[#A8A4C0]">{activeFormat.description}</p>

          {/* Config preview */}
          <div className="bg-[#0D0D1A] rounded-xl p-4 space-y-2 border border-white/10">
            <p className="text-xs text-[#A8A4C0] font-medium uppercase tracking-wide mb-3">
              Configurações de formatação
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              <ConfigRow label="Formato" value={formatLabel} />
              <ConfigRow
                label="Fonte"
                value={config.fontFamily === 'times' ? 'Times New Roman' : 'Arial'}
              />
              <ConfigRow label="Tamanho" value={`${config.fontSize}pt`} />
              <ConfigRow label="Espaçamento" value={`${config.lineSpacing}×`} />
              <ConfigRow label="Margem interna" value={`${config.marginInner}mm`} />
              <ConfigRow label="Margem externa" value={`${config.marginOuter}mm`} />
              <ConfigRow
                label="Numeração"
                value={config.pageNumbers ? 'Ativada' : 'Desativada'}
              />
              <ConfigRow label="Recuo" value={`${config.paragraphIndent}mm`} />
            </div>
          </div>

          {/* Export button */}
          <button
            onClick={() => handleExport(activeTab)}
            disabled={loading !== null}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-black font-medium rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading === activeTab ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Gerando {FORMAT_LABELS[activeTab]}...
              </>
            ) : done === activeTab ? (
              <>
                <Check size={16} />
                {FORMAT_LABELS[activeTab]} exportado!
              </>
            ) : (
              <>
                {activeFormat.icon}
                Exportar {FORMAT_LABELS[activeTab]}
              </>
            )}
          </button>

          <p className="text-center text-xs text-[#A8A4C0]">
            O download será iniciado automaticamente após a geração.
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Helper ────────────────────────────────────────────────────────────────────

function ConfigRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <span className="text-[#A8A4C0]">{label}</span>
      <span className="text-white font-medium">{value}</span>
    </>
  )
}

// Re-export AbntConfig type for consumers
export type { AbntConfig }
