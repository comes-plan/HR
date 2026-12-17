import { BASE_DATE, skillCodes } from '../data/mock'
import type { Assignment, Availability, Candidate, Filters, Person, Project } from '../types'
import { addDays, daysBetween, fmtDot, fmtShort, overlaps } from './date'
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
    // 요청 기간 중 일부만 겹치면 가능한 시점을 함께 표시 (분류는 '조정 필요' 그대로)
    const lastEnd = clash.reduce((m, x) => (x.end > m ? x.end : m), clash[0].end)
    const firstStart = clash.reduce((m, x) => (x.start < m ? x.start : m), clash[0].start)
    const a = [...clash].sort((x, y) => y.end.localeCompare(x.end))[0]
    const what = `${pname(a.projectId)} ${a.start > BASE_DATE ? '투입 예정' : '투입 중'} (${a.start > BASE_DATE ? fmtShort(a.start) : ''}~${fmtShort(a.end)})${clash.length > 1 ? ` 외 ${clash.length - 1}건` : ''}`
    const partial = lastEnd < f.end ? ` → ${fmtShort(addDays(lastEnd, 1))}부터 가능` : firstStart > f.start ? ` → ${fmtShort(addDays(firstStart, -1))}까지 가능` : ''
    return { availability: '조정 필요', note: what + partial }
  }
  const current = mine.find((a) => a.start <= BASE_DATE && isLive(a, projects))
  if (current) return { availability: '곧 가능', note: `${fmtShort(current.end)} 투입 종료 예정` }
  return { availability: '즉시 가능', note: '현재 투입 없음' }
}

/**
 * 인력 검색. 기술 / 도메인 / 연수는 모두 필수 조건이다.
 * 조건을 일부만 충족한 사람도 돌려주되 gaps에 부족한 조건을 담는다 (화면에서 따로 표시).
 * 후보 범위: 기술을 하나 이상 가졌거나, 기술 조건 없이 도메인만 걸었을 때 도메인 경험이 있는 사람.
 */
export function findCandidates(
  f: Filters,
  people: Person[],
  assignments: Assignment[],
  projects: Project[],
): Candidate[] {
  const sname = (code: string) => skillCodes.find((s) => s.code === code)?.name ?? code
  return people
    .filter((p) => !f.excludeTypes.includes(p.type))
    .map((person) => {
      const codes = person.skills.map((s) => s.code)
      const matched = f.skills.filter((s) => codes.includes(s))
      const missing = f.skills.filter((s) => !codes.includes(s))
      const domainMatch = !!f.domain && person.history.some((h) => h.domain === f.domain)
      const gaps = missing.map((s) => `${sname(s)} 없음`)
      if (f.domain && !domainMatch) gaps.push(`${f.domain} 경험 없음`)
      if (f.minYears) {
        if (f.yearsSkill) {
          const y = person.skills.find((s) => s.code === f.yearsSkill)?.years
          if (y !== undefined && y < f.minYears) gaps.push(`${sname(f.yearsSkill)} ${y}년 (${f.minYears}년 필요)`)
          if (y === undefined && !missing.includes(f.yearsSkill)) gaps.push(`${sname(f.yearsSkill)} 없음`)
        } else if (person.careerYears < f.minYears) gaps.push(`총 경력 ${person.careerYears}년 (${f.minYears}년 필요)`)
      }
      const { availability, note } = classify(person, f, assignments, projects)
      const score = matched.length * 10 + (domainMatch ? 6 : 0) + Math.min(person.careerYears, 15) / 3 - gaps.length * 20
      return { person, availability, note, matched, missing, domainMatch, gaps, score }
    })
    .filter((c) => (f.skills.length ? c.matched.length > 0 : true))
    .filter((c) => (f.domain && !f.skills.length ? c.domainMatch : true))
    .filter((c) => (f.minYears && !f.skills.length && !f.domain ? c.gaps.length === 0 : true))
    .sort(
      (a, b) =>
        Number(a.gaps.length > 0) - Number(b.gaps.length > 0) ||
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

/** 30일 안에 끝나는 진행 중 투입 (홈 카드와 인력 목록 필터가 같은 기준을 쓴다) */
export const ENDING_DAYS = 30
export function endingSoon(p: Person, assignments: Assignment[], projects: Project[]): Assignment | undefined {
  return assignments
    .filter((a) => a.personId === p.id && a.start <= BASE_DATE && isLive(a, projects) && a.end <= addDays(BASE_DATE, ENDING_DAYS))
    .sort((a, b) => a.end.localeCompare(b.end))[0]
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
