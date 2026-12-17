import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { TopBar } from '../components/Layout.jsx'
import NorthChart from '../components/NorthChart.jsx'
import BirthForm from '../components/BirthForm.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

const fmtDate = (s) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

function KundliView({ data }) {
  const { kundli: k, birth, name } = data
  const [tab, setTab] = useState('chart')
  const [antar, setAntar] = useState(null)
  const today = new Date()

  async function openDasha(p) {
    if (antar?.lord === p.lord) return setAntar(null)
    const { periods } = await api(`/kundli/antardasha?lord=${p.lord}&start=${p.start}&end=${p.end}`)
    setAntar({ lord: p.lord, periods })
  }

  return (
    <>
      <div className="card glow stack" style={{ gap: 6 }}>
        <h2>{name || 'Birth chart'}</h2>
        <p className="small muted">{fmtDate(birth.date)} · {birth.time} · {birth.place}</p>
        <div className="grid-3" style={{ marginTop: 8 }}>
          <div><p className="tiny faint">Lagna</p><b>{k.lagna.sign}</b></div>
          <div><p className="tiny faint">Rashi</p><b>{k.moonSign.name}</b></div>
          <div><p className="tiny faint">Nakshatra</p><b>{k.nakshatra.name} {k.nakshatra.pada}</b></div>
        </div>
      </div>
      <div className="tabs">
        {[['chart', 'Chart'], ['planets', 'Planets'], ['dasha', 'Dasha'], ['dosha', 'Dosha']].map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === 'chart' && (
        <div className="card stack">
          <h3>Lagna chart (D1)</h3>
          <NorthChart houses={k.houses} />
          <p className="small faint">North Indian style. Numbers are signs (1 Aries … 12 Pisces); the top diamond is your ascendant, {k.lagna.sign} {k.lagna.degree}.</p>
        </div>
      )}
      {tab === 'planets' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead><tr><th>Planet</th><th>Sign</th><th>Degree</th><th>House</th><th>Nakshatra</th></tr></thead>
            <tbody>
              <tr><td><b>Lagna</b></td><td>{k.lagna.sign}</td><td>{k.lagna.degree}</td><td>1</td><td>{k.lagna.nakshatra.name}</td></tr>
              {k.planets.map((p) => (
                <tr key={p.key}>
                  <td><b>{p.key}</b>{p.retrograde && p.key !== 'Rahu' && p.key !== 'Ketu' ? <span className="tag" style={{ marginLeft: 6 }}>R</span> : null}</td>
                  <td>{p.sign}</td><td>{p.degree}</td><td>{p.house}</td><td>{p.nakshatra.name} {p.nakshatra.pada}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small faint" style={{ marginTop: 10 }}>Sidereal positions, Lahiri ayanamsa {k.ayanamsa}°. R marks a retrograde planet.</p>
        </div>
      )}
      {tab === 'dasha' && (
        <div className="card stack">
          <h3>Vimshottari mahadasha</h3>
          {k.dasha.current && <p className="small muted">Now running <b className="gold">{k.dasha.current.lord}</b>{k.dasha.currentAntar ? <> / <b className="gold">{k.dasha.currentAntar.lord}</b> until {fmtDate(k.dasha.currentAntar.end)}</> : null}.</p>}
          <div>
            {k.dasha.periods.map((p) => {
              const now = new Date(p.start) <= today && today < new Date(p.end)
              return (
                <div key={p.start}>
                  <button className="list-item" onClick={() => openDasha(p)} style={{ width: '100%', background: 'none', border: 'none', borderBottom: '1px solid var(--line)', cursor: 'pointer', textAlign: 'left' }}>
                    <b style={{ width: 80 }} className={now ? 'gold' : ''}>{p.lord}</b>
                    <span className="small muted" style={{ flex: 1 }}>{fmtDate(p.start)} – {fmtDate(p.end)}</span>
                    {now && <span className="tag gold">Now</span>}
                  </button>
                  {antar?.lord === p.lord && (
                    <div className="stack small" style={{ padding: '8px 0 8px 16px', gap: 4 }}>
                      {antar.periods.map((a) => <div key={a.start} className="row between"><span>{p.lord} / {a.lord}</span><span className="faint">{fmtDate(a.start)} – {fmtDate(a.end)}</span></div>)}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <p className="small faint">Tap a period to see its antardashas.</p>
        </div>
      )}
      {tab === 'dosha' && (
        <div className="card stack">
          <div className="row between"><h3>Mangal dosha</h3><span className={`tag ${k.manglik.status === 'None' ? 'green' : 'gold'}`}>{k.manglik.status === 'None' ? 'Not manglik' : `${k.manglik.status} manglik`}</span></div>
          <p className="muted small">
            Mars is in your {k.planets.find((p) => p.key === 'Mars').house} house from the lagna.
            {k.manglik.fromLagna ? ' That placement forms Mangal dosha from the ascendant.' : ' That does not form dosha from the ascendant.'}
            {k.manglik.fromMoon ? ' It also forms dosha counted from the Moon.' : ' Counted from the Moon, there is no dosha.'}
          </p>
          <p className="small faint">Many classical exceptions can cancel this dosha. An astrologer can check them during kundli matching.</p>
        </div>
      )}
    </>
  )
}

export default function Kundli() {
  const { user, setUser } = useAuth()
  const [mine, setMine] = useState(null)
  const [other, setOther] = useState(null)
  const [mode, setMode] = useState('mine')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user.birth) { setLoading(false); setMode('new'); return }
    api('/kundli/me').then(setMine).finally(() => setLoading(false))
  }, [user.birth])

  return (
    <>
      <TopBar title="Kundli" />
      <main className="page">
        <div className="tabs">
          <button className={mode === 'mine' ? 'active' : ''} onClick={() => setMode('mine')}>My kundli</button>
          <button className={mode === 'new' ? 'active' : ''} onClick={() => setMode('new')}>Make a kundli</button>
        </div>
        {loading && <div className="spinner" />}
        {mode === 'mine' && !loading && (mine ? <KundliView data={mine} /> : (
          <div className="card stack">
            <h3>Add your birth details</h3>
            <BirthForm askGender submitLabel="Create my kundli" onSubmit={async (b) => {
              const { user: u } = await api('/me/birth', { method: 'PUT', body: b })
              setUser(u)
              setMine(await api('/kundli/me'))
            }} />
          </div>
        ))}
        {mode === 'new' && (
          other ? (
            <>
              <KundliView data={other} />
              <button className="btn block" onClick={() => setOther(null)}>Make another kundli</button>
            </>
          ) : (
            <div className="card stack">
              <h3>Free kundli for anyone</h3>
              <p className="small muted">For a friend or family member. Nothing is saved.</p>
              <BirthForm askName submitLabel="Generate kundli" onSubmit={async (b) => setOther(await api('/kundli', { method: 'POST', body: b }))} />
            </div>
          )
        )}
        {user.role === 'user' && <Link to="/astrologers" className="btn primary block">Ask an astrologer about your chart</Link>}
      </main>
    </>
  )
}
