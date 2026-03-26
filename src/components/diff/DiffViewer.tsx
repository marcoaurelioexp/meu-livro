'use client'

import { useState, useMemo } from 'react'
import { computeDiff, splitIntoParagraphs } from '@/lib/diff'
import { cn } from '@/lib/utils'
import { Check, X, CheckCheck, XCircle } from 'lucide-react'

interface DiffViewerProps {
  original: string
  improved: string
  onAccept: (merged: string) => void
  onCancel: () => void
}

export function DiffViewer({ original, improved, onAccept, onCancel }: DiffViewerProps) {
  const segments = useMemo(() => computeDiff(original, improved), [original, improved])

  // Estado por segmento: true = aceitar (usar improved), false = rejeitar (usar original)
  // Para segmentos 'equal', aceitação é implícita
  const [accepted, setAccepted] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {}
    segments.forEach((seg) => {
      if (seg.type !== 'equal') {
        initial[seg.paragraphIndex] = seg.type === 'added' // aceitar added por padrão
      }
    })
    return initial
  })

  const nonEqualSegments = segments.filter((s) => s.type !== 'equal')
  const acceptedCount = nonEqualSegments.filter(
    (s) => accepted[s.paragraphIndex]
  ).length

  const handleAcceptAll = () => {
    const next: Record<number, boolean> = {}
    nonEqualSegments.forEach((s) => {
      next[s.paragraphIndex] = true
    })
    setAccepted(next)
  }

  const handleRejectAll = () => {
    const next: Record<number, boolean> = {}
    nonEqualSegments.forEach((s) => {
      next[s.paragraphIndex] = false
    })
    setAccepted(next)
  }

  const handleApply = () => {
    // Reconstruir o texto final
    // Estratégia: usar parágrafos do improved onde aceito, do original onde rejeitado
    const origParas = splitIntoParagraphs(original)
    const imprParas = splitIntoParagraphs(improved)

    // Construir merged a partir dos segmentos
    const merged: string[] = []

    for (const seg of segments) {
      if (seg.type === 'equal') {
        merged.push(seg.text)
      } else if (seg.type === 'added') {
        if (accepted[seg.paragraphIndex]) {
          merged.push(seg.text)
        }
        // Se rejeitado, o parágrafo do original correspondente já foi incluído via 'removed'
      } else if (seg.type === 'removed') {
        if (!accepted[seg.paragraphIndex]) {
          merged.push(seg.text)
        }
        // Se aceito, o parágrafo do improved foi incluído via 'added'
      }
    }

    // Fallback: se nenhum segmento, usar o original
    if (merged.length === 0) {
      onAccept(origParas.join('\n\n') || original)
      return
    }

    onAccept(merged.join('\n\n'))
    void imprParas // usado indiretamente — suprimir aviso de lint
    void origParas
  }

  const bgByType = {
    equal: '',
    added: 'bg-green-900/30 border-l-2 border-green-500/50',
    removed: 'bg-red-900/30 border-l-2 border-red-500/50',
  }

  return (
    <div className="flex flex-col h-full max-h-[80vh]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A2A3E] bg-[#12121A]">
        <h2 className="text-sm font-semibold text-[#F0EEF8]">Comparar versões</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#6B667E]">
            <span className="text-[#A8A4C0] font-medium">{acceptedCount}</span> de{' '}
            {nonEqualSegments.length} trechos aceitos
          </span>
          <button
            onClick={handleAcceptAll}
            className="text-xs px-2.5 py-1 rounded border border-green-500/40 text-green-400 hover:bg-green-500/10 transition-colors"
          >
            Aceitar tudo
          </button>
          <button
            onClick={handleRejectAll}
            className="text-xs px-2.5 py-1 rounded border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-colors"
          >
            Rejeitar tudo
          </button>
        </div>
      </div>

      {/* Conteúdo */}
      <div className="flex-1 overflow-y-auto grid grid-cols-2 divide-x divide-[#2A2A3E]">
        {/* Original */}
        <div className="flex flex-col">
          <div className="px-4 py-2 border-b border-[#2A2A3E] bg-[#0F0F14] sticky top-0">
            <span className="text-xs font-semibold text-red-400/80 uppercase tracking-wider">
              Original
            </span>
          </div>
          <div className="p-4 space-y-3">
            {segments.map((seg) => {
              if (seg.type === 'added') return null
              const isRejected =
                seg.type === 'removed' && accepted[seg.paragraphIndex] === false
              return (
                <p
                  key={`orig-${seg.paragraphIndex}`}
                  className={cn(
                    'text-sm leading-relaxed px-2 py-1 rounded transition-opacity text-[#D0CDE0]',
                    bgByType[seg.type],
                    seg.type === 'removed' && accepted[seg.paragraphIndex]
                      ? 'opacity-30 line-through'
                      : '',
                    isRejected ? 'opacity-100' : ''
                  )}
                >
                  {seg.text}
                </p>
              )
            })}
          </div>
        </div>

        {/* Melhorado */}
        <div className="flex flex-col">
          <div className="px-4 py-2 border-b border-[#2A2A3E] bg-[#0F0F14] sticky top-0">
            <span className="text-xs font-semibold text-green-400/80 uppercase tracking-wider">
              Melhorado
            </span>
          </div>
          <div className="p-4 space-y-3">
            {segments.map((seg) => {
              if (seg.type === 'removed') return null
              const isAccepted =
                seg.type === 'added' && accepted[seg.paragraphIndex] !== false

              return (
                <div
                  key={`impr-${seg.paragraphIndex}`}
                  className={cn(
                    'relative group',
                    bgByType[seg.type],
                    'rounded px-2 py-1'
                  )}
                >
                  <p
                    className={cn(
                      'text-sm leading-relaxed transition-opacity text-[#D0CDE0]',
                      seg.type === 'added' && !isAccepted ? 'opacity-30' : 'opacity-100'
                    )}
                  >
                    {seg.text}
                  </p>

                  {/* Botões por parágrafo (apenas em trechos modificados) */}
                  {seg.type === 'added' && (
                    <div className="flex gap-1 mt-1.5">
                      <button
                        onClick={() =>
                          setAccepted((prev) => ({
                            ...prev,
                            [seg.paragraphIndex]: true,
                          }))
                        }
                        className={cn(
                          'flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border transition-colors',
                          accepted[seg.paragraphIndex] !== false
                            ? 'border-green-500/60 text-green-400 bg-green-500/10'
                            : 'border-[#2A2A3E] text-[#6B667E] hover:border-green-500/40 hover:text-green-400'
                        )}
                      >
                        <Check className="h-2.5 w-2.5" />
                        Aceitar
                      </button>
                      <button
                        onClick={() =>
                          setAccepted((prev) => ({
                            ...prev,
                            [seg.paragraphIndex]: false,
                          }))
                        }
                        className={cn(
                          'flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border transition-colors',
                          accepted[seg.paragraphIndex] === false
                            ? 'border-red-500/60 text-red-400 bg-red-500/10'
                            : 'border-[#2A2A3E] text-[#6B667E] hover:border-red-500/40 hover:text-red-400'
                        )}
                      >
                        <X className="h-2.5 w-2.5" />
                        Rejeitar
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-3 px-4 py-3 border-t border-[#2A2A3E] bg-[#12121A]">
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded border border-[#2A2A3E] text-[#A8A4C0] hover:text-[#F0EEF8] hover:border-[#3A3A58] transition-colors"
        >
          <XCircle className="h-3.5 w-3.5" />
          Cancelar
        </button>
        <button
          onClick={handleApply}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded bg-amber-500 text-[#0F0F14] font-semibold hover:bg-amber-400 transition-colors"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Aplicar selecionados
        </button>
      </div>
    </div>
  )
}
