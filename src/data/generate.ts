/**
 * 시드 데이터 생성기.
 * 고정 시드 난수를 써서 매번 같은 결과가 나온다. 대표 인력 / 프로젝트(mock.ts)를 먼저 두고,
 * 그 주변을 생성 데이터로 채운다.
 *
 * 규칙
 * - 프로젝트 이력은 '끝난 것'만 담는다. 진행 중 / 예정 투입은 투입 데이터에만 있다.
 * - 2025-01 이전 이력은 시스템 도입 전 기록(가상 이력)으로 만들고,
 *   이후 이력은 종료된 프로젝트의 투입에서 만들어진다.
 */
import { careerYearsOf } from '../lib/career'
import type { Assignment, CareerItem, Certificate, EducationItem, Person, PersonSkill, PersonType, Project, ProjectHistory, Requirement, Training } from '../types'
import { BASE_DATE } from './base'

/* ---------- 고정 시드 난수 ---------- */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rnd = mulberry32(20261217)
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1))
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)]
const chance = (p: number) => rnd() < p
const shuffle = <T,>(arr: T[]) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/* ---------- 날짜 (YYYY-MM 기준) ---------- */
const ymNum = (s: string) => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7)) - 1
const numYm = (n: number) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`
const BASE_N = ymNum(BASE_DATE)
const monthFirst = (ym: string) => `${ym}-01`
const monthLast = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`
}
/** 시스템 도입 시점: 이 이후 이력은 프로젝트 투입에서 만들어진다 */
const SYSTEM_START = ymNum('2025-01')

/* ---------- 이름 / 고객사 ---------- */
const SURNAMES = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍', '전', '고', '문', '양', '손', '배', '백', '허', '유', '남']
const GIVEN = ['민서', '서준', '하준', '지우', '도현', '수아', '예준', '지호', '서윤', '시우', '하린', '주원', '지민', '현우', '유진', '건우', '채원', '우진', '수빈', '준혁', '다은', '승민', '예린', '태윤', '나연', '동하', '소율', '재원', '가은', '성훈', '은지', '민재', '세아', '정우', '하은', '시현', '윤호', '지안', '준서', '아린', '상민', '혜원', '진우', '보람', '경민', '다인', '영훈', '수정']

export const CLIENTS: Record<string, string[]> = {
  금융: ['가람은행', '누리카드', '다솜증권', '라온생명', '미르캐피탈', '바른저축은행', '새솔손해보험', '온새미은행'],
  커머스: ['아름마켓', '자람쇼핑', '차오름몰', '하랑커머스'],
  공공: ['카이공단', '타래시청', '파란교육청', '하늘공사'],
  통신: ['가온텔레콤', '나래통신'],
  제조: ['다올전자', '라움모터스'],
  의료: ['마루병원', '바다의료원'],
}
const SYSTEMS: Record<string, string[]> = {
  금융: ['차세대 시스템', '인터넷뱅킹', '모바일뱅킹', '카드 승인 시스템', 'MTS', '보험금 청구 시스템', '대출 심사 시스템'],
  커머스: ['쇼핑 앱 리뉴얼', '주문 / 결제 시스템', '정산 시스템'],
  공공: ['통합 포털', '민원 시스템', '행정 정보 시스템'],
  통신: ['요금 시스템', '고객 포털'],
  제조: ['MES', 'ERP'],
  의료: ['EMR', '진료 예약 시스템'],
}
const WORK = ['검증', '통합 테스트', '성능 테스트', '테스트 자동화', 'QA']
const OTHER_COMPANIES = ['한결소프트', '누리시스템', '대한정보기술', '동방시스템', '바른정보', '모바일웍스', '하나정보', '두리소프트', '가온시스템', '솔빛정보', '위드테크', '새벽아이티', '한울데이타', '미래큐에이']
const DEPTS = ['QA팀', '품질관리팀', '품질보증팀', '테스트팀', '개발팀', '품질혁신팀']
const SCHOOLS = ['한국대학교', '미래대학교', '한강대학교', '동해대학교', '남부대학교', '서해대학교', '중앙대학교', '가람대학교', '새솔대학교', '누리대학교']
const COLLEGES = ['한빛전문대학', '새빛전문대학', '누리전문대학']
const HIGHS = ['서울고등학교', '세종고등학교', '한빛고등학교', '누리고등학교', '가람고등학교']
const MAJORS = ['컴퓨터공학과', '소프트웨어공학과', '정보통신공학과', '산업공학과', '전자공학과', '정보통계학과', '경영정보학과', '정보보호학과', '전산학과']

/* ---------- 직무별 기술 구성 ---------- */
export type Specialty = '성능' | '기능' | '자동화' | '모바일' | '보안' | 'PM'
const SPEC: Record<Specialty, { core: string; tools: string[]; extra: string[]; duty: string; desc: string[] }> = {
  성능: { core: 'PERF', tools: ['JMETER', 'LOADRUNNER', 'NGRINDER', 'K6'], extra: ['JAVA', 'PYTHON', 'SQL'], duty: '성능 테스트', desc: ['부하 테스트 설계 및 수행', '병목 분석 및 튜닝 지원', '동시 사용자 목표 성능 검증'] },
  기능: { core: 'FUNC', tools: ['POSTMAN', 'SQL', 'API'], extra: ['JAVA', 'SELENIUM'], duty: '기능 테스트', desc: ['기능 / 회귀 테스트 수행', '테스트 케이스 설계 및 결함 관리', '통합 테스트 시나리오 수행'] },
  자동화: { core: 'AUTO', tools: ['SELENIUM', 'PLAYWRIGHT', 'CYPRESS', 'APPIUM', 'JENKINS'], extra: ['JAVA', 'PYTHON', 'JS'], duty: '테스트 자동화', desc: ['회귀 테스트 자동화 스크립트 개발', 'CI 연동 자동화 체계 구축', '자동화 대상 선정 및 유지보수'] },
  모바일: { core: 'MOBILE', tools: ['APPIUM', 'ANDROID', 'IOS', 'FUNC'], extra: ['JAVA', 'POSTMAN'], duty: '모바일 앱 테스트', desc: ['iOS / Android 앱 기능 테스트', '단말 호환성 테스트', '앱 회귀 테스트 수행'] },
  보안: { core: 'SEC', tools: ['API', 'PYTHON'], extra: ['SQL', 'POSTMAN'], duty: '보안 테스트', desc: ['웹 / 앱 취약점 점검', '보안 요구사항 검증'] },
  PM: { core: 'FUNC', tools: ['SQL', 'API'], extra: ['POSTMAN'], duty: '검증 PM', desc: ['검증 범위 / 일정 관리 총괄', '품질 지표 관리 및 보고'] },
}
const ROLE_OF: Record<Specialty, string> = { 성능: '성능 테스트', 기능: '기능 테스트', 자동화: '테스트 자동화', 모바일: '모바일 앱 테스트', 보안: '보안 테스트', PM: 'PM' }
export const SPECIALTY_OF_ROLE: Record<string, Specialty> = Object.fromEntries(Object.entries(ROLE_OF).map(([k, v]) => [v, k as Specialty]))
/** 역할별 수행 내용 예시 (프로젝트 종료 시 이력 초안에 사용) */
export const ROLE_DESC: Record<string, string> = Object.fromEntries((Object.keys(SPEC) as Specialty[]).map((s) => [ROLE_OF[s], SPEC[s].desc[0]]))
export const ROLE_LIST = (Object.keys(SPEC) as Specialty[]).map((s) => ROLE_OF[s])
/** 역할별로 함께 쓰는 도구 (요청 문장에서 도구를 언급하면 해당 역할 조건에 붙인다) */
export const ROLE_TOOLS: Record<string, string[]> = Object.fromEntries((Object.keys(SPEC) as Specialty[]).map((s) => [ROLE_OF[s], SPEC[s].tools]))
export const ROLE_SKILLS: Record<string, string[]> = Object.fromEntries(
  (Object.keys(SPEC) as Specialty[]).map((s) => [ROLE_OF[s], s === 'PM' ? ['FUNC'] : [SPEC[s].core]]),
)

const level = (y: number): PersonSkill['level'] => (y < 2 ? '초급' : y < 5 ? '중급' : y < 9 ? '고급' : '특급')
const titleOf = (type: PersonType, y: number) =>
  type === '정규직' ? (y < 3 ? '전임' : y < 6 ? '선임' : y < 11 ? '책임' : '수석') : y < 4 ? '초급' : y < 8 ? '중급' : y < 13 ? '고급' : '특급'

/* ---------- 인력 생성 ---------- */
interface GenPerson extends Person {
  specialty: Specialty
}

function genPerson(id: string, name: string, type: PersonType, specialty: Specialty, vendors: string[]): GenPerson {
  const years = specialty === 'PM' ? int(12, 19) : type === '정규직' ? pick([1, 1, 2, 3, 3, 4, 5, 5, 6, 7, 8, 9, 11, 13]) : type === '프리랜서' ? int(3, 14) : int(1, 10)
  const totalMonths = years * 12 + int(0, 11)
  const spec = SPEC[specialty]

  // 경력: 현재(또는 최근)부터 거꾸로 쌓는다
  const careers: CareerItem[] = []
  let end = type === '인재풀' ? BASE_N - int(1, 8) : -1 // -1: 재직 중
  let remaining = totalMonths
  const companies = shuffle(OTHER_COMPANIES)
  let k = 0
  while (remaining > 0) {
    const endN = end === -1 ? BASE_N : end
    const len = k === 0 && type !== '인재풀' ? Math.min(remaining, int(12, 96)) : Math.min(remaining, int(18, 60))
    const startN = endN - len + 1
    const isCurrent = end === -1
    const company = isCurrent ? (type === '정규직' ? '컴즈' : '프리랜서') : companies[k % companies.length]
    const position = company === '프리랜서' ? '' : pick(['사원', '주임', '대리', '선임', '과장', '책임'])
    careers.push({
      company,
      dept: company === '프리랜서' ? '' : company === '컴즈' ? pick(['성능품질팀', '기능품질팀', '자동화팀', '모바일품질팀', '검증사업부']) : pick(DEPTS),
      position: company === '컴즈' ? titleOf('정규직', years) : position,
      duty: spec.duty,
      start: numYm(startN),
      end: isCurrent ? '' : numYm(endN),
      employment: company === '프리랜서' ? '프리랜서' : chance(0.1) ? '계약직' : '정규직',
    })
    remaining -= len
    end = startN - 1 - (chance(0.25) ? int(3, 7) : int(0, 2)) // 가끔 공백
    k++
    if (k > 4) break
  }
  const firstStart = ymNum(careers[careers.length - 1].start)

  // 학력
  const r = rnd()
  const finalLevel: EducationItem['level'] = r < 0.07 ? '고등학교' : r < 0.2 ? '전문대학' : r < 0.9 ? '대학교' : '대학원(석사)'
  const educations: EducationItem[] = []
  const grad = firstStart - int(1, 10)
  const major = specialty === '보안' ? '정보보호학과' : pick(MAJORS)
  if (finalLevel === '대학원(석사)') {
    educations.push({ school: pick(SCHOOLS), level: '대학원(석사)', major: '소프트웨어공학', start: numYm(grad - 24), end: numYm(grad), status: '졸업' })
    educations.push({ school: pick(SCHOOLS), level: '대학교', major, start: numYm(grad - 24 - 48 - int(0, 24)), end: numYm(grad - 24), status: '졸업' })
  } else if (finalLevel === '대학교') {
    const dur = 48 + (chance(0.5) ? 24 : 0) // 남성 군복무 등으로 6년 걸리는 경우
    educations.push({ school: pick(SCHOOLS), level: '대학교', major, start: numYm(grad - dur), end: numYm(grad), status: '졸업' })
  } else if (finalLevel === '전문대학') {
    educations.push({ school: pick(COLLEGES), level: '전문대학', major: pick(['소프트웨어과', '컴퓨터정보과']), start: numYm(grad - 24), end: numYm(grad), status: '졸업' })
  } else {
    educations.push({ school: pick(HIGHS), level: '고등학교', major: '', start: numYm(grad - 36), end: numYm(grad), status: '졸업' })
  }

  // 기술
  const tools = shuffle(spec.tools).slice(0, int(2, 3))
  const extra = shuffle(spec.extra).slice(0, int(0, 2))
  const mk = (code: string, y: number): PersonSkill => ({ code, years: y, level: level(y) })
  const skills: PersonSkill[] = [mk(spec.core, Math.max(1, years - int(0, 2)))]
  for (const c of [...tools, ...extra]) if (!skills.some((s) => s.code === c)) skills.push(mk(c, Math.max(1, int(1, years))))

  // 자격증
  const certificates: Certificate[] = []
  const cy = (from: number) => numYm(Math.min(BASE_N - 1, from + int(-6, 36)))
  if (finalLevel !== '고등학교' && chance(0.6)) certificates.push({ name: '정보처리기사', issuer: '한국산업인력공단', acquired: cy(grad - 8), kind: '국가기술' })
  else if (chance(0.4)) certificates.push({ name: '정보처리산업기사', issuer: '한국산업인력공단', acquired: cy(grad - 6), kind: '국가기술' })
  if (chance(0.45)) certificates.push({ name: 'ISTQB CTFL', issuer: 'KSTQB', acquired: cy(firstStart + 6), kind: '국제' })
  if (years >= 8 && chance(0.25)) certificates.push({ name: 'ISTQB CTAL-TA', issuer: 'KSTQB', acquired: cy(firstStart + 48), kind: '국제' })
  if (chance(0.2)) certificates.push({ name: 'SQLD', issuer: '한국데이터산업진흥원', acquired: cy(firstStart + 12), kind: '국가공인' })
  if (specialty === '보안') certificates.push({ name: '정보보안기사', issuer: '한국인터넷진흥원', acquired: cy(firstStart + 12), kind: '국가기술' })
  if (specialty === 'PM' && chance(0.5)) certificates.push({ name: 'PMP', issuer: 'PMI', acquired: cy(firstStart + 72), kind: '국제' })

  // 교육
  const COURSES: Record<Specialty, [string, string, string][]> = {
    성능: [['성능 테스트 실무 (JMeter)', '한국소프트웨어기술진흥협회', 'JMeter'], ['LoadRunner 실무', '테스트웍스 교육센터', 'LoadRunner']],
    기능: [['SW 테스트 전문가 양성과정', '한국소프트웨어기술진흥협회', '테스트 설계'], ['API 테스트 실무', '코드랩 아카데미', 'Postman']],
    자동화: [['테스트 자동화 실무 (Playwright)', '테스트웍스 교육센터', 'Playwright'], ['CI/CD 파이프라인 구축', '그린IT아카데미', 'Jenkins']],
    모바일: [['모바일 앱 테스트 자동화 (Appium)', '테스트웍스 교육센터', 'Appium']],
    보안: [['웹 모의해킹 실무', '시큐어랩', '보안 테스트']],
    PM: [['IT 프로젝트 관리 실무', '한국생산성본부', '프로젝트 관리']],
  }
  const trainings: Training[] = []
  for (const [n, inst, sk] of shuffle(COURSES[specialty]).slice(0, int(0, 2))) {
    const s = Math.min(BASE_N - 2, firstStart + int(-4, Math.max(0, totalMonths - 3)))
    trainings.push({ name: n, institute: inst, start: numYm(s), end: numYm(s + int(0, 3)), completed: chance(0.92), skills: sk })
  }

  // 도입 이전 가상 이력
  const history: ProjectHistory[] = []
  for (const c of careers) {
    const s0 = ymNum(c.start)
    const e0 = Math.min(c.end ? ymNum(c.end) : BASE_N, SYSTEM_START - 1)
    let cur = s0 + int(0, 3)
    while (cur + 4 <= e0 && history.length < 9) {
      const len = int(4, 11)
      const e = Math.min(e0, cur + len - 1)
      const domain = pick(Object.keys(CLIENTS))
      const client = pick(CLIENTS[domain])
      history.push({
        name: `${client} ${pick(SYSTEMS[domain])} ${pick(WORK)}`,
        company: c.company,
        client,
        domain,
        start: numYm(cur),
        end: numYm(e),
        role: years >= 10 && chance(0.4) ? (specialty === 'PM' ? 'PM' : 'PL') : '팀원',
        description: pick(spec.desc),
        skills: [spec.core, ...tools.filter(() => chance(0.5))],
      })
      cur = e + 1 + int(0, 4)
    }
  }

  const person: GenPerson = {
    id, name, type, specialty,
    vendor: type === '정규직' ? undefined : chance(0.85) ? pick(vendors) : undefined,
    title: titleOf(type, years),
    email: `user${id.toLowerCase()}@example.com`,
    phone: `010-0000-${id.replace(/\D/g, '').padStart(4, '0')}`,
    careerYears: 0,
    skills, careers, educations, certificates, trainings, history,
    updatedAt: monthFirst(numYm(BASE_N - (chance(0.15) ? int(4, 9) : int(0, 2)))).replace(/-01$/, `-${String(int(1, 28)).padStart(2, '0')}`),
  }
  person.careerYears = careerYearsOf(person.careers)
  person.skills = person.skills.map((s) => {
    const y = Math.max(1, Math.min(s.years, person.careerYears))
    return { ...s, years: y, level: level(y) }
  })
  return person
}

/* ---------- 프로젝트 생성 ---------- */
function genProject(id: string, startN: number, months: number, used: Set<string>): Project {
  let domain = '', client = '', name = ''
  do {
    domain = pick(['금융', '금융', '금융', '커머스', '커머스', '공공', '공공', '통신', '제조', '의료'])
    client = pick(CLIENTS[domain])
    name = `${client} ${pick(SYSTEMS[domain])} ${pick(WORK)}`
  } while (used.has(name))
  used.add(name)
  const start = monthFirst(numYm(startN))
  const end = monthLast(numYm(startN + months - 1))
  const roles = shuffle<Specialty>(['기능', '기능', '성능', '자동화', '모바일', '보안']).slice(0, int(2, 3))
  const uniq = [...new Set<Specialty>(roles)]
  const requirements: Requirement[] = []
  if (months >= 6) requirements.push({ id: `${id}-R0`, role: 'PM', skills: ['FUNC'], count: 1, start, end })
  uniq.forEach((sp, i) => {
    const count = sp === '기능' ? int(2, 4) : sp === '보안' ? 1 : int(1, 3)
    // 성능 / 보안은 후반부에만 필요한 경우가 많다
    const late = (sp === '성능' || sp === '보안') && months >= 6
    const rs = late ? monthFirst(numYm(startN + months - int(2, 4))) : start
    requirements.push({ id: `${id}-R${i + 1}`, role: ROLE_OF[sp], skills: [SPEC[sp].core], count, start: rs, end })
  })
  const status: Project['status'] = end < BASE_DATE ? '종료' : start > BASE_DATE ? '예정' : '진행'
  return { id, name, client, domain, start, end, status, requirements }
}

/* ---------- 전체 조립 ---------- */
export function buildSeed(heroPeople: Person[], heroProjects: Project[], heroAssignments: Assignment[], vendors: string[]) {
  const usedNames = new Set(heroPeople.map((p) => p.name))
  const name = () => {
    let n = ''
    do n = pick(SURNAMES) + pick(GIVEN)
    while (usedNames.has(n))
    usedNames.add(n)
    return n
  }

  // 인력: 정규직 36 / 프리랜서 24 / 인재풀 15 (대표 인력 포함)
  const plan: [PersonType, Specialty[], number][] = [
    ['정규직', ['기능', '기능', '기능', '성능', '성능', '자동화', '자동화', '모바일', '보안', 'PM'], 29],
    ['프리랜서', ['기능', '기능', '성능', '성능', '자동화', '모바일', '보안'], 20],
    ['인재풀', ['기능', '기능', '성능', '자동화', '모바일'], 13],
  ]
  const gen: GenPerson[] = []
  let seq = 100
  for (const [type, specs, n] of plan) {
    for (let i = 0; i < n; i++) {
      const pre = type === '정규직' ? 'H' : type === '프리랜서' ? 'F' : 'R'
      gen.push(genPerson(`${pre}${++seq}`, name(), type, specs[i % specs.length], vendors))
    }
  }

  // 프로젝트: 종료 10 / 진행 10 / 예정 4 수준이 되도록 시작 시점을 나눈다 (대표 프로젝트 포함)
  const usedProj = new Set(heroProjects.map((p) => p.name))
  const projects: Project[] = [...heroProjects]
  let pseq = 10
  const plans: [number, number][] = [
    // [시작 (기준월 대비), 기간(개월)]
    [-23, 6], [-21, 8], [-19, 5], [-17, 7], [-15, 6], [-13, 9], [-11, 5], [-9, 6], [-7, 5],
    [-10, 11], [-8, 10], [-6, 7], [-4, 7], [-3, 4], [-2, 8], [-1, 5],
    [1, 6], [2, 8], [3, 5],
  ]
  for (const [s, m] of plans) projects.push(genProject(`P${++pseq}`, BASE_N + s, m, usedProj))
  projects.sort((a, b) => a.start.localeCompare(b.start))

  const people: Person[] = [...heroPeople, ...gen]
  const assignments: Assignment[] = [...heroAssignments]
  const staff = people.filter((p) => p.type !== '인재풀')
  const specialtyOf = (p: Person) => (p as GenPerson).specialty
  const busy = (pid: string, s: string, e: string) => assignments.some((a) => a.personId === pid && a.start <= e && a.end >= s)
  let aseq = 100

  // 필요 인력 채우기: 종료 프로젝트는 모두, 진행은 대부분, 예정은 절반 정도
  for (const pr of projects) {
    const fillRate = pr.status === '종료' ? 1 : pr.status === '진행' ? 0.8 : 0.4
    for (const req of pr.requirements) {
      const have = assignments.filter((a) => a.projectId === pr.id && (a.requirementId === req.id || (!a.requirementId && a.role === req.role))).length
      const want = Math.max(0, Math.round(req.count * fillRate) - have)
      const sp = SPECIALTY_OF_ROLE[req.role]
      const cands = shuffle(staff)
        .filter((p) => (sp === 'PM' ? p.careerYears >= 12 : p.skills.some((s) => req.skills.includes(s.code))))
        .filter((p) => !busy(p.id, req.start, req.end))
        .sort((a, b) => Number(specialtyOf(b) === sp) - Number(specialtyOf(a) === sp))
      for (const p of cands.slice(0, want)) {
        assignments.push({ id: `A${++aseq}`, personId: p.id, projectId: pr.id, requirementId: req.id, start: req.start, end: req.end, role: req.role === 'PM' ? 'PM' : `${req.role} 담당` })
        if (req.role === 'PM' && !pr.pm) pr.pm = p.id
      }
    }
  }

  // 종료 프로젝트는 실제 투입된 인원이 곧 필요 인원 (지난 사실이므로 '부족'이 없다)
  for (const pr of projects.filter((p) => p.status === '종료')) {
    pr.requirements = pr.requirements
      .map((r) => ({ ...r, count: assignments.filter((a) => a.projectId === pr.id && a.requirementId === r.id).length }))
      .filter((r) => r.count > 0)
  }

  // 종료된 투입 → 프로젝트 이력
  for (const a of assignments) {
    if (a.end >= BASE_DATE) continue
    const p = people.find((x) => x.id === a.personId)!
    const pr = projects.find((x) => x.id === a.projectId)!
    if (p.history.some((h) => h.name === pr.name)) continue
    const req = pr.requirements.find((r) => r.id === a.requirementId)
    const sp = req ? SPECIALTY_OF_ROLE[req.role] : specialtyOf(p)
    const spec = SPEC[sp ?? '기능']
    p.history.push({
      name: pr.name,
      company: p.type === '정규직' ? '컴즈' : '프리랜서',
      client: pr.client,
      domain: pr.domain,
      start: a.start.slice(0, 7),
      end: a.end.slice(0, 7),
      role: a.role,
      description: pick(spec.desc),
      skills: p.skills.filter((s) => s.code === spec.core || spec.tools.includes(s.code)).map((s) => s.code).slice(0, 3),
    })
  }
  people.forEach((p) => p.history.sort((a, b) => b.start.localeCompare(a.start)))

  return { people, projects, assignments }
}
