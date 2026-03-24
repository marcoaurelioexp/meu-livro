'use client'
import { useRouter } from 'next/navigation'
import { Pencil, FileText } from 'lucide-react'
import { useBookStore } from '@/stores/bookStore'

const modes = [
  {
    id: 'create' as const,
    label: 'Criar Livro',
    icon: Pencil,
    description:
      'Comece do zero com suas ideias, notas ou gravacoes de audio',
    href: '/book/new/create',
    accent: 'amber',
  },
  {
    id: 'improve' as const,
    label: 'Melhorar Livro',
    icon: FileText,
    description:
      'Envie um manuscrito existente (DOCX, PDF, TXT) para melhorar',
    href: '/book/improve',
    accent: 'blue',
  },
]

export function ModeSelector() {
  const router = useRouter()
  const setDraftMode = useBookStore((s) => s.setDraftMode)
  const resetDraft = useBookStore((s) => s.resetDraft)

  function handleSelect(mode: 'create' | 'improve', href: string) {
    resetDraft()
    setDraftMode(mode)
    router.push(href)
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
      {modes.map((m) => {
        const Icon = m.icon
        const isAmber = m.accent === 'amber'

        return (
          <button
            key={m.id}
            onClick={() => handleSelect(m.id, m.href)}
            className={[
              'group relative flex flex-col items-start gap-4 rounded-2xl border p-8 text-left',
              'transition-all duration-200',
              'border-[#3A3A58] bg-[#16161E]',
              isAmber
                ? 'hover:border-amber-400/70 hover:bg-[#1E1E2C] hover:scale-[1.02]'
                : 'hover:border-blue-400/70 hover:bg-[#1E1E2C] hover:scale-[1.02]',
            ].join(' ')}
          >
            <div
              className={[
                'h-14 w-14 rounded-xl flex items-center justify-center transition-colors',
                isAmber
                  ? 'bg-amber-500/10 group-hover:bg-amber-500/20'
                  : 'bg-blue-500/10 group-hover:bg-blue-500/20',
              ].join(' ')}
            >
              <Icon
                className={[
                  'h-7 w-7 transition-colors',
                  isAmber
                    ? 'text-amber-400 group-hover:text-amber-300'
                    : 'text-blue-400 group-hover:text-blue-300',
                ].join(' ')}
              />
            </div>

            <div>
              <h3 className="text-[#F0EEF8] text-lg font-semibold mb-1.5">
                {m.label}
              </h3>
              <p className="text-[#A8A4C0] text-sm leading-relaxed">
                {m.description}
              </p>
            </div>

            <div
              className={[
                'absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none',
                isAmber
                  ? 'ring-1 ring-amber-400/30'
                  : 'ring-1 ring-blue-400/30',
              ].join(' ')}
            />
          </button>
        )
      })}
    </div>
  )
}
