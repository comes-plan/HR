import { useState } from 'react'
import { useStore } from '../../store'
import type { ProjectDraft, WorkItem } from '../../types'
import { ProjectForm } from '../ProjectForm'
import { projectError } from '../../lib/project'
import { Button, ErrorNote, Icon } from '../ui'

export function ProjectDraftCard({ work }: { work: WorkItem }) {
  const { saveProject, projects, submit, go } = useStore()
  const [d, setD] = useState<ProjectDraft>(work.projectDraft!)
  const set = (patch: Partial<ProjectDraft>) => setD((x) => ({ ...x, ...patch }))
  const dup = projects.find((p) => p.id === work.projectId)
  const saved = projects.find((p) => p.id === work.resultId)


  if (saved) {
    return (
      <div className="flex flex-col gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2"><Icon name="check" /> 프로젝트 <b>{saved.name}</b>를 등록했습니다. ({saved.status})</span>
        <div className="flex gap-1.5">
          <Button size="sm" variant="primary" onClick={() => submit(`${saved.name} 인력 구성안 만들어 줘`)}>인력 구성안 만들기</Button>
          <Button size="sm" onClick={() => go({ name: 'library', tab: 'projects', projectId: saved.id })}>프로젝트 보기</Button>
        </div>
      </div>
    )
  }

  const form = <ProjectForm value={d} onChange={set} />

  return (
    <div className="space-y-4">
      {dup && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <Icon name="alert" /> 같은 이름의 프로젝트가 이미 있습니다: <b>{dup.name}</b> ({dup.status})
        </div>
      )}
      {d.rawText ? (
        <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
          <div>
            <div className="mb-2 flex items-center justify-between"><h4 className="text-sm font-semibold">원문</h4><span className="text-[11px] text-slate-400">{d.fileName}</span></div>
            {d.fileName && <div className="mb-2 rounded-md bg-slate-100 px-2.5 py-1.5 text-[11px] text-slate-500">목업: 첨부한 파일을 읽지 않고, 준비된 샘플로 초안을 만듭니다.</div>}
            <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-600">{d.rawText}</pre>
          </div>
          {form}
        </div>
      ) : form}
      <ErrorNote msg={projectError(d)} />
      <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs text-slate-500">노란색 항목은 AI가 추정한 값입니다. 확인 후 등록하세요. 인력 배정은 등록 다음 단계에서 합니다.</span>
        <Button variant="primary" disabled={!!projectError(d)} onClick={() => saveProject(work.id, d)}>
          <Icon name="check" /> 확인 후 등록
        </Button>
      </div>
    </div>
  )
}
