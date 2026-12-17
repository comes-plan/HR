import { DOMAINS } from '../data/mock'
import { overlaps } from '../lib/date'
import { useStore } from '../store'
import type { ProjectDraft } from '../types'
import { RequirementsEditor } from './RequirementsEditor'

/** 프로젝트 입력 양식. 문장 / RFP 등록(AI)과 자료실 직접 입력이 같은 양식을 쓴다 */
export function ProjectForm({ value: d, onChange: set, excludeProjectId }: { value: ProjectDraft; onChange: (patch: Partial<ProjectDraft>) => void; excludeProjectId?: string }) {
  const { people, assignments } = useStore()
  const low = d.lowConfidence
  // PM 후보: 경력 10년 이상 사내 / 프리랜서 인력 중 기간이 비는 사람 우선
  const pmCands = people
    .filter((p) => p.type !== '인재풀' && p.careerYears >= 10)
    .map((p) => ({ p, free: !assignments.some((a) => a.personId === p.id && a.projectId !== excludeProjectId && overlaps(a.start, a.end, d.start, d.end)) }))
    .sort((a, b) => Number(b.free) - Number(a.free) || b.p.careerYears - a.p.careerYears)
  // 프로젝트 기간을 바꾸면 같은 날짜였던 필요 인력 기간도 함께 바꾼다
  const setPeriod = (k: 'start' | 'end', v: string) =>
    set({ [k]: v, requirements: d.requirements.map((r) => (r[k] === d[k] ? { ...r, [k]: v } : r)) })
  const input = 'w-full rounded border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-brand-500'
  const warn = (k: string) => (low.includes(k) ? 'border-amber-300 bg-amber-50' : '')
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
        <label className="col-span-2 sm:col-span-3"><span className="mb-0.5 block text-[11px] text-slate-500">프로젝트명</span><input value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="예: 바다생명 보험금 청구 시스템 검증" className={`${input} ${warn("name")}`} /></label>
        <label className="col-span-1 sm:col-span-2"><span className="mb-0.5 block text-[11px] text-slate-500">고객사</span><input value={d.client} onChange={(e) => set({ client: e.target.value })} className={input} /></label>
        <label><span className="mb-0.5 block text-[11px] text-slate-500">도메인 {low.includes('domain') && <span className="text-amber-700">확인 필요</span>}</span>
          <select value={d.domain} onChange={(e) => set({ domain: e.target.value })} className={`${input} ${warn('domain')}`}>{DOMAINS.map((x) => <option key={x}>{x}</option>)}</select>
        </label>
        <label className="col-span-1 sm:col-span-2"><span className="mb-0.5 block text-[11px] text-slate-500">시작 {low.includes('period') && <span className="text-amber-700">기간을 찾지 못함</span>}</span>
          <input type="date" value={d.start} onChange={(e) => setPeriod('start', e.target.value)} className={`${input} ${warn('period')}`} /></label>
        <label className="col-span-1 sm:col-span-2"><span className="mb-0.5 block text-[11px] text-slate-500">종료</span>
          <input type="date" value={d.end} onChange={(e) => setPeriod('end', e.target.value)} className={`${input} ${warn('period')}`} /></label>
        <label className="col-span-2 sm:col-span-2"><span className="mb-0.5 block text-[11px] text-slate-500">PM (선택)</span>
          <select value={d.pm ?? ''} onChange={(e) => set({ pm: e.target.value || undefined })} className={input}>
            <option value="">나중에 지정</option>
            {pmCands.map(({ p, free }) => <option key={p.id} value={p.id}>{p.name} ({p.type}, {p.careerYears}년){free ? '' : ' - 기간 겹침'}</option>)}
          </select>
        </label>
      </div>
      <RequirementsEditor
        items={d.requirements}
        onChange={(v) => set({ requirements: v })}
        warnIds={low.filter((k) => k.startsWith('req:')).map((k) => k.slice(4)).concat(low.includes('requirements') ? d.requirements.map((r) => r.id) : [])}
        defaults={{ start: d.start, end: d.end }}
      />
    </div>
  )
}
