'use client'
import { Check, Loader2, Square } from 'lucide-react'
import { useGenerationStore, type GenerationStatus } from '@/stores/generationStore'
import { StreamingCursor } from './StreamingCursor'

interface Step {
  id: GenerationStatus
  label: string
  isChapterStep?: boolean
}

const STEPS: Step[] = [
  { id: 'analyzing', label: 'Analisando conteúdo' },
  { id: 'structure', label: 'Criando índice do livro' },
  { id: 'chapters', label: 'Gerando capítulos', isChapterStep: true },
  { id: 'reviewing', label: 'Revisão final' },
]

const STATUS_ORDER: GenerationStatus[] = [
  'analyzing',
  'structure',
  'chapters',
  'reviewing',
  'done',
]

function getStepState(step: Step, currentStatus: GenerationStatus): 'done' | 'active' | 'pending' {
  const currentIndex = STATUS_ORDER.indexOf(currentStatus)
  const stepIndex = STATUS_ORDER.indexOf(step.id)

  if (currentStatus === 'done' || stepIndex < currentIndex) return 'done'
  if (step.id === currentStatus) return 'active'
  return 'pending'
}

export function GenerationProgress() {
  const status = useGenerationStore((s) => s.status)
  const currentChapterIndex = useGenerationStore((s) => s.currentChapterIndex)
  const totalChapters = useGenerationStore((s) => s.totalChapters)
  const streamBuffer = useGenerationStore((s) => s.streamBuffer)
  const abortGeneration = useGenerationStore((s) => s.abortGeneration)

  const isActive =
    status !== 'idle' &&
    status !== 'done' &&
    status !== 'error' &&
    status !== 'aborted'

  const chapterProgress =
    totalChapters > 0 ? ((currentChapterIndex) / totalChapters) * 100 : 0

  // Show last 200 chars of stream buffer
  const displayBuffer = streamBuffer.slice(-200)

  return (
    <div className="space-y-6">
      {/* Steps */}
      <div className="space-y-3">
        {STEPS.map((step) => {
          const state = getStepState(step, status)

          return (
            <div key={step.id} className="flex items-start gap-3">
              {/* Icon */}
              <div
                className={[
                  'flex-shrink-0 h-7 w-7 rounded-full flex items-center justify-center mt-0.5 transition-colors',
                  state === 'done'
                    ? 'bg-amber-500/20 text-amber-400'
                    : state === 'active'
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-[#2A2A3E] text-[#6B667E]',
                ].join(' ')}
              >
                {state === 'done' ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : state === 'active' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-current" />
                )}
              </div>

              {/* Label */}
              <div className="flex-1 min-w-0">
                <p
                  className={[
                    'text-sm font-medium transition-colors',
                    state === 'done'
                      ? 'text-amber-400'
                      : state === 'active'
                        ? 'text-[#F0EEF8]'
                        : 'text-[#6B667E]',
                  ].join(' ')}
                >
                  {step.isChapterStep && totalChapters > 0
                    ? `Gerando capítulo ${Math.min(currentChapterIndex + 1, totalChapters)} de ${totalChapters}`
                    : step.label}
                </p>

                {/* Chapter progress bar */}
                {step.isChapterStep && state === 'active' && totalChapters > 0 && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full rounded-full bg-[#2A2A3E] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${chapterProgress}%` }}
                        role="progressbar"
                        aria-valuenow={currentChapterIndex}
                        aria-valuemax={totalChapters}
                        aria-label={`Capítulo ${currentChapterIndex} de ${totalChapters}`}
                      />
                    </div>
                    <p className="text-[#6B667E] text-xs mt-1">
                      {currentChapterIndex} de {totalChapters} capítulos concluídos
                    </p>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Stream buffer preview */}
      {isActive && displayBuffer && (
        <div className="rounded-xl border border-[#2A2A3E] bg-[#0F0F14] p-4">
          <p className="text-[#6B667E] text-xs font-medium mb-2">Gerando...</p>
          <p className="font-mono text-[#A8A4C0] text-xs leading-relaxed break-all">
            {displayBuffer}
            <StreamingCursor />
          </p>
        </div>
      )}

      {/* Cancel button */}
      {isActive && (
        <button
          type="button"
          onClick={abortGeneration}
          className="flex items-center gap-2 text-[#6B667E] hover:text-red-400 transition-colors text-sm"
        >
          <Square className="h-3.5 w-3.5" aria-hidden="true" />
          Cancelar geração
        </button>
      )}
    </div>
  )
}
