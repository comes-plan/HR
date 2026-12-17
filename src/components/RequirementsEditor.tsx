import { ROLE_LIST, ROLE_SKILLS } from '../data/generate'
import { skillCodes } from '../data/mock'
import { skillName } from '../store'
import type { Requirement } from '../types'

/** 필요 인력(역할 / 기술 / 인원 / 기간) 편집 */
export function RequirementsEditor({
  items,
  onChange,
  warnIds = [],
  defaults,
}: {
  items: Requirement[]
  onChange: (v: Requirement[]) => void
  warnIds?: string[]
  defaults: { start: string; end: string }
}) {
  const set = (i: number, patch: Partial<Requirement>) => onChange(items.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const input = 'rounded border border-slate-200 bg-white px-2 py-1 text-xs outline-none focus:border-brand-500'
  const total = items.reduce((s, r) => s + r.count, 0)

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-sm font-semibold">필요 인력 <span className="font-normal text-slate-400">{items.length}개 역할 / 총 {total}명</span></h4>
        <button
          onClick={() => onChange([...items, { id: `NEW-R${Date.now().toString(36)}`, role: '기능 테스트', skills: ['FUNC'], count: 1, ...defaults }])}
          className="text-xs text-brand-500 hover:underline"
        >
          + 역할 추가
        </button>
      </div>
      <div className="overflow-hidden rounded-md border border-slate-200">
        <table className="m-cards w-full text-xs">
          <thead className="bg-slate-50 text-left text-[11px] text-slate-500">
            <tr><th className="px-2 py-1.5">역할</th><th className="px-2">필요 기술</th><th className="w-16 px-2">인원</th><th className="px-2">기간</th><th className="w-6" /></tr>
          </thead>
          <tbody>
            {items.map((r, i) => (
              <tr key={r.id} className={`border-t border-slate-100 ${warnIds.includes(r.id) ? 'bg-amber-50' : ''}`}>
                <td className="m-grow order-1 px-2 py-1.5">
                  <select value={r.role} onChange={(e) => set(i, { role: e.target.value, skills: ROLE_SKILLS[e.target.value] ?? r.skills })} className={input}>
                    {ROLE_LIST.map((x) => <option key={x}>{x}</option>)}
                  </select>
                  {warnIds.includes(r.id) && <div className="mt-0.5 text-[10px] text-amber-700">확인 필요</div>}
                </td>
                <td className="m-full order-5 px-2 py-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {r.skills.map((s) => (
                      <span key={s} className="inline-flex items-center gap-0.5 rounded bg-brand-50 px-1.5 py-0.5 text-[11px] text-brand-700">
                        {skillName(s)}
                        <button onClick={() => set(i, { skills: r.skills.filter((x) => x !== s) })} className="opacity-60 hover:opacity-100">×</button>
                      </span>
                    ))}
                    <select value="" onChange={(e) => e.target.value && set(i, { skills: [...r.skills, e.target.value] })} className="rounded border border-dashed border-slate-300 bg-white px-1 py-0.5 text-[11px] text-slate-500">
                      <option value="">+ 기술</option>
                      {skillCodes.filter((c) => !r.skills.includes(c.code)).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                    </select>
                  </div>
                </td>
                <td data-l="인원" className="order-2 px-2 py-1.5"><input type="number" min={1} value={r.count} onChange={(e) => set(i, { count: Math.max(1, Number(e.target.value)) })} className={`${input} w-14 text-right`} /></td>
                <td className="m-full order-4 px-2 py-1.5 whitespace-nowrap">
                  <input type="date" value={r.start} onChange={(e) => set(i, { start: e.target.value })} className={input} /> ~{' '}
                  <input type="date" value={r.end} onChange={(e) => set(i, { end: e.target.value })} className={input} />
                </td>
                <td className="order-2 px-1"><button onClick={() => onChange(items.filter((_, j) => j !== i))} className="text-slate-400 hover:text-rose-600">×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
