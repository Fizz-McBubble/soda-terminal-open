import { useId } from 'react'
import './GameRank.css'

// Only catalog rarity uses this mark. Team evaluation grades remain text.
export function GameRank({ rank, label = rank }: { rank: string; label?: string }) {
  const id = useId()
  if (rank !== 'A' && rank !== 'S') return <>{label}</>
  const s = rank === 'S'
  return (
    <span className="game-rank">
      <span className="sr-only">{label}</span>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 56 56" width="100%" height="100%">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={s ? '#ffa700' : '#ec39fb'} />
            <stop offset=".48" stopColor={s ? '#ff8200' : '#c827f0'} />
            <stop offset=".5" stopColor={s ? '#ff7000' : '#ac20ed'} />
            <stop offset=".8" stopColor={s ? '#ff5400' : '#8e1ae7'} />
            <stop offset="1" stopColor={s ? '#ff9a00' : '#c628f7'} />
          </linearGradient>
        </defs>
        <g
          fill={'url(#' + id + ')'}
          stroke="#0a080e"
          strokeWidth="4.4"
          strokeLinejoin="round"
          paintOrder="stroke"
          fillRule="evenodd"
        >
          <path
            d={
              s
                ? 'M4 10 Q4 4 11 4 H45 Q52 4 52 10 V18 H31 V13 H25 V20 H45 Q52 20 52 26 V37 Q52 44 45 44 H11 Q4 44 4 37 V29 H25 V35 H31 V28 H11 Q4 28 4 22 Z'
                : 'M3 44 L12 4 H44 L53 44 H33 L32 36 H24 L23 44 Z M25 29 H31 L28 15 Z'
            }
          />
          <path d="M4 53V46H13Q16 46 16 48.2Q16 50 14 50.3L16.5 53H11L9 50.4V53Z M9 47.6V49H11V47.6Z M17 53L19 46H26L28 53H23.6L23.4 51.7H21.6L21.4 53Z M22 50H23L22.5 47.5Z M29 53V46H34L36.5 49.6V46H40.5V53H35.6L33 49.5V53Z M42 53V46H46.5V48.6L49 46H54L50.6 49.3L54 53H48.7L46.5 50.2V53Z" />
        </g>
      </svg>
    </span>
  )
}
