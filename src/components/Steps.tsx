import { useEffect, useState } from 'react'
import { Icon } from './ui'

/** 뒷단 처리 과정을 단계별로 보여 준다. 목업이라 단계마다 짧게 기다린다. */
export function Steps({ steps, done, onDone }: { steps: string[]; done: boolean; onDone: () => void }) {
  const [n, setN] = useState(done ? steps.length : 0)
  const [open, setOpen] = useState(!done)

  useEffect(() => {
    if (done) return
    if (n >= steps.length) {
      const t = setTimeout(() => { onDone(); setOpen(false) }, 250)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setN((x) => x + 1), 450)
    return () => clearTimeout(t)
  }, [n, done, steps.length, onDone])

  if (done && !open) {
    return (
      <button onClick={() => setOpen(true)} className="mb-3 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
        <Icon name="check" className="h-3.5 w-3.5" /> 처리 과정 {steps.length}단계 보기
      </button>
    )
  }
  return (
    <ul className="mb-3 space-y-1.5" onClick={() => done && setOpen(false)}>
      {steps.map((s, i) => {
        const state = i < n || done ? 'done' : i === n ? 'run' : 'wait'
        return (
          <li key={s} className={`flex items-center gap-2 text-xs ${state === 'wait' ? 'text-slate-300' : 'text-slate-600'}`}>
            {state === 'done' && <Icon name="check" className="h-3.5 w-3.5 text-emerald-600" />}
            {state === 'run' && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />}
            {state === 'wait' && <span className="h-3.5 w-3.5 rounded-full border border-slate-300" />}
            {s}
          </li>
        )
      })}
    </ul>
  )
}
