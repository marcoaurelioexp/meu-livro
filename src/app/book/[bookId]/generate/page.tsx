'use client'
import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { use } from 'react'
import { toast } from 'sonner'
import { BookOpen, RefreshCw } from 'lucide-react'
import { useGenerationStore } from '@/stores/generationStore'
import { useBookStore } from '@/stores/bookStore'
import { GenerationProgress } from '@/components/generation/GenerationProgress'
import { StructureEditor } from '@/components/generation/StructureEditor'
import type { BookStructure } from '@/lib/validators'

const GENERATION_TIMEOUT_MS = 5 * 60 * 1000 // 5 min
const MAX_RATE_LIMIT_RETRIES = 3
const RATE_LIMIT_WAIT_MS = 60_000

type Phase = 'generating-structure' | 'reviewing-structure' | 'generating-chapters' | 'done' | 'error'

interface PageState {
  phase: Phase
  structure: BookStructure | null
  rateLimitCountdown: number
  retryCount: number
}

async function readSSEStream(
  response: Response,
  onChunk: (text: string) => void,
  signal: AbortSignal
): Promise<{ done?: unknown; error?: string }> {
  const reader = response.body?.getReader()
  if (!reader) return { error: 'Stream não disponível' }

  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      if (signal.aborted) return { error: 'Abortado' }

      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const json = line.slice(6).trim()
        if (!json) continue

        try {
          const event = JSON.parse(json) as { type: string; text?: string; structure?: unknown; message?: string; wordCount?: number }

          if (event.type === 'chunk' && event.text) {
            onChunk(event.text)
          } else if (event.type === 'done') {
            return { done: event.structure ?? event.wordCount }
          } else if (event.type === 'error') {
            return { error: event.message ?? 'Erro desconhecido' }
          }
        } catch {
          // skip malformed SSE line
        }
      }
    }
    return { done: true }
  } finally {
    reader.releaseLock()
  }
}

export default function GeneratePage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = use(params)
  const router = useRouter()

  const generationStore = useGenerationStore()
  const draftContent = useBookStore((s) => s.draftContent)
  const draftConfig = useBookStore((s) => s.draftConfig)

  const [pageState, setPageState] = useState<PageState>({
    phase: 'generating-structure',
    structure: null,
    rateLimitCountdown: 0,
    retryCount: 0,
  })

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function clearTimers() {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    if (countdownRef.current) clearInterval(countdownRef.current)
  }

  const generateStructure = useCallback(async () => {
    generationStore.startGeneration()
    generationStore.setStep('analyzing')

    // Setup global timeout
    timeoutRef.current = setTimeout(() => {
      generationStore.abortGeneration()
      toast.error('A geração demorou demais. Tente novamente.')
      setPageState((prev) => ({ ...prev, phase: 'error' }))
    }, GENERATION_TIMEOUT_MS)

    try {
      // Brief analyzing phase
      await new Promise<void>((r) => setTimeout(r, 800))
      generationStore.setStep('structure')

      const userContent = draftContent?.text ?? draftContent?.transcription ?? draftContent?.extractedContent ?? ''
      const config = {
        title: draftConfig.writingStyle ?? 'Meu Livro',
        tone: draftConfig.tone as 'formal' | 'informal' | 'technical' | 'literary' | 'didactic' | undefined,
        targetAudience: draftConfig.targetAudience,
        language: 'pt-BR',
      }

      const abortSignal = generationStore.abortController?.signal ?? new AbortController().signal

      let response: Response
      try {
        response = await fetch('/api/generate-structure', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookId, userContent, config }),
          signal: abortSignal,
        })
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return
        throw err
      }

      if (response.status === 429) {
        const retryCount = pageState.retryCount + 1
        if (retryCount > MAX_RATE_LIMIT_RETRIES) {
          toast.error('Limite de taxa excedido. Tente novamente em alguns minutos.')
          setPageState((prev) => ({ ...prev, phase: 'error' }))
          return
        }

        // Countdown and retry
        let seconds = RATE_LIMIT_WAIT_MS / 1000
        setPageState((prev) => ({
          ...prev,
          rateLimitCountdown: seconds,
          retryCount,
        }))

        toast.warning(`Limite de taxa atingido. Tentando novamente em ${seconds}s...`)

        countdownRef.current = setInterval(() => {
          seconds -= 1
          setPageState((prev) => ({ ...prev, rateLimitCountdown: seconds }))
          if (seconds <= 0) {
            clearInterval(countdownRef.current!)
            generateStructure()
          }
        }, 1000)
        return
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Erro desconhecido' })) as { error?: string }
        throw new Error(errorData.error ?? `HTTP ${response.status}`)
      }

      const result = await readSSEStream(
        response,
        (chunk) => generationStore.appendToBuffer(chunk),
        abortSignal
      )

      clearTimers()

      if (result.error) {
        if (result.error === 'Abortado') return
        throw new Error(result.error)
      }

      const structure = result.done as BookStructure
      if (!structure || !structure.chapters) {
        throw new Error('Estrutura inválida retornada')
      }

      setPageState((prev) => ({
        ...prev,
        phase: 'reviewing-structure',
        structure,
      }))
    } catch (err) {
      clearTimers()
      const message = err instanceof Error ? err.message : 'Erro ao gerar estrutura'
      generationStore.setError(message)
      toast.error(message)
      setPageState((prev) => ({ ...prev, phase: 'error' }))
    }
  }, [bookId, draftContent, draftConfig, pageState.retryCount, generationStore])

  const generateChapters = useCallback(async (structure: BookStructure) => {
    generationStore.setStep('chapters', 0, structure.chapters.length)

    let previousSummary: string | undefined

    for (let i = 0; i < structure.chapters.length; i++) {
      const chapter = structure.chapters[i]

      // Check if aborted
      if (generationStore.status === 'aborted') {
        toast.info('Geração cancelada.')
        return
      }

      generationStore.setStep('chapters', i, structure.chapters.length)
      generationStore.clearBuffer()

      const abortSignal = generationStore.abortController?.signal ?? new AbortController().signal

      let retryCount = 0
      let success = false

      while (!success && retryCount <= MAX_RATE_LIMIT_RETRIES) {
        try {
          let response: Response
          try {
            response = await fetch('/api/generate-chapter', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                bookId,
                chapterIndex: i,
                chapterTitle: chapter.title,
                previousSummary,
              }),
              signal: abortSignal,
            })
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') return
            throw err
          }

          if (response.status === 429) {
            retryCount++
            if (retryCount > MAX_RATE_LIMIT_RETRIES) {
              toast.error('Limite de taxa excedido. Geração interrompida.')
              generationStore.setError('Limite de taxa')
              setPageState((prev) => ({ ...prev, phase: 'error' }))
              return
            }

            let seconds = RATE_LIMIT_WAIT_MS / 1000
            setPageState((prev) => ({ ...prev, rateLimitCountdown: seconds }))
            toast.warning(`Limite de taxa. Aguardando ${seconds}s (tentativa ${retryCount}/${MAX_RATE_LIMIT_RETRIES})...`)

            await new Promise<void>((resolve) => {
              countdownRef.current = setInterval(() => {
                seconds -= 1
                setPageState((prev) => ({ ...prev, rateLimitCountdown: seconds }))
                if (seconds <= 0) {
                  clearInterval(countdownRef.current!)
                  setPageState((prev) => ({ ...prev, rateLimitCountdown: 0 }))
                  resolve()
                }
              }, 1000)
            })
            continue
          }

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Erro desconhecido' })) as { error?: string }
            throw new Error(errorData.error ?? `HTTP ${response.status}`)
          }

          const result = await readSSEStream(
            response,
            (chunk) => generationStore.appendToBuffer(chunk),
            abortSignal
          )

          if (result.error) {
            if (result.error === 'Abortado') return
            throw new Error(result.error)
          }

          // Use chapter summary as context for next chapter
          previousSummary = chapter.summary ?? undefined
          success = true
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return
          const message = err instanceof Error ? err.message : 'Erro ao gerar capítulo'
          console.error(`[generate chapter ${i + 1}]`, message)
          // Continue to next chapter even if one fails (preserve what's been generated)
          toast.error(`Erro no capítulo ${i + 1}: ${message}. Continuando...`)
          success = true // skip retrying for non-rate-limit errors
        }
      }
    }

    // Done
    generationStore.setStep('reviewing')
    await new Promise<void>((r) => setTimeout(r, 500))
    generationStore.setStep('done')
    setPageState((prev) => ({ ...prev, phase: 'done' }))
    toast.success('Livro gerado com sucesso!')
  }, [bookId, generationStore])

  function handleStructureConfirm(structure: BookStructure) {
    setPageState((prev) => ({
      ...prev,
      phase: 'generating-chapters',
      structure,
    }))
  }

  function handleRetry() {
    generationStore.resetGeneration()
    setPageState({
      phase: 'generating-structure',
      structure: null,
      rateLimitCountdown: 0,
      retryCount: 0,
    })
  }

  // Start generation on mount
  useEffect(() => {
    generateStructure()
    return () => {
      clearTimers()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Start chapter generation when phase changes
  useEffect(() => {
    if (pageState.phase === 'generating-chapters' && pageState.structure) {
      generateChapters(pageState.structure)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageState.phase])

  // Navigate to editor when done
  useEffect(() => {
    if (pageState.phase === 'done') {
      const timer = setTimeout(() => {
        router.push(`/book/${bookId}/editor`)
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [pageState.phase, bookId, router])

  const status = generationStore.status

  return (
    <main className="flex flex-col min-h-screen bg-[#0F0F14]">
      {/* Header */}
      <header className="border-b border-[#2A2A3E] bg-[#12121A] px-6 py-4 flex items-center gap-2.5">
        <div className="h-8 w-8 rounded-lg bg-amber-500/15 flex items-center justify-center">
          <BookOpen className="h-4 w-4 text-amber-400" />
        </div>
        <span className="text-[#F0EEF8] text-lg font-semibold tracking-tight">
          BookCraft AI
        </span>
      </header>

      <div className="flex-1 px-6 py-10 max-w-2xl mx-auto w-full">
        {/* Rate limit countdown */}
        {pageState.rateLimitCountdown > 0 && (
          <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
            <p className="text-amber-400 text-sm">
              Limite de taxa atingido. Tentando novamente em{' '}
              <span className="font-mono font-bold">{pageState.rateLimitCountdown}s</span>...
            </p>
          </div>
        )}

        {/* Generating structure */}
        {(pageState.phase === 'generating-structure' ||
          (status !== 'idle' && status !== 'aborted' && status !== 'error' && pageState.phase === 'generating-chapters')) && (
          <div className="space-y-6">
            <div>
              <h1 className="text-[#F0EEF8] text-2xl font-bold mb-2">Gerando seu livro</h1>
              <p className="text-[#A8A4C0] text-sm">
                Aguarde enquanto a IA cria seu livro. Isso pode levar alguns minutos.
              </p>
            </div>
            <GenerationProgress />
          </div>
        )}

        {/* Structure review */}
        {pageState.phase === 'reviewing-structure' && pageState.structure && (
          <div className="space-y-6">
            <div>
              <h1 className="text-[#F0EEF8] text-2xl font-bold mb-2">Revise o índice</h1>
              <p className="text-[#A8A4C0] text-sm">
                A IA criou a estrutura do seu livro. Revise e ajuste antes de gerar o conteúdo completo.
              </p>
            </div>
            <StructureEditor
              initialStructure={pageState.structure}
              onConfirm={handleStructureConfirm}
            />
          </div>
        )}

        {/* Done */}
        {pageState.phase === 'done' && (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="h-16 w-16 rounded-full bg-amber-500/20 flex items-center justify-center">
              <BookOpen className="h-8 w-8 text-amber-400" />
            </div>
            <div>
              <h1 className="text-[#F0EEF8] text-2xl font-bold mb-2">Livro gerado!</h1>
              <p className="text-[#A8A4C0] text-sm">Redirecionando para o editor...</p>
            </div>
          </div>
        )}

        {/* Error / Aborted */}
        {(pageState.phase === 'error' || status === 'aborted') && (
          <div className="flex flex-col items-center gap-6 py-12 text-center">
            <div>
              <h1 className="text-[#F0EEF8] text-xl font-bold mb-2">
                {status === 'aborted' ? 'Geração cancelada' : 'Erro na geração'}
              </h1>
              <p className="text-[#A8A4C0] text-sm">
                {status === 'aborted'
                  ? 'Você cancelou a geração. Os capítulos já gerados foram preservados.'
                  : 'Ocorreu um erro durante a geração. Tente novamente.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="flex items-center gap-2 rounded-xl bg-amber-500 text-[#0F0F14] font-semibold text-sm py-3 px-6 transition-opacity hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Tentar novamente
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
