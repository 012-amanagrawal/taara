import { Link, Navigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../lib/auth.jsx'

const FEATURES = [
  ['chart', 'Your kundli, calculated precisely', 'Sidereal planets, nakshatra, dasha and Mangal dosha from your exact birth time.'],
  ['sun', 'Daily horoscope by Moon sign', 'Readings based on where the Moon actually is today.'],
  ['chat', 'Talk to an astrologer now', 'Per-minute chat, pay only for the time you use.'],
]

export default function Welcome() {
  const { user } = useAuth()
  if (user) return <Navigate to={user.role === 'astrologer' ? '/astro' : '/'} replace />
  return (
    <div className="auth">
      <Logo size={44} />
      <div className="stack" style={{ gap: 10 }}>
        <h1 style={{ fontSize: 34 }}>Guidance written in<br /><span className="gold">your stars.</span></h1>
        <p className="muted">Taara reads your birth chart and connects you with trusted astrologers, any time of day.</p>
      </div>
      <div className="stack">
        {FEATURES.map(([icon, title, text]) => (
          <div key={title} className="card row" style={{ alignItems: 'flex-start', gap: 14 }}>
            <span className="icon-btn" style={{ color: 'var(--gold)' }}><Icon name={icon} /></span>
            <div><h3>{title}</h3><p className="small muted">{text}</p></div>
          </div>
        ))}
      </div>
      <div className="stack">
        <Link to="/signup" className="btn primary block">Create free account · ₹50 bonus</Link>
        <Link to="/login" className="btn block">I already have an account</Link>
      </div>
    </div>
  )
}
