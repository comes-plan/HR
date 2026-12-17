/**
 * 'AI 처리'를 흉내 내는 규칙 기반 해석기.
 * 실제 서비스에서는 이 자리에서 LLM이 문장을 구조화된 조건(JSON)으로 바꾼다.
 * 결과는 항상 화면에 칩/카드로 보여 주고 사람이 확인한다.
 */
import { BASE_DATE, DOMAINS, skillCodes } from '../data/mock'
import { ROLE_SKILLS, ROLE_TOOLS } from '../data/generate'
import type { AssignDraft, Filters, Person, PersonType, Project, ProjectChange, ProjectDraft, RequestKind, Requirement } from '../types'
import { addDays, addMonths, fromISO, inferYear, monthEnd, monthStart, nextMonth } from './date'

export function detectKind(text: string, hasFile: boolean): RequestKind {
  const t = text.replace(/\s+/g, ' ')
  if (hasFile) return /(rfp|제안요청|요구사항|과업|프로젝트)/i.test(t) ? 'project' : 'resume'
  // 근태 / 휴가는 그룹웨어 데이터라 아직 연동되지 않음
  if (/(휴가|연차|반차|병가|휴무|근태|출퇴근|출근|퇴근)/.test(t)) return 'attendance'
  if (/(종료 ?처리|종료해|종료시켜|마감 ?처리)/.test(t)) return 'projectClose'
  if (/(연장|단축)|((종료일|시작일|기간).*(변경|바꿔|로))/.test(t) && !/투입 ?등록/.test(t)) return 'projectChange'
  if (/(인력 ?구성|구성안|충원)/.test(t)) return 'staffing'
  if (/(제안용|이력서|경력기술서).*(만들|작성|생성|뽑)|(만들|작성).*(이력서|경력기술서)/.test(t)) return 'resumeDoc'
  if (/(투입|배정).*(등록|배정해|넣어|해 ?줘|해줘)/.test(t) && !/현황/.test(t)) return 'assign'
  if (/프로젝트.*(등록|생성|추가|만들)|(신규|새) ?프로젝트/.test(t)) return 'project'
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

  // 2027-03~08, 2027.03 ~ 2027.08
  const ymr = t.match(/(\d{4})[.\-/](\d{1,2})\s*~\s*(?:(\d{4})[.\-/])?(\d{1,2})(?![\d.\-/])/)
  if (ymr && full.length === 0) {
    const sy = Number(ymr[1]), sm = Number(ymr[2]), em = Number(ymr[4])
    const ey = ymr[3] ? Number(ymr[3]) : em < sm ? sy + 1 : sy
    return { start: monthStart(sy, sm), end: monthEnd(ey, em) }
  }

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

  // 이번 주 / 다음 주 / 이번 달 (기간을 따로 말하지 않은 경우)
  if (!/\d{1,2}\s*개월/.test(t)) {
    const dow = (fromISO(BASE_DATE).getDay() + 6) % 7 // 월=0 ... 일=6
    const sunday = addDays(BASE_DATE, 6 - dow)
    if (/이번 ?주/.test(t)) return { start: BASE_DATE, end: sunday }
    if (/다음 ?주/.test(t)) return { start: addDays(sunday, 1), end: addDays(sunday, 7) }
    if (/이번 ?달/.test(t)) return { start: BASE_DATE, end: monthEnd(Number(BASE_DATE.slice(0, 4)), Number(BASE_DATE.slice(5, 7))) }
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
  if (/이번 ?주/.test(t)) start = BASE_DATE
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
  const exact = projects.find((p) => text.includes(p.name))
  if (exact) return exact
  // 프로젝트 이름의 단어가 많이 겹칠수록 우선, 같으면 종료되지 않은 것 우선
  const score = (p: Project) => p.name.split(' ').filter((w) => w.length >= 2 && text.includes(w)).length + (text.includes(p.client) ? 1 : 0)
  const ranked = projects
    .map((p) => ({ p, s: score(p) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || Number(a.p.status === '종료') - Number(b.p.status === '종료'))
  return ranked[0]?.p
}

const ROLE_WORDS: [RegExp, string][] = [
  [/PM/i, 'PM'], [/성능/, '성능 테스트'], [/기능/, '기능 테스트'], [/자동화/, '테스트 자동화'], [/모바일|앱/, '모바일 앱 테스트'], [/보안/, '보안 테스트'],
]

export function inferDomain(text: string): string | undefined {
  const d = DOMAINS.find((x) => text.includes(x))
  if (d) return d
  if (/(은행|카드|증권|생명|보험|캐피탈|저축)/.test(text)) return '금융'
  if (/(몰|마켓|쇼핑|커머스)/.test(text)) return '커머스'
  if (/(공단|시청|교육청|공사|구청|도청)/.test(text)) return '공공'
  if (/(텔레콤|통신)/.test(text)) return '통신'
  if (/(전자|모터스|제조|화학)/.test(text)) return '제조'
  if (/(병원|의료원)/.test(text)) return '의료'
  return undefined
}

/** "바다생명 보험금 청구 시스템 검증 프로젝트 등록, 2027-03~08, 기능 3명 성능 2명 PM 1명" */
export function parseProjectDraft(text: string): ProjectDraft {
  const t = text.replace(/\s+/g, ' ')
  const low: string[] = []
  const name = t.split(/[,，]/)[0].replace(/(신규|새)\s*/g, '').replace(/프로젝트\s*(등록|생성|추가|만들어)?\s*(해\s*줘|해줘|하기)?/g, '').trim()
  const isCommand = !name || /^(RFP|제안요청서|요구사항)\S*$/i.test(name)
  if (isCommand) low.push('name')
  const client = isCommand ? '' : (name.split(' ')[0] ?? '')
  const domain = inferDomain(t)
  if (!domain) low.push('domain')
  const hasPeriod = /(\d+월|개월|\d{4}[.\-/]|\d+\/\d+)/.test(t)
  if (!hasPeriod) low.push('period')
  const { start, end } = parsePeriod(t)
  const tools = matchSkills(t)
  const reqs: Requirement[] = []
  for (const m of t.matchAll(/(PM|성능|기능|자동화|모바일|앱|보안)\s*(?:테스트|테스터|담당|인력)?\s*(\d+)\s*명/gi)) {
    const role = ROLE_WORDS.find(([re]) => re.test(m[1]))![1]
    const skills = [...new Set([...ROLE_SKILLS[role], ...tools.filter((c) => ROLE_TOOLS[role]?.includes(c))])]
    reqs.push({ id: `NEW-R${reqs.length}`, role, skills, count: Number(m[2]), start, end })
  }
  if (!reqs.length) {
    low.push('requirements')
    reqs.push({ id: 'NEW-R0', role: '기능 테스트', skills: ['FUNC'], count: 2, start, end })
  }
  return { name: isCommand ? '' : name, client, domain: domain ?? '금융', start, end, requirements: reqs, lowConfidence: low }
}

/** "카타증권 MTS 종료일 7월 말로 연장", "마바카드 2개월 연장", "... 종료일 2027-03-31로 변경" */
export function parseChange(text: string, projects: Project[]): ProjectChange {
  const p = findProject(text, projects)
  const field: ProjectChange['field'] = /시작/.test(text) ? 'start' : 'end'
  const base = p ? (field === 'end' ? p.end : p.start) : BASE_DATE
  let value = base
  const full = text.match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/)
  const plusM = text.match(/(\d{1,2})\s*개월\s*(연장|단축)/)
  const mm = text.match(/(\d{1,2})월\s*(말|초|\d{1,2}일)?/)
  if (full) value = `${full[1]}-${full[2].padStart(2, '0')}-${full[3].padStart(2, '0')}`
  else if (plusM) {
    const n = Number(plusM[1]) * (plusM[2] === '단축' ? -1 : 1)
    const [y, m] = base.split('-').map(Number)
    const d = new Date(y, m - 1 + n, 1)
    value = field === 'end' ? monthEnd(d.getFullYear(), d.getMonth() + 1) : monthStart(d.getFullYear(), d.getMonth() + 1)
  } else if (mm) {
    const m = Number(mm[1])
    let y = Number(base.slice(0, 4))
    const make = (yy: number) => (field === 'end' && mm[2] !== '초' ? monthEnd(yy, m) : monthStart(yy, m))
    if (p && make(y) < p.start) y += 1
    value = make(y)
  }
  return { projectId: p?.id, field, value }
}

export function parseStatusMonth(text: string): string {
  if (/이번 ?달/.test(text)) return BASE_DATE.slice(0, 8) + '01'
  if (/(지난|저번) ?달|전월/.test(text)) return addMonths(BASE_DATE.slice(0, 8) + '01', -1)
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
