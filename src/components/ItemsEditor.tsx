import { BASE_DATE } from '../data/base'
import type { ReactNode } from 'react'

export interface FieldDef<T> {
  key: keyof T & string
  label: string
  type?: 'text' | 'month' | 'monthOrNow' | 'select' | 'check'
  options?: string[]
  /** grid 열 너비 (1~4) */
  span?: 1 | 2 | 3 | 4
  placeholder?: string
}

/**
 * 경력 / 학력 / 자격증 / 교육처럼 여러 행을 가진 항목을 편집한다.
 * 행마다 작은 입력 폼으로 보여 주고, 확신도가 낮은 행은 노란색으로 표시한다.
 */
export function ItemsEditor<T extends object>({
  title,
  summary,
  items,
  fields,
  onChange,
  blank,
  warnRows = [],
  notes,
}: {
  title: string
  summary?: ReactNode
  items: T[]
  fields: FieldDef<T>[]
  onChange: (items: T[]) => void
  blank: () => T
  warnRows?: number[]
  notes?: ReactNode
}) {
  const set = (i: number, key: keyof T, v: unknown) => onChange(items.map((x, j) => (j === i ? { ...x, [key]: v } : x)))
  const input = 'w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs outline-none focus:border-brand-500'
  const span = { 1: 'col-span-1', 2: 'col-span-2', 3: 'col-span-2 sm:col-span-3', 4: 'col-span-2 sm:col-span-4' }

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-900">
          {title} <span className="font-normal text-slate-400">{items.length}건</span>
        </h4>
        <div className="flex items-center gap-3">
          {summary && <span className="text-xs text-slate-600">{summary}</span>}
          <button onClick={() => onChange([...items, blank()])} className="text-xs text-brand-500 hover:underline">+ 추가</button>
        </div>
      </div>
      {notes}
      {items.length === 0 && <div className="rounded-md border border-dashed border-slate-200 py-3 text-center text-xs text-slate-400">항목 없음</div>}
      <div className="space-y-1.5">
        {items.map((it, i) => {
          const warn = warnRows.includes(i)
          return (
            <div key={i} className={`relative grid grid-cols-2 gap-x-2 gap-y-1.5 rounded-md border p-2 pr-7 sm:grid-cols-4 ${warn ? 'border-amber-300 bg-amber-50' : 'border-slate-200'}`}>
              {fields.map((f) => {
                const v = it[f.key] as unknown
                return (
                  <div key={f.key} className={span[f.span ?? 1]}>
                    <span className="mb-0.5 flex items-center justify-between text-[10px] text-slate-500">
                      {f.label}
                      {f.type === 'monthOrNow' && (
                        <label className="flex items-center gap-0.5">
                          <input type="checkbox" checked={!v} onChange={(e) => set(i, f.key, e.target.checked ? '' : BASE_DATE.slice(0, 7))} />
                          {f.placeholder ?? '현재'}
                        </label>
                      )}
                    </span>
                    {f.type === 'select' ? (
                      <select value={String(v ?? '')} onChange={(e) => set(i, f.key, e.target.value)} className={input}>
                        {f.options!.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    ) : f.type === 'check' ? (
                      <input type="checkbox" checked={!!v} onChange={(e) => set(i, f.key, e.target.checked)} className="mt-1.5" />
                    ) : f.type === 'monthOrNow' ? (
                      v ? (
                        <input type="month" value={String(v)} onChange={(e) => set(i, f.key, e.target.value)} className={input} />
                      ) : (
                        <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-500">{f.placeholder ?? '현재'}</div>
                      )
                    ) : (
                      <input type={f.type === 'month' ? 'month' : 'text'} value={String(v ?? '')} placeholder={f.placeholder} onChange={(e) => set(i, f.key, e.target.value)} className={input} />
                    )}
                  </div>
                )
              })}
              {warn && <span className="absolute right-7 top-1.5 rounded bg-amber-100 px-1 text-[10px] text-amber-700">확인 필요</span>}
              <button onClick={() => onChange(items.filter((_, j) => j !== i))} className="absolute right-2 top-1.5 text-slate-400 hover:text-rose-600" aria-label="삭제">×</button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
