import { useState } from 'react'
import { fmtDot } from '../../lib/date'
import { useStore } from '../../store'
import type { WorkItem } from '../../types'
import { adjustedAssignmentsError } from '../../lib/project'
import { Button, ErrorNote, Icon } from '../ui'
import { ProjectPicker } from './StaffingCard'

export function ProjectChangeCard({ work }: { work: WorkItem }) {
  const { projects, assignments, people, changeProject, updateWork, go } = useStore()
  const ch = work.change!
  const project = projects.find((p) => p.id === ch.projectId)
  const [value, setValue] = useState(ch.value)
  const [follow, setFollow] = useState(true)

  if (!project) return <ProjectPicker work={work} label="어느 프로젝트의 기간을 바꿀까요?" />
  if (work.saved) {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2"><Icon name="check" /> {project.name} 기간을 {fmtDot(project.start)} ~ {fmtDot(project.end)}로 변경했습니다.</span>
        <Button size="sm" onClick={() => go({ name: 'library', tab: 'projects', projectId: project.id })}>프로젝트 보기</Button>
      </div>
    )
  }

  const old = ch.field === 'end' ? project.end : project.start
  const next = { start: ch.field === 'start' ? value : project.start, end: ch.field === 'end' ? value : project.end }
  const invalid = next.start > next.end || value === old
  const mine = assignments.filter((a) => a.projectId === project.id)
  // 프로젝트 기간과 같이 움직이던 투입은 함께 바꾸고, 새 기간을 벗어나는 투입은 반드시 줄인다
  const rows = mine.map((a) => {
    let start = a.start, end = a.end
    if (ch.field === 'end') {
      if (follow && a.end === project.end) end = value
      if (end > value) end = value
    } else {
      if (follow && a.start === project.start) start = value
      if (start < value) start = value
    }
    return { a, start, end, changed: start !== a.start || end !== a.end, forced: (ch.field === 'end' && a.end > value) || (ch.field === 'start' && a.start < value) }
  })
  const changed = rows.filter((r) => r.changed)
  const adjErr = adjustedAssignmentsError(changed.map((r) => ({ start: r.start, end: r.end, name: people.find((p) => p.id === r.a.personId)?.name })))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 px-4 py-3"><div className="text-xs text-slate-500">프로젝트</div><div className="font-semibold">{project.name}</div></div>
        <div className="rounded-lg bg-slate-50 px-4 py-3"><div className="text-xs text-slate-500">{ch.field === 'end' ? '종료일' : '시작일'} 변경 전</div><div className="font-semibold">{fmtDot(old)}</div></div>
        <div className="rounded-lg border border-brand-500 px-4 py-3">
          <div className="text-xs text-slate-500">변경 후 (AI 해석, 수정 가능)</div>
          <input type="date" value={value} onChange={(e) => { setValue(e.target.value); updateWork(work.id, { change: { ...ch, value: e.target.value } }) }} className="font-semibold outline-none" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs text-slate-600">
        <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
        프로젝트와 같은 날짜로 투입된 인원도 함께 변경
      </label>
      <div>
        <h4 className="mb-1.5 text-sm font-semibold">영향받는 투입 {changed.length}명 <span className="font-normal text-slate-400">/ 전체 {mine.length}명</span></h4>
        {changed.length === 0 ? <div className="text-xs text-slate-500">바뀌는 투입이 없습니다.</div> : (
          <table className="m-cards m-flush m-nobreak w-full text-sm">
            <tbody>
              {changed.map(({ a, start, end, forced }) => (
                <tr key={a.id} className="border-t border-slate-100">
                  <td className="m-full order-1 py-1.5">{people.find((p) => p.id === a.personId)?.name} <span className="text-xs text-slate-500">{a.role}</span></td>
                  <td className="order-2 text-xs text-slate-500 line-through">{fmtDot(a.start)} ~ {fmtDot(a.end)}</td>
                  <td data-l="→" className="order-3 text-xs font-medium">{fmtDot(start)} ~ {fmtDot(end)}</td>
                  <td className={`m-full order-4 text-xs text-amber-700 ${forced ? '' : 'm-hide'}`}>{forced ? '새 기간을 벗어나 조정' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <ErrorNote msg={adjErr} />
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <Button variant="primary" disabled={invalid || !!adjErr}
          onClick={() => changeProject(work.id, project.id, { [ch.field]: value }, changed.map((r) => ({ id: r.a.id, start: r.start, end: r.end })))}>
          <Icon name="check" /> 확인 후 변경
        </Button>
      </div>
    </div>
  )
}
