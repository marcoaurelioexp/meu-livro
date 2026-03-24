'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Log to error reporting service in production
    if (process.env.NODE_ENV === 'production') {
      console.error('[ErrorBoundary]', error)
    }
  }, [error])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="h-8 w-8 text-destructive" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Algo deu errado</h1>
          <p className="text-muted-foreground">
            Ocorreu um erro inesperado. Tente novamente ou recarregue a página.
          </p>
          {process.env.NODE_ENV === 'development' && error.message && (
            <p className="text-xs text-destructive font-mono mt-4 p-3 bg-destructive/10 rounded-lg text-left break-all">
              {error.message}
            </p>
          )}
        </div>

        <Button onClick={reset} variant="outline">
          Tentar novamente
        </Button>
      </div>
    </div>
  )
}
