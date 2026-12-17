import { useMemo, useState } from 'react'
import { BASE_DATE } from '../../data/base'
import { ROLE_DESC, ROLE_TOOLS } from '../../data/generate'
import { fmtDot } from '../../lib/date'
import { skillName, useStore } from '../../store'
import type { ProjectHistory, WorkItem } from '../../types'
import { closeDateError } from '../../lib/project'
import { Button, ErrorNote, Icon } from '../ui'
import { ProjectPicker } from './StaffingCard'

export function ProjectCloseCard({ work }: { work: WorkItem }) {
  const { projects, assignments, people, closeProject, go } = useStore()
  const project = projects.find((p) => p.id === work.projectId)
  const [closeDate, setCloseDate] = useState(() => (project && project.end < BASE_DATE ? project.end : BASE_DATE))

  // 투입 인원별 이력 초안 (AI 작성 자리)
  const initial = useMemo(() => {
    if (!project) return []
    return assignments
      .filter((a) => a.projectId === project.id && a.start <= closeDate)
      .map((a) => {
        const p = people.find((x) => x.id === a.personId)!
        const req = project.requirements.find((r) => r.id === a.requirementId)
        const role = req?.role ?? a.role
        const related = new Set([...(req?.skills ?? []), ...(ROLE_TOOLS[role] ?? [])])
        const item: ProjectHistory = {
          name: project.name,
          company: p.type === '정규직' ? '컴즈' : (p.careers.find((c) => !c.end)?.company ?? '프리랜서'),
          client: project.client,
          domain: project.domain,
          start: a.start.slice(0, 7),
          end: (a.end < closeDate ? a.end : closeDate).slice(0, 7),
          role: a.role,
          description: `${project.client} ${ROLE_DESC[role] ?? '테스트 수행'}`,
          skills: p.skills.filter((s) => related.has(s.code)).map((s) => s.code).slice(0, 4),
        }
        return { personId: p.id, name: p.name, include: true, item }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id, closeDate])
  const [edits, setEdits] = useState<Record<string, { include: boolean; description: string }>>({})

  if (!project) return <ProjectPicker work={work} label="어느 프로젝트를 종료 처리할까요?" />
  if (work.saved) {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2"><Icon name="check" /> {project.name}를 종료 처리하고 프로젝트 이력을 반영했습니다.</span>
        <Button size="sm" onClick={() => go({ name: 'library', tab: 'projects', projectId: project.id })}>프로젝트 보기</Button>
      </div>
    )
  }
  if (project.status === '종료') return <div className="text-sm text-slate-600">{project.name}는 이미 종료된 프로젝트입니다.</div>

  const rows = initial.map((r) => ({ ...r, ...(edits[r.personId] ?? { include: true, description: r.item.description }) }))
  const early = closeDate < project.end
  const dateErr = closeDateError(closeDate, project)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 rounded-lg bg-slate-50 px-4 py-3 text-sm">
        <div className="flex-1"><b>{project.name}</b><div className="text-xs text-slate-500">예정 기간 {fmtDot(project.start)} ~ {fmtDot(project.end)}</div></div>
        <label className="text-xs text-slate-600">종료일 <input type="date" value={closeDate} onChange={(e) => { setCloseDate(e.target.value); setEdits({}) }} className="ml-1 rounded border border-slate-200 px-2 py-1" /></label>
      </div>
      <ErrorNote msg={dateErr} />
      {early && !dateErr && <div className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">예정 종료일보다 이릅니다. 투입 종료일도 {fmtDot(closeDate)}로 줄어듭니다.</div>}
      <div>
        <h4 className="mb-1.5 text-sm font-semibold">프로젝트 이력 초안 {rows.filter((r) => r.include).length}건 <span className="font-normal text-slate-400">(수행 내용은 AI 초안, 수정 가능)</span></h4>
        <div className="space-y-1.5">
          {rows.map((r) => (
            <div key={r.personId} className={`grid grid-cols-[24px_1fr] items-center gap-2 sm:grid-cols-[24px_140px_150px_1fr] rounded-md border px-2 py-1.5 text-xs ${r.include ? 'border-slate-200' : 'border-slate-100 opacity-50'}`}>
              <input type="checkbox" checked={r.include} onChange={(e) => setEdits({ ...edits, [r.personId]: { include: e.target.checked, description: r.description } })} />
              <div><b className="text-sm">{r.name}</b><div className="text-slate-500">{r.item.role}</div></div>
              <div className="col-span-2 pl-8 text-slate-500 sm:col-span-1 sm:pl-0">{r.item.start} ~ {r.item.end}<div>{r.item.skills.map(skillName).join(', ') || '-'}</div></div>
              <input value={r.description} onChange={(e) => setEdits({ ...edits, [r.personId]: { include: r.include, description: e.target.value } })} className="col-span-2 rounded border border-slate-200 px-2 py-1 outline-none focus:border-brand-500 sm:col-span-1" />
            </div>
          ))}
          {rows.length === 0 && <div className="text-xs text-slate-500">투입 인원이 없습니다.</div>}
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-slate-500">확인하면 프로젝트가 '종료'로 바뀌고, 체크한 인원의 프로젝트 이력에 추가됩니다.</span>
        <Button variant="primary" disabled={!!dateErr} onClick={() => closeProject(work.id, project.id, closeDate, rows.filter((r) => r.include).map((r) => ({ personId: r.personId, item: { ...r.item, description: r.description } })))}>
          <Icon name="check" /> 확인 후 종료 처리
        </Button>
      </div>
    </div>
  )
}
