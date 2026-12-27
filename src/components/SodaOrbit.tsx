import './SodaOrbit.css'

/** Decorative only. Selection is owned by the six existing disc controls. */
export function SodaOrbit({ slot }: { slot?: number }) {
  return (
    <span className="soda-orbit" aria-hidden="true">
      <svg viewBox="0 0 300 300" fill="none" focusable="false">
        <circle cx="150" cy="150" r="135" strokeWidth="0.85" opacity="0.62" />
        <circle
          className="soda-orbit__ticks"
          cx="150"
          cy="150"
          r="115"
          strokeWidth="3"
          strokeDasharray="1 4"
          opacity="0.56"
        />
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
        <g className="soda-orbit__spark" opacity="0.9">
          <path d="M36 78 A135 135 0 0 1 150 15" strokeWidth="2" />
          <path d="M114 20 Q148 10 178 18" strokeWidth="5" />
          <path d="M190 280 A137 137 0 0 1 103 278" strokeWidth="3" />
          <circle cx="200" cy="25" r="4.5" fill="white" />
          <circle cx="211" cy="30" r="2.3" fill="white" />
          <path
            d="M36 203 Q39 217 48 219 Q39 222 36 235 Q34 222 24 219 Q34 217 36 203Z"
            fill="white"
          />
        </g>
      </svg>
      <i />
      <i />
      <i />
    </span>
  )
}

/** A separate foreground plane keeps the highlights visible beside opaque artwork. */
export function SodaFoam() {
  return (
    <span className="soda-foam" aria-hidden="true">
      <span>
        <i />
      </span>
      <span>
        <i />
      </span>
      <span>
        <i />
      </span>
    </span>
  )
}
