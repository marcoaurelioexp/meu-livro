'use client'

import { useState } from 'react'
import { FileText, BookOpen, FileDown } from 'lucide-react'
import { ExportModal } from './ExportModal'
import type { AbntConfig } from '@/lib/abnt'

interface ExportPageClientProps {
  bookId: string
  bookTitle: string
  abntConfig: AbntConfig
}

export function ExportPageClient({ bookId, bookTitle, abntConfig }: ExportPageClientProps) {
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <>
      <div className="space-y-3">
        <h2 className="text-sm font-medium text-[#A8A4C0] uppercase tracking-wide">
          Exportar
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <ExportButton
            icon={<FileText size={20} className="text-red-400" />}
            label="PDF"
            description="Para impressão e leitura"
            onClick={() => setModalOpen(true)}
          />
          <ExportButton
            icon={<FileDown size={20} className="text-blue-400" />}
            label="Word (DOCX)"
            description="Para edição no Word"
            onClick={() => setModalOpen(true)}
          />
          <ExportButton
            icon={<BookOpen size={20} className="text-purple-400" />}
            label="EPUB"
            description="Para e-readers"
            onClick={() => setModalOpen(true)}
          />
        </div>
      </div>

      <ExportModal
        bookId={bookId}
        bookTitle={bookTitle}
        abntConfig={abntConfig}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  )
}

function ExportButton({
  icon,
  label,
  description,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-5 bg-[#1A1A2E] hover:bg-[#1E1E38] rounded-xl border border-white/10 hover:border-amber-500/40 transition-all text-center"
    >
      {icon}
      <span className="text-sm font-medium text-white">{label}</span>
      <span className="text-xs text-[#A8A4C0]">{description}</span>
    </button>
  )
}
