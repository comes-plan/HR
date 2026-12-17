import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import * as mock from './data/mock'
import { detectKind, findPerson, findProject, parseAssign, parseChange, parseFilters, parseProjectDraft, parseStatusMonth, refineFilters } from './lib/intent'
import { statusByDate } from './lib/project'
import type { Artifact, Assignment, Filters, Person, Project, ProjectDraft, ProjectHistory, WorkItem } from './types'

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
  project: ['요청 / 문서에서 프로젝트 정보 추출 (AI)', '필요 인력(역할 / 기술 / 인원 / 기간) 정리', '기존 프로젝트와 중복 확인'],
  staffing: ['필요 인력과 현재 배정 확인', '역할별 후보 조회 (기술 / 기간 / 도메인)', '가용성 기준 정렬'],
  projectChange: ['요청 문장 해석 (AI)', '변경 전 / 후 비교', '영향받는 투입 확인'],
  projectClose: ['대상 프로젝트 확인', '투입 인원 정리', '인원별 프로젝트 이력 초안 작성 (AI)'],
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
  saveProject: (workId: string, d: ProjectDraft) => void
  assignMany: (workId: string, list: Omit<Assignment, 'id'>[]) => void
  changeProject: (workId: string, projectId: string, patch: Partial<Pick<Project, 'start' | 'end'>>, updates: Pick<Assignment, 'id' | 'start' | 'end'>[]) => void
  closeProject: (workId: string, projectId: string, closeDate: string, histories: { personId: string; item: ProjectHistory }[]) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<Page>({ name: 'home' })
  const [people, setPeople] = useState<Person[]>(mock.people)
  const [assignments, setAssignments] = useState<Assignment[]>(mock.assignments)
  const [works, setWorks] = useState<WorkItem[]>([])
  const [artifacts, setArtifacts] = useState<Artifact[]>([])
  const [resumeIdx, setResumeIdx] = useState(0)
  const [projects, setProjects] = useState<Project[]>(mock.projects)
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
      if (kind === 'project') {
        w.projectDraft = file ? { ...mock.sampleRfp, fileName: file.name } : parseProjectDraft(input)
        const dup = projects.find((p) => p.name === w.projectDraft!.name)
        if (dup) w.projectId = dup.id
      }
      if (kind === 'staffing' || kind === 'projectClose') w.projectId = findProject(input, projects)?.id
      if (kind === 'projectChange') w.change = parseChange(input, projects)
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

  const saveProject = useCallback(
    (workId: string, d: ProjectDraft) => {
      const id = `P${100 + projects.length}`
      const p: Project = {
        id, name: d.name, client: d.client, domain: d.domain, start: d.start, end: d.end, pm: d.pm,
        status: statusByDate(d.start, d.end),
        requirements: d.requirements.map((r, i) => ({ ...r, id: `${id}-R${i}` })),
      }
      setProjects((ps) => [...ps, p])
      if (d.pm) setAssignments((as) => [...as, { id: uid('A'), personId: d.pm!, projectId: id, requirementId: p.requirements.find((r) => r.role === 'PM')?.id, start: d.start, end: d.end, role: 'PM' }])
      const w = works.find((x) => x.id === workId)
      updateWork(workId, { saved: true, resultId: id })
      if (w) addArtifact(w, `프로젝트 등록: ${p.name}`, '프로젝트 등록')
    },
    [projects.length, works, updateWork],
  )

  const assignMany = useCallback(
    (workId: string, list: Omit<Assignment, 'id'>[]) => {
      setAssignments((as) => [...as, ...list.map((a) => ({ ...a, id: uid('A') }))])
      const w = works.find((x) => x.id === workId)
      updateWork(workId, { saved: true })
      const pr = projects.find((x) => x.id === list[0]?.projectId)
      if (w) addArtifact(w, `투입 등록: ${pr?.name} ${list.length}명`, '투입 등록')
    },
    [works, projects, updateWork],
  )

  const changeProject = useCallback(
    (workId: string, projectId: string, patch: Partial<Pick<Project, 'start' | 'end'>>, updates: Pick<Assignment, 'id' | 'start' | 'end'>[]) => {
      setProjects((ps) =>
        ps.map((p) => {
          if (p.id !== projectId) return p
          const start = patch.start ?? p.start
          const end = patch.end ?? p.end
          // 프로젝트 기간과 같이 움직이던 필요 인력 기간도 함께 맞춘다
          const requirements = p.requirements.map((r) => ({ ...r, start: r.start === p.start ? start : r.start, end: r.end === p.end ? end : r.end }))
          return { ...p, start, end, requirements, status: p.status === '종료' ? '종료' : statusByDate(start, end) }
        }),
      )
      setAssignments((as) => as.map((a) => { const u = updates.find((x) => x.id === a.id); return u ? { ...a, start: u.start, end: u.end } : a }))
      const w = works.find((x) => x.id === workId)
      updateWork(workId, { saved: true })
      const pr = projects.find((x) => x.id === projectId)
      if (w) addArtifact(w, `프로젝트 변경: ${pr?.name}`, '프로젝트 변경')
    },
    [works, projects, updateWork],
  )

  const closeProject = useCallback(
    (workId: string, projectId: string, closeDate: string, histories: { personId: string; item: ProjectHistory }[]) => {
      setProjects((ps) => ps.map((p) => (p.id === projectId ? { ...p, status: '종료', end: closeDate < p.end ? closeDate : p.end } : p)))
      setAssignments((as) => as.map((a) => (a.projectId === projectId && a.end > closeDate ? { ...a, end: closeDate } : a)))
      setPeople((ps) => ps.map((p) => {
        const add = histories.filter((h) => h.personId === p.id).map((h) => h.item)
        return add.length ? { ...p, history: [...add, ...p.history] } : p
      }))
      const w = works.find((x) => x.id === workId)
      updateWork(workId, { saved: true })
      const pr = projects.find((x) => x.id === projectId)
      if (w) addArtifact(w, `프로젝트 종료: ${pr?.name} (이력 ${histories.length}건)`, '프로젝트 종료')
    },
    [works, projects, updateWork],
  )

  const value = useMemo<Store>(
    () => ({
      page, go, people, projects, assignments, works, artifacts,
      submit, refine, completeWork, updateWork, updateFilters, savePerson, saveAssignment,
      saveProject, assignMany, changeProject, closeProject,
    }),
    [page, go, people, projects, assignments, works, artifacts, submit, refine, completeWork, updateWork, updateFilters, savePerson, saveAssignment, saveProject, assignMany, changeProject, closeProject],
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
