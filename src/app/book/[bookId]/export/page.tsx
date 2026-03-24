import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, BookOpen, FileText, CheckCircle2, AlertCircle, Image } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { parseJsonField } from '@/lib/utils'
import { getAbntConfig } from '@/lib/abnt'
import { ExportPageClient } from '@/components/export/ExportPageClient'

export const metadata: Metadata = {
  title: 'Exportar livro',
}

type Params = { params: Promise<{ bookId: string }> }

export default async function ExportPage({ params }: Params) {
  const { bookId } = await params

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: {
      chapters: { orderBy: { order: 'asc' } },
      images: { select: { id: true } },
    },
  })

  if (!book) notFound()

  const bookConfig = parseJsonField<Record<string, unknown>>(book.config, {})
  const abnt = getAbntConfig(bookConfig)

  const totalChapters = book.chapters.length
  const approvedChapters = book.chapters.filter((ch) => ch.approved).length
  const pendingChapters = totalChapters - approvedChapters
  const totalWords = book.chapters.reduce((sum, ch) => sum + ch.wordCount, 0)
  const totalImages = book.images.length

  return (
    <div className="min-h-screen bg-[#0D0D1A] text-white">
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link
            href={`/book/${bookId}/editor`}
            className="flex items-center gap-1.5 text-sm text-[#A8A4C0] hover:text-white transition-colors"
          >
            <ArrowLeft size={16} />
            Voltar ao editor
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">{book.title}</h1>
          <p className="text-sm text-[#A8A4C0] mt-1">Exportação do livro</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            icon={<FileText size={18} className="text-amber-400" />}
            label="Palavras"
            value={totalWords.toLocaleString('pt-BR')}
          />
          <StatCard
            icon={<BookOpen size={18} className="text-blue-400" />}
            label="Capítulos"
            value={String(totalChapters)}
          />
          <StatCard
            icon={<CheckCircle2 size={18} className="text-emerald-400" />}
            label="Aprovados"
            value={String(approvedChapters)}
          />
          <StatCard
            icon={<Image size={18} className="text-purple-400" />}
            label="Imagens"
            value={String(totalImages)}
          />
        </div>

        {/* Pending warning */}
        {pendingChapters > 0 && (
          <div className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
            <AlertCircle size={18} className="text-amber-400 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-200">
              <strong>{pendingChapters} {pendingChapters === 1 ? 'capítulo pendente' : 'capítulos pendentes'} de aprovação.</strong>{' '}
              O conteúdo não aprovado será incluído na exportação, mas pode estar incompleto.
            </p>
          </div>
        )}

        {/* Chapter list */}
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-[#A8A4C0] uppercase tracking-wide">
            Capítulos
          </h2>
          <div className="space-y-1">
            {book.chapters.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between px-4 py-2.5 bg-[#1A1A2E] rounded-lg border border-white/10"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#A8A4C0] w-6 shrink-0">{String(ch.order).padStart(2, '0')}</span>
                  <span className="text-sm text-white">{ch.title}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#A8A4C0]">{ch.wordCount.toLocaleString('pt-BR')} palavras</span>
                  {ch.approved ? (
                    <span className="flex items-center gap-1 text-xs text-emerald-400">
                      <CheckCircle2 size={12} />
                      Aprovado
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-amber-400">
                      <AlertCircle size={12} />
                      Pendente
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Export buttons — client component */}
        <ExportPageClient
          bookId={bookId}
          bookTitle={book.title}
          abntConfig={abnt}
        />
      </div>
    </div>
  )
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex flex-col gap-1 p-4 bg-[#1A1A2E] rounded-xl border border-white/10">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-xs text-[#A8A4C0]">{label}</span>
      </div>
      <span className="text-xl font-bold text-white">{value}</span>
    </div>
  )
}
