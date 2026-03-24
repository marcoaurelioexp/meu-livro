import Link from 'next/link'
import { BookOpen, ChevronLeft } from 'lucide-react'
import { ModeSelector } from '@/components/book/ModeSelector'

export default function NewBookPage() {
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
          href="/"
          className="inline-flex items-center gap-1.5 text-[#A8A4C0] text-sm hover:text-[#F0EEF8] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </Link>
      </header>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-10">
            <h1 className="text-[#F0EEF8] text-3xl font-bold mb-3">
              Como voce quer comecar?
            </h1>
            <p className="text-[#A8A4C0] text-base">
              Escolha o modo que melhor se encaixa no seu projeto
            </p>
          </div>

          <ModeSelector />
        </div>
      </div>
    </main>
  )
}
