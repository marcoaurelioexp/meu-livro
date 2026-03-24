// ─── ABNT book format configuration ──────────────────────────────────────────

export interface AbntConfig {
  format: 'a5' | 'a4' | '14x21' | 'pocket' | 'custom'
  marginTop: number     // em mm
  marginBottom: number  // em mm
  marginInner: number   // margem interna (encadernação), em mm
  marginOuter: number   // em mm
  fontFamily: 'times' | 'arial' | 'calibri'
  fontSize: number      // em pt
  lineSpacing: number   // 1.0, 1.5, 2.0
  paragraphIndent: number // em mm
  pageNumbers: boolean
  pageNumberPosition: 'top-outer' | 'bottom-center'
  // Metadados da folha de rosto
  author?: string
  subtitle?: string
  publisher?: string
  city?: string
  edition?: string
}

export const BOOK_FORMATS = {
  a5: { width: 148, height: 210, label: 'A5 (148×210mm)' },
  a4: { width: 210, height: 297, label: 'A4 (210×297mm)' },
  '14x21': { width: 140, height: 210, label: '14×21cm' },
  pocket: { width: 108, height: 174, label: 'Pocket (108×174mm)' },
} as const

export const ABNT_DEFAULTS: AbntConfig = {
  format: 'a5',
  marginTop: 20,
  marginBottom: 20,
  marginInner: 30,
  marginOuter: 20,
  fontFamily: 'times',
  fontSize: 12,
  lineSpacing: 1.5,
  paragraphIndent: 12.5,
  pageNumbers: true,
  pageNumberPosition: 'top-outer',
}

/**
 * Returns AbntConfig from book config JSON field,
 * merging with defaults for any missing fields.
 */
export function getAbntConfig(bookConfig: Record<string, unknown>): AbntConfig {
  const saved = bookConfig.abnt as Partial<AbntConfig> | undefined
  return { ...ABNT_DEFAULTS, ...saved }
}

/**
 * Converts mm to points (pt) — used for PDF/DOCX layout.
 * 1mm = 2.8346pt
 */
export function mmToPt(mm: number): number {
  return mm * 2.8346
}

/**
 * Returns page dimensions in pt for React PDF.
 */
export function getPageSizePt(config: AbntConfig): { width: number; height: number } {
  const format = BOOK_FORMATS[config.format as keyof typeof BOOK_FORMATS]
  if (!format) {
    // fallback to A5
    return { width: mmToPt(148), height: mmToPt(210) }
  }
  return { width: mmToPt(format.width), height: mmToPt(format.height) }
}
