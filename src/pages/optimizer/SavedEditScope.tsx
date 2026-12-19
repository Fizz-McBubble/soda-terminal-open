import { createContext, lazy, Suspense, useContext, useMemo, type ReactNode } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { useSecondarySurfaceCopy } from '../secondarySurfaceCopy'

const Prepare = lazy(() =>
  import('./TeamPicker').then(({ TeamPicker }) => ({ default: TeamPicker })),
)
const EditContext = createContext<{
  id: string
  active: boolean
  set: (active: boolean) => void
  path: string
} | null>(null)
export const useSavedEdit = () => useContext(EditContext)

/** Keep the exact saved view mounted until the validated live fit can replace it. */
export function SavedEditScope({ id, children }: { id: string; children: ReactNode }) {
  const [params, setParams] = useSearchParams()
  const { pathname: path, state } = useLocation()
  const navigate = useNavigate()
  const active = params.get('edit') === '1'
  const value = useMemo(
    () => ({
      id,
      path,
      active,
      set(next: boolean) {
        if (!next && state?.editingSavedPlan === id) {
          void navigate(-1)
          return
        }
        const query = new URLSearchParams(params)
        if (next) query.set('edit', '1')
        else query.delete('edit')
        setParams(query, {
          replace: !next,
          preventScrollReset: true,
          state: next ? { ...state, editingSavedPlan: id } : state,
        })
      },
    }),
    [params, setParams, id, path, active, state, navigate],
  )
  return <EditContext.Provider value={value}>{children}</EditContext.Provider>
}

export function SavedEditProgress() {
  const edit = useSavedEdit()
  const { locale } = useI18n()
  return (
    <>
      <Suspense fallback={<RematchStatus failed={false} message={null} />}>
        <Prepare />
      </Suspense>
      <button type="button" className="button button--secondary" onClick={() => edit?.set(false)}>
        {locale === 'en' ? 'Cancel' : '取消'}
      </button>
    </>
  )
}

export function RematchStatus({ failed, message }: { failed: boolean; message: string | null }) {
  const { locale } = useI18n()
  const copy = useSecondarySurfaceCopy()
  const problem =
    message && message !== '正在重新搭配装备…'
      ? copy(message)
      : failed
        ? locale === 'en'
          ? 'Could not prepare this team. Your plan is unchanged.'
          : '暂时无法重配，原方案已保留。'
        : ''
  return (
    <span role={problem ? 'alert' : 'status'} className="optimizer-plan__transition-notice">
      {problem || (locale === 'en' ? 'Preparing loadout…' : '正在匹配装备…')}
    </span>
  )
}
