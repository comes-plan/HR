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
