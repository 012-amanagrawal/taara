import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

function AuthForm({ mode }) {
  const nav = useNavigate()
  const { signIn } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { token, user } = await api(`/auth/${mode}`, { method: 'POST', body: form })
      signIn(token, user)
      nav(user.role === 'astrologer' ? '/astro' : mode === 'signup' || !user.birth ? '/onboarding' : '/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const demo = (email) => setForm({ ...form, email, password: 'taara123' })

  return (
    <div className="auth">
      <Link to="/welcome"><Logo size={40} /></Link>
      <div>
        <h1>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{mode === 'signup' ? 'New accounts get ₹50 in their wallet to try a chat.' : 'Sign in to continue.'}</p>
      </div>
      <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
        {mode === 'signup' && <div className="field"><label>Your name</label><input className="input" value={form.name} onChange={set('name')} autoComplete="name" /></div>}
        <div className="field"><label>Email</label><input className="input" type="email" value={form.email} onChange={set('email')} autoComplete="email" /></div>
        <div className="field"><label>Password</label><input className="input" type="password" value={form.password} onChange={set('password')} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></div>
        {error && <p className="error">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Sign up' : 'Sign in'}</button>
      </form>
      {mode === 'login' && (
        <div className="card flat stack small">
          <span className="tiny faint">Demo accounts</span>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="chip" onClick={() => demo('demo@taara.test')}>Customer</button>
            <button className="chip" onClick={() => demo('astrologer@taara.test')}>Astrologer</button>
          </div>
        </div>
      )}
      <p className="small muted" style={{ textAlign: 'center' }}>
        {mode === 'signup' ? <>Already have an account? <Link className="gold" to="/login">Sign in</Link></> : <>New to Taara? <Link className="gold" to="/signup">Create an account</Link></>}
      </p>
    </div>
  )
}

export const Login = () => <AuthForm mode="login" />
export const Signup = () => <AuthForm mode="signup" />
