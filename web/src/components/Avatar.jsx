export default function Avatar({ name = '', hue = 260, size = 56, status }) {
  const initials = name.replace(/^(Acharya|Pandit|Guruji|Dr\.|Jyotishi|Sister)\s+/i, '').split(' ').map((w) => w[0]).slice(0, 2).join('')
  return (
    <div
      className="avatar"
      style={{
        width: size, height: size, fontSize: size * 0.36,
        background: `linear-gradient(135deg, hsl(${hue} 70% 58%), hsl(${(hue + 40) % 360} 65% 38%))`,
        boxShadow: `0 0 0 2px hsl(${hue} 70% 60% / 0.35)`,
      }}
    >
      {initials}
      {status && <span className={`dot ${status}`} />}
    </div>
  )
}
