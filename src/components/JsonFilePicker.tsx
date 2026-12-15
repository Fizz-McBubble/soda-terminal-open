import { useRef, type Ref } from 'react'
import { FileUp } from 'lucide-react'
import { useI18n } from '../i18n'
import './json-file-picker.css'

export function JsonFilePicker({
  onFile,
  disabled = false,
  checking = false,
  buttonRef,
  inputLabel,
}: {
  onFile: (file: File) => void | Promise<void>
  disabled?: boolean
  checking?: boolean
  buttonRef?: Ref<HTMLButtonElement>
  inputLabel?: string
}) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const resolvedInputLabel = inputLabel ?? t('ui.jsonPicker.inputLabel')
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="button soda-json-file-picker"
        disabled={disabled}
        title={checking ? t('ui.jsonPicker.titleChecking') : t('ui.jsonPicker.titleIdle')}
        onClick={() => inputRef.current?.click()}
      >
        <FileUp size={18} aria-hidden="true" />
        {checking ? t('ui.jsonPicker.checking') : t('ui.jsonPicker.choose')}
        {!checking && (
          <span className="soda-json-file-picker__format" aria-hidden="true">
            {t('ui.jsonPicker.zod')}
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        hidden
        type="file"
        accept=".json,application/json"
        aria-label={resolvedInputLabel}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void onFile(file)
        }}
      />
    </>
  )
}
