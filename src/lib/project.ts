import { BASE_DATE } from '../data/base'
import type { Assignment, Project, Requirement } from '../types'

export const statusByDate = (start: string, end: string): Project['status'] =>
  end < BASE_DATE ? '종료' : start > BASE_DATE ? '예정' : '진행'

/**
 * 진행 중(또는 예정)인 투입: 종료일이 기준일 이후이고, 프로젝트가 종료 처리되지 않음.
 * 종료 처리한 프로젝트의 투입은 종료일이 기준일이어도 끝난 투입으로 본다.
 */
export const isLive = (a: Assignment, projects: Project[]) =>
  a.end >= BASE_DATE && projects.find((p) => p.id === a.projectId)?.status !== '종료'

/** 필요 인력별 배정 인원 */
export function fillOf(p: Project, assignments: Assignment[]) {
  const mine = assignments.filter((a) => a.projectId === p.id)
  const rows = p.requirements.map((r) => {
    const assigned = mine.filter((a) => a.requirementId === r.id)
    return { req: r, assigned, have: assigned.length, gap: Math.max(0, r.count - assigned.length) }
  })
  const need = p.requirements.reduce((s, r) => s + r.count, 0)
  const have = rows.reduce((s, r) => s + Math.min(r.have, r.req.count), 0)
  return { rows, need, have, gap: need - have, unassigned: mine.filter((a) => !p.requirements.some((r) => r.id === a.requirementId)) }
}

export const newRequirementId = (pid: string, list: Requirement[]) => `${pid}-R${list.length + 1}-${Date.now().toString(36).slice(-3)}`

/* ---------- 날짜 검증 (AI 경로와 자료실 직접 입력이 같은 규칙을 쓴다) ---------- */
const dot = (s: string) => s.replaceAll('-', '.')

/** 기간 기본 규칙: 날짜 입력, 시작일 ≤ 종료일 */
export function periodError(start: string, end: string, label = ''): string | null {
  if (!start || !end) return `${label}날짜를 입력하세요.`
  if (start > end) return `${label}시작일이 종료일보다 늦습니다.`
  return null
}

/** 투입 기간: 기본 규칙 + 프로젝트 기간 안 */
export function assignPeriodError(start: string, end: string, project?: Pick<Project, 'start' | 'end'>): string | null {
  const e = periodError(start, end, '투입 ')
  if (e) return e
  if (project && (start < project.start || end > project.end)) return `투입 기간이 프로젝트 기간(${dot(project.start)} ~ ${dot(project.end)})을 벗어납니다.`
  return null
}

/** 프로젝트 등록 / 수정: 기본 규칙 + 필요 인력 기간이 프로젝트 기간 안 */
export function projectError(d: Pick<Project, 'name' | 'start' | 'end' | 'requirements'>): string | null {
  if (!d.name.trim()) return '프로젝트명을 입력하세요.'
  const e = periodError(d.start, d.end, '프로젝트 ')
  if (e) return e
  if (!d.requirements.length) return '필요 인력을 1개 이상 입력하세요.'
  for (const r of d.requirements) {
    const re = periodError(r.start, r.end, `필요 인력(${r.role}) `)
    if (re) return re
    if (r.start < d.start || r.end > d.end) return `필요 인력(${r.role}) 기간이 프로젝트 기간을 벗어납니다.`
  }
  return null
}

/** 기간 변경으로 조정되는 투입: 새 기간 밖으로 완전히 벗어나는 투입이 있으면 안 됨 */
export function adjustedAssignmentsError(rows: { start: string; end: string; name?: string }[]): string | null {
  const out = rows.find((r) => r.start > r.end)
  return out ? `새 기간 밖에 있는 투입이 있습니다${out.name ? ` (${out.name})` : ''}. 먼저 해당 투입을 해제하세요.` : null
}

/** 종료 처리일: 프로젝트 시작일 이후 */
export function closeDateError(date: string, project: Pick<Project, 'start'>): string | null {
  if (!date) return '종료일을 입력하세요.'
  if (date < project.start) return `종료일이 프로젝트 시작일(${dot(project.start)})보다 빠릅니다.`
  return null
}
