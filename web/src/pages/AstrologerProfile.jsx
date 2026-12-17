import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { TopBar } from '../components/Layout.jsx'
import Avatar from '../components/Avatar.jsx'
import { Rating } from '../components/Stars.jsx'
import Icon from '../components/Icon.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useStartChat } from '../lib/useStartChat.jsx'

export default function AstrologerProfile() {
  const { id } = useParams()
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const { start, sheet, busy } = useStartChat()
  useEffect(() => { api(`/astrologers/${id}`).then(setData) }, [id])
  if (!data) return (<><TopBar back title="Astrologer" /><div className="spinner" /></>)
  const a = data.astrologer
  return (
    <>
      <TopBar back title={a.name} />
      <main className="page">
        <div className="card glow stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar name={a.name} hue={a.hue} size={96} status={a.status} />
          <div><h1 style={{ fontSize: 24 }}>{a.name}</h1><p className="muted">{a.headline}</p></div>
          <Rating value={a.rating} count={a.reviewsCount} />
          <div className="grid-3" style={{ width: '100%' }}>
            <div><b>{a.experienceYears} yrs</b><p className="tiny faint">Experience</p></div>
            <div><b>{Math.round(a.totalMinutes / 1000)}k</b><p className="tiny faint">Minutes</p></div>
            <div><b className="gold">₹{a.pricePerMin}/min</b><p className="tiny faint">Price</p></div>
          </div>
          {a.isDemo && <span className="tag">Demo astrologer · replies automatically from your chart</span>}
        </div>
        <div className="card stack">
          <h3>About</h3>
          <p className="muted">{a.bio}</p>
          <div className="chips">{a.skills.map((s) => <span key={s} className="tag gold">{s}</span>)}</div>
          <p className="small faint">Speaks {a.languages.join(', ')}</p>
        </div>
        <div className="card stack">
          <h3>Reviews</h3>
          {data.reviews.length === 0 && <p className="muted small">No reviews yet.</p>}
          {data.reviews.map((r, i) => (
            <div key={i} className="stack" style={{ gap: 4, paddingBottom: 10, borderBottom: i < data.reviews.length - 1 ? '1px solid var(--line)' : 'none' }}>
              <div className="row between"><b className="small">{r.author}</b><span className="row" style={{ gap: 2, color: 'var(--gold)' }}>{Array.from({ length: r.rating }, (_, k) => <Icon key={k} name="star" size={12} fill />)}</span></div>
              {r.comment && <p className="small muted">{r.comment}</p>}
            </div>
          ))}
        </div>
        {user.role === 'user' && (
          <div style={{ position: 'sticky', bottom: 'calc(var(--nav-h) + 12px)' }}>
            <button className="btn primary block" disabled={a.status !== 'online' || busy} onClick={() => start(a)}>
              <Icon name="chat" /> {a.status === 'online' ? `Start chat · ₹${a.pricePerMin}/min` : a.status === 'busy' ? 'Busy in another chat' : 'Offline right now'}
            </button>
          </div>
        )}
      </main>
      {sheet}
    </>
  )
}
