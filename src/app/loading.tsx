import { BookOpen } from 'lucide-react'

export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <div className="relative">
        <BookOpen className="h-10 w-10 text-primary animate-pulse" />
      </div>
      <p className="text-sm text-muted-foreground">Carregando...</p>
    </div>
  )
}
