'use client'
import { useGenerationStore } from '@/stores/generationStore'

export function StreamingCursor() {
  const status = useGenerationStore((s) => s.status)

  const visible = status === 'chapters' || status === 'structure'

  if (!visible) return null

  return (
    <span
      className="inline-block w-[2px] h-[1em] bg-[#FFC300] align-middle ml-0.5 animate-blink"
      aria-hidden="true"
      style={{
        animation: 'blink 500ms step-end infinite',
      }}
    />
  )
}
