import Link from 'next/link'
import { BookOpen, Plus, BookMarked } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { BookCardWrapper } from '@/components/book/BookCardWrapper'

type BookStatus = 'draft' | 'generating' | 'ready' | 'exported'
type BookMode = 'create' | 'improve'

async function getBooks() {
  const books = await prisma.book.findMany({
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      mode: true,
      status: true,
      wordCount: true,
      createdAt: true,
      updatedAt: true,
    },
  })
  return books
}

export default async function HomePage() {
  const books = await getBooks()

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
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 text-[#0F0F14] font-medium text-sm px-4 py-2 transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Novo livro
        </Link>
      </header>

      {/* Content */}
      <div className="flex-1 px-6 py-8 max-w-6xl mx-auto w-full">
        {books.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="h-20 w-20 rounded-2xl bg-[#16161E] border border-[#2A2A3E] flex items-center justify-center mb-6">
              <BookMarked className="h-9 w-9 text-[#6B667E]" />
            </div>
            <h2 className="text-[#F0EEF8] text-xl font-semibold mb-2">
              Nenhum livro ainda
            </h2>
            <p className="text-[#A8A4C0] text-sm max-w-sm mb-8">
              Comece criando seu primeiro livro com inteligência artificial — do rascunho ao
              manuscrito publicavel.
            </p>
            <Link
              href="/book/new"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 text-[#0F0F14] font-medium text-sm px-5 py-2.5 transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Criar seu primeiro livro
            </Link>
          </div>
        ) : (
          /* Book list */
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-[#F0EEF8] text-2xl font-bold">Meus livros</h1>
                <p className="text-[#A8A4C0] text-sm mt-0.5">
                  {books.length} {books.length === 1 ? 'livro' : 'livros'}
                </p>
              </div>
            </div>

            <BookCardWrapper
              books={books.map((b) => ({
                id: b.id,
                title: b.title,
                mode: b.mode as BookMode,
                status: b.status as BookStatus,
                wordCount: b.wordCount,
                createdAt: b.createdAt.toISOString(),
                updatedAt: b.updatedAt.toISOString(),
              }))}
            />
          </div>
        )}
      </div>
    </main>
  )
}
