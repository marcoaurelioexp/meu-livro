'use client'
import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { ABNT_DEFAULTS, type AbntConfig } from '@/lib/abnt'

// Re-export for consumers that import AbntConfig from this module
export type { AbntConfig }

// Default ABNT config for convenience — includes all required AbntConfig fields
export const DEFAULT_ABNT: AbntConfig & { enabled: boolean; autoSummary: boolean } = {
  ...ABNT_DEFAULTS,
  enabled: false,
  autoSummary: true,
}

interface AbntSettingsProps {
  value: Partial<AbntConfig> & { enabled?: boolean; autoSummary?: boolean; author?: string; subtitle?: string; publisher?: string; city?: string; edition?: string }
  onChange: (config: Partial<AbntConfig> & { enabled?: boolean; autoSummary?: boolean; author?: string; subtitle?: string; publisher?: string; city?: string; edition?: string }) => void
}

function NumInput({
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  suffix?: string
}) {
  return (
    <div>
      <label className="block text-[#A8A4C0] text-xs mb-1.5">{label}</label>
      <div className="relative">
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          min={min}
          max={max}
          step={step ?? 0.5}
          className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60 pr-10"
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B667E] text-xs pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  )
}

export function AbntSettings({ value, onChange }: AbntSettingsProps) {
  const [expanded, setExpanded] = useState(false)
  const [customSpacing, setCustomSpacing] = useState(false)

  const enabled = value.enabled ?? false
  const marginTop = value.marginTop ?? 20
  const marginBottom = value.marginBottom ?? 20
  const marginInner = value.marginInner ?? 30
  const marginOuter = value.marginOuter ?? 20
  const fontFamily = value.fontFamily ?? 'times'
  const fontSize = value.fontSize ?? 12
  const lineSpacing = value.lineSpacing ?? 1.5
  const paragraphIndent = value.paragraphIndent ?? 12.5
  const pageNumbers = value.pageNumbers ?? true
  const pageNumberPosition = value.pageNumberPosition ?? 'top-outer'
  const autoSummary = value.autoSummary ?? true
  const author = value.author ?? ''
  const subtitle = value.subtitle ?? ''
  const publisher = value.publisher ?? ''
  const city = value.city ?? ''
  const edition = value.edition ?? ''

  function update(partial: Partial<typeof value>) {
    onChange({ ...value, ...partial })
  }

  function handleSpacingChange(val: string) {
    if (val === 'custom') {
      setCustomSpacing(true)
      return
    }
    setCustomSpacing(false)
    update({ lineSpacing: Number(val) })
  }

  const spacingValue = customSpacing ? 'custom' : [1, 1.5, 2].includes(lineSpacing) ? String(lineSpacing) : 'custom'

  return (
    <div className="rounded-xl border border-[#3A3A58] bg-[#16161E] overflow-hidden">
      {/* Toggle header */}
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-3">
          <div>
            <p className="text-[#F0EEF8] text-sm font-medium">Normas ABNT</p>
            <p className="text-[#6B667E] text-xs mt-0.5">
              Configuracoes para trabalhos academicos e tecnicos
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* ABNT enable toggle */}
          <button
            type="button"
            onClick={() => update({ enabled: !enabled })}
            className={[
              'relative h-6 w-11 rounded-full transition-colors flex-shrink-0',
              enabled ? 'bg-amber-500' : 'bg-[#3A3A58]',
            ].join(' ')}
            aria-label="Aplicar normas ABNT"
          >
            <span
              className={[
                'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                enabled ? 'translate-x-5' : 'translate-x-0.5',
              ].join(' ')}
            />
          </button>
          {/* Expand toggle */}
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="text-[#6B667E] hover:text-[#A8A4C0] transition-colors p-1"
            aria-label={expanded ? 'Recolher configuracoes ABNT' : 'Expandir configuracoes ABNT'}
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Expanded settings */}
      {expanded && (
        <div
          className={[
            'border-t border-[#2A2A3E] px-4 pb-5 pt-4 space-y-5',
            !enabled ? 'opacity-50 pointer-events-none' : '',
          ].join(' ')}
        >
          {/* Margins */}
          <div>
            <p className="text-[#A8A4C0] text-xs font-medium uppercase tracking-wide mb-3">
              Margens (mm)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <NumInput
                label="Superior"
                value={marginTop}
                onChange={(v) => update({ marginTop: v })}
                min={10}
                max={50}
                step={0.1}
                suffix="mm"
              />
              <NumInput
                label="Inferior"
                value={marginBottom}
                onChange={(v) => update({ marginBottom: v })}
                min={10}
                max={50}
                step={0.1}
                suffix="mm"
              />
              <NumInput
                label="Interna (encadernacao)"
                value={marginInner}
                onChange={(v) => update({ marginInner: v })}
                min={10}
                max={60}
                step={0.1}
                suffix="mm"
              />
              <NumInput
                label="Externa"
                value={marginOuter}
                onChange={(v) => update({ marginOuter: v })}
                min={10}
                max={50}
                step={0.1}
                suffix="mm"
              />
            </div>
          </div>

          {/* Font */}
          <div>
            <p className="text-[#A8A4C0] text-xs font-medium uppercase tracking-wide mb-3">
              Tipografia
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="abnt-font-family" className="block text-[#A8A4C0] text-xs mb-1.5">Fonte</label>
                <select
                  id="abnt-font-family"
                  value={fontFamily}
                  onChange={(e) =>
                    update({ fontFamily: e.target.value as AbntConfig['fontFamily'] })
                  }
                  className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60"
                >
                  <option value="times">Times New Roman</option>
                  <option value="arial">Arial</option>
                  <option value="calibri">Calibri</option>
                </select>
              </div>
              <NumInput
                label="Tamanho"
                value={fontSize}
                onChange={(v) => update({ fontSize: v })}
                min={8}
                max={18}
                step={1}
                suffix="pt"
              />
            </div>
          </div>

          {/* Spacing */}
          <div>
            <p className="text-[#A8A4C0] text-xs font-medium uppercase tracking-wide mb-3">
              Espacamento entre linhas
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="abnt-line-spacing" className="block text-[#A8A4C0] text-xs mb-1.5">Espacamento</label>
                <select
                  id="abnt-line-spacing"
                  value={spacingValue}
                  onChange={(e) => handleSpacingChange(e.target.value)}
                  className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60"
                >
                  <option value="1">1.0 (simples)</option>
                  <option value="1.5">1.5 (padrao ABNT)</option>
                  <option value="2">2.0 (duplo)</option>
                  <option value="custom">Personalizado</option>
                </select>
              </div>
              {(customSpacing || spacingValue === 'custom') && (
                <NumInput
                  label="Valor personalizado"
                  value={lineSpacing}
                  onChange={(v) => update({ lineSpacing: v })}
                  min={1}
                  max={3}
                  step={0.1}
                />
              )}
              {!customSpacing && spacingValue !== 'custom' && (
                <div className="flex items-end pb-2">
                  <p className="text-[#6B667E] text-xs">Citacoes: 1.0 (fixo por norma)</p>
                </div>
              )}
            </div>
          </div>

          {/* Paragraph indent */}
          <div>
            <p className="text-[#A8A4C0] text-xs font-medium uppercase tracking-wide mb-3">
              Recuo de paragrafo
            </p>
            <div className="grid grid-cols-2 gap-3">
              <NumInput
                label="Recuo (mm)"
                value={paragraphIndent}
                onChange={(v) => update({ paragraphIndent: v })}
                min={0}
                max={30}
                step={0.1}
                suffix="mm"
              />
              <div className="flex items-end pb-2">
                <p className="text-[#6B667E] text-xs">Padrao ABNT: 12.5mm</p>
              </div>
            </div>
          </div>

          {/* Page numbers */}
          <div>
            <p className="text-[#A8A4C0] text-xs font-medium uppercase tracking-wide mb-3">
              Numeracao de paginas
            </p>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={pageNumbers}
                  onChange={(e) => update({ pageNumbers: e.target.checked })}
                  className="h-4 w-4 rounded border-[#3A3A58] bg-[#16161E] accent-amber-500"
                />
                <div>
                  <p className="text-[#F0EEF8] text-sm">Exibir numeracao de paginas</p>
                  <p className="text-[#6B667E] text-xs">Inserir numero de pagina no documento</p>
                </div>
              </label>
              {pageNumbers && (
                <div>
                  <label htmlFor="abnt-page-pos" className="block text-[#A8A4C0] text-xs mb-1.5">Posicao</label>
                  <select
                    id="abnt-page-pos"
                    value={pageNumberPosition}
                    onChange={(e) =>
                      update({ pageNumberPosition: e.target.value as AbntConfig['pageNumberPosition'] })
                    }
                    className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60"
                  >
                    <option value="top-outer">Superior externo</option>
                    <option value="bottom-center">Inferior centro</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Auto summary */}
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={autoSummary}
                onChange={(e) => update({ autoSummary: e.target.checked })}
                className="h-4 w-4 rounded border-[#3A3A58] bg-[#16161E] accent-amber-500"
              />
              <div>
                <p className="text-[#F0EEF8] text-sm">Sumario automatico</p>
                <p className="text-[#6B667E] text-xs">Gerar sumario baseado nos titulos dos capitulos</p>
              </div>
            </label>
          </div>

          {/* Metadados da folha de rosto */}
          <div>
            <p className="text-[#A8A4C0] text-xs font-medium uppercase tracking-wide mb-3">
              Metadados do livro
            </p>
            <div className="space-y-3">
              <div>
                <label htmlFor="abnt-author" className="block text-[#A8A4C0] text-xs mb-1.5">
                  Autor
                </label>
                <input
                  id="abnt-author"
                  type="text"
                  value={author}
                  onChange={(e) => update({ author: e.target.value })}
                  placeholder="Nome do autor"
                  maxLength={200}
                  className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60 placeholder-[#6B667E]"
                />
              </div>
              <div>
                <label htmlFor="abnt-subtitle" className="block text-[#A8A4C0] text-xs mb-1.5">
                  Subtitulo
                </label>
                <input
                  id="abnt-subtitle"
                  type="text"
                  value={subtitle}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  placeholder="Subtitulo do livro (opcional)"
                  maxLength={300}
                  className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60 placeholder-[#6B667E]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="abnt-publisher" className="block text-[#A8A4C0] text-xs mb-1.5">
                    Editora
                  </label>
                  <input
                    id="abnt-publisher"
                    type="text"
                    value={publisher}
                    onChange={(e) => update({ publisher: e.target.value })}
                    placeholder="Edicao do Autor"
                    maxLength={200}
                    className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60 placeholder-[#6B667E]"
                  />
                </div>
                <div>
                  <label htmlFor="abnt-city" className="block text-[#A8A4C0] text-xs mb-1.5">
                    Cidade
                  </label>
                  <input
                    id="abnt-city"
                    type="text"
                    value={city}
                    onChange={(e) => update({ city: e.target.value })}
                    placeholder="Sao Paulo"
                    maxLength={100}
                    className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60 placeholder-[#6B667E]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="abnt-edition" className="block text-[#A8A4C0] text-xs mb-1.5">
                  Edicao
                </label>
                <input
                  id="abnt-edition"
                  type="text"
                  value={edition}
                  onChange={(e) => update({ edition: e.target.value })}
                  placeholder="1. ed."
                  maxLength={50}
                  className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60 placeholder-[#6B667E]"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
