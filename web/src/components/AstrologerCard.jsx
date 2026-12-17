import { Link } from 'react-router-dom'
import Avatar from './Avatar.jsx'
import { Rating } from './Stars.jsx'

export default function AstrologerCard({ a, onChat }) {
  const label = { online: 'Chat', busy: 'Busy', offline: 'Offline' }[a.status]
  return (
    <div className="card astro-card">
      <Link to={`/astrologers/${a.id}`}><Avatar name={a.name} hue={a.hue} size={62} status={a.status} /></Link>
      <Link to={`/astrologers/${a.id}`} className="body">
        <span className="name">{a.name}</span>
        <span className="small muted">{a.skills.join(' · ')}</span>
        <span className="small faint">{a.languages.join(', ')}</span>
        <span className="small faint">{a.experienceYears} yrs experience</span>
        <Rating value={a.rating} count={a.reviewsCount} />
      </Link>
      <div className="side">
        <span className="price">₹{a.pricePerMin}<small>/min</small></span>
        <button className={`btn sm ${a.status === 'online' ? 'success' : ''}`} disabled={a.status !== 'online'} onClick={() => onChat(a)}>{label}</button>
      </div>
    </div>
  )
}
