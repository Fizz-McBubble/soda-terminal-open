import { getAppLocale } from '../i18n/locale'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { playerErrorMessage } from '../application/playerErrorMessage'
import { attemptStaleChunkReload, isStaleChunkError } from '../utils/staleChunkRecovery'
import './AppEntryState.css'

type State = { error: Error | null }

export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isStaleChunkError(error) && attemptStaleChunkReload()) return
    console.error('Soda Terminal render failure', error, info)
  }

  render() {
    if (this.state.error) {
      const isEn = getAppLocale() === 'en'
      return (
        <main className="fatal-error" role="alert">
          <h1>{isEn ? 'This page could not be displayed' : '页面暂时无法显示'}</h1>
          <p>{isEn ? 'Please reload the page.' : '请重新加载页面。'}</p>
          <div className="app-entry-state__actions app-recovery-actions">
            <button className="button button--primary" onClick={() => window.location.reload()}>
              {isEn ? 'Reload page' : '重新加载'}
            </button>
          </div>
          <details>
            <summary>{isEn ? 'Error details' : '错误详情'}</summary>
            <p>
              {playerErrorMessage(
                this.state.error,
                isEn ? 'An error occurred while displaying this page.' : '页面显示发生异常。',
              )}
            </p>
          </details>
        </main>
      )
    }

    return this.props.children
  }
}
