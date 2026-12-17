// North Indian style rashi chart: houses are fixed, signs rotate with the lagna.
const CENTERS = [
  [150, 82], [75, 36], [36, 75], [75, 150], [36, 225], [75, 266],
  [150, 222], [225, 266], [264, 225], [225, 150], [264, 75], [225, 36],
]
// Where to print the sign number inside each house (near its inner corner).
const SIGN_POS = [
  [150, 132], [75, 62], [62, 75], [128, 150], [62, 225], [75, 240],
  [150, 172], [225, 240], [238, 225], [172, 150], [238, 75], [225, 62],
]

export default function NorthChart({ houses, title }) {
  return (
    <div className="chart">
      <svg viewBox="-4 -4 308 308" role="img" aria-label={title || 'Birth chart'}>
        <rect className="ln" x="0" y="0" width="300" height="300" rx="6" />
        <path className="ln" d="M0 0L300 300M300 0L0 300M150 0L300 150L150 300L0 150Z" />
        {houses.map((h, i) => (
          <g key={h.house}>
            <text className="sn" x={SIGN_POS[i][0]} y={SIGN_POS[i][1]} textAnchor="middle" dominantBaseline="middle">{h.signIndex + 1}</text>
            {i === 0 && <text className="asc" x={150} y={112} textAnchor="middle">Asc</text>}
            {h.planets.map((p, j) => {
              const cols = h.planets.length > 3 ? 2 : 1
              const row = Math.floor(j / cols)
              const col = j % cols
              const x = CENTERS[i][0] + (cols === 2 ? (col === 0 ? -12 : 12) : 0)
              const y = CENTERS[i][1] + (row - (Math.ceil(h.planets.length / cols) - 1) / 2) * 15
              return <text key={p} className="pl" x={x} y={y} textAnchor="middle" dominantBaseline="middle">{p}</text>
            })}
          </g>
        ))}
      </svg>
    </div>
  )
}
