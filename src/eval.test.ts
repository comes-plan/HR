/**
 * 평가 세트 / 회귀 테스트
 * - 시연 문장과 평가에서 지적된 예외 문장을 고정한다.
 * - 나중에 규칙 기반 해석을 LLM으로 바꿔도 같은 기대값으로 검증한다.
 */
import { describe, expect, it } from 'vitest'
import { assignments, people, projects } from './data/mock'
import { classify, endingSoon, findCandidates, updateNeed, workState } from './lib/availability'
import { detectKind, parseAssign, parseAssignChange, parseChange, parseFilters, parseStatusMonth } from './lib/intent'
import { assignPeriodError, closeDateError, isLive, projectError } from './lib/project'
import type { Project } from './types'

const byName = (n: string) => people.find((p) => p.name === n)!
const proj = (re: RegExp) => projects.find((p) => re.test(p.name))!

describe('요청 종류 분류', () => {
  const cases: [string, string][] = [
    // 시연 문장
    ['바다생명 보험금 청구 시스템 검증 프로젝트 등록, 2027-03~2027-08, PM 1명 기능 3명 성능 2명', 'project'],
    ['자차텔레콤 요금 시스템 인력 구성안 만들어 줘', 'staffing'],
    ['내년 1월부터 6개월, 금융권 성능 테스트 JMeter 5년 이상', 'search'],
    ['김도윤 제안용 이력서 만들어 줘', 'resumeDoc'],
    ['다음 달 투입 현황 보여 줘', 'status'],
    ['카타증권 MTS 프로젝트에 이서연 2027-01-04~2027-06-30 투입 등록해 줘', 'assign'],
    ['마바카드 성능 테스트 종료일 5월 말로 연장', 'projectChange'],
    ['다라몰 앱 리뉴얼 QA 종료 처리', 'projectClose'],
    // 예외 문장
    ['이서연 투입 3월 말까지 연장', 'assignChange'],
    ['김도윤 투입 기간 2027-02-28로 변경', 'assignChange'],
    ['강태호 다음 주 휴가 일정 알려줘', 'attendance'],
    ['이번 달 연차 현황', 'attendance'],
    ['안녕하세요', 'unknown'],
  ]
  it.each(cases)('%s → %s', (text, kind) => expect(detectKind(text, false)).toBe(kind))
  it('파일 첨부: 이력서 / RFP', () => {
    expect(detectKind('', true)).toBe('resume')
    expect(detectKind('RFP로 프로젝트 등록해 줘', true)).toBe('project')
  })
})

describe('기간 해석', () => {
  it.each([
    ['내년 1월부터 6개월', '2027-01-01', '2027-06-30'],
    ['2028년 1월부터 6개월', '2028-01-01', '2028-06-30'],
    ['3월 15일부터 3개월', '2027-03-15', '2027-06-14'],
    ['이번 주 투입 가능한 사람', '2026-12-16', '2026-12-20'],
    ['다음 주 투입 가능한 사람', '2026-12-21', '2026-12-27'],
    ['이번 달 투입 가능한 사람', '2026-12-16', '2026-12-31'],
  ])('%s', (text, start, end) => {
    const f = parseFilters(text)
    expect([f.start, f.end]).toEqual([start, end])
  })

  it.each([
    ['다음 달 투입 현황', '2027-01-01'],
    ['지난달 투입 현황', '2026-11-01'],
    ['이번 달 투입 현황', '2026-12-01'],
    ['3월 투입 현황', '2027-03-01'],
    ['2028년 1월 투입 현황', '2028-01-01'],
  ])('현황 월: %s', (text, month) => expect(parseStatusMonth(text)).toBe(month))

  it.each([
    ['종료일 5월 말로 연장', '2027-05-31'],
    ['종료일 5월 10일로 변경', '2027-05-10'],
    ['2개월 연장', '2027-05-31'],
  ])('프로젝트 기간 변경: %s', (tail, value) => {
    expect(parseChange(`마바카드 성능 테스트 ${tail}`, projects).value).toBe(value)
  })
})

describe('인력 검색: 조건은 모두 필수', () => {
  const f = parseFilters('내년 1월부터 6개월, 금융권 성능 테스트 JMeter 5년 이상')
  const all = findCandidates(f, people, assignments, projects)
  const full = all.filter((c) => !c.gaps.length)

  it('연수 조건은 바로 앞 기술(JMeter)에 적용', () => {
    expect(f.minYears).toBe(5)
    expect(f.yearsSkill).toBe('JMETER')
  })
  it('충족 후보는 JMeter 5년 이상 + 금융 경험 + 성능 테스트 보유', () => {
    expect(full.length).toBeGreaterThan(0)
    for (const c of full) {
      expect(c.person.skills.find((s) => s.code === 'JMETER')!.years).toBeGreaterThanOrEqual(5)
      expect(c.domainMatch).toBe(true)
      expect(c.missing).toEqual([])
    }
  })
  it('일부 충족 후보는 부족 조건을 가진다', () => {
    for (const c of all.filter((x) => x.gaps.length)) expect(c.gaps.length).toBeGreaterThan(0)
  })
  it('기술 없이 쓴 연수는 총 경력 기준', () => {
    const g = parseFilters('10년 이상 성능 테스트 인력')
    expect(g.yearsSkill === undefined || g.yearsSkill === 'PERF').toBe(true)
    const t = parseFilters('경력 10년 이상 인력')
    expect(t.yearsSkill).toBeUndefined()
  })
})

describe('가용성 (DB 투입 기간 기준)', () => {
  it('일부만 겹치면 가능 시점을 표시', () => {
    const kim = byName('김도윤')
    const r = classify(kim, { start: '2027-01-01', end: '2027-06-30' }, assignments, projects)
    expect(r.availability).toBe('조정 필요')
    expect(r.note).toContain('4/1부터 가능')
  })
  it('인재풀은 외부', () => {
    const pool = people.find((p) => p.type === '인재풀')!
    expect(classify(pool, { start: '2027-01-01', end: '2027-06-30' }, assignments, projects).availability).toBe('외부')
  })
})

describe('종료 처리 후 상태 일관성', () => {
  const dara = proj(/다라몰/)
  const closed: Project[] = projects.map((p) => (p.id === dara.id ? { ...p, status: '종료' } : p))
  const closedAs = assignments.map((a) => (a.projectId === dara.id ? { ...a, end: '2026-12-16' } : a))
  const member = closedAs.find((a) => a.projectId === dara.id)!
  const person = people.find((p) => p.id === member.personId)!

  it('종료된 프로젝트의 투입은 진행 중이 아님', () => expect(isLive(member, closed)).toBe(false))
  it('인력 상태에서 투입 중이 아님', () => expect(workState(person, closedAs, closed).state).not.toBe('투입 중'))
  it('30일 안에 종료 대상에서 빠짐', () => expect(endingSoon(person, closedAs, closed)?.projectId).not.toBe(dara.id))
  it('이력 갱신 필요로 잡힘', () => expect(updateNeed(person, closedAs, closed)).toContain('다라몰'))
})

describe('개인 투입 기간 변경', () => {
  it('이서연 투입 3월 말까지 연장 → 기존 투입의 종료일만 변경', () => {
    const d = parseAssignChange('이서연 투입 3월 말까지 연장', people, projects, assignments)
    const orig = assignments.find((a) => a.id === d.assignmentId)!
    expect(orig.personId).toBe(byName('이서연').id)
    expect(d.start).toBe(orig.start)
    expect(d.end).toBe('2027-03-31')
  })
  it('프로젝트 기간을 넘으면 검증에서 막힘', () => {
    const d = parseAssignChange('이서연 투입 3월 말까지 연장', people, projects, assignments)
    const p = projects.find((x) => x.id === d.projectId)!
    expect(assignPeriodError(d.start, d.end, p)).toContain('프로젝트 기간')
  })
})

describe('날짜 검증 (AI 경로 / 직접 입력 공통)', () => {
  const p = proj(/마바카드/)
  it('투입: 시작 > 종료', () => expect(assignPeriodError('2027-02-01', '2027-01-01', p)).toBeTruthy())
  it('투입: 프로젝트 기간 밖', () => expect(assignPeriodError(p.start, '2099-12-31', p)).toBeTruthy())
  it('투입: 정상', () => expect(assignPeriodError(p.start, p.end, p)).toBeNull())
  it('종료일이 프로젝트 시작 전', () => expect(closeDateError('2000-01-01', p)).toBeTruthy())
  it('프로젝트: 필요 인력 기간이 프로젝트 밖', () => {
    expect(projectError({ ...p, requirements: [{ ...p.requirements[0], end: '2099-12-31' }] })).toBeTruthy()
    expect(projectError(p)).toBeNull()
  })
  it('투입 등록 문장 해석은 시연대로', () => {
    const d = parseAssign('카타증권 MTS 프로젝트에 이서연 2027-01-04~2027-06-30 투입 등록해 줘', people, projects)
    expect([d.personName, d.start, d.end]).toEqual(['이서연', '2027-01-04', '2027-06-30'])
  })
})
