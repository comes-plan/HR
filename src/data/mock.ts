import { careerYearsOf } from '../lib/career'
import type { Assignment, CareerItem, Certificate, EducationItem, Person, Project, ProjectHistory, SkillCode, Training, Vendor } from '../types'
import { BASE_DATE } from './base'

export { BASE_DATE }

export const DOMAINS = ['금융', '커머스', '공공', '통신', '제조', '의료']

export const skillCodes: SkillCode[] = [
  { code: 'JMETER', name: 'JMeter', category: '테스트 도구', synonyms: ['jmeter', '제이미터'] },
  { code: 'LOADRUNNER', name: 'LoadRunner', category: '테스트 도구', synonyms: ['loadrunner', '로드러너'] },
  { code: 'NGRINDER', name: 'nGrinder', category: '테스트 도구', synonyms: ['ngrinder', '엔그라인더'] },
  { code: 'K6', name: 'k6', category: '테스트 도구', synonyms: ['k6'] },
  { code: 'SELENIUM', name: 'Selenium', category: '테스트 도구', synonyms: ['selenium', '셀레니움'] },
  { code: 'PLAYWRIGHT', name: 'Playwright', category: '테스트 도구', synonyms: ['playwright', '플레이라이트'] },
  { code: 'APPIUM', name: 'Appium', category: '테스트 도구', synonyms: ['appium', '앱피움'] },
  { code: 'CYPRESS', name: 'Cypress', category: '테스트 도구', synonyms: ['cypress', '사이프러스'] },
  { code: 'POSTMAN', name: 'Postman', category: '테스트 도구', synonyms: ['postman', '포스트맨'] },
  { code: 'JAVA', name: 'Java', category: '언어', synonyms: ['java', '자바'] },
  { code: 'PYTHON', name: 'Python', category: '언어', synonyms: ['python', '파이썬'] },
  { code: 'JS', name: 'JavaScript', category: '언어', synonyms: ['javascript', '자바스크립트', 'js'] },
  { code: 'SQL', name: 'SQL', category: '언어', synonyms: ['sql'] },
  { code: 'JENKINS', name: 'Jenkins', category: '플랫폼', synonyms: ['jenkins', '젠킨스'] },
  { code: 'ANDROID', name: 'Android', category: '플랫폼', synonyms: ['android', '안드로이드'] },
  { code: 'IOS', name: 'iOS', category: '플랫폼', synonyms: ['ios'] },
  { code: 'PERF', name: '성능 테스트', category: '테스트 유형', synonyms: ['성능 테스트', '성능테스트', '부하 테스트', '부하테스트', '성능'] },
  { code: 'FUNC', name: '기능 테스트', category: '테스트 유형', synonyms: ['기능 테스트', '기능테스트', '기능 qa', '기능'] },
  { code: 'MOBILE', name: '모바일 앱 테스트', category: '테스트 유형', synonyms: ['모바일 앱 테스트', '앱 테스트', '모바일 테스트', '모바일'] },
  { code: 'AUTO', name: '테스트 자동화', category: '테스트 유형', synonyms: ['테스트 자동화', '자동화'] },
  { code: 'API', name: 'API 테스트', category: '테스트 유형', synonyms: ['api 테스트', 'api'] },
  { code: 'SEC', name: '보안 테스트', category: '테스트 유형', synonyms: ['보안 테스트', '보안테스트', '보안'] },
]

export const vendors: Vendor[] = [
  { id: 'V1', name: '한빛인력', contact: '02-000-0001' },
  { id: 'V2', name: '테크브릿지', contact: '02-000-0002' },
  { id: 'V3', name: '프로링크', contact: '02-000-0003' },
]

export const projects: Project[] = [
  { id: 'P1', name: '가나은행 차세대 시스템 검증', client: '가나은행', domain: '금융', start: '2026-03-01', end: '2027-02-28', status: '진행' },
  { id: 'P2', name: '다라몰 앱 리뉴얼 QA', client: '다라커머스', domain: '커머스', start: '2026-09-01', end: '2026-12-31', status: '진행' },
  { id: 'P3', name: '마바카드 성능 테스트', client: '마바카드', domain: '금융', start: '2026-10-01', end: '2027-03-31', status: '진행' },
  { id: 'P4', name: '사아공단 포털 고도화 검증', client: '사아공단', domain: '공공', start: '2026-07-01', end: '2027-01-15', status: '진행' },
  { id: 'P5', name: '자차텔레콤 요금 시스템 테스트', client: '자차텔레콤', domain: '통신', start: '2027-02-01', end: '2027-07-31', status: '예정' },
  { id: 'P6', name: '카타증권 MTS 테스트 자동화', client: '카타증권', domain: '금융', start: '2027-01-01', end: '2027-06-30', status: '예정' },
  { id: 'P7', name: '파하병원 EMR 검증', client: '파하병원', domain: '의료', start: '2026-01-01', end: '2026-08-31', status: '종료' },
]

type PersonInput = Omit<Person, 'careerYears' | 'updatedAt' | 'certificates' | 'trainings'> &
  Partial<Pick<Person, 'updatedAt' | 'certificates' | 'trainings'>>

/** 총 경력은 경력 기간에서 계산한다 */
const P = (p: PersonInput): Person => ({
  updatedAt: '2026-11-20',
  certificates: [],
  trainings: [],
  ...p,
  careerYears: careerYearsOf(p.careers),
})

const C = (company: string, dept: string, position: string, duty: string, start: string, end: string, employment: CareerItem['employment'] = '정규직'): CareerItem =>
  ({ company, dept, position, duty, start, end, employment })
const E = (school: string, level: EducationItem['level'], major: string, start: string, end: string, status: EducationItem['status'] = '졸업'): EducationItem =>
  ({ school, level, major, start, end, status })
const Q = (name: string, issuer: string, acquired: string, kind: Certificate['kind']): Certificate => ({ name, issuer, acquired, kind })
const T = (name: string, institute: string, start: string, end: string, skills: string, completed = true): Training =>
  ({ name, institute, start, end, skills, completed })
const H = (name: string, company: string, client: string, domain: string, start: string, end: string, role: string, description: string, skills: string[]): ProjectHistory =>
  ({ name, company, client, domain, start, end, role, description, skills })

const 정처기 = (d: string) => Q('정보처리기사', '한국산업인력공단', d, '국가기술')
const ISTQB = (d: string) => Q('ISTQB CTFL', 'KSTQB', d, '국제')

export const people: Person[] = [
  P({
    id: 'H001', name: '김도윤', type: '정규직', title: '수석', email: 'dykim@example.com', phone: '010-0000-1001',
    skills: [
      { code: 'PERF', years: 9, level: '특급' }, { code: 'JMETER', years: 8, level: '고급' },
      { code: 'LOADRUNNER', years: 6, level: '고급' }, { code: 'JAVA', years: 5, level: '중급' },
    ],
    careers: [
      C('컴즈', '성능품질팀', '수석 / 팀장', '성능 테스트 리드', '2018-03', ''),
      C('한결소프트', 'QA팀', '선임', 'QA 엔지니어', '2014-01', '2018-02'),
    ],
    educations: [E('한국대학교', '대학교', '정보통신공학과', '2007-03', '2013-02'), E('서울고등학교', '고등학교', '', '2004-03', '2007-02')],
    certificates: [정처기('2012-11'), ISTQB('2016-05'), Q('ISTQB CTAL-TA', 'KSTQB', '2019-10', '국제')],
    trainings: [T('LoadRunner 성능 테스트 실무', '한국소프트웨어기술진흥협회', '2015-06', '2015-06', 'LoadRunner')],
    history: [
      H('마바카드 성능 테스트', '컴즈', '마바카드', '금융', '2026-10', '2027-03', 'PL', '카드 승인 시스템 부하 테스트 설계 및 수행, 병목 분석', ['PERF', 'LOADRUNNER']),
      H('가나은행 인터넷뱅킹 성능 검증', '컴즈', '가나은행', '금융', '2024-02', '2024-11', 'PL', '인터넷뱅킹 동시 사용자 1만 명 목표 부하 테스트', ['PERF', 'JMETER']),
      H('라온몰 주문 시스템 QA', '한결소프트', '라온몰', '커머스', '2016-03', '2016-12', '팀원', '주문/정산 기능 테스트', ['FUNC']),
    ],
  }),
  P({
    id: 'H002', name: '이서연', type: '정규직', title: '책임', email: 'sylee@example.com', phone: '010-0000-1002',
    skills: [
      { code: 'PERF', years: 6, level: '고급' }, { code: 'JMETER', years: 6, level: '고급' },
      { code: 'NGRINDER', years: 3, level: '중급' }, { code: 'PYTHON', years: 4, level: '중급' },
    ],
    careers: [C('컴즈', '성능품질팀', '책임', '성능 테스트 엔지니어', '2019-07', '')],
    educations: [E('미래대학교', '대학교', '컴퓨터공학과', '2015-03', '2019-02')],
    certificates: [정처기('2018-11'), ISTQB('2020-03')],
    trainings: [T('파이썬 데이터 분석 과정', '코드랩 아카데미', '2021-03', '2021-05', 'Python')],
    history: [
      H('다라몰 앱 리뉴얼 QA', '컴즈', '다라커머스', '커머스', '2026-09', '2026-12', '성능 담당', '주문/결제 API 부하 테스트', ['PERF', 'JMETER']),
      H('바사저축은행 모바일뱅킹 성능 테스트', '컴즈', '바사저축은행', '금융', '2025-03', '2025-09', '팀원', '모바일뱅킹 로그인/이체 부하 테스트', ['PERF', 'JMETER', 'NGRINDER']),
    ],
  }),
  P({
    id: 'H003', name: '박지훈', type: '정규직', title: '선임', email: 'jhpark@example.com', phone: '010-0000-1003',
    skills: [
      { code: 'FUNC', years: 4, level: '중급' }, { code: 'SELENIUM', years: 3, level: '중급' },
      { code: 'AUTO', years: 2, level: '초급' }, { code: 'JAVA', years: 3, level: '중급' },
    ],
    careers: [C('컴즈', '기능품질팀', '선임', 'QA 엔지니어', '2022-03', '')],
    educations: [E('한빛전문대학', '전문대학', '소프트웨어과', '2018-03', '2020-02'), E('한국방송통신대학교', '대학교', '컴퓨터과학과', '2023-03', '', '재학')],
    certificates: [Q('정보처리산업기사', '한국산업인력공단', '2019-11', '국가기술')],
    trainings: [T('Java 백엔드 개발자 양성과정', '그린IT아카데미', '2020-07', '2021-01', 'Java, Spring')],
    history: [
      H('사아공단 포털 고도화 검증', '컴즈', '사아공단', '공공', '2026-07', '2027-01', '팀원', '포털 기능 테스트 및 회귀 자동화', ['FUNC', 'SELENIUM']),
    ],
  }),
  P({
    id: 'H004', name: '최민준', type: '정규직', title: '책임', email: 'mjchoi@example.com', phone: '010-0000-1004',
    skills: [
      { code: 'AUTO', years: 7, level: '고급' }, { code: 'PLAYWRIGHT', years: 3, level: '고급' },
      { code: 'SELENIUM', years: 6, level: '고급' }, { code: 'APPIUM', years: 4, level: '중급' },
      { code: 'JENKINS', years: 5, level: '중급' }, { code: 'PYTHON', years: 6, level: '고급' },
    ],
    careers: [
      C('컴즈', '자동화팀', '책임', '테스트 자동화 엔지니어', '2017-09', ''),
      C('누리시스템', '개발팀', '사원', '웹 개발', '2015-02', '2017-08'),
    ],
    educations: [E('한국대학교', '대학원(석사)', '소프트웨어공학', '2013-03', '2015-02'), E('한국대학교', '대학교', '컴퓨터공학과', '2007-03', '2013-02')],
    certificates: [정처기('2012-05'), ISTQB('2018-04')],
    history: [
      H('가나은행 차세대 시스템 검증', '컴즈', '가나은행', '금융', '2026-03', '2027-02', '자동화 담당', '회귀 테스트 자동화 체계 구축, CI 연동', ['AUTO', 'PLAYWRIGHT', 'JENKINS']),
    ],
  }),
  P({
    id: 'H005', name: '정하은', type: '정규직', title: '선임', email: 'hejung@example.com', phone: '010-0000-1005',
    skills: [
      { code: 'MOBILE', years: 5, level: '고급' }, { code: 'APPIUM', years: 3, level: '중급' },
      { code: 'ANDROID', years: 4, level: '중급' }, { code: 'IOS', years: 3, level: '중급' }, { code: 'FUNC', years: 5, level: '고급' },
    ],
    careers: [C('컴즈', '모바일품질팀', '선임', '모바일 QA', '2021-01', '')],
    educations: [E('미래대학교', '대학교', '정보통계학과', '2016-03', '2020-02')],
    certificates: [ISTQB('2021-09'), Q('SQLD', '한국데이터산업진흥원', '2020-06', '국가공인')],
    trainings: [T('모바일 앱 테스트 자동화(Appium)', '테스트웍스 교육센터', '2022-04', '2022-05', 'Appium')],
    history: [
      H('다라몰 앱 리뉴얼 QA', '컴즈', '다라커머스', '커머스', '2026-09', '2026-12', '모바일 리드', 'iOS/Android 앱 기능 및 호환성 테스트', ['MOBILE', 'APPIUM']),
    ],
  }),
  P({
    id: 'H006', name: '강태호', type: '정규직', title: '수석', email: 'thkang@example.com', phone: '010-0000-1006',
    skills: [
      { code: 'FUNC', years: 15, level: '특급' }, { code: 'API', years: 8, level: '고급' },
      { code: 'SQL', years: 10, level: '고급' }, { code: 'POSTMAN', years: 6, level: '고급' },
    ],
    careers: [
      C('컴즈', '검증사업부', '수석 / 사업부장', '검증 PM', '2012-05', ''),
      C('대한정보기술', 'SI사업부', '대리', '테스트 담당', '2008-01', '2012-04'),
    ],
    educations: [E('한국대학교', '대학교', '전산학과', '2001-03', '2007-02')],
    certificates: [정처기('2006-11'), Q('정보관리기술사', '한국산업인력공단', '2015-08', '국가기술'), Q('PMP', 'PMI', '2014-03', '국제')],
    history: [
      H('가나은행 차세대 시스템 검증', '컴즈', '가나은행', '금융', '2026-03', '2027-02', 'PM', '차세대 계정계 통합 테스트 총괄', ['FUNC', 'SQL']),
      H('파하병원 EMR 검증', '컴즈', '파하병원', '의료', '2026-01', '2026-08', 'PM', 'EMR 전환 검증 총괄', ['FUNC', 'API']),
    ],
  }),
  P({
    id: 'H007', name: '윤소희', type: '정규직', title: '전임', email: 'shyoon@example.com', phone: '010-0000-1007',
    skills: [{ code: 'FUNC', years: 2, level: '초급' }, { code: 'POSTMAN', years: 1, level: '초급' }, { code: 'SQL', years: 1, level: '초급' }],
    careers: [C('컴즈', '기능품질팀', '전임', 'QA 엔지니어', '2024-07', '')],
    educations: [E('세종고등학교', '고등학교', '', '2018-03', '2021-02')],
    certificates: [Q('정보처리기능사', '한국산업인력공단', '2020-09', '국가기술')],
    trainings: [
      T('SW 테스트 전문가 양성과정', '한국소프트웨어기술진흥협회', '2023-09', '2024-02', '기능 테스트, 테스트 설계'),
      T('SQL 기초', '코드랩 아카데미', '2024-03', '2024-04', 'SQL'),
    ],
    history: [
      H('파하병원 EMR 검증', '컴즈', '파하병원', '의료', '2026-01', '2026-08', '팀원', '진료 화면 기능 테스트', ['FUNC']),
    ],
  }),
  P({
    id: 'F101', name: '오준서', type: '프리랜서', vendor: '한빛인력', title: '고급', email: 'jsoh@example.com', phone: '010-0000-2001',
    skills: [
      { code: 'PERF', years: 10, level: '특급' }, { code: 'LOADRUNNER', years: 9, level: '특급' },
      { code: 'JMETER', years: 7, level: '고급' }, { code: 'SQL', years: 6, level: '중급' },
    ],
    careers: [
      C('프리랜서', '', '', '성능 테스트 전문', '2016-01', '', '프리랜서'),
      C('동방시스템', '품질관리팀', '대리', '성능 테스트', '2011-03', '2015-12'),
    ],
    educations: [E('동해대학교', '대학교', '전자공학과', '2004-03', '2011-02')],
    certificates: [정처기('2010-11')],
    history: [
      H('라마증권 HTS 성능 검증', '프리랜서', '라마증권', '금융', '2025-05', '2025-12', '성능 PL', '시세/주문 처리 부하 테스트', ['PERF', 'LOADRUNNER']),
    ],
  }),
  P({
    id: 'F102', name: '한지민', type: '프리랜서', vendor: '테크브릿지', title: '중급', email: 'jmhan@example.com', phone: '010-0000-2002',
    skills: [
      { code: 'PERF', years: 5, level: '고급' }, { code: 'JMETER', years: 5, level: '고급' }, { code: 'K6', years: 2, level: '중급' },
    ],
    careers: [
      C('프리랜서', '', '', '성능 테스트', '2021-06', '', '프리랜서'),
      C('바른정보', 'QA팀', '주임', 'QA', '2019-01', '2020-12'),
    ],
    educations: [E('한강대학교', '대학교', '산업공학과', '2014-03', '2018-08')],
    certificates: [ISTQB('2019-06')],
    history: [
      H('사아공단 포털 고도화 검증', '프리랜서', '사아공단', '공공', '2026-07', '2027-01', '성능 담당', '포털 부하 테스트', ['PERF', 'JMETER']),
      H('아자생명 보험금 청구 시스템 성능 테스트', '프리랜서', '아자생명', '금융', '2024-08', '2025-02', '팀원', '청구 접수 부하 테스트', ['PERF', 'JMETER']),
    ],
  }),
  P({
    id: 'F103', name: '서우진', type: '프리랜서', vendor: '프로링크', title: '고급', email: 'wjseo@example.com', phone: '010-0000-2003',
    skills: [
      { code: 'AUTO', years: 8, level: '고급' }, { code: 'APPIUM', years: 6, level: '고급' },
      { code: 'MOBILE', years: 8, level: '고급' }, { code: 'JAVA', years: 8, level: '고급' },
    ],
    careers: [
      C('프리랜서', '', '', '모바일 자동화', '2017-03', '', '프리랜서'),
      C('모바일웍스', '개발팀', '주임', '안드로이드 개발', '2014-01', '2017-02'),
    ],
    educations: [E('남부대학교', '대학교', '컴퓨터공학과', '2007-03', '2013-02')],
    certificates: [정처기('2012-11')],
    history: [
      H('카타증권 MTS 테스트 자동화', '프리랜서', '카타증권', '금융', '2027-01', '2027-06', '자동화 리드', 'MTS 회귀 테스트 자동화', ['AUTO', 'APPIUM', 'MOBILE']),
    ],
  }),
  P({
    id: 'F104', name: '임채원', type: '프리랜서', vendor: '한빛인력', title: '중급', email: 'cwlim@example.com', phone: '010-0000-2004',
    skills: [{ code: 'SEC', years: 4, level: '중급' }, { code: 'API', years: 3, level: '중급' }, { code: 'PYTHON', years: 3, level: '중급' }],
    careers: [C('프리랜서', '', '', '보안 테스트', '2021-09', '', '프리랜서')],
    educations: [E('서해대학교', '대학교', '정보보호학과', '2016-03', '2021-02')],
    certificates: [Q('정보보안기사', '한국인터넷진흥원', '2020-12', '국가기술')],
    trainings: [T('웹 모의해킹 실무', '시큐어랩', '2021-03', '2021-06', '보안 테스트')],
    history: [
      H('자차텔레콤 고객 포털 취약점 점검', '프리랜서', '자차텔레콤', '통신', '2025-10', '2026-03', '팀원', '웹 취약점 점검', ['SEC']),
    ],
  }),
  P({
    id: 'R201', name: '배성민', type: '인재풀', vendor: '테크브릿지', title: '고급', email: 'smbae@example.com', phone: '010-0000-3001',
    skills: [{ code: 'PERF', years: 7, level: '고급' }, { code: 'JMETER', years: 7, level: '고급' }, { code: 'NGRINDER', years: 4, level: '고급' }],
    careers: [C('하나정보', '품질혁신팀', '과장', '성능 테스트', '2018-01', '2026-06')],
    educations: [E('중앙대학교', '대학교', '컴퓨터공학과', '2011-03', '2017-08')],
    certificates: [정처기('2017-05')],
    history: [
      H('차카은행 오픈뱅킹 성능 테스트', '하나정보', '차카은행', '금융', '2025-01', '2025-10', '성능 담당', '오픈뱅킹 API 부하 테스트', ['PERF', 'JMETER']),
    ],
    updatedAt: '2026-07-02',
  }),
  P({
    id: 'R202', name: '조예린', type: '인재풀', title: '중급', email: 'yrjo@example.com', phone: '010-0000-3002',
    skills: [{ code: 'FUNC', years: 4, level: '중급' }, { code: 'MOBILE', years: 3, level: '중급' }, { code: 'CYPRESS', years: 2, level: '초급' }],
    careers: [C('두리소프트', 'QA팀', '사원', 'QA', '2022-02', '2026-09')],
    educations: [E('한빛전문대학', '전문대학', '컴퓨터정보과', '2019-03', '2021-02')],
    history: [
      H('타파쇼핑 앱 QA', '두리소프트', '타파쇼핑', '커머스', '2025-04', '2026-01', '팀원', '쇼핑 앱 기능 테스트', ['FUNC', 'MOBILE']),
    ],
    updatedAt: '2026-09-30',
  }),
]

export const assignments: Assignment[] = [
  { id: 'A1', personId: 'H001', projectId: 'P3', start: '2026-10-01', end: '2027-03-31', role: 'PL' },
  { id: 'A2', personId: 'H002', projectId: 'P2', start: '2026-09-01', end: '2026-12-31', role: '성능 담당' },
  { id: 'A3', personId: 'H003', projectId: 'P4', start: '2026-07-01', end: '2027-01-15', role: '팀원' },
  { id: 'A4', personId: 'H004', projectId: 'P1', start: '2026-03-01', end: '2027-02-28', role: '자동화 담당' },
  { id: 'A5', personId: 'H005', projectId: 'P2', start: '2026-09-01', end: '2026-12-31', role: '모바일 리드' },
  { id: 'A6', personId: 'H006', projectId: 'P1', start: '2026-03-01', end: '2027-02-28', role: 'PM' },
  { id: 'A7', personId: 'F102', projectId: 'P4', start: '2026-07-01', end: '2027-01-15', role: '성능 담당' },
  { id: 'A8', personId: 'F103', projectId: 'P6', start: '2027-01-01', end: '2027-06-30', role: '자동화 리드' },
]

/**
 * 이력서 업로드 시연용 샘플. 업로드한 파일 이름과 상관없이 순서대로 사용한다.
 * lowConfidence: AI 확신도가 낮은 항목 (섹션:행번호 또는 skill:코드)
 */
type Sample = { rawText: string; person: Person; lowConfidence: string[] }

const rawSamples: Sample[] = [
  {
    rawText: `이 력 서

성명: 남궁현우
연락처: 010-0000-4001 / hwnamgung@example.com

[학력]
2012.03 ~ 2018.02  가람대학교 소프트웨어공학과 졸업
2009.03 ~ 2012.02  가람고등학교 졸업

[경력]
2022.04 ~ 2026.10  가온시스템 품질보증팀  선임 / QA 엔지니어
2018.03 ~ 2021.12  솔빛정보  개발팀  사원 / 웹 개발

[자격증]
정보처리기사 (2017.11, 한국산업인력공단)
ISTQB CTFL (2020.05)

[교육]
2021.12 ~ 2022.03  SW 테스트 전문가 과정 (한국소프트웨어기술진흥협회) 수료

[보유 기술]
- 성능테스트 4년 (JMeter, nGrinder)
- 자바, SQL
- 젠킨스 파이프라인 구성 경험

[프로젝트]
2025.06 ~ 2026.02  나래은행 기업뱅킹 성능 검증 (금융) - 가온시스템
  - 기업뱅킹 대량 이체 부하 테스트 설계/수행
  - 사용 도구: JMeter, nGrinder
2023.09 ~ 2024.05  미르몰 주문 시스템 부하 테스트 (커머스) - 가온시스템
  - 주문/결제 API 부하 테스트`,
    person: {
      id: 'NEW-1', name: '남궁현우', type: '인재풀', title: '중급', email: 'hwnamgung@example.com', phone: '010-0000-4001',
      careerYears: 0, updatedAt: BASE_DATE,
      skills: [
        { code: 'PERF', years: 4, level: '고급' }, { code: 'JMETER', years: 4, level: '고급' },
        { code: 'NGRINDER', years: 3, level: '중급' }, { code: 'JAVA', years: 6, level: '중급' },
        { code: 'SQL', years: 5, level: '중급' }, { code: 'JENKINS', years: 2, level: '초급' },
      ],
      careers: [
        C('가온시스템', '품질보증팀', '선임', 'QA 엔지니어', '2022-04', '2026-10'),
        C('솔빛정보', '개발팀', '사원', '웹 개발', '2018-03', '2021-12'),
      ],
      educations: [E('가람대학교', '대학교', '소프트웨어공학과', '2012-03', '2018-02'), E('가람고등학교', '고등학교', '', '2009-03', '2012-02')],
      certificates: [Q('정보처리기사', '한국산업인력공단', '2017-11', '국가기술'), Q('ISTQB CTFL', 'KSTQB', '2020-05', '국제')],
      trainings: [T('SW 테스트 전문가 과정', '한국소프트웨어기술진흥협회', '2021-12', '2022-03', '테스트 설계, 기능 테스트')],
      history: [
        H('나래은행 기업뱅킹 성능 검증', '가온시스템', '나래은행', '금융', '2025-06', '2026-02', '성능 담당', '기업뱅킹 대량 이체 부하 테스트 설계/수행', ['PERF', 'JMETER', 'NGRINDER']),
        H('미르몰 주문 시스템 부하 테스트', '가온시스템', '미르몰', '커머스', '2023-09', '2024-05', '팀원', '주문/결제 API 부하 테스트', ['PERF']),
      ],
    },
    lowConfidence: ['certificates:1', 'skill:NGRINDER', 'skill:JENKINS'],
  },
  {
    rawText: `경력기술서

이름  조예린
휴대폰 010-0000-3002   이메일 yrjo@example.com

학력  한빛전문대학 컴퓨터정보과 (2019~2021)

경력 사항
두리소프트 QA팀 사원 (2022.02 ~ 2026.09)  기능/모바일 QA
위드테크 (2021.03 ~ 2021.12) 계약직 테스터

자격  SQLD

교육  모바일 앱 테스트 실무 - 테스트웍스 교육센터 (2021년)

주요 기술: 기능 테스트, 모바일 앱 테스트, Cypress, Postman

수행 프로젝트
· 타파쇼핑 앱 QA (2025.04 ~ 2026.01) - 쇼핑 앱 기능 테스트
· 우리동네 배달 앱 API 검증 (2024.03 ~ 2024.12) - Postman 기반 API 테스트`,
    person: {
      id: 'NEW-2', name: '조예린', type: '인재풀', title: '중급', email: 'yrjo@example.com', phone: '010-0000-3002',
      careerYears: 0, updatedAt: BASE_DATE,
      skills: [
        { code: 'FUNC', years: 5, level: '중급' }, { code: 'MOBILE', years: 3, level: '중급' },
        { code: 'CYPRESS', years: 2, level: '초급' }, { code: 'POSTMAN', years: 2, level: '초급' }, { code: 'API', years: 1, level: '초급' },
      ],
      careers: [
        C('두리소프트', 'QA팀', '사원', '기능 / 모바일 QA', '2022-02', '2026-09'),
        C('위드테크', '', '', '테스터', '2021-03', '2021-12', '계약직'),
      ],
      educations: [E('한빛전문대학', '전문대학', '컴퓨터정보과', '2019-03', '2021-02')],
      certificates: [Q('SQLD', '한국데이터산업진흥원', '', '국가공인')],
      trainings: [T('모바일 앱 테스트 실무', '테스트웍스 교육센터', '2021-01', '2021-12', '모바일 앱 테스트')],
      history: [
        H('타파쇼핑 앱 QA', '두리소프트', '타파쇼핑', '커머스', '2025-04', '2026-01', '팀원', '쇼핑 앱 기능 테스트', ['FUNC', 'MOBILE']),
        H('우리동네 배달 앱 API 검증', '두리소프트', '우리동네', '커머스', '2024-03', '2024-12', '팀원', 'Postman 기반 API 테스트', ['API', 'POSTMAN']),
      ],
    },
    lowConfidence: ['educations:0', 'certificates:0', 'trainings:0', 'skill:API'],
  },
]

export const sampleResumes: Sample[] = rawSamples.map((r) => ({ ...r, person: { ...r.person, careerYears: careerYearsOf(r.person.careers) } }))

export const users = [
  { id: 'admin', name: '인사 관리자', role: '관리자' },
  { id: 'pm01', name: '사업부 PM', role: '조회자' },
  { id: 'sales01', name: '영업 담당', role: '조회자' },
]
