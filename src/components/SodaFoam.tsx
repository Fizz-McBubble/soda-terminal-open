import './SodaFoam.css'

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
