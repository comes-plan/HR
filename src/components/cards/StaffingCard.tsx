import { useState } from 'react'
import { findCandidates } from '../../lib/availability'
import { addDays, fmtDot, overlaps } from '../../lib/date'
import { fillOf } from '../../lib/project'
import { orgOf, skillName, useStore } from '../../store'
import type { Assignment, Candidate, Project, Requirement, WorkItem } from '../../types'
import { AvailabilityBadge, Button, Icon, TypeBadge } from '../ui'

export function ProjectPicker({ work, label }: { work: WorkItem; label: string }) {
  const { projects, updateWork } = useStore()
  const [pick, setPick] = useState('')
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-slate-600">{label}</span>
      <select value={pick} onChange={(e) => setPick(e.target.value)} className="rounded-md border border-slate-200 px-2 py-1.5 text-sm">
        <option value="">프로젝트 선택</option>
        {projects.filter((p) => p.status !== '종료').map((p) => <option key={p.id} value={p.id}>{p.name} ({p.status})</option>)}
      </select>
      <Button variant="primary" size="sm" disabled={!pick} onClick={() => updateWork(work.id, { projectId: pick })}>확인</Button>
    </div>
  )
}

interface Pick { personId: string; reqId: string; start: string; end: string }

/** 조정 필요 인력은 겹치는 투입이 끝난 다음 날부터 투입하는 것으로 제안한다 */
function proposedStart(c: Candidate, req: Requirement, assignments: Assignment[]) {
  if (c.availability !== '조정 필요') return req.start
  const last = assignments
    .filter((a) => a.personId === c.person.id && overlaps(a.start, a.end, req.start, req.end))
    .reduce((m, a) => (a.end > m ? a.end : m), '')
  return last ? addDays(last, 1) : req.start
}

export function StaffingCard({ work }: { work: WorkItem }) {
  const { projects, people, assignments, assignMany, go } = useStore()
  const project = projects.find((p) => p.id === work.projectId)
  const [picks, setPicks] = useState<Pick[]>([])

  if (!project) return <ProjectPicker work={work} label="어느 프로젝트의 인력을 구성할까요?" />
  if (work.saved) {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2"><Icon name="check" /> {project.name}에 투입을 등록했습니다. 현재 충원 {fillOf(project, assignments).have}/{fillOf(project, assignments).need}</span>
        <Button size="sm" onClick={() => go({ name: 'library', tab: 'projects', projectId: project.id })}>프로젝트 보기</Button>
      </div>
    )
  }

  const fill = fillOf(project, assignments)
  const toggle = (c: Candidate, req: Requirement) => {
    const exists = picks.find((x) => x.personId === c.person.id)
    if (exists) setPicks(picks.filter((x) => x.personId !== c.person.id))
    else setPicks([...picks, { personId: c.person.id, reqId: req.id, start: proposedStart(c, req, assignments), end: req.end }])
  }
  const register = () =>
    assignMany(
      work.id,
      picks.map((x) => {
        const req = project.requirements.find((r) => r.id === x.reqId)!
        return { personId: x.personId, projectId: project.id, requirementId: req.id, start: x.start, end: x.end, role: req.role === 'PM' ? 'PM' : `${req.role} 담당` }
      }),
    )

  return (
    <div className="space-y-5">
      <ProjectHeader project={project} have={fill.have} need={fill.need} />
      {fill.rows.map(({ req, assigned, gap }) => (
        <ReqBlock key={req.id} project={project} req={req} assignedNames={assigned.map((a) => people.find((p) => p.id === a.personId)?.name ?? '')} gap={gap}
          picked={picks.filter((x) => x.reqId === req.id).map((x) => x.personId)} pickedAll={picks.map((x) => x.personId)} onToggle={toggle} />
      ))}
      <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-slate-500">
          {picks.length ? `선택 ${picks.length}명: ${picks.map((x) => `${people.find((p) => p.id === x.personId)?.name}(${fmtDot(x.start)}~)`).join(', ')}` : '역할별 후보에서 투입할 인력을 고르세요. 등록 전에는 저장되지 않습니다.'}
        </span>
        <Button variant="primary" disabled={!picks.length} onClick={register}><Icon name="check" /> 선택한 {picks.length}명 투입 등록</Button>
      </div>
    </div>
  )
}

export function ProjectHeader({ project, have, need }: { project: Project; have: number; need: number }) {
  const pct = need ? Math.round((have / need) * 100) : 0
  return (
    <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
      <div>
        <div className="font-semibold">{project.name}</div>
        <div className="text-xs text-slate-500">{project.client} / {project.domain} / {fmtDot(project.start)} ~ {fmtDot(project.end)} / {project.status}</div>
      </div>
      <div className="w-40 text-right">
        <div className="text-xs text-slate-500">충원 <b className="text-slate-900">{have}/{need}</b> ({pct}%)</div>
        <div className="mt-1 h-1.5 rounded-full bg-slate-200"><div className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : pct >= 60 ? 'bg-brand-500' : 'bg-amber-500'}`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
      </div>
    </div>
  )
}

function ReqBlock({ project, req, assignedNames, gap, picked, pickedAll, onToggle }: {
  project: Project; req: Requirement; assignedNames: string[]; gap: number; picked: string[]; pickedAll: string[]; onToggle: (c: Candidate, r: Requirement) => void
}) {
  const { people, assignments, projects } = useStore()
  const already = new Set(assignments.filter((a) => a.projectId === project.id).map((a) => a.personId))
  const cands = findCandidates(
    { start: req.start, end: req.end, skills: req.skills, domain: project.domain, minYears: req.role === 'PM' ? 10 : undefined, excludeTypes: [] },
    people, assignments, projects,
  ).filter((c) => !already.has(c.person.id))
  const inside = cands.filter((c) => c.availability !== '외부').slice(0, 6)
  const outside = cands.filter((c) => c.availability === '외부').slice(0, 2)

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <div className="text-sm font-semibold">
          {req.role} <span className="font-normal text-slate-500">{req.role === 'PM' ? '경력 10년 이상' : req.skills.map(skillName).join(', ')} / {fmtDot(req.start)} ~ {fmtDot(req.end)}</span>
        </div>
        <span className={`rounded px-2 py-0.5 text-xs ${gap ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {req.count - gap}/{req.count}명{gap ? ` (부족 ${gap})` : ' 충원 완료'}
        </span>
      </div>
      {assignedNames.length > 0 && <div className="mb-1.5 text-xs text-slate-500">배정됨: {assignedNames.join(', ')}</div>}
      {gap > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="m-cards w-full text-sm">
            <tbody>
              {[...inside, ...outside].map((c) => {
                const on = picked.includes(c.person.id)
                const elsewhere = !on && pickedAll.includes(c.person.id)
                return (
                  <tr key={c.person.id} className={`border-b border-slate-100 last:border-0 ${on ? 'bg-brand-50' : ''}`}>
                    <td className="order-1 w-8 px-3">
                      {c.availability !== '외부' && <input type="checkbox" checked={on} disabled={elsewhere} onChange={() => onToggle(c, req)} />}
                    </td>
                    <td className="m-grow order-2 w-40 py-2"><b>{c.person.name}</b><div className="flex items-center gap-1 text-[11px] text-slate-500"><TypeBadge t={c.person.type} /> {orgOf(c.person)} · {c.person.careerYears}년</div></td>
                    <td className="m-full order-4 px-2 text-xs">
                      {c.matched.map((s) => <span key={s} className="mr-1 rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">{skillName(s)}</span>)}
                      {c.missing.map((s) => <span key={s} className="mr-1 rounded bg-slate-100 px-1.5 py-0.5 text-slate-400 line-through">{skillName(s)}</span>)}
                      {c.domainMatch && <span className="text-slate-500"> · {project.domain} 경험</span>}
                    </td>
                    <td className="m-full order-3 w-60 px-2"><AvailabilityBadge a={c.availability} /> <span className="text-xs text-slate-500">{c.note}</span></td>
                  </tr>
                )
              })}
              {inside.length + outside.length === 0 && <tr><td className="px-3 py-3 text-xs text-slate-500">조건에 맞는 후보가 없습니다. 채용을 검토하세요.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
