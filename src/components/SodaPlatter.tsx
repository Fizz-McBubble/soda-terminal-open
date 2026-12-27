import './SodaPlatter.css'

type PlatterScene = 'team' | 'scan' | 'read'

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
