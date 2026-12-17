import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { TopBar } from '../components/Layout.jsx'
import Avatar from '../components/Avatar.jsx'
import { api, rupees } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

const STATUS = { requested: 'Waiting', active: 'Live', ended: 'Ended', declined: 'Declined', missed: 'Missed' }

export default function Chats() {
  const { user } = useAuth()
  const [list, setList] = useState(null)
  useEffect(() => { api('/chat/sessions').then((d) => setList(d.sessions)) }, [])
  return (
    <>
      <TopBar title="Your chats" back={user.role === 'user'} />
      <main className="page">
        {!list && <div className="spinner" />}
        {list && list.length === 0 && (
          <div className="empty"><p>No chats yet.</p>{user.role === 'user' && <Link className="btn primary" to="/astrologers">Find an astrologer</Link>}</div>
        )}
        {list && list.length > 0 && (
          <div className="card">
            {list.map((s) => {
              const other = user.role === 'user' ? s.astrologer : { name: s.user.name, hue: 200 }
              return (
                <Link key={s.id} to={`/chat/${s.id}`} className="list-item">
                  <Avatar name={other.name} hue={other.hue} size={46} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row between"><b>{other.name}</b><span className={`tag ${s.status === 'active' ? 'green' : ''}`}>{STATUS[s.status]}</span></div>
                    <p className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.lastMessage || s.endReason || ' '}</p>
                    <p className="small faint">{new Date(s.createdAt + 'Z').toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · {s.minutesBilled} min · {rupees(s.amount)}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </>
  )
}
