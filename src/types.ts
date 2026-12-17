export type PersonType = '정규직' | '프리랜서' | '인재풀'

export interface SkillCode {
  code: string
  name: string
  category: '테스트 도구' | '언어' | '플랫폼' | '테스트 유형' | '도메인'
  synonyms: string[]
}

export interface PersonSkill {
  code: string
  years: number
  level: '초급' | '중급' | '고급' | '특급'
}

export interface CareerItem {
  company: string
  dept: string
  /** 직위 / 직책 */
  position: string
  /** 담당 직무 */
  duty: string
  /** YYYY-MM */
  start: string
  /** YYYY-MM, 빈 값이면 재직 중 */
  end: string
  employment: '정규직' | '계약직' | '프리랜서'
}

export type EduLevel = '고등학교' | '전문대학' | '대학교' | '대학원(석사)' | '대학원(박사)'

export interface EducationItem {
  school: string
  level: EduLevel
  major: string
  start: string
  end: string
  status: '졸업' | '졸업예정' | '재학' | '수료' | '중퇴'
}

export interface Certificate {
  name: string
  issuer: string
  /** YYYY-MM */
  acquired: string
  kind: '국가기술' | '국가전문' | '국가공인' | '민간' | '국제'
  number?: string
}

export interface Training {
  name: string
  institute: string
  start: string
  end: string
  completed: boolean
  skills: string
}

export interface ProjectHistory {
  name: string
  /** 수행 당시 소속 회사 */
  company: string
  client: string
  domain: string
  start: string
  end: string
  role: string
  description: string
  skills: string[]
}

export interface Person {
  id: string
  name: string
  type: PersonType
  vendor?: string
  title: string
  email: string
  phone: string
  /** 경력 기간에서 자동 계산 (겹치는 기간은 한 번만) */
  careerYears: number
  skills: PersonSkill[]
  careers: CareerItem[]
  educations: EducationItem[]
  certificates: Certificate[]
  trainings: Training[]
  history: ProjectHistory[]
  updatedAt: string
}

/** 프로젝트가 필요로 하는 인력 (역할 단위) */
export interface Requirement {
  id: string
  role: string
  /** 기술 코드 */
  skills: string[]
  count: number
  start: string
  end: string
}

export interface Project {
  id: string
  name: string
  client: string
  domain: string
  start: string
  end: string
  status: '진행' | '예정' | '종료'
  /** PM 인력 id */
  pm?: string
  requirements: Requirement[]
}

export interface Assignment {
  id: string
  personId: string
  projectId: string
  /** 어느 필요 인력(역할)에 배정되었는지 */
  requirementId?: string
  start: string
  end: string
  role: string
}

export interface Vendor {
  id: string
  name: string
  contact: string
}

export interface Filters {
  start: string
  end: string
  skills: string[]
  domain?: string
  minYears?: number
  /** 연수 조건이 붙은 기술 (예: 'JMeter 5년 이상' → JMETER). 없으면 총 경력 기준 */
  yearsSkill?: string
  excludeTypes: PersonType[]
}

export type Availability = '즉시 가능' | '곧 가능' | '조정 필요' | '외부'

export interface Candidate {
  person: Person
  availability: Availability
  note: string
  matched: string[]
  missing: string[]
  domainMatch: boolean
  /** 충족하지 못한 필수 조건. 비어 있으면 모든 조건 충족 */
  gaps: string[]
  score: number
}

export type RequestKind = 'resume' | 'search' | 'resumeDoc' | 'status' | 'assign' | 'assignChange' | 'project' | 'staffing' | 'projectChange' | 'projectClose' | 'attendance' | 'unknown'

export interface ExtractedResume {
  fileName: string
  rawText: string
  person: Person
  lowConfidence: string[]
  duplicateOf?: string
}

export interface AssignDraft {
  personId?: string
  personName: string
  projectId?: string
  projectName: string
  requirementId?: string
  start: string
  end: string
  role: string
  /** 있으면 기존 투입의 기간 변경 (개인 단위 연장 / 단축) */
  assignmentId?: string
}

export interface ProjectDraft {
  name: string
  client: string
  domain: string
  start: string
  end: string
  pm?: string
  requirements: Requirement[]
  /** RFP 등 원문 (있을 때만) */
  rawText?: string
  fileName?: string
  lowConfidence: string[]
}

export interface ProjectChange {
  projectId?: string
  field: 'start' | 'end'
  value: string
}

export interface WorkItem {
  id: string
  createdAt: string
  input: string
  fileName?: string
  kind: RequestKind
  steps: string[]
  done: boolean
  filters?: Filters
  extracted?: ExtractedResume
  resumePersonId?: string
  statusMonth?: string
  assign?: AssignDraft
  projectDraft?: ProjectDraft
  /** 인력 구성 / 종료 처리 대상 */
  projectId?: string
  change?: ProjectChange
  saved?: boolean
  /** 저장 결과로 만들어진 대상 id (예: 새 프로젝트) */
  resultId?: string
}

export interface Artifact {
  id: string
  createdAt: string
  title: string
  type: '인력 등록' | '인력 검색 결과' | '제안용 이력서' | '투입 현황 리포트' | '투입 등록' | '투입 변경' | '프로젝트 등록' | '프로젝트 변경' | '프로젝트 종료' | '직접 입력'
  request: string
  /** AI 요청으로 만든 산출물만 작업 화면의 카드와 연결된다 */
  workId?: string
}
