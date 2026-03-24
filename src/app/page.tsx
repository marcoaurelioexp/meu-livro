import Link from 'next/link'
import { BookOpen, Mic, FileText, Sparkles } from 'lucide-react'

export default function HomePage() {
  return (
    <main className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" />
          <span className="text-lg font-semibold tracking-tight">BookCraft AI</span>
        </div>
      </header>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Powered by Claude AI</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            Transforme suas ideias em{' '}
            <span className="text-primary">livros reais</span>
          </h1>

          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Do rascunho ao manuscrito publicável. Crie livros completos com IA,
            a partir de uma ideia, áudio gravado ou manuscrito existente.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              href="/book/new"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground h-9 px-4 font-medium text-sm transition-opacity hover:opacity-90"
            >
              <BookOpen className="h-4 w-4" />
              Criar Livro
            </Link>
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="px-6 pb-20">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <h3 className="font-semibold">Do zero</h3>
            <p className="text-sm text-muted-foreground">
              Descreva sua ideia e a IA estrutura e escreve o livro completo capítulo por capítulo.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Mic className="h-5 w-5 text-primary" />
            </div>
            <h3 className="font-semibold">A partir de áudio</h3>
            <p className="text-sm text-muted-foreground">
              Grave ou envie áudios com suas ideias. A IA transcreve e transforma em um livro estruturado.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <h3 className="font-semibold">Melhorar manuscrito</h3>
            <p className="text-sm text-muted-foreground">
              Envie seu texto existente e a IA aprimora a escrita mantendo sua voz e estilo.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
