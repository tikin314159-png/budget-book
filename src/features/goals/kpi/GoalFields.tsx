import { useState, type ReactNode } from 'react'
import { ChoiceField, Field, FIELD_CLASS } from '../../../components/form'
import { buildProgress, parseAmount } from '../progress/progress'
import { ProgressFields } from '../progress/ProgressFields'
import { useProgressFields } from '../progress/useProgressFields'
import { KPI_TAGS, type KpiFields } from './kpi'

const TAG_LABELS = { exploit: '活用（本命）', explore: '探索（実験）' }

/** ミディアムゴールとスモールゴールに共通する入力状態。input は、正しく入力できていなければ null */
export function useGoalFields(saved?: KpiFields) {
  const [title, setTitle] = useState(saved?.title ?? '')
  const [tag, setTag] = useState(saved?.tag ?? 'exploit')
  const progressFields = useProgressFields(saved)
  const [currentText, setCurrentText] = useState(saved && saved.type !== 'check' ? String(saved.current) : '0')

  // 別の型からチェック型に変えたときは、前の数値を「完了」と読み替えず未完了から始める
  const checkCurrent = saved?.type === 'check' ? saved.current : 0
  const { type, target, unit } = progressFields
  const progress = buildProgress(type, type === 'check' ? checkCurrent : parseAmount(currentText), target, unit)
  const input: KpiFields | null = title.trim() && progress ? { title: title.trim(), tag, ...progress } : null

  return { title, setTitle, tag, setTag, progressFields, currentText, setCurrentText, input }
}

interface Props {
  state: ReturnType<typeof useGoalFields>
  placeholder: string
  autoFocus: boolean
  /** タイトルのすぐ下に置く入力欄 */
  children?: ReactNode
}

export function GoalFields({ state, placeholder, autoFocus, children }: Props) {
  return (
    <>
      <Field label="タイトル">
        {(id) => (
          <input
            id={id}
            data-autofocus={autoFocus ? '' : undefined}
            autoComplete="off"
            placeholder={placeholder}
            value={state.title}
            onChange={(event) => state.setTitle(event.target.value)}
            className={`${FIELD_CLASS} h-10`}
          />
        )}
      </Field>
      {children}
      <ProgressFields state={state.progressFields}>
        <Field label="現在値">
          {(id) => (
            <input
              id={id}
              inputMode="decimal"
              autoComplete="off"
              value={state.currentText}
              onChange={(event) => state.setCurrentText(event.target.value)}
              className={`${FIELD_CLASS} h-10`}
            />
          )}
        </Field>
      </ProgressFields>
      <ChoiceField label="区分" options={KPI_TAGS} labels={TAG_LABELS} value={state.tag} onChange={state.setTag} />
    </>
  )
}
