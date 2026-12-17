import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TopBar } from '../components/Layout.jsx'
import Avatar from '../components/Avatar.jsx'
import BirthForm from '../components/BirthForm.jsx'
import Icon from '../components/Icon.jsx'
import { api, rupees } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

export default function Profile() {
  const { user, setUser, signOut, showToast } = useAuth()
  const nav = useNavigate()
  const [editing, setEditing] = useState(false)
  return (
    <>
      <TopBar title="Profile" />
      <main className="page">
        <div className="card row" style={{ gap: 14 }}>
          <Avatar name={user.name} hue={210} size={64} />
          <div style={{ flex: 1 }}>
            <h2>{user.name}</h2>
            <p className="small muted">{user.email}</p>
            {user.role === 'astrologer' && <span className="tag gold">Astrologer account</span>}
          </div>
        </div>

        {user.role === 'user' && (
          <>
            <div className="card stack">
              <div className="row between"><h3>Birth details</h3>{user.birth && !editing && <button className="btn sm" onClick={() => setEditing(true)}>Edit</button>}</div>
              {user.birth && !editing ? (
                <div className="grid-2 small">
                  <div><p className="faint">Date</p><b>{user.birth.date}</b></div>
                  <div><p className="faint">Time</p><b>{user.birth.time}</b></div>
                  <div><p className="faint">Place</p><b>{user.birth.place}</b></div>
                  <div><p className="faint">Moon sign</p><b>{user.signs?.moon.name}</b></div>
                </div>
              ) : (
                <BirthForm
                  askGender
                  initial={{ ...(user.birth || {}), gender: user.gender }}
                  submitLabel="Save birth details"
                  onSubmit={async (b) => {
                    const { user: u } = await api('/me/birth', { method: 'PUT', body: b })
                    setUser(u)
                    setEditing(false)
                    showToast('Birth details saved')
                  }}
                />
              )}
            </div>
            <div className="card">
              <Link to="/wallet" className="list-item"><Icon name="wallet" /><span style={{ flex: 1 }}>Wallet</span><b className="gold">{rupees(user.walletBalance)}</b></Link>
              <Link to="/chats" className="list-item"><Icon name="chat" /><span style={{ flex: 1 }}>Chat history</span></Link>
              <Link to="/kundli" className="list-item"><Icon name="chart" /><span style={{ flex: 1 }}>My kundli</span></Link>
            </div>
          </>
        )}

        <button className="btn danger block" onClick={() => { signOut(); nav('/welcome') }}><Icon name="logout" /> Sign out</button>
        <p className="small faint" style={{ textAlign: 'center' }}>Astrology offers guidance, not certainty. For medical, legal or financial decisions, please consult a qualified professional.</p>
      </main>
    </>
  )
}
