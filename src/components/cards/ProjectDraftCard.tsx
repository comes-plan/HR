import { useState } from 'react'
import { DOMAINS } from '../../data/mock'
import { overlaps } from '../../lib/date'
import { useStore } from '../../store'
import type { ProjectDraft, WorkItem } from '../../types'
import { RequirementsEditor } from '../RequirementsEditor'
import { Button, Icon } from '../ui'

export function ProjectDraftCard({ work }: { work: WorkItem }) {
  const { saveProject, people, assignments, projects, submit, go } = useStore()
  const [d, setD] = useState<ProjectDraft>(work.projectDraft!)
  const set = (patch: Partial<ProjectDraft>) => setD((x) => ({ ...x, ...patch }))
  const low = d.lowConfidence
  const dup = projects.find((p) => p.id === work.projectId)
  const saved = projects.find((p) => p.id === work.resultId)

  // PM 후보: 경력 10년 이상 사내 / 프리랜서 인력 중 기간이 비는 사람 우선
  const pmCands = people
    .filter((p) => p.type !== '인재풀' && p.careerYears >= 10)
    .map((p) => ({ p, free: !assignments.some((a) => a.personId === p.id && overlaps(a.start, a.end, d.start, d.end)) }))
    .sort((a, b) => Number(b.free) - Number(a.free) || b.p.careerYears - a.p.careerYears)

  if (saved) {
    return (
      <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <span className="flex items-center gap-2"><Icon name="check" /> 프로젝트 <b>{saved.name}</b>를 등록했습니다. ({saved.status})</span>
        <div className="flex gap-1.5">
          <Button size="sm" variant="primary" onClick={() => submit(`${saved.name} 인력 구성안 만들어 줘`)}>인력 구성안 만들기</Button>
          <Button size="sm" onClick={() => go({ name: 'library', tab: 'projects', projectId: saved.id })}>프로젝트 보기</Button>
        </div>
      </div>
    )
  }

  const input = 'w-full rounded border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-brand-500'
  const warn = (k: string) => (low.includes(k) ? 'border-amber-300 bg-amber-50' : '')
  const form = (
    <div className="space-y-4">
      <div className="grid grid-cols-6 gap-2.5">
        <label className="col-span-3"><span className="mb-0.5 block text-[11px] text-slate-500">프로젝트명</span><input value={d.name} onChange={(e) => set({ name: e.target.value })} className={input} /></label>
        <label className="col-span-2"><span className="mb-0.5 block text-[11px] text-slate-500">고객사</span><input value={d.client} onChange={(e) => set({ client: e.target.value })} className={input} /></label>
        <label><span className="mb-0.5 block text-[11px] text-slate-500">도메인 {low.includes('domain') && <span className="text-amber-700">확인 필요</span>}</span>
          <select value={d.domain} onChange={(e) => set({ domain: e.target.value })} className={`${input} ${warn('domain')}`}>{DOMAINS.map((x) => <option key={x}>{x}</option>)}</select>
        </label>
        <label className="col-span-2"><span className="mb-0.5 block text-[11px] text-slate-500">시작 {low.includes('period') && <span className="text-amber-700">기간을 찾지 못함</span>}</span>
          <input type="date" value={d.start} onChange={(e) => set({ start: e.target.value })} className={`${input} ${warn('period')}`} /></label>
        <label className="col-span-2"><span className="mb-0.5 block text-[11px] text-slate-500">종료</span>
          <input type="date" value={d.end} onChange={(e) => set({ end: e.target.value })} className={`${input} ${warn('period')}`} /></label>
        <label className="col-span-2"><span className="mb-0.5 block text-[11px] text-slate-500">PM (선택)</span>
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

  return (
    <div className="space-y-4">
      {dup && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <Icon name="alert" /> 같은 이름의 프로젝트가 이미 있습니다: <b>{dup.name}</b> ({dup.status})
        </div>
      )}
      {d.rawText ? (
        <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
          <div>
            <div className="mb-2 flex items-center justify-between"><h4 className="text-sm font-semibold">원문</h4><span className="text-[11px] text-slate-400">{d.fileName}</span></div>
            <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-600">{d.rawText}</pre>
          </div>
          {form}
        </div>
      ) : form}
      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">노란색 항목은 AI가 추정한 값입니다. 확인 후 등록하세요. 인력 배정은 등록 다음 단계에서 합니다.</span>
        <Button variant="primary" disabled={!d.name || d.start > d.end || !d.requirements.length} onClick={() => saveProject(work.id, d)}>
          <Icon name="check" /> 확인 후 등록
        </Button>
      </div>
    </div>
  )
}
