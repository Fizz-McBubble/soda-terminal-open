import './SodaOrbit.css'

/** Decorative only. Selection is owned by the six existing disc controls. */
export function SodaOrbit({ slot }: { slot?: number }) {
  return (
    <span className="soda-orbit" aria-hidden="true">
      <svg viewBox="0 0 300 300" fill="none" focusable="false">
        <circle cx="150" cy="150" r="135" strokeWidth="0.85" opacity="0.62" />
        <circle cx="150" cy="150" r="115" strokeWidth="3" strokeDasharray="1 4" opacity="0.56" />
        <circle cx="150" cy="150" r="109" strokeWidth="0.8" opacity="0.6" />
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <g
            key={n}
            transform={`rotate(${60 * (n - 1)} 150 150)`}
            data-lit={slot === n || undefined}
          >
            <path d="M94 39 A124.3 124.3 0 0 1 206 39" strokeWidth="6" />
            <path d="M149.8 9v12" strokeWidth="1.5" />
          </g>
        ))}
        <path className="soda-orbit__spark" d="M36 78 A135 135 0 0 1 150 15" strokeWidth="2" />
      </svg>
      <i />
      <i />
      <i />
    </span>
  )
}
