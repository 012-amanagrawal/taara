import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icon.jsx'
import { StarInput } from '../components/Stars.jsx'
import { api, rupees } from '../lib/api.js'
import { useAuth, useRealtime } from '../lib/auth.jsx'

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const hhmm = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

function Review({ session, onDone }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  async function submit() {
    try {
      await api(`/chat/sessions/${session.id}/review`, { method: 'POST', body: { rating, comment } })
      onDone({ rating, comment })
    } catch (e) { setError(e.message) }
  }
  return (
    <div className="card stack" style={{ textAlign: 'center' }}>
      <h3>How was your chat with {session.astrologer.name}?</h3>
      <StarInput value={rating} onChange={setRating} />
      <textarea className="input" rows={3} placeholder="Share a few words (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button className="btn primary block" onClick={submit}>Submit review</button>
    </div>
  )
}

export default function Chat() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user, send } = useAuth()
  const [s, setS] = useState(null)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [showClient, setShowClient] = useState(true)
  const bodyRef = useRef(null)
  const typingTimer = useRef()
  const lastTypingSent = useRef(0)

  useEffect(() => {
    api(`/chat/sessions/${id}`).then((d) => setS(d.session)).catch((e) => setError(e.message))
  }, [id])

  useRealtime((e) => {
    if (e.type === 'message' && e.message.sessionId === Number(id)) {
      setS((cur) => (cur && !cur.messages.some((m) => m.id === e.message.id) ? { ...cur, messages: [...cur.messages, e.message] } : cur))
      if (e.message.sender !== s?.role) setTyping(false)
    }
    if (e.type === 'session' && e.session.id === Number(id)) setS((cur) => (cur ? { ...cur, ...e.session } : cur))
    if (e.type === 'typing' && e.sessionId === Number(id)) {
      setTyping(!e.done)
      clearTimeout(typingTimer.current)
      typingTimer.current = setTimeout(() => setTyping(false), 6000)
    }
  })

  useEffect(() => {
    if (s?.status !== 'active') return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [s?.status])

  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' }) }, [s?.messages?.length, typing])

  if (error) return <div className="auth"><p className="error">{error}</p><Link className="btn" to="/">Go home</Link></div>
  if (!s) return <div className="spinner" />

  const isUser = s.role === 'user'
  const other = isUser ? { name: s.astrologer.name, hue: s.astrologer.hue } : { name: s.user.name, hue: 200 }
  const elapsed = s.startedAt ? Math.max(0, Math.floor(((s.endedAt ? new Date(s.endedAt).getTime() : now) - new Date(s.startedAt).getTime()) / 1000)) : 0
  const minutesLeft = isUser ? Math.floor((user.walletBalance || 0) / s.pricePerMin) : null

  async function sendMsg(e) {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setText('')
    try {
      const { message } = await api(`/chat/sessions/${id}/messages`, { method: 'POST', body: { text: t } })
      setS((cur) => (cur.messages.some((m) => m.id === message.id) ? cur : { ...cur, messages: [...cur.messages, message] }))
    } catch (err) { setText(t); setError(err.message) }
  }
  const onType = (v) => {
    setText(v)
    if (Date.now() - lastTypingSent.current > 2500) { send({ type: 'typing', sessionId: Number(id) }); lastTypingSent.current = Date.now() }
  }
  const act = async (what) => {
    try { const { session } = await api(`/chat/sessions/${id}/${what}`, { method: 'POST' }); setS((c) => ({ ...c, ...session })) } catch (e) { setError(e.message) }
  }

  return (
    <div className="chat-wrap">
      <header className="topbar">
        <button className="icon-btn" onClick={() => nav(isUser ? '/' : '/astro')} aria-label="Back"><Icon name="back" /></button>
        <Avatar name={other.name} hue={other.hue} size={40} status={s.status === 'active' ? 'online' : undefined} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{other.name}</div>
          <div className="small muted">{typing ? 'typing…' : s.status === 'active' ? 'In chat' : s.status === 'requested' ? 'Connecting…' : 'Chat ended'}</div>
        </div>
        {s.status === 'active' && <button className="btn sm danger" onClick={() => act('end')}>End</button>}
      </header>

      {s.status === 'active' && (
        <div className="timer-bar">
          <span className="row" style={{ gap: 6 }}><Icon name="clock" size={16} /> {clock(elapsed)}</span>
          {isUser ? (
            <span className={minutesLeft <= 1 ? 'error' : 'muted'}>{rupees(user.walletBalance)} · about {minutesLeft} min left {minutesLeft <= 2 && <Link className="gold" to="/wallet"> Recharge</Link>}</span>
          ) : <span className="muted">₹{s.pricePerMin}/min · earned {rupees(s.amount)}</span>}
        </div>
      )}

      {!isUser && s.client && (
        <div style={{ padding: '10px 16px 0' }}>
          <div className="card flat small" onClick={() => setShowClient(!showClient)} style={{ cursor: 'pointer' }}>
            <div className="row between"><b>Client details</b><span className="faint">{showClient ? 'Hide' : 'Show'}</span></div>
            {showClient && (s.client.birth ? (
              <div className="grid-2" style={{ marginTop: 8 }}>
                <span>Born {s.client.birth.date} {s.client.birth.time}</span><span>{s.client.birth.place}</span>
                <span>Lagna {s.client.chart.lagna}</span><span>Moon {s.client.chart.moonSign}</span>
                <span>{s.client.chart.nakshatra} nakshatra</span><span>Dasha {s.client.chart.dasha}/{s.client.chart.antardasha}</span>
                <span>Manglik: {s.client.chart.manglik}</span>
              </div>
            ) : <p className="muted" style={{ marginTop: 6 }}>No birth details shared yet.</p>)}
          </div>
        </div>
      )}

      <div className="chat-body" ref={bodyRef}>
        {s.status === 'requested' && (
          <div className="empty" style={{ marginTop: 40 }}>
            <div className="pulse"><Avatar name={other.name} hue={other.hue} size={96} /></div>
            {isUser ? (
              <>
                <h2>Connecting you to {s.astrologer.name}</h2>
                <p>You'll be charged ₹{s.pricePerMin}/min only after the astrologer joins.</p>
                <button className="btn" onClick={() => act('end')}>Cancel request</button>
              </>
            ) : (
              <>
                <h2>{s.user.name} wants to chat</h2>
                <p>₹{s.pricePerMin}/min. Accept within a minute or the request expires.</p>
                <div className="row"><button className="btn danger" onClick={() => act('decline')}>Decline</button><button className="btn primary" onClick={() => act('accept')}>Accept chat</button></div>
              </>
            )}
          </div>
        )}
        {s.astrologer.isDemo && isUser && s.status !== 'requested' && (
          <div className="sys-msg">Demo astrologer: replies are generated automatically from your birth chart.</div>
        )}
        {s.messages.map((m) => m.sender === 'system'
          ? <div key={m.id} className="sys-msg">{m.text}</div>
          : (
            <div key={m.id} className={`bubble-msg ${m.sender === s.role ? 'me' : 'them'}`}>
              {m.text}
              <span className="time">{hhmm(m.createdAt)}</span>
            </div>
          ))}
        {typing && s.status === 'active' && <div className="bubble-msg them typing"><i /><i /><i /></div>}
        {['ended', 'declined', 'missed'].includes(s.status) && (
          <div className="stack" style={{ marginTop: 12 }}>
            <div className="card flat stack" style={{ textAlign: 'center', gap: 4 }}>
              <h3>{s.status === 'ended' ? 'Chat ended' : s.status === 'declined' ? 'Request declined' : 'Chat not started'}</h3>
              <p className="small muted">{s.endReason}</p>
              {s.minutesBilled > 0 && <p>{s.minutesBilled} min · {rupees(s.amount)}</p>}
            </div>
            {isUser && s.status === 'ended' && s.minutesBilled > 0 && !s.review && <Review session={s} onDone={(r) => setS((c) => ({ ...c, review: r }))} />}
            {isUser && s.review && <p className="small muted" style={{ textAlign: 'center' }}>Thanks for your {s.review.rating}-star review.</p>}
            {isUser && <Link className="btn primary block" to={`/astrologers/${s.astrologer.id}`}>Chat again</Link>}
          </div>
        )}
      </div>

      {s.status === 'active' && (
        <form className="composer" onSubmit={sendMsg}>
          <input className="input" placeholder="Type your message" value={text} onChange={(e) => onType(e.target.value)} maxLength={2000} />
          <button className="btn primary send" aria-label="Send" disabled={!text.trim()}><Icon name="send" /></button>
        </form>
      )}
    </div>
  )
}
