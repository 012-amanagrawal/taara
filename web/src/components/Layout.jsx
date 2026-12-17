import { Link, NavLink, useNavigate } from 'react-router-dom'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import { useAuth } from '../lib/auth.jsx'
import { rupees } from '../lib/api.js'

export function TopBar({ title, back, right }) {
  const nav = useNavigate()
  const { user } = useAuth()
  return (
    <header className="topbar">
      {back ? (
        <button className="icon-btn" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="Back"><Icon name="back" /></button>
      ) : (
        <Link to="/" aria-label="Taara home"><Logo size={30} text={!title} /></Link>
      )}
      {title && <div className="title">{title}</div>}
      {!title && <div style={{ flex: 1 }} />}
      {right ?? (user && user.role === 'user' && (
        <Link to="/wallet" className="wallet-chip"><Icon name="wallet" size={16} />{rupees(user.walletBalance)}</Link>
      ))}
    </header>
  )
}

export function BottomNav() {
  const { user } = useAuth()
  if (user?.role === 'astrologer') {
    return (
      <nav className="bottom-nav" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <NavLink to="/astro" end><Icon name="dashboard" />Dashboard</NavLink>
        <NavLink to="/chats"><Icon name="chat" />Chats</NavLink>
        <NavLink to="/profile"><Icon name="user" />Profile</NavLink>
      </nav>
    )
  }
  return (
    <nav className="bottom-nav">
      <NavLink to="/" end><Icon name="home" />Home</NavLink>
      <NavLink to="/horoscope"><Icon name="sun" />Horoscope</NavLink>
      <NavLink to="/astrologers" className="cta"><span className="bubble"><Icon name="chat" size={22} /></span>Chat</NavLink>
      <NavLink to="/kundli"><Icon name="chart" />Kundli</NavLink>
      <NavLink to="/profile"><Icon name="user" />Profile</NavLink>
    </nav>
  )
}

export function Toast() {
  const { toast, setToast } = useAuth()
  const nav = useNavigate()
  if (!toast) return null
  return (
    <div className="toast" onClick={() => { if (toast.to) nav(toast.to); setToast(null) }} role="status" style={{ cursor: toast.to ? 'pointer' : 'default' }}>
      <Icon name="sparkle" style={{ color: 'var(--gold)' }} />
      <span>{toast.text}</span>
    </div>
  )
}
