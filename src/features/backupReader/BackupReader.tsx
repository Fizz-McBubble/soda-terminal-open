import { useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { BackupReadError, readBackupInput } from '../../application/readBackupInput'
import type { AccountBackup } from '../../accounts/backupSchemas'
import { setAppLocale } from '../../i18n/locale'
import { useAppLocale } from '../../i18n/useAppLocale'
import { databaseName } from '../../db/databaseName'
import type { Assets } from './localAssets'
import { FilingLink } from '../../components/FilingLink'
import { useSodaPalette } from '../../components/useSodaPalette'
import { ReaderHelp, ReaderTransfer } from './ReaderHelp'
import './backup-reader.css'

type Profile = { id: string; displayName: string }
type Viewer = typeof import('./BackupContents').BackupContents
type Current = {
  profile: Profile
  data: Assets
  file?: AccountBackup
  revision: number
  View: Viewer
}

// A first visit with no on-device data needs neither the catalog nor the backup parser.
// Older browsers can still use Dexie's existence check without creating a database.
async function localAccounts() {
  if (typeof indexedDB.databases === 'function') {
    const known = await indexedDB.databases().catch(() => undefined)
    if (known && !known.some(({ name }) => name === databaseName)) return []
  }
  return (await import('./localAssets')).localAccounts()
}
type State =
  | 'ready'
  | 'reading'
  | 'invalid'
  | 'loadError'
  | 'unavailable'
  | 'localError'
  | 'saving'
  | 'saveError'

export default function BackupReader() {
  const locale = useAppLocale()
  const en = locale === 'en'
  const { palette, togglePalette } = useSodaPalette()
  const paletteLabel =
    palette === 'light'
      ? en
        ? 'Switch to dark theme'
        : '切换到深色'
      : en
        ? 'Switch to light theme'
        : '切换到浅色'
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const resize = () => {
      const el = root.current
      if (!el) return
      // Keep native pinch zoom. Only shrink the reader for the software keyboard.
      const keyboard = viewport.scale === 1 && window.innerHeight - viewport.height > 100
      if (keyboard) el.style.setProperty('--br-available', viewport.height + 'px')
      else el.style.removeProperty('--br-available')
      el.toggleAttribute('data-keyboard', keyboard)
    }
    resize()
    viewport.addEventListener('resize', resize)
    return () => viewport.removeEventListener('resize', resize)
  }, [])
  const picker = useRef<HTMLInputElement>(null)
  const sequence = useRef(0)
  const activeReader = useRef<AbortController | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [files, setFiles] = useState<AccountBackup[]>([])
  // Keep only the current vault in this reader. Copies receive new account IDs.
  const [copied, setCopied] = useState<string[]>([])
  const [opened, setOpened] = useState<Current>()
  const [state, setState] = useState<State>('reading')
  const [show, setShow] = useState(false)
  const busy = state === 'reading' || state === 'saving'
  const panel = show || !opened
  const file = opened?.file
  const account = opened?.profile
  const alreadyLocal =
    file && (copied.includes(file.account.id) || profiles.some((p) => p.id === file.account.id))
  const local = async (profile: Profile, revision: number) => {
    try {
      const [data, { BackupContents }] = await Promise.all([
        import('./localAssets').then(({ localAssets }) => localAssets(profile.id)),
        import('./BackupContents'),
      ])
      if (sequence.current !== revision) return
      setOpened({ profile, data, revision, View: BackupContents })
      setShow(false)
      setState('ready')
    } catch {
      if (sequence.current === revision) setState('localError')
    }
  }
  useEffect(() => {
    const revision = ++sequence.current
    let active = true
    void localAccounts().then(
      (accounts) => {
        if (!active || revision !== sequence.current) return
        setProfiles(accounts)
        if (accounts[0]) void local(accounts[0], revision)
        else setState('ready')
      },
      () => {
        if (active && revision === sequence.current) setState('localError')
      },
    )
    return () => {
      active = false
      activeReader.current?.abort()
    }
  }, [])
  const preview = (item: AccountBackup, revision: number, View: Viewer) => {
    setOpened({ profile: item.account, data: item.data, file: item, revision, View })
    setState('ready')
    setShow(false)
  }
  const choose = async (selected: File) => {
    const revision = ++sequence.current
    setState('reading')
    activeReader.current?.abort()
    const reader = new AbortController()
    activeReader.current = reader
    let data: unknown
    try {
      data = await readBackupInput(selected, reader.signal)
    } catch (error) {
      if (revision === sequence.current && !reader.signal.aborted)
        setState(
          error instanceof BackupReadError && error.issue !== 'unavailable'
            ? 'invalid'
            : 'unavailable',
        )
      return
    }
    if (revision !== sequence.current) return
    const modules = await Promise.all([import('./backupIndex'), import('./BackupContents')]).catch(
      () => undefined,
    )
    if (revision !== sequence.current) return
    if (!modules) {
      setState('loadError')
      return
    }
    const [{ readBackup }, { BackupContents }] = modules
    try {
      const accounts = readBackup(data)
      if (!accounts?.length) {
        setState('invalid')
        return
      }
      setFiles(accounts.length > 1 ? accounts : [])
      setCopied([])
      preview(
        accounts.find((item) => item.account.isDefault) ?? accounts[0],
        revision,
        BackupContents,
      )
    } catch {
      setState('invalid')
    }
  }
  async function saveCopy(source: AccountBackup) {
    if (!opened || opened.file !== source) return
    const revision = ++sequence.current
    setState('saving')
    try {
      const { restoreAccountBackupIndependently, getIndependentRestoreDisplayName } =
        await import('../../accounts/backup')
      const { account: copy } = await restoreAccountBackupIndependently(source, {
        displayName: getIndependentRestoreDisplayName(source.account.displayName, locale),
      })
      setProfiles((previous) => [copy, ...previous])
      if (files.length) setCopied((previous) => [...previous, source.account.id])
      setOpened({ profile: copy, data: source.data, revision, View: opened.View })
      setShow(false)
      setState('ready')
    } catch {
      setState('saveError')
    }
  }
  const errors = {
    loadError: en
      ? 'Could not load the reader. Reconnect and reload. No data was changed.'
      : '未能加载查阅工具。请联网后重新加载，本机数据未变。',
    invalid: en
      ? 'Select a complete Soda account or vault backup (.json).'
      : '请选择完整的 Soda 账户或保险库备份文件（.json）。',
    unavailable: en
      ? 'Save the file to this device and try again.'
      : '请先把文件保存到设备，再选择一次。',
    localError: en
      ? 'Local data is unavailable. You can still view a file.'
      : '暂时无法读取本机资料，仍可选择文件查看。',
    saveError: en
      ? 'Copy not saved. Check storage and account conflicts.'
      : '未能保存副本，请检查设备空间或同一账户是否已存在。',
  }
  return (
    <main ref={root} className={'backup-reader' + (opened ? ' br-loaded' : '')} lang={locale}>
      <header className="br-bar">
        <div>
          <img src="/assets/soda-brand-icon.png" alt="" width="30" height="30" />
          Soda Terminal
        </div>
        <button
          type="button"
          className="br-palette-toggle"
          aria-label={paletteLabel}
          title={paletteLabel}
          onClick={togglePalette}
        >
          {palette === 'light' ? (
            <Moon aria-hidden="true" size={17} />
          ) : (
            <Sun aria-hidden="true" size={17} />
          )}
        </button>
        <button
          type="button"
          lang={en ? 'zh-CN' : 'en'}
          onClick={() => setAppLocale(en ? 'zh-CN' : 'en')}
        >
          {en ? '简体中文' : 'English'}
        </button>
      </header>
      <div className="br-work">
        <header className="br-identity">
          <h1>{en ? 'My Assets' : '我的资产'}</h1>
          {opened && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setShow((p) => !p)
                setState('ready')
              }}
              aria-expanded={panel}
              aria-controls={panel ? 'reader-files' : undefined}
            >
              {panel ? (en ? 'Done' : '收起') : en ? 'Account & backup' : '账户与备份'}
            </button>
          )}
          {account && (
            <p>
              <strong title={account.displayName}>{account.displayName}</strong>
              <small>
                {file
                  ? (en ? 'Preview · ' : '预览 · ') +
                    new Date(file.exportedAt).toLocaleDateString(locale)
                  : en
                    ? 'On this device'
                    : '本机账户'}
              </small>
            </p>
          )}
        </header>
        {panel && (
          <section id="reader-files" className="br-files" aria-busy={busy}>
            <ReaderHelp empty={!opened} en={en} />
            {account && <p className="br-account-name">{account.displayName}</p>}
            {profiles.length > 0 && (
              <label>
                {en ? 'On this device' : '本机账户'}
                <select
                  disabled={busy}
                  value={file ? '' : (account?.id ?? '')}
                  onChange={(e) => {
                    const profile = profiles.find((p) => p.id === e.target.value)
                    if (profile) {
                      setState('reading')
                      void local(profile, ++sequence.current)
                    }
                  }}
                >
                  <option disabled value="">
                    {en ? 'Select account' : '选择本机账户'}
                  </option>
                  {profiles.map((p, i) => (
                    <option key={p.id} value={p.id}>
                      {i + 1} · {p.displayName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {files.length > 1 && (
              <label>
                {en ? 'Accounts in this file' : '文件内账户'}
                <select
                  disabled={busy}
                  value={file?.account.id ?? ''}
                  onChange={(e) => {
                    const selected = files.find((a) => a.account.id === e.target.value)
                    if (selected && opened) preview(selected, ++sequence.current, opened.View)
                  }}
                >
                  <option disabled value="">
                    {en ? 'Select an account to preview' : '选择账户预览'}
                  </option>
                  {files.map((item, i) => (
                    <option key={item.account.id} value={item.account.id}>
                      {i + 1} · {item.account.displayName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <p>
              {en
                ? 'Preview an account or vault backup (.json) here. The file stays on your device.'
                : '选择账户或保险库备份（.json）先预览。文件只在本机读取。'}
            </p>
            <input
              hidden
              ref={picker}
              type="file"
              accept=".json,application/json"
              aria-label={en ? 'Backup file' : '备份文件'}
              onChange={(e) => {
                const selected = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (selected) void choose(selected)
              }}
            />
            <button
              type="button"
              className="br-file-button"
              disabled={busy}
              onClick={() => picker.current?.click()}
            >
              {en ? 'Choose local file' : '选择本机文件'}
            </button>
            {file && (alreadyLocal || file.account.status !== 'active') && (
              <p>
                {alreadyLocal
                  ? en
                    ? 'This account is already on this device. Select it above to return to your local data.'
                    : '这份账户在本机已有记录。可在上方切回本机账户，预览不会覆盖它。'
                  : en
                    ? 'This archived account is available for preview only.'
                    : '已归档的账户仅供预览。'}
              </p>
            )}
            {file && file.account.status === 'active' && !alreadyLocal && (
              <div className="br-save">
                <p>
                  {en
                    ? 'A separate copy becomes your active account on this device.'
                    : '保存后将切换到独立副本，原账户保留。'}
                </p>
                <button type="button" disabled={busy} onClick={() => void saveCopy(file)}>
                  {en ? 'Save as local copy' : '保存为本机副本'}
                </button>
              </div>
            )}
            {state !== 'ready' && (
              <p role={busy ? 'status' : 'alert'}>
                {state === 'reading'
                  ? en
                    ? 'Reading…'
                    : '读取中…'
                  : state === 'saving'
                    ? en
                      ? 'Saving…'
                      : '保存中…'
                    : errors[state]}
              </p>
            )}
            <ReaderTransfer en={en} />
            <footer>
              <a href={'/?view=desktop&lang=' + locale}>{en ? 'Desktop site' : '电脑版'}</a>
              <a href={'/system/help?lang=' + locale}>{en ? 'Help & privacy' : '帮助与隐私'}</a>
            </footer>
          </section>
        )}
        {opened && (
          <div className="br-body" hidden={panel}>
            <opened.View key={opened.revision} data={opened.data} />
          </div>
        )}
      </div>
      {panel && (
        <div className="br-filing">
          <FilingLink />
        </div>
      )}
    </main>
  )
}
