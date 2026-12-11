import type { RefObject } from 'react'
import { useI18n } from '../../../i18n'
import { Editor } from './Editors'
import type { AssetGoldenProps, CatalogItem, CatalogKind, DiscItem } from './types'

export function CatalogWorkspaceEditorAside({
  editorRef,
  kindLabel,
  selectedLabel,
  selectedMeta,
  totalRowCount,
  selectedId,
  selected,
  isPagedVisible,
  isFiltered,
  onShowSelectedInList,
  props,
  kind,
}: {
  editorRef: RefObject<HTMLElement | null>
  kindLabel: string
  selectedLabel: string | undefined
  selectedMeta: string | undefined
  totalRowCount: number
  selectedId: string | undefined
  selected: CatalogItem | DiscItem | undefined
  isPagedVisible: boolean
  isFiltered: boolean
  onShowSelectedInList: () => void
  props: AssetGoldenProps
  kind: CatalogKind
}) {
  const { t } = useI18n()
  return (
    <aside
      ref={editorRef}
      className="editor"
      aria-label={t('assets.aside.aria', { kind: kindLabel })}
    >
      <div className="asset-editor-context" role="status" aria-live="polite" aria-atomic="true">
        <span>{t('assets.aside.selectedHeading')}</span>
        <strong>{selectedLabel ?? t('assets.aside.waitingSelection')}</strong>
        {selectedMeta ? <small>{selectedMeta}</small> : null}
        {!selected && !selectedMeta ? (
          <small>
            {totalRowCount ? t('assets.aside.selectHint') : t('assets.aside.emptyAccountHint')}
          </small>
        ) : null}
      </div>
      <div
        className="asset-editor-content"
        data-motion-state-content
        data-selected-id={selectedId || undefined}
      >
        {selected && !isPagedVisible ? (
          <p className="selection-context" role="status">
            {t('assets.aside.stillViewing', { label: selectedLabel ?? '' })}
            <span>{isFiltered ? t('assets.aside.notOnPage') : t('assets.aside.notInFilter')}</span>
            <button className="button button--quiet" type="button" onClick={onShowSelectedInList}>
              {t('assets.aside.showInList')}
            </button>
          </p>
        ) : null}
        {selected ? (
          <Editor props={props} kind={kind} item={selected} />
        ) : (
          <section className="editor-section">
            <h2>{t('assets.aside.noEditableTitle')}</h2>
            <p>{t('assets.aside.noEditableDesc')}</p>
          </section>
        )}
      </div>
    </aside>
  )
}
