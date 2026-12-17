import { useCallback } from 'react'
import { useStore } from '../store'
import type { WorkItem } from '../types'
import { AssignConfirmCard } from './cards/AssignConfirmCard'
import { ProjectChangeCard } from './cards/ProjectChangeCard'
import { ProjectCloseCard } from './cards/ProjectCloseCard'
import { ProjectDraftCard } from './cards/ProjectDraftCard'
import { StaffingCard } from './cards/StaffingCard'
import { ResumeDocCard } from './cards/ResumeDocCard'
import { ResumeExtractCard } from './cards/ResumeExtractCard'
import { SearchResultCard } from './cards/SearchResultCard'
import { StatusReportCard } from './cards/StatusReportCard'
import { Steps } from './Steps'
import { Card, Icon } from './ui'

const TITLE: Record<WorkItem['kind'], { label: string; icon: string }> = {
  resume: { label: '이력서 등록', icon: 'doc' },
  search: { label: '인력 찾기', icon: 'search' },
  resumeDoc: { label: '제안용 이력서', icon: 'doc' },
  status: { label: '투입 현황 리포트', icon: 'chart' },
  assign: { label: '투입 등록 확인', icon: 'check' },
  assignChange: { label: '투입 기간 변경 확인', icon: 'check' },
  project: { label: '프로젝트 등록', icon: 'folder' },
  staffing: { label: '인력 구성안', icon: 'user' },
  projectChange: { label: '프로젝트 기간 변경', icon: 'chart' },
  projectClose: { label: '프로젝트 종료 처리', icon: 'check' },
  attendance: { label: '근태 문의', icon: 'spark' },
  unknown: { label: '요청 확인', icon: 'spark' },
}

export function WorkCard({ work, latest, highlight }: { work: WorkItem; latest: boolean; highlight: boolean }) {
  const { completeWork, submit } = useStore()
  const onDone = useCallback(() => completeWork(work.id), [completeWork, work.id])
  const t = TITLE[work.kind]

  return (
    <div id={work.id} className="fade-in space-y-2">
      <div className="flex justify-end">
        <div className="max-w-[85%] md:max-w-[70%] rounded-2xl rounded-br-sm bg-brand-900 px-4 py-2.5 text-sm text-white">
          {work.fileName && <div className="mb-1 flex items-center gap-1.5 text-xs text-slate-300"><Icon name="clip" className="h-3.5 w-3.5" /> {work.fileName}</div>}
          {work.input || (work.fileName ? '이 이력서를 등록해 줘' : '')}
        </div>
      </div>
      <Card className={`p-3 md:p-5 ${highlight ? 'ring-2 ring-gold-400' : ''}`}>
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-900">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-50 text-brand-700"><Icon name={t.icon} className="h-3.5 w-3.5" /></span>
          {t.label}
        </div>
        <Steps steps={work.steps} done={work.done} onDone={onDone} />
        {work.done && (
          <div className="fade-in">
            {work.kind === 'resume' && <ResumeExtractCard work={work} />}
            {work.kind === 'search' && <SearchResultCard work={work} latest={latest} />}
            {work.kind === 'resumeDoc' && <ResumeDocCard work={work} />}
            {work.kind === 'status' && <StatusReportCard work={work} />}
            {(work.kind === 'assign' || work.kind === 'assignChange') && <AssignConfirmCard work={work} />}
            {work.kind === 'project' && <ProjectDraftCard work={work} />}
            {work.kind === 'staffing' && <StaffingCard work={work} />}
            {work.kind === 'projectChange' && <ProjectChangeCard work={work} />}
            {work.kind === 'projectClose' && <ProjectCloseCard work={work} />}
            {work.kind === 'attendance' && (
              <div className="space-y-3 text-sm text-slate-600">
                <p>근태(휴가 / 출퇴근) 정보는 아직 연동되지 않았습니다. 근태는 그룹웨어(Amaranth 10)에서 관리하고 있어, 연동 방식은 추후 검토 예정입니다.</p>
                <p className="text-xs text-slate-500">프로젝트 투입 일정은 투입 현황에서 볼 수 있습니다.</p>
                <button onClick={() => submit('다음 달 투입 현황 보여 줘')} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs hover:border-brand-500 hover:text-brand-700">다음 달 투입 현황 보여 줘</button>
              </div>
            )}
            {work.kind === 'unknown' && (
              <div className="space-y-3 text-sm text-slate-600">
                <p>요청을 이해하지 못했습니다. 지금 할 수 있는 일은 아래와 같습니다.</p>
                <div className="flex flex-wrap gap-2">
                  {['내년 1월부터 6개월, 금융권 성능 테스트 JMeter 5년 이상', '김도윤 제안용 이력서 만들어 줘', '다음 달 투입 현황', '자차텔레콤 요금 시스템 인력 구성안 만들어 줘'].map((s) => (
                    <button key={s} onClick={() => submit(s)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs hover:border-brand-500 hover:text-brand-700">{s}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}

