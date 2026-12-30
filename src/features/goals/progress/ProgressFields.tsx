import type { ReactNode } from 'react'
import { ChoiceField, Field, FIELD_CLASS } from '../../../components/form'
import { PROGRESS_TYPES } from './progress'
import { PROGRESS_TYPE_LABELS, PROGRESS_TYPE_NOTES } from './progressLabels'
import type { ProgressFieldsState } from './useProgressFields'

/** 測り方の選択と、カウント型・数値型のときの目標入力 */
export function ProgressFields({ state, children }: { state: ProgressFieldsState; children?: ReactNode }) {
  return (
    <>
      <ChoiceField
        label="KPIタイプ"
        options={PROGRESS_TYPES}
        labels={PROGRESS_TYPE_LABELS}
        notes={PROGRESS_TYPE_NOTES}
        value={state.type}
        onChange={state.changeType}
      />
      {state.type !== 'check' && (
        <div className="flex gap-2 *:flex-1">
          {children}
          <Field label={state.type === 'count' ? '目標回数' : '目標値'}>
            {(id) => (
              <input
                id={id}
                inputMode="decimal"
                autoComplete="off"
                value={state.target}
                onChange={(event) => state.setTarget(event.target.value)}
                className={`${FIELD_CLASS} h-10`}
              />
            )}
          </Field>
          <Field label="単位">
            {(id) => (
              <input
                id={id}
                autoComplete="off"
                placeholder={state.type === 'count' ? '回' : '円'}
                value={state.unit}
                onChange={(event) => state.setUnit(event.target.value)}
                className={`${FIELD_CLASS} h-10`}
              />
            )}
          </Field>
        </div>
      )}
    </>
  )
}
