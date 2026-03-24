// Nota: A configuração ocorre antes da criação do livro no banco.
// O livro é criado ao submeter este formulário, diferente do backlog original.
// Esta abordagem simplifica o fluxo: entrada → config → POST /api/books → generate
// (O backlog previa /book/[bookId]/config, mas o bookId só existe após o POST.)
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BookOpen, ChevronLeft, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useBookStore } from '@/stores/bookStore'
import { FormatSelector } from '@/components/book/FormatSelector'
import { AbntSettings, DEFAULT_ABNT } from '@/components/book/AbntSettings'
import type { AbntConfig } from '@/components/book/AbntSettings'

const ConfigSchema = z.object({
  title: z.string().min(1, 'Titulo e obrigatorio').max(200, 'Titulo muito longo'),
  writingStyle: z.string().min(1, 'Selecione um estilo'),
  tone: z.string().min(1, 'Selecione um tom'),
  languageType: z.string().min(1, 'Selecione o tipo de linguagem'),
  targetAudience: z.string().min(1, 'Selecione o publico-alvo'),
  ageRange: z.string().min(1, 'Selecione a faixa etaria'),
  estimatedLength: z.string().min(1, 'Selecione a extensao'),
})

type ConfigFormData = z.infer<typeof ConfigSchema>

const WRITING_STYLES = [
  { value: 'narrative', label: 'Narrativo' },
  { value: 'didactic', label: 'Didatico' },
  { value: 'technical', label: 'Tecnico' },
  { value: 'journalistic', label: 'Jornalistico' },
  { value: 'academic', label: 'Academico' },
  { value: 'literary', label: 'Literario' },
]

const TONES = [
  { value: 'formal', label: 'Formal' },
  { value: 'informal', label: 'Informal' },
  { value: 'inspirational', label: 'Inspirador' },
  { value: 'critical', label: 'Critico' },
  { value: 'humorous', label: 'Humoristico' },
  { value: 'educational', label: 'Educativo' },
]

const LANGUAGE_TYPES = [
  { value: 'simple', label: 'Simples e acessivel' },
  { value: 'technical', label: 'Tecnico e especializado' },
  { value: 'literary', label: 'Literario e rebuscado' },
  { value: 'colloquial', label: 'Coloquial e conversacional' },
]

const TARGET_AUDIENCES = [
  { value: 'general', label: 'Publico geral' },
  { value: 'students', label: 'Estudantes' },
  { value: 'professionals', label: 'Profissionais' },
  { value: 'academic', label: 'Academicos e pesquisadores' },
  { value: 'children', label: 'Criancas e jovens' },
]

const AGE_RANGES = [
  { value: '0-6', label: 'Primeira infancia (0-6 anos)' },
  { value: '7-12', label: 'Infancia (7-12 anos)' },
  { value: '13-17', label: 'Adolescencia (13-17 anos)' },
  { value: '18-35', label: 'Adulto jovem (18-35 anos)' },
  { value: '36-60', label: 'Adulto (36-60 anos)' },
  { value: '60+', label: 'Melhor idade (60+ anos)' },
]

const ESTIMATED_LENGTHS = [
  { value: 'short', label: 'Curto (50-100 paginas)' },
  { value: 'medium', label: 'Medio (100-200 paginas)' },
  { value: 'long', label: 'Longo (200-400 paginas)' },
  { value: 'extended', label: 'Extenso (400+ paginas)' },
]

function SelectField({
  label,
  name,
  options,
  register,
  error,
}: {
  label: string
  name: keyof ConfigFormData
  options: { value: string; label: string }[]
  register: ReturnType<typeof useForm<ConfigFormData>>['register']
  error?: string
}) {
  return (
    <div>
      <label className="block text-[#F0EEF8] text-sm font-medium mb-2">{label}</label>
      <select
        {...register(name)}
        className={[
          'w-full rounded-xl border bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2.5 outline-none transition-colors',
          error
            ? 'border-red-500/60 focus:border-red-500'
            : 'border-[#3A3A58] focus:border-amber-400/60',
        ].join(' ')}
      >
        <option value="">Selecione...</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  )
}

export default function ConfigPage() {
  const router = useRouter()
  const draftMode = useBookStore((s) => s.draftMode)
  const resetDraft = useBookStore((s) => s.resetDraft)

  const [selectedFormat, setSelectedFormat] = useState('a5')
  const [abntConfig, setAbntConfig] = useState<AbntConfig & { enabled: boolean; autoSummary: boolean }>(DEFAULT_ABNT)
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ConfigFormData>({
    resolver: zodResolver(ConfigSchema),
  })

  const mode = draftMode ?? 'create'

  async function onSubmit(data: ConfigFormData) {
    setSubmitting(true)
    try {
      const config = {
        writingStyle: data.writingStyle,
        tone: data.tone,
        languageType: data.languageType,
        targetAudience: data.targetAudience,
        ageRange: data.ageRange,
        estimatedLength: data.estimatedLength,
        format: selectedFormat,
        abntEnabled: abntConfig.enabled,
        abntSettings: abntConfig.enabled
          ? {
              marginTop: abntConfig.marginTop,
              marginBottom: abntConfig.marginBottom,
              marginInner: abntConfig.marginInner,
              marginOuter: abntConfig.marginOuter,
              fontFamily: abntConfig.fontFamily,
              fontSize: abntConfig.fontSize,
              lineSpacing: abntConfig.lineSpacing,
            }
          : undefined,
      }

      const response = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: data.title, mode, config }),
      })

      if (!response.ok) {
        const err = (await response.json()) as { error?: string }
        throw new Error(err.error ?? 'Erro ao criar livro')
      }

      const book = (await response.json()) as { id: string }
      resetDraft()
      toast.success('Livro criado com sucesso!')
      router.push(`/book/${book.id}/generate`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao criar livro'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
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
          href={mode === 'improve' ? '/book/improve' : '/book/new/create'}
          className="inline-flex items-center gap-1.5 text-[#A8A4C0] text-sm hover:text-[#F0EEF8] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </Link>
      </header>

      {/* Content */}
      <div className="flex-1 px-6 py-10 max-w-2xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-[#F0EEF8] text-2xl font-bold mb-2">Configurar seu livro</h1>
          <p className="text-[#A8A4C0] text-sm">
            Essas configuracoes orientam a IA na criacao do seu livro.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-[#F0EEF8] text-sm font-medium mb-2">
              Titulo do livro
            </label>
            <input
              {...register('title')}
              placeholder="Ex: Lideranca para Pequenos Empreendedores"
              className={[
                'w-full rounded-xl border bg-[#16161E] text-[#F0EEF8] text-sm px-4 py-2.5 outline-none transition-colors placeholder:text-[#6B667E]',
                errors.title
                  ? 'border-red-500/60 focus:border-red-500'
                  : 'border-[#3A3A58] focus:border-amber-400/60',
              ].join(' ')}
            />
            {errors.title && (
              <p className="text-red-400 text-xs mt-1">{errors.title.message}</p>
            )}
          </div>

          {/* Style & Tone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Estilo de escrita"
              name="writingStyle"
              options={WRITING_STYLES}
              register={register}
              error={errors.writingStyle?.message}
            />
            <SelectField
              label="Tom"
              name="tone"
              options={TONES}
              register={register}
              error={errors.tone?.message}
            />
          </div>

          {/* Language & Audience */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Tipo de linguagem"
              name="languageType"
              options={LANGUAGE_TYPES}
              register={register}
              error={errors.languageType?.message}
            />
            <SelectField
              label="Publico-alvo"
              name="targetAudience"
              options={TARGET_AUDIENCES}
              register={register}
              error={errors.targetAudience?.message}
            />
          </div>

          {/* Age & Length */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Faixa etaria"
              name="ageRange"
              options={AGE_RANGES}
              register={register}
              error={errors.ageRange?.message}
            />
            <SelectField
              label="Extensao estimada"
              name="estimatedLength"
              options={ESTIMATED_LENGTHS}
              register={register}
              error={errors.estimatedLength?.message}
            />
          </div>

          {/* Format selector */}
          <div>
            <label className="block text-[#F0EEF8] text-sm font-medium mb-3">
              Formato do livro
            </label>
            <FormatSelector value={selectedFormat} onChange={setSelectedFormat} />
          </div>

          {/* ABNT settings */}
          <AbntSettings
            value={abntConfig}
            onChange={(cfg) => setAbntConfig((prev) => ({ ...prev, ...cfg }) as typeof prev)}
          />

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-amber-500 text-[#0F0F14] font-semibold text-sm py-3 px-6 transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Criando livro...
              </>
            ) : (
              'Criar livro e iniciar geracao'
            )}
          </button>
        </form>
      </div>
    </main>
  )
}
