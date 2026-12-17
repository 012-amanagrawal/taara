import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../components/Layout.jsx'
import Icon from '../components/Icon.jsx'
import { ScoreBar } from '../components/Stars.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

const ICONS = { love: 'heart', career: 'briefcase', money: 'coin', health: 'leaf' }
const iso = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

export default function Horoscope() {
  const { sign: param } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const sign = param || user.signs?.moon?.key || 'aries'
  const [signs, setSigns] = useState([])
  const [day, setDay] = useState('today')
  const [h, setH] = useState(null)

  useEffect(() => { api('/signs').then((d) => setSigns(d.signs)) }, [])
  useEffect(() => {
    const d = new Date()
    if (day === 'yesterday') d.setDate(d.getDate() - 1)
    if (day === 'tomorrow') d.setDate(d.getDate() + 1)
    setH(null)
    api(`/horoscope/${sign}?date=${iso(d)}`).then((r) => setH(r.horoscope))
  }, [sign, day])

  const meta = signs.find((s) => s.key === sign)
  return (
    <>
      <TopBar title="Daily horoscope" />
      <main className="page">
        <div className="scroll-x">
          {signs.map((s) => (
            <button key={s.key} className={`sign-tile ${s.key === sign ? 'active' : ''}`} style={{ width: 78 }} onClick={() => nav(`/horoscope/${s.key}`, { replace: true })}>
              <span className="sym">{s.symbol}</span>
              <span className="small">{s.name}</span>
            </button>
          ))}
        </div>
        <div className="tabs">
          {['yesterday', 'today', 'tomorrow'].map((d) => <button key={d} className={day === d ? 'active' : ''} onClick={() => setDay(d)}>{d[0].toUpperCase() + d.slice(1)}</button>)}
        </div>
        {!h || !meta ? <div className="spinner" /> : (
          <>
            <div className="hero stack">
              <div className="row between">
                <div>
                  <h1>{meta.symbol} {meta.name}</h1>
                  <p className="small muted">{meta.hindi} · {meta.element} · ruled by {meta.lord}</p>
                </div>
              </div>
              <p className="small gold">Moon in {h.moonTransit.sign}, your {h.moonTransit.house}{['st', 'nd', 'rd'][h.moonTransit.house - 1] || 'th'} house of {h.moonTransit.theme}</p>
              <p style={{ fontFamily: 'var(--serif)', fontSize: 18 }}>{h.overview}</p>
            </div>
            <div className="stack">
              {h.sections.map((s) => (
                <div key={s.key} className="card row" style={{ alignItems: 'flex-start', gap: 14 }}>
                  <span className="icon-btn" style={{ color: 'var(--gold)' }}><Icon name={ICONS[s.key]} /></span>
                  <div className="stack" style={{ gap: 4, flex: 1 }}>
                    <div className="row between"><h3>{s.title}</h3><ScoreBar score={s.score} /></div>
                    <p className="muted">{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="card grid-3" style={{ textAlign: 'center' }}>
              <div><p className="small faint">Lucky number</p><b className="gold" style={{ fontSize: 22 }}>{h.lucky.number}</b></div>
              <div><p className="small faint">Lucky colour</p><b>{h.lucky.color}</b></div>
              <div><p className="small faint">Good time</p><b className="small">{h.lucky.time}</b></div>
            </div>
            <div className="card flat"><p className="small faint">Mantra for today</p><p style={{ fontFamily: 'var(--serif)', fontSize: 18 }}>{h.mantra}</p></div>
            {user.signs && user.signs.moon.key !== sign && (
              <p className="small faint" style={{ textAlign: 'center' }}>Your Moon sign is {user.signs.moon.name}. <a className="gold" onClick={() => nav(`/horoscope/${user.signs.moon.key}`)} style={{ cursor: 'pointer' }}>Read yours</a></p>
            )}
          </>
        )}
      </main>
    </>
  )
}
