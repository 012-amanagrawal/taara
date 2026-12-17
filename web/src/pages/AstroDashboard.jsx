import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TopBar } from '../components/Layout.jsx'
import Avatar from '../components/Avatar.jsx'
import { Rating } from '../components/Stars.jsx'
import { api, rupees } from '../lib/api.js'
import { useRealtime } from '../lib/auth.jsx'

export default function AstroDashboard() {
  const [d, setD] = useState(null)
  const nav = useNavigate()
  const load = useCallback(() => api('/astro/dashboard').then(setD), [])
  useEffect(() => { load() }, [load])
  useRealtime((e) => { if (e.type === 'session' || e.type === 'request') load() })

  async function toggle() {
    await api('/astro/status', { method: 'PUT', body: { online: d.astrologer.status === 'offline' } })
    load()
  }
  const act = async (id, what) => { await api(`/chat/sessions/${id}/${what}`, { method: 'POST' }); load() }

  if (!d) return (<><TopBar title="Dashboard" /><div className="spinner" /></>)
  const online = d.astrologer.status !== 'offline'
  return (
    <>
      <TopBar title="Astrologer dashboard" right={<span />} />
      <main className="page">
        <div className="card row" style={{ gap: 14 }}>
          <Avatar name={d.astrologer.name} hue={d.astrologer.hue} size={56} status={d.astrologer.status} />
          <div style={{ flex: 1 }}><h3>{d.astrologer.name}</h3><Rating value={d.astrologer.rating} count={d.astrologer.reviewsCount} /></div>
          <div className="stack" style={{ alignItems: 'center', gap: 4 }}>
            <button className={`switch ${online ? 'on' : ''}`} onClick={toggle} aria-label="Toggle online" />
            <span className="tiny faint">{online ? 'Online' : 'Offline'}</span>
          </div>
        </div>
        <div className="grid-3">
          <div className="card" style={{ textAlign: 'center' }}><p className="tiny faint">Today</p><b className="gold">{rupees(d.today.amount)}</b></div>
          <div className="card" style={{ textAlign: 'center' }}><p className="tiny faint">Chats today</p><b>{d.today.chats}</b></div>
          <div className="card" style={{ textAlign: 'center' }}><p className="tiny faint">All time</p><b>{rupees(d.earnings)}</b></div>
        </div>

        <h2>Incoming requests</h2>
        {d.requests.length === 0 && <div className="card muted small">{online ? 'Waiting for clients. Requests appear here instantly.' : 'You are offline. Go online to receive chats.'}</div>}
        {d.requests.map((s) => (
          <div key={s.id} className="card glow row between">
            <div className="row"><Avatar name={s.user.name} hue={200} size={44} /><div><b>{s.user.name}</b><p className="small muted">₹{s.pricePerMin}/min</p></div></div>
            <div className="row"><button className="btn sm danger" onClick={() => act(s.id, 'decline')}>Decline</button><button className="btn sm primary" onClick={async () => { await act(s.id, 'accept'); nav(`/chat/${s.id}`) }}>Accept</button></div>
          </div>
        ))}

        {d.active.length > 0 && <h2>Live now</h2>}
        {d.active.map((s) => (
          <Link key={s.id} to={`/chat/${s.id}`} className="card row between">
            <div className="row"><Avatar name={s.user.name} hue={200} size={44} status="online" /><div><b>{s.user.name}</b><p className="small muted">{s.minutesBilled} min · {rupees(s.amount)}</p></div></div>
            <span className="btn sm success">Open</span>
          </Link>
        ))}

        <h2>Recent chats</h2>
        <div className="card">
          {d.recent.length === 0 && <p className="small muted">No chats yet.</p>}
          {d.recent.map((s) => (
            <Link key={s.id} to={`/chat/${s.id}`} className="list-item">
              <div style={{ flex: 1 }}><b className="small">{s.user.name}</b><p className="small faint">{s.endReason}</p></div>
              <span className="small">{s.minutesBilled} min · {rupees(s.amount)}</span>
            </Link>
          ))}
        </div>
      </main>
    </>
  )
}
