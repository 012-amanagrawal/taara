import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { TopBar } from '../components/Layout.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icon.jsx'
import { Rating, ScoreBar } from '../components/Stars.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useStartChat } from '../lib/useStartChat.jsx'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function Home() {
  const { user } = useAuth()
  const [astrologers, setAstrologers] = useState([])
  const [horo, setHoro] = useState(null)
  const [active, setActive] = useState(null)
  const { start, sheet } = useStartChat()
  const sign = user.signs?.moon?.key

  useEffect(() => {
    api('/astrologers').then((d) => setAstrologers(d.astrologers)).catch(() => {})
    api('/chat/sessions').then((d) => setActive(d.sessions.find((s) => s.status === 'active' || s.status === 'requested') || null)).catch(() => {})
  }, [])
  useEffect(() => { if (sign) api(`/horoscope/${sign}`).then((d) => setHoro(d.horoscope)).catch(() => {}) }, [sign])

  return (
    <>
      <TopBar />
      <main className="page">
        <div>
          <p className="muted small">{greeting()},</p>
          <h1>{user.name.split(' ')[0]}</h1>
        </div>

        {active && (
          <Link to={`/chat/${active.id}`} className="card glow row between">
            <div className="row"><Avatar name={active.astrologer.name} hue={active.astrologer.hue} size={42} status="online" />
              <div><b>Chat in progress</b><p className="small muted">with {active.astrologer.name}</p></div></div>
            <span className="btn sm primary">Open</span>
          </Link>
        )}

        {user.signs ? (
          <Link to={`/horoscope/${sign}`} className="hero stack">
            <div className="row between">
              <span className="tiny gold">Today for {user.signs.moon.name} Moon</span>
              <Icon name="moon" style={{ color: 'var(--gold)' }} />
            </div>
            {horo ? (
              <>
                <p style={{ fontFamily: 'var(--serif)', fontSize: 18 }}>{horo.overview}</p>
                <div className="grid-4">
                  {horo.sections.map((s) => (<div key={s.key} className="stack" style={{ gap: 4 }}><span className="small muted">{s.title}</span><ScoreBar score={s.score} /></div>))}
                </div>
                <div className="row small"><span className="tag gold">Lucky {horo.lucky.number}</span><span className="tag">{horo.lucky.color}</span><span className="faint">Read more →</span></div>
              </>
            ) : <div className="spinner" />}
          </Link>
        ) : (
          <Link to="/onboarding" className="hero stack">
            <span className="tiny gold">Personalise Taara</span>
            <h2>Add your birth details</h2>
            <p className="muted small">Get your kundli, Moon sign horoscope and better answers from astrologers.</p>
            <span className="btn primary sm" style={{ alignSelf: 'flex-start' }}>Add details</span>
          </Link>
        )}

        <div className="grid-3">
          {[
            ['/kundli', 'chart', 'Free Kundli'],
            ['/horoscope', 'sun', 'Horoscope'],
            ['/wallet', 'wallet', 'Add money'],
          ].map(([to, icon, label]) => (
            <Link key={to} to={to} className="card stack" style={{ alignItems: 'center', gap: 8, padding: 14 }}>
              <span style={{ color: 'var(--gold)' }}><Icon name={icon} size={26} /></span>
              <span className="small" style={{ fontWeight: 600 }}>{label}</span>
            </Link>
          ))}
        </div>

        <div className="section-head"><h2>Astrologers online</h2><Link to="/astrologers">See all</Link></div>
        <div className="scroll-x">
          {astrologers.filter((a) => a.status === 'online').slice(0, 8).map((a) => (
            <div key={a.id} className="card mini-astro">
              <Link to={`/astrologers/${a.id}`} className="stack" style={{ alignItems: 'center', gap: 6 }}>
                <Avatar name={a.name} hue={a.hue} size={58} status={a.status} />
                <b className="small" style={{ lineHeight: 1.2 }}>{a.name}</b>
                <Rating value={a.rating} />
                <span className="small muted">₹{a.pricePerMin}/min</span>
              </Link>
              <button className="btn sm success block" onClick={() => start(a)}>Chat</button>
            </div>
          ))}
        </div>

        {user.signs && (
          <div className="card">
            <div className="section-head"><h3>Your signs</h3><Link to="/kundli">Full kundli</Link></div>
            <div className="grid-2" style={{ marginTop: 12 }}>
              <div><p className="small faint">Moon sign (Rashi)</p><b>{user.signs.moon.name} · {user.signs.moon.hindi}</b></div>
              <div><p className="small faint">Ascendant (Lagna)</p><b>{user.signs.lagna}</b></div>
              <div><p className="small faint">Nakshatra</p><b>{user.signs.nakshatra}</b></div>
              <div><p className="small faint">Sun sign (Vedic)</p><b>{user.signs.sun.name}</b></div>
            </div>
          </div>
        )}
      </main>
      {sheet}
    </>
  )
}
