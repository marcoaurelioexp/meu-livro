'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BookOpen, ChevronLeft, Mic, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useBookStore } from '@/stores/bookStore'
import { FileUploader } from '@/components/upload/FileUploader'

const CreateSchema = z.object({
  text: z
    .string()
    .min(10, 'Mínimo de 10 caracteres')
    .max(50000, 'Máximo de 50.000 caracteres'),
})

type CreateFormData = z.infer<typeof CreateSchema>

const AUDIO_ACCEPT = '.mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/x-m4a'
const AUDIO_MAX_MB = 25

export default function CreateBookPage() {
  const router = useRouter()
  const setDraftContent = useBookStore((s) => s.setDraftContent)
  const setDraftMode = useBookStore((s) => s.setDraftMode)

  const [useAudio, setUseAudio] = useState(false)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [transcription, setTranscription] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateFormData>({
    resolver: zodResolver(CreateSchema),
    defaultValues: { text: '' },
  })

  const textValue = watch('text')
  const charCount = textValue?.length ?? 0

  async function handleAudioUpload(file: File) {
    setAudioFile(file)
    setTranscription(null)

    // Transcribe immediately upon file selection
    setIsTranscribing(true)
    try {
      // We need a bookId to transcribe — store file for later transcription at config step
      // No bookId yet at this point, so we just store the file and transcribe later
      toast.info('Áudio selecionado. A transcrição será feita após configurar o livro.')
    } catch {
      toast.error('Erro ao processar áudio.')
    } finally {
      setIsTranscribing(false)
    }
  }

  function onSubmit(data: CreateFormData) {
    setDraftMode('create')
    setDraftContent({
      text: data.text,
      audioMeta: audioFile ? { name: audioFile.name, size: audioFile.size } : undefined,
      transcription: transcription ?? undefined,
    })
    router.push('/book/new/config')
  }

  // Merge transcription into text field when available
  function handleUseTranscription() {
    if (!transcription) return
    const current = textValue ?? ''
    const merged = current ? `${current}\n\n${transcription}` : transcription
    setValue('text', merged.slice(0, 50000))
    toast.success('Transcrição adicionada ao texto.')
  }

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
          className="inline-flex items-center gap-1.5 text-[#A8A4C0] text-sm hover:text-[#F0EEF8] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </Link>
      </header>

      {/* Content */}
      <div className="flex-1 px-6 py-10 max-w-2xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-[#F0EEF8] text-2xl font-bold mb-2">Criar livro do zero</h1>
          <p className="text-[#A8A4C0] text-sm">
            Escreva suas ideias, roteiro ou anotações. A IA vai estruturar e escrever seu livro.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Text area */}
          <div>
            <label className="block text-[#F0EEF8] text-sm font-medium mb-2">
              Suas ideias, roteiro, anotações...
            </label>
            <div className="relative">
              <textarea
                {...register('text')}
                placeholder="Ex: Quero escrever um livro sobre liderança para pequenos empreendedores. O livro deve abordar como tomar decisões sob pressão, como motivar equipes pequenas..."
                rows={10}
                className={[
                  'w-full rounded-xl border bg-[#16161E] text-[#F0EEF8] text-sm placeholder:text-[#6B667E]',
                  'px-4 py-3 resize-none outline-none transition-colors',
                  errors.text
                    ? 'border-red-500/60 focus:border-red-500'
                    : 'border-[#3A3A58] focus:border-amber-400/60',
                ].join(' ')}
              />
              <div className="flex justify-between items-center mt-1.5">
                {errors.text ? (
                  <p className="text-red-400 text-xs">{errors.text.message}</p>
                ) : (
                  <span />
                )}
                <span
                  className={[
                    'text-xs',
                    charCount > 45000 ? 'text-red-400' : 'text-[#6B667E]',
                  ].join(' ')}
                >
                  {charCount.toLocaleString('pt-BR')}/50.000
                </span>
              </div>
            </div>
          </div>

          {/* Audio toggle */}
          <div className="rounded-xl border border-[#3A3A58] bg-[#16161E] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <Mic className="h-4 w-4 text-amber-400" />
                </div>
                <div>
                  <p className="text-[#F0EEF8] text-sm font-medium">Usar áudio + texto</p>
                  <p className="text-[#6B667E] text-xs">
                    Adicione uma gravação de áudio para complementar suas notas
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUseAudio(!useAudio)
                  if (useAudio) {
                    setAudioFile(null)
                    setTranscription(null)
                  }
                }}
                className={[
                  'relative h-6 w-11 rounded-full transition-colors flex-shrink-0',
                  useAudio ? 'bg-amber-500' : 'bg-[#3A3A58]',
                ].join(' ')}
                aria-label="Alternar uso de áudio"
              >
                <span
                  className={[
                    'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                    useAudio ? 'translate-x-5' : 'translate-x-0.5',
                  ].join(' ')}
                />
              </button>
            </div>

            {/* Audio uploader */}
            {useAudio && (
              <div className="mt-4 border-t border-[#2A2A3E] pt-4 space-y-3">
                <FileUploader
                  accept={AUDIO_ACCEPT}
                  maxSizeMB={AUDIO_MAX_MB}
                  onUpload={handleAudioUpload}
                  label="Arquivo de áudio"
                  hint="MP3, WAV, M4A"
                />

                {isTranscribing && (
                  <div className="flex items-center gap-2 text-amber-400 text-xs">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Transcrevendo áudio...
                  </div>
                )}

                {transcription && (
                  <div className="rounded-lg border border-[#3A3A58] bg-[#1E1E2C] p-3">
                    <p className="text-[#A8A4C0] text-xs font-medium mb-1">Transcrição:</p>
                    <p className="text-[#F0EEF8] text-xs leading-relaxed line-clamp-4">
                      {transcription}
                    </p>
                    <button
                      type="button"
                      onClick={handleUseTranscription}
                      className="mt-2 text-amber-400 text-xs hover:text-amber-300 transition-colors"
                    >
                      + Adicionar ao texto
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full rounded-xl bg-amber-500 text-[#0F0F14] font-semibold text-sm py-3 px-6 transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            Avançar para configurações
          </button>
        </form>
      </div>
    </main>
  )
}
