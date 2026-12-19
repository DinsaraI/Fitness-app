import { useDemo } from '../state/demo'
import { groupMilestone, muscles, type MuscleId } from '../data/muscles'

// Draw one side of the figure and mirror it across x = 0.
// The unselectable joints, hands and feet make up the neutral base.
const silhouette = `
  M0 4 Q16 4 15 22 L16 21 Q17 27 13 30 L10 38 11 47
  Q15 52 34 56 Q48 58 49 78 L53 96 56 112 Q64 122 66 137 L71 155
  L78 164 81 176 Q80 179 77 175 L73 170 76 180 Q75 184 70 182
  L65 177 62 167 60 171 Q57 172 58 167 L62 155 49 135 44 122
  L39 110 35 95 33 88 Q25 113 27 126 L32 149 Q38 176 32 205
  L28 229 Q31 239 29 248 Q35 264 31 282 L28 315
  Q29 324 39 333 Q41 339 35 339 L18 339 Q13 337 16 325
  L16 312 10 279 Q7 265 10 248 L8 231 3 202 0 178
  Z`

const shared = {
  shoulders: [
    'M29 55 Q48 55 50 75 L50 83 Q42 77 36 78 Q36 65 29 55Z',
  ],
  forearms: [
    'M45 117 Q53 120 56 112 Q64 121 66 136 L71 154 L63 157 Q51 142 45 117Z',
  ],
}

const front = {
  ...shared,
  chest: [
    'M1 64 Q12 59 29 59 Q36 69 35 81 Q25 92 4 88 L1 85Z',
  ],
  biceps: [
    'M37 80 Q42 78 49 84 L53 104 51 114 Q42 112 38 98 Q36 91 37 80Z',
  ],
  core: [
    'M1 93 Q7 91 15 93 L14 105 1 104Z',
    'M1 107 L14 108 13 119 1 118Z',
    'M1 121 L13 122 11 135 1 139Z',
    'M1 142 L11 138 7 151 1 157Z',
    'M18 93 L32 87 Q24 113 26 124 L29 137 15 132 16 109Z',
  ],
  quadriceps: [
    'M7 171 Q19 164 32 153 Q39 183 27 223 L21 228 Q20 202 7 171Z',
    'M3 175 Q16 196 18 225 L13 230 Q7 217 3 188Z',
  ],
  calves: [
    'M10 250 L16 250 18 291 Q7 275 10 250Z',
    'M26 247 Q36 260 30 285 L26 301 23 266Z',
  ],
}

const back = {
  ...shared,
  upperBack: [
    'M1 45 L9 45 Q13 52 29 56 L20 64 10 78 1 96Z',
    'M5 97 Q15 73 29 60 L35 80 31 91 26 112 14 106Z',
  ],
  triceps: [
    'M37 80 Q44 77 50 85 L55 111 50 114 42 108 Q37 98 37 80Z',
  ],
  lowerBack: [
    'M1 100 Q11 109 25 115 L27 137 Q10 139 1 145Z',
  ],
  glutes: [
    'M1 148 Q14 140 28 140 L34 165 Q21 177 2 172Z',
  ],
  hamstrings: [
    'M3 175 Q13 179 32 169 Q36 198 25 229 L16 211 11 225 Q5 208 3 175Z',
  ],
  calves: [
    'M11 247 L18 253 19 279 14 289 Q5 266 11 247Z',
    'M21 254 L28 246 Q37 267 27 288 L22 281Z',
  ],
}

type FigureProps = {
  view: 'Front' | 'Back'
  onSelect: (id: MuscleId) => void
}

export function MuscleFigure({ view, onSelect }: FigureProps) {
  const { account } = useDemo()
  const regions = view === 'Front' ? front : back
  return (
    <figure>
      <svg viewBox="-84 0 168 344" role="group" aria-label={`${view} muscle groups`}>
        <g className="figure-base">
          <path d={silhouette} />
          <path d={silhouette} transform="scale(-1 1)" />
          <path className="figure-seam" d={view === 'Front'
            ? 'M-11 36 Q0 51 11 36 M-29 143 Q0 153 29 143 M-10 236 Q-19 243 -28 236 M10 236 Q19 243 28 236'
            : 'M-11 36 Q0 40 11 36 M-28 136 Q0 143 28 136'} />
        </g>
        {Object.entries(regions).map(([key, paths]) => {
          const id = key as MuscleId
          const { name } = muscles[id]
          const { color, label } = groupMilestone(id, account?.milestones)

          return (
            <g key={id} id={`${view}-${id}`} className="region" fill={color}
              role="button" tabIndex={0} aria-haspopup="dialog"
              aria-label={`${name}, ${label}`}
              onClick={() => onSelect(id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelect(id)
                }
              }}>
              <title>{`${name} · ${label}`}</title>
              {paths.map(path => (
                <g key={path}>
                  <path d={path} />
                  <path d={path} transform="scale(-1 1)" />
                </g>
              ))}
            </g>
          )
        })}
      </svg>
      <figcaption>{view}</figcaption>
    </figure>
  )
}
