import { useState } from 'react'
import { fmtDot, overlaps } from '../../lib/date'
import { fillOf } from '../../lib/project'
import { useStore } from '../../store'
import type { AssignDraft, WorkItem } from '../../types'
import { Button, Icon } from '../ui'

export function AssignConfirmCard({ work }: { work: WorkItem }) {
  const { people, projects, assignments, saveAssignment, go } = useStore()
  const [d, setD] = useState<AssignDraft>(work.assign!)
  const [cancelled, setCancelled] = useState(false)
  const set = (patch: Partial<AssignDraft>) => setD({ ...d, ...patch })

  const project = projects.find((p) => p.id === d.projectId)
  const person = people.find((p) => p.id === d.personId)
  const clashes = assignments.filter((a) => a.personId === d.personId && overlaps(a.start, a.end, d.start, d.end))
  const outOfProject = project && (d.start < project.start || d.end > project.end)
  const invalid = !d.personId || !d.projectId || d.start > d.end
  const fill = project ? fillOf(project, assignments) : undefined
  // 필요 인력을 지정하지 않았으면 인력의 기술과 맞는 첫 역할을 제안
  const reqId = d.requirementId ?? (project && person ? project.requirements.find((r) => person.skills.some((s) => r.skills.includes(s.code)))?.id : undefined)

  if (work.saved) {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2"><Icon name="check" /> {person?.name} → {project?.name} ({fmtDot(d.start)} ~ {fmtDot(d.end)}) 투입을 등록했습니다.</span>
        <Button size="sm" onClick={() => go({ name: 'library', tab: 'projects', projectId: d.projectId })}>프로젝트 보기</Button>
      </div>
    )
  }
  if (cancelled) return <div className="text-sm text-slate-500">취소했습니다. 저장된 내용은 없습니다.</div>

  const input = 'w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-brand-500'
  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">요청을 아래처럼 해석했습니다. 확인 후 등록하세요. 등록 전에는 아무것도 저장되지 않습니다.</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <label className="col-span-2 block sm:col-span-1"><span className="mb-1 block text-[11px] font-medium text-slate-500">인력</span>
          <select value={d.personId ?? ''} onChange={(e) => set({ personId: e.target.value || undefined })} className={input}>
            <option value="">선택</option>
            {people.filter((p) => p.type !== '인재풀').map((p) => <option key={p.id} value={p.id}>{p.name} ({p.type})</option>)}
          </select>
        </label>
        <label className="col-span-2 block"><span className="mb-1 block text-[11px] font-medium text-slate-500">프로젝트</span>
          <select value={d.projectId ?? ''} onChange={(e) => set({ projectId: e.target.value || undefined })} className={`${input} ${!d.projectId ? 'border-amber-300 bg-amber-50' : ''}`}>
            <option value="">선택 (요청에서 찾지 못함)</option>
            {projects.filter((p) => p.status !== '종료').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-500">시작</span>
          <input type="date" value={d.start} onChange={(e) => set({ start: e.target.value })} className={input} /></label>
        <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-500">종료</span>
          <input type="date" value={d.end} onChange={(e) => set({ end: e.target.value })} className={input} /></label>
      </div>
      <div className="flex flex-wrap gap-3">
        {project && project.requirements.length > 0 && (
          <label className="block w-72"><span className="mb-1 block text-[11px] font-medium text-slate-500">필요 인력 (역할)</span>
            <select value={reqId ?? ''} onChange={(e) => { const r = project.requirements.find((x) => x.id === e.target.value); set({ requirementId: e.target.value || undefined, role: r ? (r.role === 'PM' ? 'PM' : `${r.role} 담당`) : d.role }) }} className={input}>
              <option value="">지정 안 함</option>
              {fill!.rows.map(({ req, have }) => <option key={req.id} value={req.id}>{req.role} ({have}/{req.count})</option>)}
            </select>
          </label>
        )}
        <label className="block w-40"><span className="mb-1 block text-[11px] font-medium text-slate-500">역할명</span>
          <input value={d.role} onChange={(e) => set({ role: e.target.value })} className={input} /></label>
      </div>

      <div className="space-y-1.5">
        {clashes.map((a) => (
          <div key={a.id} className="flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <Icon name="alert" className="h-3.5 w-3.5" /> 기간이 겹치는 투입이 있습니다: {projects.find((p) => p.id === a.projectId)?.name} ({fmtDot(a.start)} ~ {fmtDot(a.end)})
          </div>
        ))}
        {outOfProject && (
          <div className="flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <Icon name="alert" className="h-3.5 w-3.5" /> 투입 기간이 프로젝트 기간({fmtDot(project!.start)} ~ {fmtDot(project!.end)})을 벗어납니다.
          </div>
        )}
        {!invalid && !clashes.length && !outOfProject && (
          <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700"><Icon name="check" className="h-3.5 w-3.5" /> 겹치는 일정이 없습니다.</div>
        )}
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <Button onClick={() => setCancelled(true)}>취소</Button>
        <Button variant="primary" disabled={invalid}
          onClick={() => saveAssignment(work.id, { personId: d.personId!, projectId: d.projectId!, requirementId: reqId, start: d.start, end: d.end, role: d.role })}>
          <Icon name="check" /> {clashes.length ? '겹침을 확인했고 등록' : '투입 등록'}
        </Button>
      </div>
    </div>
  )
}
