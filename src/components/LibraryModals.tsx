import { useState } from 'react'
import { BASE_DATE } from '../data/base'
import { classify } from '../lib/availability'
import { fmtDot, overlaps } from '../lib/date'
import { useStore } from '../store'
import type { Person, Project, ProjectDraft, Requirement } from '../types'
import { Modal } from './Modal'
import { PersonForm } from './PersonForm'
import { ProjectForm } from './ProjectForm'
import { adjustedAssignmentsError, assignPeriodError, projectError } from '../lib/project'
import { AvailabilityBadge, Button, ErrorNote, Icon } from './ui'

const blankPerson = (): Person => ({
  id: '', name: '', type: '정규직', title: '선임', email: '', phone: '', careerYears: 0,
  skills: [], careers: [], educations: [], certificates: [], trainings: [], history: [], updatedAt: BASE_DATE,
})

/** 인력 등록 / 수정 */
export function PersonEditModal({ person, onClose, onSaved }: { person?: Person; onClose: () => void; onSaved?: (id: string) => void }) {
  const { upsertPerson } = useStore()
  const [p, setP] = useState<Person>(person ?? blankPerson())
  const ok = p.name.trim().length > 0
  return (
    <Modal
      wide
      title={person ? `인력 수정: ${person.name}` : '인력 등록'}
      onClose={onClose}
      footer={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!ok} onClick={() => { const id = upsertPerson(p); onSaved?.(id); onClose() }}><Icon name="check" /> 저장</Button></>}
    >
      <PersonForm value={p} onChange={setP} />
    </Modal>
  )
}

const blankDraft = (): ProjectDraft => {
  const start = BASE_DATE
  const end = `${Number(BASE_DATE.slice(0, 4)) + 1}-06-30`
  return { name: '', client: '', domain: '금융', start, end, requirements: [{ id: 'NEW-R0', role: '기능 테스트', skills: ['FUNC'], count: 2, start, end }], lowConfidence: [] }
}

/** 프로젝트 등록 / 수정. 기간을 바꾸면 영향받는 투입을 함께 보여 준다 */
export function ProjectEditModal({ project, onClose, onSaved }: { project?: Project; onClose: () => void; onSaved?: (id: string) => void }) {
  const { upsertProject, assignments, people } = useStore()
  const [d, setD] = useState<ProjectDraft>(project ? { ...project, lowConfidence: [] } : blankDraft())
  const set = (patch: Partial<ProjectDraft>) => setD((x) => ({ ...x, ...patch }))

  // 기간 변경 영향: 프로젝트와 같은 날짜로 투입된 인원은 함께 움직이고, 새 기간을 벗어나는 투입은 줄인다
  const updates = project
    ? assignments
        .filter((a) => a.projectId === project.id)
        .map((a) => {
          let start = a.start === project.start ? d.start : a.start
          let end = a.end === project.end ? d.end : a.end
          if (start < d.start) start = d.start
          if (end > d.end) end = d.end
          return { a, start, end }
        })
        .filter((u) => u.start !== u.a.start || u.end !== u.a.end)
    : []
  const err = projectError(d) ?? adjustedAssignmentsError(updates.map((u) => ({ start: u.start, end: u.end, name: people.find((p) => p.id === u.a.personId)?.name })))
  const ok = !err

  const save = () => {
    const requirements: Requirement[] = d.requirements
    const id = upsertProject(
      { id: project?.id ?? '', name: d.name, client: d.client, domain: d.domain, start: d.start, end: d.end, pm: d.pm, status: project?.status ?? '예정', requirements },
      updates.map((u) => ({ id: u.a.id, start: u.start, end: u.end })),
    )
    onSaved?.(id)
    onClose()
  }

  return (
    <Modal
      wide
      title={project ? `프로젝트 수정: ${project.name}` : '프로젝트 등록'}
      onClose={onClose}
      footer={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!ok} onClick={save}><Icon name="check" /> 저장</Button></>}
    >
      <ProjectForm value={d} onChange={set} excludeProjectId={project?.id} />
      <div className="mt-3"><ErrorNote msg={err} /></div>
      {updates.length > 0 && (
        <div className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
          <div className="mb-1 font-semibold">기간 변경으로 함께 바뀌는 투입 {updates.length}명</div>
          {updates.map((u) => (
            <div key={u.a.id}>{people.find((p) => p.id === u.a.personId)?.name}: {fmtDot(u.a.start)} ~ {fmtDot(u.a.end)} → {fmtDot(u.start)} ~ {fmtDot(u.end)}</div>
          ))}
        </div>
      )}
    </Modal>
  )
}

/** 필요 인력(역할) 한 칸에 직접 배정 */
export function AssignModal({ project, req, onClose }: { project: Project; req: Requirement; onClose: () => void }) {
  const { people, assignments, projects, addAssignment } = useStore()
  const [pid, setPid] = useState('')
  const [start, setStart] = useState(req.start)
  const [end, setEnd] = useState(req.end)
  const already = new Set(assignments.filter((a) => a.projectId === project.id).map((a) => a.personId))
  const list = people
    .filter((p) => p.type !== '인재풀' && !already.has(p.id))
    .map((p) => ({ p, match: p.skills.some((s) => req.skills.includes(s.code)), av: classify(p, { start, end }, assignments, projects) }))
    .sort((a, b) => Number(b.match) - Number(a.match) || Number(a.av.availability !== '즉시 가능' && a.av.availability !== '곧 가능') - Number(b.av.availability !== '즉시 가능' && b.av.availability !== '곧 가능') || a.p.name.localeCompare(b.p.name))
  const sel = list.find((x) => x.p.id === pid)
  const clash = sel ? assignments.filter((a) => a.personId === pid && overlaps(a.start, a.end, start, end)) : []
  const input = 'w-full rounded border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-brand-500'
  const periodErr = assignPeriodError(start, end, project)

  return (
    <Modal
      title={`${req.role} 배정: ${project.name}`}
      onClose={onClose}
      footer={<><Button onClick={onClose}>취소</Button><Button variant="primary" disabled={!pid || !!periodErr} onClick={() => { addAssignment({ personId: pid, projectId: project.id, requirementId: req.id, start, end, role: req.role === 'PM' ? 'PM' : `${req.role} 담당` }); onClose() }}><Icon name="check" /> {clash.length ? '겹침을 확인했고 배정' : '배정'}</Button></>}
    >
      <div className="space-y-3">
        <label className="block"><span className="mb-0.5 block text-[11px] text-slate-500">인력 (기술이 맞는 사람이 위)</span>
          <select value={pid} onChange={(e) => setPid(e.target.value)} className={input}>
            <option value="">선택</option>
            {list.map(({ p, match, av }) => <option key={p.id} value={p.id}>{p.name} ({p.type}, {p.careerYears}년) {match ? '' : '· 기술 불일치 '}· {av.availability}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label><span className="mb-0.5 block text-[11px] text-slate-500">시작</span><input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={input} /></label>
          <label><span className="mb-0.5 block text-[11px] text-slate-500">종료</span><input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={input} /></label>
        </div>
        {sel && (
          <div className="flex items-center gap-2 text-xs"><AvailabilityBadge a={sel.av.availability} /> <span className="text-slate-600">{sel.av.note}</span></div>
        )}
        <ErrorNote msg={periodErr} />
        {clash.map((a) => (
          <div key={a.id} className="rounded bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">기간이 겹치는 투입: {projects.find((x) => x.id === a.projectId)?.name} ({fmtDot(a.start)} ~ {fmtDot(a.end)})</div>
        ))}
      </div>
    </Modal>
  )
}
