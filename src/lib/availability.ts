import { BASE_DATE } from '../data/mock'
import type { Assignment, Availability, Candidate, Filters, Person, Project } from '../types'
import { daysBetween, fmtDot, fmtShort, overlaps } from './date'
import { isLive } from './project'

export const AVAILABILITY_ORDER: Availability[] = ['즉시 가능', '곧 가능', '조정 필요', '외부']

/** 가용 여부는 AI가 아니라 DB의 투입 기간으로만 판단한다. */
export function classify(
  person: Person,
  f: Pick<Filters, 'start' | 'end'>,
  assignments: Assignment[],
  projects: Project[],
): { availability: Availability; note: string } {
  if (person.type === '인재풀') return { availability: '외부', note: `인재풀 / 마지막 확인 ${fmtDot(person.updatedAt)}` }
  const mine = assignments.filter((a) => a.personId === person.id)
  const clash = mine.filter((a) => overlaps(a.start, a.end, f.start, f.end))
  const pname = (id: string) => projects.find((p) => p.id === id)?.name ?? id
  if (clash.length) {
    const a = clash[0]
    return { availability: '조정 필요', note: `${pname(a.projectId)} 투입 중 (~${fmtShort(a.end)})` }
  }
  const current = mine.find((a) => a.start <= BASE_DATE && isLive(a, projects))
  if (current) return { availability: '곧 가능', note: `${fmtShort(current.end)} 투입 종료 예정` }
  return { availability: '즉시 가능', note: '현재 투입 없음' }
}

export function findCandidates(
  f: Filters,
  people: Person[],
  assignments: Assignment[],
  projects: Project[],
): Candidate[] {
  return people
    .filter((p) => !f.excludeTypes.includes(p.type))
    .map((person) => {
      const codes = person.skills.map((s) => s.code)
      const matched = f.skills.filter((s) => codes.includes(s))
      const missing = f.skills.filter((s) => !codes.includes(s))
      const domainMatch = !!f.domain && person.history.some((h) => h.domain === f.domain)
      const { availability, note } = classify(person, f, assignments, projects)
      const score = matched.length * 10 + (domainMatch ? 6 : 0) + Math.min(person.careerYears, 15) / 3
      return { person, availability, note, matched, missing, domainMatch, score }
    })
    .filter((c) => (f.skills.length ? c.matched.length > 0 : true))
    .filter((c) => (f.domain && !f.skills.length ? c.domainMatch : true))
    .filter((c) => (f.minYears ? c.person.careerYears >= f.minYears : true))
    .sort(
      (a, b) =>
        AVAILABILITY_ORDER.indexOf(a.availability) - AVAILABILITY_ORDER.indexOf(b.availability) || b.score - a.score,
    )
}

/** 인력 목록의 현재 상태: 기준일의 투입 데이터로만 판단 */
export type WorkState = '투입 중' | '대기' | '외부'
export function workState(p: Person, assignments: Assignment[], projects: Project[]): { state: WorkState; note: string; idle: boolean } {
  const pname = (id: string) => projects.find((x) => x.id === id)?.name ?? id
  if (p.type === '인재풀') return { state: '외부', note: '', idle: false }
  const mine = assignments.filter((a) => a.personId === p.id)
  const cur = mine.find((a) => a.start <= BASE_DATE && isLive(a, projects))
  if (cur) return { state: '투입 중', note: `${pname(cur.projectId)} (~${fmtShort(cur.end)})`, idle: false }
  const next = mine.filter((a) => a.start > BASE_DATE).sort((a, b) => a.start.localeCompare(b.start))[0]
  return { state: '대기', note: next ? `${fmtShort(next.start)} ${pname(next.projectId)} 투입 예정` : '', idle: !next }
}

/** 인재풀 확인 주기 (일) */
export const POOL_CHECK_DAYS = 90

/**
 * 이력 갱신 / 확인 필요 판단
 * - 정규직 / 프리랜서: 마지막 갱신일 이후에 끝난 투입이 있으면 (새 경험이 이력에 확인되지 않음)
 * - 인재풀: 투입 기록이 없으므로 마지막 확인일로부터 POOL_CHECK_DAYS 경과
 */
export function updateNeed(p: Person, assignments: Assignment[], projects: Project[]): string | null {
  if (p.type === '인재풀') return daysBetween(p.updatedAt, BASE_DATE) > POOL_CHECK_DAYS ? `마지막 확인 후 ${POOL_CHECK_DAYS}일 경과` : null
  const ended = assignments
    .filter((a) => a.personId === p.id && !isLive(a, projects) && a.end > p.updatedAt)
    .sort((a, b) => b.end.localeCompare(a.end))
  if (!ended.length) return null
  const name = projects.find((x) => x.id === ended[0].projectId)?.name ?? ''
  return `갱신 후 종료된 투입 ${ended.length}건 (${name} ~${fmtShort(ended[0].end)})`
}
