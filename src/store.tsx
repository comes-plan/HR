import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import * as mock from './data/mock'
import { detectKind, findPerson, parseAssign, parseFilters, parseStatusMonth, refineFilters } from './lib/intent'
import type { Artifact, Assignment, Filters, Person, Project, WorkItem } from './types'

export type Page =
  | { name: 'home' }
  | { name: 'work'; focusId?: string; highlight?: boolean }
  | { name: 'library'; tab: 'people' | 'projects' | 'artifacts'; personId?: string; projectId?: string }
  | { name: 'admin' }

const STEPS: Record<WorkItem['kind'], string[]> = {
  resume: ['파일에서 텍스트 추출', 'AI 항목 추출 (인적사항 / 기술 / 경력 / 프로젝트)', '기술명을 기술 코드로 정규화', '기존 인력과 중복 확인'],
  search: ['요청 문장을 검색 조건으로 변환 (AI)', '인력 / 투입 데이터 조회', '기간 기준 가용성 분류'],
  resumeDoc: ['대상 인력 확인', '이력 / 프로젝트 조회', '제안용 양식으로 문서 구성'],
  status: ['대상 기간 확인', '투입 데이터 집계', '리포트 구성'],
  assign: ['요청 문장 해석 (AI)', '인력 / 프로젝트 확인', '기존 투입과 기간 겹침 확인'],
  unknown: ['요청 해석'],
}

let seq = 0
const uid = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`
const now = () => new Date().toISOString()

interface Store {
  page: Page
  go: (p: Page) => void
  people: Person[]
  projects: Project[]
  assignments: Assignment[]
  works: WorkItem[]
  artifacts: Artifact[]
  submit: (text: string, file?: File) => void
  refine: (workId: string, text: string) => void
  completeWork: (id: string) => void
  updateWork: (id: string, patch: Partial<WorkItem>) => void
  updateFilters: (id: string, f: Filters) => void
  savePerson: (workId: string, p: Person, replaceId?: string) => void
  saveAssignment: (workId: string, a: Omit<Assignment, 'id'>) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<Page>({ name: 'home' })
  const [people, setPeople] = useState<Person[]>(mock.people)
  const [assignments, setAssignments] = useState<Assignment[]>(mock.assignments)
  const [works, setWorks] = useState<WorkItem[]>([])
  const [artifacts, setArtifacts] = useState<Artifact[]>([])
  const [resumeIdx, setResumeIdx] = useState(0)
  const projects = mock.projects
  const completed = useRef(new Set<string>())

  const go = useCallback((p: Page) => {
    setPage(p)
    window.scrollTo({ top: 0 })
  }, [])

  const addArtifact = (w: WorkItem, title: string, type: Artifact['type']) =>
    setArtifacts((a) => [{ id: uid('D'), createdAt: now(), title, type, request: w.input || w.fileName || '', workId: w.id }, ...a])

  const submit = useCallback(
    (text: string, file?: File) => {
      const input = text.trim()
      const kind = detectKind(input, !!file)
      const w: WorkItem = { id: uid('W'), createdAt: now(), input, fileName: file?.name, kind, steps: STEPS[kind], done: false }
      if (kind === 'search') w.filters = parseFilters(input)
      if (kind === 'resume') {
        const sample = mock.sampleResumes[resumeIdx % mock.sampleResumes.length]
        setResumeIdx((i) => i + 1)
        const dup = people.find((p) => p.name === sample.person.name || p.email === sample.person.email)
        w.extracted = {
          fileName: file?.name ?? '이력서.pdf',
          rawText: sample.rawText,
          person: { ...sample.person, id: uid('N') },
          lowConfidence: sample.lowConfidence,
          duplicateOf: dup?.id,
        }
      }
      if (kind === 'resumeDoc') w.resumePersonId = findPerson(input, people)?.id
      if (kind === 'status') w.statusMonth = parseStatusMonth(input)
      if (kind === 'assign') w.assign = parseAssign(input, people, projects)
      setWorks((ws) => [...ws, w])
      setPage({ name: 'work', focusId: w.id })
    },
    [people, projects, resumeIdx],
  )

  const refine = useCallback(
    (workId: string, text: string) => {
      const prev = works.find((w) => w.id === workId)
      if (!prev?.filters) return
      const w: WorkItem = {
        id: uid('W'), createdAt: now(), input: text, kind: 'search', steps: ['이전 조건에 추가 조건 반영 (AI)', '다시 조회'],
        done: false, filters: refineFilters(prev.filters, text),
      }
      setWorks((ws) => [...ws, w])
      setPage({ name: 'work', focusId: w.id })
    },
    [works],
  )

  const completeWork = useCallback(
    (id: string) => {
      const w = works.find((x) => x.id === id)
      if (!w || w.done || completed.current.has(id)) return
      completed.current.add(id)
      setWorks((ws) => ws.map((x) => (x.id === id ? { ...x, done: true } : x)))
      if (w.kind === 'search') addArtifact(w, `인력 검색: ${w.input}`, '인력 검색 결과')
      if (w.kind === 'resumeDoc' && w.resumePersonId) {
        const p = people.find((x) => x.id === w.resumePersonId)
        addArtifact(w, `제안용 이력서: ${p?.name ?? ''}`, '제안용 이력서')
      }
      if (w.kind === 'status') addArtifact(w, `투입 현황 리포트: ${w.statusMonth?.slice(0, 7)}`, '투입 현황 리포트')
    },
    [works, people],
  )

  const updateWork = useCallback((id: string, patch: Partial<WorkItem>) => {
    setWorks((ws) => ws.map((w) => (w.id === id ? { ...w, ...patch } : w)))
  }, [])

  const updateFilters = useCallback((id: string, f: Filters) => updateWork(id, { filters: f }), [updateWork])

  const savePerson = useCallback(
    (workId: string, p: Person, replaceId?: string) => {
      setPeople((ps) => (replaceId ? ps.map((x) => (x.id === replaceId ? { ...p, id: replaceId } : x)) : [...ps, p]))
      const w = works.find((x) => x.id === workId)
      updateWork(workId, { saved: true })
      if (w) addArtifact(w, `인력 등록: ${p.name}`, '인력 등록')
    },
    [works, updateWork],
  )

  const saveAssignment = useCallback(
    (workId: string, a: Omit<Assignment, 'id'>) => {
      setAssignments((as) => [...as, { ...a, id: uid('A') }])
      const w = works.find((x) => x.id === workId)
      updateWork(workId, { saved: true })
      const p = people.find((x) => x.id === a.personId)
      const pr = projects.find((x) => x.id === a.projectId)
      if (w) addArtifact(w, `투입 등록: ${p?.name} → ${pr?.name}`, '투입 등록')
    },
    [works, people, projects, updateWork],
  )

  const value = useMemo<Store>(
    () => ({
      page, go, people, projects, assignments, works, artifacts,
      submit, refine, completeWork, updateWork, updateFilters, savePerson, saveAssignment,
    }),
    [page, go, people, projects, assignments, works, artifacts, submit, refine, completeWork, updateWork, updateFilters, savePerson, saveAssignment],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider 없음')
  return s
}

export const skillName = (code: string) => mock.skillCodes.find((s) => s.code === code)?.name ?? code

/** 소속 표시: 정규직은 컴즈, 그 외는 공급업체 (없으면 -) */
export const orgOf = (p: Pick<Person, 'type' | 'vendor'>) => (p.type === '정규직' ? '컴즈' : (p.vendor ?? '-'))
