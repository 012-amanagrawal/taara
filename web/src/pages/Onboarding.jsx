import { useNavigate } from 'react-router-dom'
import BirthForm from '../components/BirthForm.jsx'
import Logo from '../components/Logo.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

export default function Onboarding() {
  const nav = useNavigate()
  const { user, setUser } = useAuth()
  return (
    <div className="auth">
      <Logo size={40} />
      <div className="stack" style={{ gap: 6 }}>
        <h1>When were you born, {user.name.split(' ')[0]}?</h1>
        <p className="muted">We use this to draw your kundli and to share your chart with astrologers you chat with.</p>
      </div>
      <BirthForm
        askGender
        initial={{ ...(user.birth || {}), gender: user.gender }}
        submitLabel="See my kundli"
        onSubmit={async (b) => {
          const { user: u } = await api('/me/birth', { method: 'PUT', body: b })
          setUser(u)
          nav('/', { replace: true })
        }}
      />
      <button className="btn ghost" onClick={() => nav('/', { replace: true })}>Skip for now</button>
    </div>
  )
}
