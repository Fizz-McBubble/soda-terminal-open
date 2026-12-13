import type { ReactNode } from 'react'

export function CaptureMark({ mode, children }: { mode: 'scan' | 'read'; children?: ReactNode }) {
  return (
    <span className="scanner-workbench__guide-mark" data-capture={mode} aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        width="23"
        height="23"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {mode === 'scan' ? (
          <>
            <path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
            <circle cx="12" cy="12" r="5" fill="currentColor" opacity=".16" stroke="none" />
            <path d="M8 9a5 5 0 0 1 8 0m-8 6a5 5 0 0 0 8 0" />
            <path className="capture-beam" d="M3 12h18" strokeWidth="2.2" />
          </>
        ) : (
          <>
            <path d="M3 7 12 3l9 4-9 4z" fill="currentColor" fillOpacity=".18" />
            <path d="m3 12 9 4 2-.9M3 17l9 4 2-.9" />
            <path className="capture-beam" d="m20 11-3 5h4l-3 5" strokeWidth="2.2" />
          </>
        )}
      </svg>
      {children}
    </span>
  )
}
