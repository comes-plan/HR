import { useState } from 'react'
import { AVAILABILITY_ORDER, findCandidates } from '../../lib/availability'
import { fmtDot } from '../../lib/date'
import { orgOf, skillName, useStore } from '../../store'
import type { Candidate, WorkItem } from '../../types'
import { AvailabilityBadge, Button, Chip, Icon, TypeBadge, downloadText } from '../ui'

export function SearchResultCard({ work, latest }: { work: WorkItem; latest: boolean }) {
  const { people, assignments, projects, updateFilters, refine, submit, go } = useStore()
  const f = work.filters!
  const [more, setMore] = useState('')
  const [editPeriod, setEditPeriod] = useState(false)
  const [showPartial, setShowPartial] = useState(false)
  const all = findCandidates(f, people, assignments, projects)
  const list = all.filter((c) => !c.gaps.length)
  const partial = all.filter((c) => c.gaps.length)
  const groups = AVAILABILITY_ORDER.map((a) => ({ a, items: list.filter((c) => c.availability === a) }))
  const set = (patch: Partial<typeof f>) => updateFilters(work.id, { ...f, ...patch })

  const exportCsv = () => {
    const rows = [['조건', '가용성', '이름', '구분', '소속', '총경력', '일치 기술', '부족 조건', '도메인 경험', '비고']]
    all.forEach((c) =>
      rows.push([c.gaps.length ? '일부 충족' : '충족', c.availability, c.person.name, c.person.type, orgOf(c.person), String(c.person.careerYears), c.matched.map(skillName).join('/'), c.gaps.join('/'), c.domainMatch ? 'Y' : '', c.note]),
    )
    downloadText(`인력검색_${f.start}.csv`, rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n'))
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 text-[11px] font-medium text-slate-500">AI가 해석한 조건 <span className="text-slate-400">(모두 필수 / × 로 빼거나 기간을 눌러 고칠 수 있음)</span></div>
        <div className="flex flex-wrap items-center gap-1.5">
          {editPeriod ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-500 bg-white px-2 py-0.5 text-xs">
              <input type="date" value={f.start} onChange={(e) => set({ start: e.target.value })} className="outline-none" /> ~
              <input type="date" value={f.end} onChange={(e) => set({ end: e.target.value })} className="outline-none" />
              <button onClick={() => setEditPeriod(false)} className="ml-1 text-brand-700">확인</button>
            </span>
          ) : (
            <button onClick={() => setEditPeriod(true)}><Chip>기간 {fmtDot(f.start)} ~ {fmtDot(f.end)}</Chip></button>
          )}
          {f.domain && <Chip onRemove={() => set({ domain: undefined })}>도메인: {f.domain}</Chip>}
          {f.skills.map((s) => <Chip key={s} onRemove={() => set({ skills: f.skills.filter((x) => x !== s) })}>기술: {skillName(s)}</Chip>)}
          {f.minYears && <Chip onRemove={() => set({ minYears: undefined, yearsSkill: undefined })}>{f.yearsSkill ? `${skillName(f.yearsSkill)} ${f.minYears}년 이상` : `총 경력 ${f.minYears}년 이상`}</Chip>}
          {f.excludeTypes.map((t) => <Chip key={t} tone="rose" onRemove={() => set({ excludeTypes: f.excludeTypes.filter((x) => x !== t) })}>{t} 제외</Chip>)}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-3 text-xs text-slate-600">
          {groups.map((g) => (
            <span key={g.a} className="flex items-center gap-1"><AvailabilityBadge a={g.a} /> {g.items.length}명</span>
          ))}
        </div>
        <Button size="sm" onClick={exportCsv}><Icon name="download" className="h-3.5 w-3.5" /> 엑셀(CSV)</Button>
      </div>

      {list.length === 0 && <div className="rounded-lg bg-slate-50 py-8 text-center text-sm text-slate-500">조건을 모두 충족한 인력이 없습니다. 아래 일부 충족 후보를 보거나, 조건을 줄이거나 채용 요청을 검토하세요.</div>}

      {groups.filter((g) => g.items.length).map((g) => (
        <div key={g.a}>
          <div className="mb-1.5 flex items-center gap-2"><AvailabilityBadge a={g.a} /></div>
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <table className="m-cards w-full text-sm">
              <tbody>
                {g.items.map((c) => <Row key={c.person.id} c={c} onOpen={() => go({ name: 'library', tab: 'people', personId: c.person.id })}
                  onDoc={() => submit(`${c.person.name} 제안용 이력서 만들어 줘`)}
                  onAssign={() => submit(`${c.person.name} ${f.start}~${f.end} 투입 등록해 줘`)} />)}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {partial.length > 0 && (
        <div>
          <button onClick={() => setShowPartial(!showPartial)} className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand-700">
            <span className="inline-block w-3">{showPartial ? '▾' : '▸'}</span> 조건 일부만 충족 {partial.length}명 <span className="font-normal text-slate-400">(부족한 조건 표시)</span>
          </button>
          {showPartial && (
            <div className="mt-1.5 overflow-hidden rounded-lg border border-dashed border-slate-300">
              <table className="m-cards w-full text-sm">
                <tbody>
                  {partial.map((c) => <Row key={c.person.id} c={c} onOpen={() => go({ name: 'library', tab: 'people', personId: c.person.id })}
                    onDoc={() => submit(`${c.person.name} 제안용 이력서 만들어 줘`)}
                    onAssign={() => submit(`${c.person.name} ${f.start}~${f.end} 투입 등록해 줘`)} />)}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {latest && (
        <form onSubmit={(e) => { e.preventDefault(); if (more.trim()) { refine(work.id, more); setMore('') } }} className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row">
          <input value={more} onChange={(e) => setMore(e.target.value)} placeholder="이어서 좁히기: 예) 프리랜서 제외, nGrinder도 가능한 사람, 10년 이상" className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500" />
          <Button variant="primary" type="submit">반영</Button>
        </form>
      )}
    </div>
  )
}

function Row({ c, onOpen, onDoc, onAssign }: { c: Candidate; onOpen: () => void; onDoc: () => void; onAssign: () => void }) {
  return (
    <tr className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
      <td className="m-grow order-1 w-44 px-3 py-2.5">
        <button onClick={onOpen} className="font-semibold text-slate-900 hover:text-brand-500 hover:underline">{c.person.name}</button>
        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500"><TypeBadge t={c.person.type} /> {orgOf(c.person)} · {c.person.title}</div>
      </td>
      <td className="m-full order-3 px-3 py-2.5">
        <div className="flex flex-wrap gap-1">
          {c.matched.map((s) => <span key={s} className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-700">{skillName(s)}</span>)}
          {c.missing.map((s) => <span key={s} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-400 line-through">{skillName(s)}</span>)}
        </div>
        <div className="mt-1 text-[11px] text-slate-500">
          총 경력 {c.person.careerYears}년{c.domainMatch && ' · 해당 도메인 경험 있음'}
        </div>
        {c.gaps.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {c.gaps.map((g) => <span key={g} className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-700">{g}</span>)}
          </div>
        )}
      </td>
      <td className="m-full order-4 w-56 px-3 py-2.5 text-xs text-slate-600">{c.note}</td>
      <td className="order-2 w-40 px-3 py-2.5 text-right">
        <div className="flex justify-end gap-1">
          <Button size="sm" onClick={onDoc}>이력서</Button>
          {c.person.type !== '인재풀' && <Button size="sm" onClick={onAssign}>투입</Button>}
        </div>
      </td>
    </tr>
  )
}
