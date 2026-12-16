import { BASE_DATE } from '../data/mock'
import type { Assignment, Availability, Candidate, Filters, Person, Project } from '../types'
import { fmtShort, overlaps } from './date'

export const AVAILABILITY_ORDER: Availability[] = ['즉시 가능', '곧 가능', '조정 필요', '외부']

/** 가용 여부는 AI가 아니라 DB의 투입 기간으로만 판단한다. */
export function classify(
  person: Person,
  f: Pick<Filters, 'start' | 'end'>,
  assignments: Assignment[],
  projects: Project[],
): { availability: Availability; note: string } {
  if (person.type === '인재풀') return { availability: '외부', note: `인재풀 / 이력 갱신 ${person.updatedAt}` }
  const mine = assignments.filter((a) => a.personId === person.id)
  const clash = mine.filter((a) => overlaps(a.start, a.end, f.start, f.end))
  const pname = (id: string) => projects.find((p) => p.id === id)?.name ?? id
  if (clash.length) {
    const a = clash[0]
    return { availability: '조정 필요', note: `${pname(a.projectId)} 투입 중 (~${fmtShort(a.end)})` }
  }
  const current = mine.find((a) => a.start <= BASE_DATE && a.end >= BASE_DATE)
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
