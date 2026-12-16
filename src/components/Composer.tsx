import { useRef, useState, type KeyboardEvent } from 'react'
import { useStore } from '../store'
import { Icon } from './ui'

export function Composer({ big = false, placeholder }: { big?: boolean; placeholder?: string }) {
  const { submit } = useStore()
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | undefined>()
  const [drag, setDrag] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const send = () => {
    if (!text.trim() && !file) return
    submit(text, file)
    setText('')
    setFile(undefined)
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) setFile(f) }}
      className={`rounded-2xl border bg-white shadow-sm transition-colors ${drag ? 'border-brand-500 bg-brand-50' : 'border-slate-300'} focus-within:border-brand-500`}
    >
      {file && (
        <div className="flex items-center gap-2 px-4 pt-3">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
            <Icon name="doc" className="h-3.5 w-3.5" /> {file.name}
            <button onClick={() => setFile(undefined)} className="ml-1 text-slate-400 hover:text-slate-700">×</button>
          </span>
        </div>
      )}
      <textarea
        id="composer-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        rows={big ? 3 : 1}
        placeholder={placeholder ?? '무엇을 도와드릴까요? 문장으로 요청하거나 이력서 파일을 끌어다 놓으세요.'}
        className={`block w-full resize-none bg-transparent px-4 outline-none placeholder:text-slate-400 ${big ? 'pt-4 text-base' : 'pt-3 text-sm'}`}
      />
      <div className="flex items-center justify-between px-3 pb-2.5">
        <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100">
          <Icon name="clip" /> 파일 첨부
        </button>
        <input ref={fileRef} id="composer-file" type="file" className="hidden" accept=".pdf,.doc,.docx,.hwp,.hwpx,.png,.jpg,.jpeg,.txt" onChange={(e) => { setFile(e.target.files?.[0]); e.target.value = '' }} />
        <button
          onClick={send}
          disabled={!text.trim() && !file}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-900 text-white hover:bg-brand-700 disabled:bg-slate-300"
          aria-label="보내기"
        >
          <Icon name="send" className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

/** 홈의 예시 버튼에서 파일 선택 창을 바로 연다. */
export const openFilePicker = () => document.getElementById('composer-file')?.click()
