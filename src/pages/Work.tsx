import { useEffect } from 'react'
import { Composer } from '../components/Composer'
import { WorkCard } from '../components/WorkCard'
import { useStore } from '../store'

export function Work({ focusId, highlight }: { focusId?: string; highlight?: boolean }) {
  const { works, go } = useStore()

  useEffect(() => {
    if (!focusId) return
    const t = setTimeout(() => document.getElementById(focusId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    return () => clearTimeout(t)
  }, [focusId, works.length])

  const lastSearch = [...works].reverse().find((w) => w.kind === 'search')?.id

  return (
    <div className="flex min-h-screen flex-col">
      <div className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-3 pt-5 pb-44 md:px-6 md:pt-8 md:pb-40">
        {works.length === 0 && (
          <div className="pt-24 text-center text-sm text-slate-500">
            아직 요청이 없습니다. <button onClick={() => go({ name: 'home' })} className="text-brand-500 underline">홈</button>에서 시작하거나 아래 입력창을 쓰세요.
          </div>
        )}
        {works.map((w) => (
          <WorkCard key={w.id} work={w} latest={w.id === lastSearch} highlight={!!highlight && w.id === focusId} />
        ))}
      </div>
      <div className="fixed right-0 bottom-14 left-0 z-20 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent pt-6 pb-3 md:bottom-0 md:left-56 md:pt-8 md:pb-5">
        <div className="mx-auto max-w-6xl px-3 md:px-6"><Composer /></div>
      </div>
    </div>
  )
}
