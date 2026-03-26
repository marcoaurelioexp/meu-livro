'use client'
import Link from 'next/link'
import { useParams, usePathname } from 'next/navigation'
import { BookOpen, Check } from 'lucide-react'

interface Step {
  id: string
  label: string
  path: string
}

const STEPS: Step[] = [
  { id: 'configure', label: 'Configurar', path: 'config' },
  { id: 'generate', label: 'Gerar', path: 'generate' },
  { id: 'edit', label: 'Editar', path: 'editor' },
  { id: 'export', label: 'Exportar', path: 'export' },
]

function getActiveStepIndex(pathname: string): number {
  const segments = pathname.split('/')
  const lastSegment = segments[segments.length - 1]

  const idx = STEPS.findIndex((s) => lastSegment === s.path)
  return idx >= 0 ? idx : 2 // default to editor
}

export default function BookLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const params = useParams<{ bookId: string }>()
  const pathname = usePathname()
  const bookId = params?.bookId ?? ''

  const activeStepIndex = getActiveStepIndex(pathname)

  return (
    <div className="flex flex-col min-h-screen bg-[#0F0F14]">
      {/* Header */}
      <header className="border-b border-[#2A2A3E] bg-[#12121A] px-6 py-3">
        {/* Top row */}
        <div className="flex items-center justify-between mb-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 group"
          >
            <div className="h-7 w-7 rounded-lg bg-amber-500/15 flex items-center justify-center">
              <BookOpen className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <span className="text-[#F0EEF8] text-base font-semibold tracking-tight group-hover:text-amber-400 transition-colors">
              BookCraft AI
            </span>
          </Link>

          {/* Breadcrumb */}
          <nav className="hidden sm:flex items-center gap-1.5 text-xs text-[#6B667E]">
            <Link href="/" className="hover:text-[#A8A4C0] transition-colors">
              BookCraft AI
            </Link>
            <span>/</span>
            <span className="text-[#A8A4C0]">{STEPS[activeStepIndex]?.label ?? 'Livro'}</span>
          </nav>
        </div>

        {/* Steps */}
        <div className="flex items-center gap-1">
          {STEPS.map((step, index) => {
            const isActive = index === activeStepIndex
            const isCompleted = index < activeStepIndex
            const isAccessible = index <= activeStepIndex + 1

            return (
              <div key={step.id} className="flex items-center gap-1 flex-1">
                {isAccessible && bookId ? (
                  <Link
                    href={`/book/${bookId}/${step.path}`}
                    className={[
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-1 justify-center',
                      isActive
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : isCompleted
                        ? 'text-[#A8A4C0] hover:text-[#F0EEF8]'
                        : 'text-[#6B667E]',
                    ].join(' ')}
                  >
                    {isCompleted ? (
                      <Check className="h-3 w-3 text-amber-400" />
                    ) : (
                      <span
                        className={[
                          'h-4 w-4 rounded-full flex items-center justify-center text-[10px] font-bold',
                          isActive
                            ? 'bg-amber-500 text-[#0F0F14]'
                            : 'bg-[#3A3A58] text-[#6B667E]',
                        ].join(' ')}
                      >
                        {index + 1}
                      </span>
                    )}
                    <span className="hidden sm:inline">{step.label}</span>
                  </Link>
                ) : (
                  <span
                    className={[
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium flex-1 justify-center',
                      'text-[#6B667E] cursor-not-allowed',
                    ].join(' ')}
                  >
                    <span className="h-4 w-4 rounded-full bg-[#2A2A3E] text-[#6B667E] flex items-center justify-center text-[10px] font-bold">
                      {index + 1}
                    </span>
                    <span className="hidden sm:inline">{step.label}</span>
                  </span>
                )}

                {/* Connector */}
                {index < STEPS.length - 1 && (
                  <div
                    className={[
                      'h-px w-3 flex-shrink-0',
                      index < activeStepIndex ? 'bg-amber-500/40' : 'bg-[#2A2A3E]',
                    ].join(' ')}
                  />
                )}
              </div>
            )
          })}
        </div>
      </header>

      {/* Page content */}
      {children}
    </div>
  )
}
