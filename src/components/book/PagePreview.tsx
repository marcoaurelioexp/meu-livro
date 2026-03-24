'use client'

import { BOOK_FORMATS, type AbntConfig } from '@/lib/abnt'

interface PagePreviewProps {
  format: string
  abntConfig: AbntConfig
}

const FONT_LABEL: Record<string, string> = {
  times: 'Times New Roman',
  arial: 'Arial',
  calibri: 'Calibri',
}

// Scale factor: preview ~140px wide max
const PREVIEW_WIDTH = 140

export function PagePreview({ format, abntConfig }: PagePreviewProps) {
  const bookFormat = BOOK_FORMATS[format as keyof typeof BOOK_FORMATS]

  // Fallback to A5 if format not found
  const width = bookFormat?.width ?? 148
  const height = bookFormat?.height ?? 210
  const label = bookFormat?.label ?? 'Formato personalizado'

  const scale = PREVIEW_WIDTH / width
  const previewH = Math.round(height * scale)

  // Convert mm margins to px at scale
  const mTop = Math.round(abntConfig.marginTop * scale)
  const mBottom = Math.round(abntConfig.marginBottom * scale)
  const mInner = Math.round(abntConfig.marginInner * scale)
  const mOuter = Math.round(abntConfig.marginOuter * scale)

  const fontLabel = FONT_LABEL[abntConfig.fontFamily] ?? abntConfig.fontFamily
  const fontStyle = abntConfig.fontFamily === 'times' ? 'serif' : 'sans-serif'

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-[#A8A4C0] text-xs font-medium uppercase tracking-wide">
        Preview da pagina
      </p>

      {/* Page rectangle */}
      <div
        className="relative bg-white border border-[#3A3A58] shadow-lg overflow-hidden"
        style={{ width: PREVIEW_WIDTH, height: previewH }}
        role="img"
        aria-label={`Preview do formato ${label}`}
      >
        {/* Margin lines — dashed */}
        <div
          className="absolute inset-0 border border-dashed border-amber-400/60 pointer-events-none"
          style={{
            top: mTop,
            bottom: mBottom,
            left: mInner,
            right: mOuter,
          }}
        />

        {/* Sample text content */}
        <div
          className="absolute overflow-hidden"
          style={{
            top: mTop + 2,
            bottom: mBottom + 2,
            left: mInner + 2,
            right: mOuter + 2,
            fontFamily: fontStyle,
            lineHeight: abntConfig.lineSpacing,
          }}
        >
          {/* Title line */}
          <div
            className="bg-zinc-300 rounded-sm mb-1"
            style={{ height: Math.max(2, Math.round(abntConfig.fontSize * scale * 1.2)), width: '70%' }}
          />
          {/* Body lines */}
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="bg-zinc-200 rounded-sm mb-0.5"
              style={{
                height: Math.max(1, Math.round(abntConfig.fontSize * scale * 0.9)),
                width: i % 3 === 2 ? '65%' : '100%',
                marginLeft: i === 0 ? Math.round(abntConfig.paragraphIndent * scale) : 0,
              }}
            />
          ))}
        </div>

        {/* Page number */}
        {abntConfig.pageNumbers && (
          <div
            className="absolute text-zinc-400"
            style={{
              fontSize: Math.max(4, Math.round(abntConfig.fontSize * scale * 0.7)),
              ...(abntConfig.pageNumberPosition === 'top-outer'
                ? { top: Math.round(mTop / 2), right: mOuter + 2 }
                : { bottom: Math.round(mBottom / 2), left: '50%', transform: 'translateX(-50%)' }),
            }}
          >
            1
          </div>
        )}
      </div>

      {/* Format info */}
      <div className="text-center space-y-1">
        <p className="text-[#F0EEF8] text-xs font-medium">{label}</p>
        <p className="text-[#6B667E] text-xs">
          {fontLabel} {abntConfig.fontSize}pt · {abntConfig.lineSpacing}x
        </p>
        <p className="text-[#6B667E] text-xs">
          Margens: {abntConfig.marginTop}/{abntConfig.marginBottom}/{abntConfig.marginInner}/{abntConfig.marginOuter}mm
        </p>
      </div>
    </div>
  )
}
