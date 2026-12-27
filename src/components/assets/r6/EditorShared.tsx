import { getAgentSignatureHex } from '../../share/agentSignatureColors'
import { SodaOrbit } from '../../SodaOrbit'
import { VisualEntityImage } from '../../VisualEntityImage'
import { SelectedAgentAvatar } from '../../SelectedAgentAvatar'
import { useState, type CSSProperties } from 'react'
import { getAppLocale, resolveEntityName, translate, useI18n } from '../../../i18n'
import type { CatalogItem } from './types'

export function Field({
  label,
  value,
  onChange,
  min = 0,
  max = 60,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
}) {
  const [editing, setEditing] = useState<{ source: number; raw: string } | null>(null)
  const rawValue = editing?.source === value ? editing.raw : String(value)
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={rawValue}
        onBlur={() => setEditing(null)}
        onChange={(event) => {
          const raw = event.target.value.trim()
          if (!raw) {
            setEditing({ source: value, raw: '' })
            return
          }
          const parsed = Number(raw)
          if (!Number.isFinite(parsed)) return
          const next = Math.min(max, Math.max(min, Math.trunc(parsed)))
          setEditing(null)
          onChange(next)
        }}
      />
    </label>
  )
}

export function Identity(item: CatalogItem, meta: string, scopeLabel?: string, slot?: number) {
  const locale = getAppLocale()
  const displayName = resolveEntityName(item.entityType, item.stableId, item.playerName, locale)
  const resolvedScope =
    scopeLabel ?? translate('assets.editor.scopeCurrentAccount', undefined, locale)
  return (
    <header
      className={`identity identity--${item.entityType}`}
      style={
        item.entityType === 'agent'
          ? ({ '--agent-sig': getAgentSignatureHex(item.stableId) } as CSSProperties)
          : undefined
      }
    >
      <SodaOrbit key={item.stableId} slot={slot} />
      {item.entityType === 'agent' ? (
        <SelectedAgentAvatar
          agentId={item.stableId}
          name={displayName}
          consumer="assets.editor"
          className="identity-image"
        />
      ) : (
        <VisualEntityImage
          entityType={item.entityType}
          entityId={item.stableId}
          slotId={
            item.entityType === 'wengine'
              ? 'wengine.editor-identity'
              : item.entityType === 'bangboo'
                ? 'bangboo.editor-identity'
                : undefined
          }
          consumer={item.entityType === 'drive_disc_set' ? undefined : 'assets.editor'}
          name={displayName}
          className="identity-image"
        />
      )}
      <div>
        <small>{resolvedScope}</small>
        <h2>{displayName}</h2>
        <p>{meta}</p>
      </div>
    </header>
  )
}

export function Save({
  label,
  onSave,
  disabled = false,
}: {
  label: string
  onSave: () => void | Promise<void>
  disabled?: boolean
}) {
  const { t } = useI18n()
  const [saving, setSaving] = useState(false)
  return (
    <footer className="editor-action">
      <small>{t('assets.editor.saveHint')}</small>
      <button
        className="primary"
        disabled={saving || disabled}
        onClick={() => {
          setSaving(true)
          void Promise.resolve(onSave()).finally(() => setSaving(false))
        }}
      >
        {label}
      </button>
    </footer>
  )
}
