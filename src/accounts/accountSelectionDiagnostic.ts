import { database, type SodaDatabase } from '../db/databaseCore'
import { accountIdSchema, type AccountProfile } from './types'

export const activeAccountKey = 'active-account-id'

// Both account pickers must validate the selection under the same lock as the write.
export async function setActiveAccount(accountId: string, db: SodaDatabase = database) {
  accountIdSchema.parse(accountId)
  return db.transaction('rw', db.accounts, db.settings, async () => {
    const account = await db.accounts.get(accountId)
    if (!account || account.status !== 'active') throw new Error('账号不存在或已归档。')
    if ((await db.settings.get(activeAccountKey))?.value !== accountId)
      await db.settings.put({ key: activeAccountKey, value: accountId })
    return account
  })
}

export type AccountSelectionDiagnostic = {
  kind: 'invalid-account-records' | 'invalid-active-pointer'
  retainedAccountCount: number
  message: string
}

function canSelect(account: AccountProfile) {
  return account.status === 'active' && accountIdSchema.safeParse(account.id).success
}

export async function resolveActiveAccount(db: SodaDatabase = database) {
  const setting = await db.settings.get(activeAccountKey)
  if (typeof setting?.value === 'string' && accountIdSchema.safeParse(setting.value).success) {
    const selected = await db.accounts.get(setting.value)
    if (selected && canSelect(selected)) return selected
  }
  // Historical storage can contain IDs that current scoped readers reject. Skip those records
  // only in this read projection; neither their data nor the saved selection is rewritten.
  return db.accounts.filter((account) => account.isDefault && canSelect(account)).first()
}

/** The shell already needs the full list for diagnostics. Resolve its selection from
 * that same primary-key order, without reading the pointer or selected record again. */
export async function readAccountSelection(db: SodaDatabase = database) {
  const [setting, accounts] = await Promise.all([
    db.settings.get(activeAccountKey),
    db.accounts.toArray(),
  ])
  const selectable = accounts.filter(canSelect)
  const selected = selectable.find((item) => item.id === setting?.value)
  const account = selected ?? selectable.find((item) => item.isDefault)
  let diagnostic: AccountSelectionDiagnostic | null = null
  if (!account && accounts.some((item) => item.status === 'active' && !canSelect(item))) {
    diagnostic = {
      kind: 'invalid-account-records',
      retainedAccountCount: accounts.length,
      message:
        '本机保留的历史账户编号无法由当前版本读取。原账户和资产均未修改；请从有效的账户备份恢复，或联系维护者核对历史资料。',
    }
  } else if (setting && !selected) {
    diagnostic = {
      kind: 'invalid-active-pointer',
      retainedAccountCount: accounts.length,
      message: account
        ? '上次选择的账户无法读取，当前显示可用的默认账户。原账户、资产与选择记录均保留，请在我的资产中确认账户。'
        : '上次选择的账户无法读取，原账户、资产与选择记录均保留。请在我的资产中重新选择账户，或从有效的账户备份恢复。',
    }
  }
  return { account, diagnostic }
}

/** Read-only startup explanation. All original records and the active pointer are retained. */
export async function getAccountSelectionDiagnostic(
  db: SodaDatabase = database,
): Promise<AccountSelectionDiagnostic | null> {
  return (await readAccountSelection(db)).diagnostic
}
