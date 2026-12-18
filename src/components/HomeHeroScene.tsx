import { homeHeroImage } from '../assets/homeHeroImage'
import { useI18n } from '../i18n'

export function HomeHeroScene() {
  const { t } = useI18n()
  return (
    <figure className="home-scene" data-art-emphasis="cross-layer-large">
      <span className="home-scene__orbit home-scene__orbit--one" aria-hidden="true" />
      <span className="home-scene__orbit home-scene__orbit--two" aria-hidden="true" />
      <img
        className="home-version-hero"
        src={homeHeroImage.src}
        width={1291}
        height={1248}
        fetchPriority="high"
        decoding="async"
        referrerPolicy="no-referrer"
        alt={t('home.view.heroAlt')}
        draggable="false"
      />
      <span className="home-scene__spatial-glint" aria-hidden="true" />
    </figure>
  )
}

export function HomeLoading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="soda-home soda-home--golden">
      <section className="home-focus" aria-busy="true">
        <div className="focus-copy" role="status">
          <h1>{title}</h1>
          {description ? <p>{description}</p> : null}
        </div>
        <HomeHeroScene />
      </section>
    </div>
  )
}
