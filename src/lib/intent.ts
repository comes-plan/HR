/**
 * 'AI 처리'를 흉내 내는 규칙 기반 해석기.
 * 실제 서비스에서는 이 자리에서 LLM이 문장을 구조화된 조건(JSON)으로 바꾼다.
 * 결과는 항상 화면에 칩/카드로 보여 주고 사람이 확인한다.
 */
import { BASE_DATE, DOMAINS, skillCodes } from '../data/mock'
import type { AssignDraft, Filters, Person, PersonType, Project, RequestKind } from '../types'
import { addDays, addMonths, inferYear, monthEnd, monthStart, nextMonth } from './date'

export function detectKind(text: string, hasFile: boolean): RequestKind {
  const t = text.replace(/\s+/g, ' ')
  if (hasFile) return 'resume'
  if (/(제안용|이력서|경력기술서).*(만들|작성|생성|뽑)|(만들|작성).*(이력서|경력기술서)/.test(t)) return 'resumeDoc'
  if (/(투입|배정).*(등록|배정해|넣어|해 ?줘|해줘)/.test(t) && !/현황/.test(t)) return 'assign'
  if (/(현황|리포트|보고서)/.test(t)) return 'status'
  if (/이력서.*(등록|올)/.test(t)) return 'resume'
  const f = parseFilters(t)
  if (f.skills.length || f.domain || f.minYears || /(찾아|인력|사람|가능|후보|누구)/.test(t)) return 'search'
  return 'unknown'
}

export function matchSkills(text: string): string[] {
  let t = text.toLowerCase()
  const found: string[] = []
  const syns = skillCodes
    .flatMap((s) => s.synonyms.map((syn) => ({ code: s.code, syn: syn.toLowerCase() })))
    .sort((a, b) => b.syn.length - a.syn.length)
  for (const { code, syn } of syns) {
    if (t.includes(syn)) {
      if (!found.includes(code)) found.push(code)
      t = t.replaceAll(syn, ' ')
    }
  }
  return found
}

function parsePeriod(t: string): { start: string; end: string } {
  // 2027-01-02 ~ 2027-06-30
  const full = [...t.matchAll(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/g)].map(
    (m) => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`,
  )
  if (full.length >= 2) return { start: full[0], end: full[1] }

  // 7/1~12/31
  const md = t.match(/(\d{1,2})\/(\d{1,2})\s*~\s*(\d{1,2})\/(\d{1,2})/)
  if (md) {
    const sy = inferYear(Number(md[1]))
    const ey = Number(md[3]) < Number(md[1]) ? sy + 1 : sy
    return {
      start: `${sy}-${md[1].padStart(2, '0')}-${md[2].padStart(2, '0')}`,
      end: `${ey}-${md[3].padStart(2, '0')}-${md[4].padStart(2, '0')}`,
    }
  }

  let start = addDays(BASE_DATE, 1)
  if (/다음 ?달/.test(t)) {
    const { y, m } = nextMonth()
    start = monthStart(y, m)
  } else {
    const mm = t.match(/(내년 ?)?(\d{1,2})월/)
    if (mm) {
      const m = Number(mm[2])
      const y = mm[1] ? Number(BASE_DATE.slice(0, 4)) + 1 : inferYear(m)
      start = monthStart(y, m)
    }
  }
  if (full.length === 1) start = full[0]

  const dur = t.match(/(\d{1,2})\s*개월/)
  const months = dur ? Number(dur[1]) : 3
  return { start, end: addDays(addMonths(start, months), -1) }
}

function parseExclusions(t: string): PersonType[] {
  const ex: PersonType[] = []
  if (/프리랜서\s*(제외|빼)/.test(t)) ex.push('프리랜서')
  if (/(인재풀|외부)\s*(제외|빼)/.test(t)) ex.push('인재풀')
  if (/정규직\s*(제외|빼)/.test(t)) ex.push('정규직')
  if (/정규직만/.test(t)) ex.push('프리랜서', '인재풀')
  if (/(내부|사내)\s*인력만/.test(t)) ex.push('인재풀')
  return [...new Set(ex)]
}

function parseMinYears(t: string): number | undefined {
  const m = t.match(/(?<!\d)(\d{1,2})\s*년\s*(이상|\+|차 이상)/)
  return m ? Number(m[1]) : undefined
}

function parseDomain(t: string): string | undefined {
  return DOMAINS.find((d) => t.includes(d))
}

export function parseFilters(text: string): Filters {
  const t = text.replace(/\s+/g, ' ')
  return {
    ...parsePeriod(t),
    skills: matchSkills(t),
    domain: parseDomain(t),
    minYears: parseMinYears(t),
    excludeTypes: parseExclusions(t),
  }
}

/** 이전 조건에 새 문장의 조건을 덧붙인다. 바뀐 항목만 덮어쓴다. */
export function refineFilters(prev: Filters, text: string): Filters {
  const t = text.replace(/\s+/g, ' ')
  const next = parseFilters(t)
  const hasPeriod = /(\d+월|개월|다음 ?달|\d{4}[.\-/]|\d+\/\d+)/.test(t)
  // "LoadRunner 빼고" 처럼 기술을 빼는 문장이면 해당 기술을 조건에서 제거한다.
  const removeSkills = /(빼|제외)/.test(t) ? next.skills : []
  return {
    start: hasPeriod ? next.start : prev.start,
    end: hasPeriod ? next.end : prev.end,
    skills: [...new Set([...prev.skills, ...next.skills])].filter((s) => !removeSkills.includes(s)),
    domain: next.domain ?? prev.domain,
    minYears: next.minYears ?? prev.minYears,
    excludeTypes: [...new Set([...prev.excludeTypes, ...next.excludeTypes])],
  }
}

export function findPerson(text: string, people: Person[]): Person | undefined {
  return [...people].sort((a, b) => b.name.length - a.name.length).find((p) => text.includes(p.name))
}

export function findProject(text: string, projects: Project[]): Project | undefined {
  return (
    projects.find((p) => text.includes(p.name)) ??
    projects.find((p) => text.includes(p.client)) ??
    projects.find((p) => p.name.split(' ').some((w) => w.length >= 3 && text.includes(w)))
  )
}

export function parseStatusMonth(text: string): string {
  if (/이번 ?달/.test(text)) return BASE_DATE.slice(0, 8) + '01'
  const mm = text.match(/(\d{1,2})월/)
  if (mm) {
    const m = Number(mm[1])
    return monthStart(inferYear(m), m)
  }
  const { y, m } = nextMonth()
  return monthStart(y, m)
}

export function parseAssign(text: string, people: Person[], projects: Project[]): AssignDraft {
  const person = findPerson(text, people)
  const project = findProject(text, projects)
  const hasPeriod = /(\d+월|개월|\d{4}[.\-/]|\d+\/\d+)/.test(text)
  const period = hasPeriod
    ? parsePeriod(text)
    : project
      ? { start: project.start > BASE_DATE ? project.start : addDays(BASE_DATE, 1), end: project.end }
      : parsePeriod(text)
  const role = text.match(/(PM|PL|리드|팀원|담당)/)?.[1] ?? '팀원'
  return {
    personId: person?.id,
    personName: person?.name ?? '',
    projectId: project?.id,
    projectName: project?.name ?? '',
    start: period.start,
    end: period.end,
    role,
  }
}

export const describeMonth = (iso: string) => {
  const [y, m] = iso.split('-')
  return `${y}년 ${Number(m)}월`
}

export const monthRange = (iso: string, count: number) => {
  const [y, m] = iso.split('-').map(Number)
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(y, m - 1 + i, 1)
    const yy = d.getFullYear()
    const mm = d.getMonth() + 1
    return { label: `${yy !== y && mm === 1 ? `${yy}.` : ''}${mm}월`, start: monthStart(yy, mm), end: monthEnd(yy, mm) }
  })
}
