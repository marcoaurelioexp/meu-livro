'use client'
import { useState } from 'react'

export interface BookFormat {
  id: string
  label: string
  description: string
  widthMm: number
  heightMm: number
  custom?: boolean
}

const PRESET_FORMATS: BookFormat[] = [
  {
    id: 'a5',
    label: 'A5',
    description: 'Padrao editorial brasileiro',
    widthMm: 148,
    heightMm: 210,
  },
  {
    id: '14x21',
    label: '14 x 21 cm',
    description: 'Literatura nacional',
    widthMm: 140,
    heightMm: 210,
  },
  {
    id: 'a4',
    label: 'A4',
    description: 'Tecnico/Academico',
    widthMm: 210,
    heightMm: 297,
  },
  {
    id: 'pocket',
    label: 'Pocket',
    description: 'Leitura casual',
    widthMm: 105,
    heightMm: 148,
  },
  {
    id: 'custom',
    label: 'Personalizado',
    description: 'Defina sua propria dimensao',
    widthMm: 0,
    heightMm: 0,
    custom: true,
  },
]

interface FormatSelectorProps {
  value: string
  onChange: (formatId: string) => void
}

export function FormatSelector({ value, onChange }: FormatSelectorProps) {
  const [customW, setCustomW] = useState(150)
  const [customH, setCustomH] = useState(220)

  const selected = PRESET_FORMATS.find((f) => f.id === value) ?? PRESET_FORMATS[0]

  // Preview scale — max width 80px
  const PREVIEW_MAX = 70
  const previewW =
    selected.custom
      ? Math.round((customW / Math.max(customW, customH)) * PREVIEW_MAX)
      : Math.round((selected.widthMm / Math.max(selected.widthMm, selected.heightMm)) * PREVIEW_MAX)
  const previewH =
    selected.custom
      ? Math.round((customH / Math.max(customW, customH)) * PREVIEW_MAX)
      : Math.round((selected.heightMm / Math.max(selected.widthMm, selected.heightMm)) * PREVIEW_MAX)

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
        {PRESET_FORMATS.map((format) => {
          const isActive = value === format.id
          return (
            <button
              key={format.id}
              type="button"
              onClick={() => onChange(format.id)}
              className={[
                'flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-all',
                isActive
                  ? 'border-amber-400/70 bg-amber-500/10'
                  : 'border-[#3A3A58] bg-[#16161E] hover:border-[#5A5A7A] hover:bg-[#1E1E2C]',
              ].join(' ')}
            >
              {/* Mini page preview */}
              {!format.custom ? (
                <div
                  className={[
                    'border rounded flex items-center justify-center',
                    isActive ? 'border-amber-400/50 bg-amber-500/10' : 'border-[#3A3A58] bg-[#1E1E2C]',
                  ].join(' ')}
                  style={{
                    width: Math.round(
                      (format.widthMm / Math.max(format.widthMm, format.heightMm)) * 40
                    ),
                    height: Math.round(
                      (format.heightMm / Math.max(format.widthMm, format.heightMm)) * 40
                    ),
                    minWidth: 20,
                    minHeight: 28,
                  }}
                />
              ) : (
                <div className="h-10 w-8 border border-dashed border-[#3A3A58] rounded" />
              )}
              <div>
                <p
                  className={[
                    'text-xs font-semibold',
                    isActive ? 'text-amber-400' : 'text-[#F0EEF8]',
                  ].join(' ')}
                >
                  {format.label}
                </p>
                <p className="text-[#6B667E] text-[10px] leading-tight mt-0.5">
                  {format.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Custom inputs */}
      {value === 'custom' && (
        <div className="flex gap-4 mt-2">
          <div className="flex-1">
            <label className="block text-[#A8A4C0] text-xs mb-1.5">Largura (mm)</label>
            <input
              type="number"
              value={customW}
              onChange={(e) => setCustomW(Number(e.target.value))}
              min={80}
              max={300}
              className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[#A8A4C0] text-xs mb-1.5">Altura (mm)</label>
            <input
              type="number"
              value={customH}
              onChange={(e) => setCustomH(Number(e.target.value))}
              min={100}
              max={420}
              className="w-full rounded-lg border border-[#3A3A58] bg-[#16161E] text-[#F0EEF8] text-sm px-3 py-2 outline-none focus:border-amber-400/60"
            />
          </div>
        </div>
      )}

      {/* Preview */}
      <div className="mt-4 flex items-center gap-4 p-4 rounded-xl bg-[#16161E] border border-[#2A2A3E]">
        <div
          className="border border-amber-400/40 bg-amber-500/5 rounded flex-shrink-0"
          style={{ width: previewW, height: previewH }}
        />
        <div>
          <p className="text-[#F0EEF8] text-sm font-medium">
            {selected.label}
            {selected.custom ? ` (${customW} x ${customH} mm)` : ` (${selected.widthMm} x ${selected.heightMm} mm)`}
          </p>
          <p className="text-[#6B667E] text-xs mt-0.5">{selected.description}</p>
        </div>
      </div>
    </div>
  )
}
