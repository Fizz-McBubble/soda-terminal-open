import { useEffect, useRef, useState } from 'react'
import type { AccountBackup } from '../../accounts/backupSchemas'
import { setAppLocale, useAppLocale } from '../../i18n'
import { localAccounts, localAssets, type Assets } from './localAssets'
import { readBackup } from './backupIndex'
import { BackupContents } from './BackupContents'
import './backup-reader.css'

type Profile = { id: string; displayName: string }
type Current = { profile: Profile; data: Assets; file?: AccountBackup; revision: number }
type State = 'ready' | 'reading' | 'invalid' | 'unavailable' | 'localError' | 'saving' | 'saveError'

export default function BackupReader() {
  const locale = useAppLocale()
  const en = locale === 'en'
  const picker = useRef<HTMLInputElement>(null)
  const sequence = useRef(0)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [files, setFiles] = useState<AccountBackup[]>([])
  const [opened, setOpened] = useState<Current>()
  const [state, setState] = useState<State>('reading')
  const [show, setShow] = useState(false)
  const busy = state === 'reading' || state === 'saving'
  const panel = show || !opened
  const file = opened?.file
  const account = opened?.profile
  const local = async (profile: Profile, revision: number) => {
    try {
      const data = await localAssets(profile.id)
      if (sequence.current !== revision) return
      setOpened({ profile, data, revision })
      setFiles([])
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
    }
  }, [])
  const preview = (item: AccountBackup, revision: number) => {
    setOpened({ profile: item.account, data: item.data, file: item, revision })
    setState('ready')
    setShow(false)
  }
  const choose = async (selected: File) => {
    const revision = ++sequence.current
    setState('reading')
    let text: string
    try {
      text = await selected.text()
    } catch {
      if (revision === sequence.current) setState('unavailable')
      return
    }
    if (revision !== sequence.current) return
    try {
      const accounts = readBackup(JSON.parse(text.replace(/^\uFEFF/, '')))
      if (!accounts?.length) {
        setState('invalid')
        return
      }
      setFiles(accounts)
      preview(accounts.find((item) => item.account.isDefault) ?? accounts[0], revision)
    } catch {
      setState('invalid')
    }
  }
  async function saveCopy(source: AccountBackup) {
    const revision = ++sequence.current
    setState('saving')
    try {
      const { restoreAccountBackupIndependently, getIndependentRestoreDisplayName } =
        await import('../../accounts/backup')
      const { account: copy } = await restoreAccountBackupIndependently(source, {
        displayName: getIndependentRestoreDisplayName(source.account.displayName, locale),
      })
      setProfiles((previous) => [copy, ...previous])
      setFiles([])
      setOpened({ profile: copy, data: source.data, revision })
      setShow(false)
      setState('ready')
    } catch {
      setState('saveError')
    }
  }
  const errors = {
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
    <main className={'backup-reader' + (opened ? ' br-loaded' : '')} lang={locale}>
      <header className="br-bar">
        <div>
          <img src="/assets/soda-brand-icon.png" alt="" width="30" height="30" />
          Soda Terminal
        </div>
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
              onClick={() => {
                setShow((p) => !p)
                if (!busy) setState('ready')
              }}
              aria-expanded={panel}
            >
              {panel ? (en ? 'Done' : '收起') : en ? 'Account & backup' : '账户与备份'}
            </button>
          )}
          {account && (
            <p>
              <strong>{account.displayName}</strong>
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
          <section className="br-files">
            {!opened && (
              <div className="br-file-art" aria-hidden="true">
                <i />
                <b />
                <em />
              </div>
            )}
            <h2>{en ? 'Account & backup' : '账户与备份'}</h2>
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
            {file && files.length > 1 && (
              <label>
                {en ? 'Accounts in this file' : '文件内账户'}
                <select
                  disabled={busy}
                  value={file.account.id}
                  onChange={(e) => {
                    const selected = files.find((a) => a.account.id === e.target.value)
                    if (selected) preview(selected, ++sequence.current)
                  }}
                >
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
                ? 'Choose a Soda backup from Downloads. Your file stays on this device.'
                : '从「下载」选择 Soda 备份，文件仅在本机读取。'}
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
            {file &&
              file.account.status === 'active' &&
              !profiles.some((p) => p.id === file.account.id) && (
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
            <footer>
              <a href={'/?view=desktop&lang=' + locale}>{en ? 'Desktop site' : '电脑版'}</a>
              <a href={'/system/help?lang=' + locale}>{en ? 'Help & privacy' : '帮助与隐私'}</a>
            </footer>
          </section>
        )}
        {opened && (
          <div className="br-body" hidden={panel}>
            <BackupContents key={opened.revision} data={opened.data} />
          </div>
        )}
      </div>
    </main>
  )
}
