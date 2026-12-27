import './SodaPlatter.css'

type PlatterScene = 'team' | 'scan' | 'read' | 'loadout'

/** Decorative, never used to convey progress or the result of an analysis. */
export function SodaPlatter({ scene }: { scene: PlatterScene }) {
  return (
    <span className={`soda-platter soda-platter--${scene}`} aria-hidden="true">
      <span className="soda-platter__stage">
        <span className="soda-platter__tilt">
          <span className="soda-platter__vinyl" />
          <span className="soda-platter__glass" />
          <span className="soda-platter__crown">
            <i />
            <i />
            <i />
          </span>
        </span>
      </span>
    </span>
  )
}

/** A compact counterpart of the six lights on the full-size agent scene. */
export function DiscPositionSignal({ slots }: { slots: readonly number[] }) {
  return (
    <span className="disc-position-signal" aria-hidden="true">
      <span className="disc-position-signal__track">
        <SodaPlatter scene="loadout" />
        <span className="disc-position-signal__slots">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <i key={n} data-lit={slots.includes(n) || undefined} />
          ))}
        </span>
      </span>
    </span>
  )
}
