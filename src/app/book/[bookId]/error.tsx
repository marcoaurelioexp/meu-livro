'use client'

interface BookErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function BookError({ error, reset }: BookErrorProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 px-4 bg-[#0D0D14]">
      <div className="text-center max-w-md">
        <h2 className="text-xl font-semibold text-red-400 mb-2">Algo deu errado</h2>
        <p className="text-zinc-400 text-sm mb-1">{error.message}</p>
        {error.digest && (
          <p className="text-zinc-600 text-xs font-mono">ID: {error.digest}</p>
        )}
      </div>
      <button
        onClick={reset}
        className="px-4 py-2 bg-amber-400 text-black font-medium rounded-lg hover:bg-amber-300 transition-colors focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none"
      >
        Tentar novamente
      </button>
    </div>
  )
}
