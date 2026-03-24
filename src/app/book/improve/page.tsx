'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BookOpen, ChevronLeft, ChevronDown, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useBookStore } from '@/stores/bookStore'
import { FileUploader } from '@/components/upload/FileUploader'

const MANUSCRIPT_ACCEPT =
  '.docx,.pdf,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain'
const MANUSCRIPT_MAX_MB = 50

const INTERVENTION_LEVELS = [
  {
    id: 'light',
    label: 'Revisão leve',
    description: 'Ortografia e gramática — mantendo exatamente sua voz e estilo',
  },
  {
    id: 'style',
    label: 'Refinamento de estilo',
    description: 'Fluência e clareza — melhorando a legibilidade sem mudar o conteúdo',
  },
  {
    id: 'restructure',
    label: 'Reestruturação',
    description: 'Reorganização de estrutura — ajustando a ordem e fluxo dos capítulos',
  },
  {
    id: 'expand',
    label: 'Expansão',
    description: 'Aprofundamento e exemplos — enriquecendo o conteúdo com mais detalhes',
  },
]

export default function ImprovePage() {
  const router = useRouter()
  const setDraftMode = useBookStore((s) => s.setDraftMode)
  const setDraftContent = useBookStore((s) => s.setDraftContent)
  const resetDraft = useBookStore((s) => s.resetDraft)

  const [manuscriptFile, setManuscriptFile] = useState<File | null>(null)
  const [interventionLevel, setInterventionLevel] = useState<string>('light')
  const [selectOpen, setSelectOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [extractedContent, setExtractedContent] = useState<string | null>(null)

  async function handleManuscriptUpload(file: File) {
    setManuscriptFile(file)
    setExtractedContent(null)

    // Process manuscript immediately upon file selection
    // We need a bookId — for the improve flow we process after book creation
    // Store file metadata for now; actual processing happens at config/generate step
    toast.info('Manuscrito selecionado. O processamento será feito após configurar o livro.')
    setIsProcessing(false)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!manuscriptFile) {
      toast.error('Selecione um arquivo de manuscrito.')
      return
    }

    resetDraft()
    setDraftMode('improve')
    setDraftContent({
      manuscriptMeta: { name: manuscriptFile.name, size: manuscriptFile.size },
      interventionLevel,
      extractedContent: extractedContent ?? undefined,
    })
    router.push(`/book/new/config?mode=improve`)
  }

  const selectedLevel = INTERVENTION_LEVELS.find((l) => l.id === interventionLevel)

  return (
    <main className="flex flex-col min-h-screen bg-[#0F0F14]">
      {/* Header */}
      <header className="border-b border-[#2A2A3E] bg-[#12121A] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-amber-500/15 flex items-center justify-center">
            <BookOpen className="h-4 w-4 text-amber-400" />
          </div>
          <span className="text-[#F0EEF8] text-lg font-semibold tracking-tight">
            BookCraft AI
          </span>
        </div>
        <Link
          href="/book/new"
          className="inline-flex items-center gap-1.5 text-[#A8A4C0] text-sm hover:text-[#F0EEF8] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </Link>
      </header>

      {/* Content */}
      <div className="flex-1 px-6 py-10 max-w-2xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-[#F0EEF8] text-2xl font-bold mb-2">
            Melhorar manuscrito existente
          </h1>
          <p className="text-[#A8A4C0] text-sm">
            Envie seu manuscrito e escolha o nível de intervenção desejado.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File uploader */}
          <FileUploader
            accept={MANUSCRIPT_ACCEPT}
            maxSizeMB={MANUSCRIPT_MAX_MB}
            onUpload={handleManuscriptUpload}
            label="Manuscrito (DOCX, PDF ou TXT)"
            hint="DOCX, PDF, TXT"
          />

          {isProcessing && (
            <div className="flex items-center gap-2 text-amber-400 text-xs">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Processando manuscrito...
            </div>
          )}

          {extractedContent && (
            <div className="rounded-lg border border-[#3A3A58] bg-[#1E1E2C] p-3">
              <p className="text-[#A8A4C0] text-xs font-medium mb-1">
                Conteúdo extraído ({extractedContent.length.toLocaleString('pt-BR')} caracteres):
              </p>
              <p className="text-[#F0EEF8] text-xs leading-relaxed line-clamp-3">
                {extractedContent.slice(0, 300)}...
              </p>
            </div>
          )}

          {/* Intervention level */}
          <div>
            <label className="block text-[#F0EEF8] text-sm font-medium mb-2">
              Nível de intervenção
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setSelectOpen(!selectOpen)}
                className="w-full flex items-center justify-between rounded-xl border border-[#3A3A58] bg-[#16161E] px-4 py-3 text-left transition-colors hover:border-[#5A5A7A]"
              >
                <div>
                  <p className="text-[#F0EEF8] text-sm font-medium">
                    {selectedLevel?.label}
                  </p>
                  <p className="text-[#6B667E] text-xs mt-0.5">
                    {selectedLevel?.description}
                  </p>
                </div>
                <ChevronDown
                  className={[
                    'h-4 w-4 text-[#6B667E] flex-shrink-0 ml-3 transition-transform',
                    selectOpen ? 'rotate-180' : '',
                  ].join(' ')}
                />
              </button>

              {selectOpen && (
                <div className="absolute z-10 mt-1 w-full rounded-xl border border-[#3A3A58] bg-[#1E1E2C] shadow-xl overflow-hidden">
                  {INTERVENTION_LEVELS.map((level) => (
                    <button
                      key={level.id}
                      type="button"
                      onClick={() => {
                        setInterventionLevel(level.id)
                        setSelectOpen(false)
                      }}
                      className={[
                        'w-full text-left px-4 py-3 transition-colors',
                        level.id === interventionLevel
                          ? 'bg-blue-500/15 border-l-2 border-blue-400'
                          : 'hover:bg-[#252536]',
                      ].join(' ')}
                    >
                      <p className="text-[#F0EEF8] text-sm font-medium">{level.label}</p>
                      <p className="text-[#6B667E] text-xs mt-0.5">{level.description}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={!manuscriptFile || isProcessing}
            className="w-full rounded-xl bg-amber-500 text-[#0F0F14] font-semibold text-sm py-3 px-6 transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            Avançar para configurações
          </button>
        </form>
      </div>
    </main>
  )
}
