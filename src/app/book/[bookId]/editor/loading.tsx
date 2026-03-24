import { Skeleton } from '@/components/ui/Skeleton'

export default function EditorLoading() {
  return (
    <div className="flex h-screen bg-[#0D0D14] overflow-hidden">
      {/* Sidebar skeleton */}
      <aside className="w-64 flex-shrink-0 border-r border-[#2A2A3E] p-4 space-y-3">
        <Skeleton className="h-5 w-32" />
        <div className="space-y-2 pt-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
        <div className="pt-4">
          <Skeleton className="h-4 w-24" />
        </div>
      </aside>

      {/* Main editor area skeleton */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar skeleton */}
        <div className="border-b border-[#2A2A3E] px-4 py-2 flex gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-8" />
          ))}
        </div>

        {/* Content skeleton */}
        <div className="flex-1 p-8 max-w-3xl mx-auto w-full space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="space-y-3 pt-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className={`h-4 ${i % 5 === 4 ? 'w-3/4' : 'w-full'}`} />
            ))}
          </div>
          <div className="space-y-3 pt-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className={`h-4 ${i % 4 === 3 ? 'w-2/3' : 'w-full'}`} />
            ))}
          </div>
        </div>
      </main>

      {/* Right panel skeleton */}
      <aside className="w-72 flex-shrink-0 border-l border-[#2A2A3E] p-4 space-y-4 hidden lg:block">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-5 w-24" />
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      </aside>
    </div>
  )
}
