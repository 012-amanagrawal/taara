import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './lib/auth.jsx'
import { BottomNav, Toast } from './components/Layout.jsx'
import Welcome from './pages/Welcome.jsx'
import { Login, Signup } from './pages/Auth.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Home from './pages/Home.jsx'
import Horoscope from './pages/Horoscope.jsx'
import Kundli from './pages/Kundli.jsx'
import Astrologers from './pages/Astrologers.jsx'
import AstrologerProfile from './pages/AstrologerProfile.jsx'
import Chat from './pages/Chat.jsx'
import Chats from './pages/Chats.jsx'
import Wallet from './pages/Wallet.jsx'
import Profile from './pages/Profile.jsx'
import AstroDashboard from './pages/AstroDashboard.jsx'

function Protected({ children, role }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="spinner" />
  if (!user) return <Navigate to="/welcome" replace state={{ from: loc.pathname }} />
  if (role && user.role !== role) return <Navigate to={user.role === 'astrologer' ? '/astro' : '/'} replace />
  return children
}

export default function App() {
  const { user } = useAuth()
  const loc = useLocation()
  const hideNav = !user || ['/welcome', '/login', '/signup', '/onboarding'].includes(loc.pathname) || loc.pathname.startsWith('/chat/')
  return (
    <div className="app">
      <Toast />
      <Routes>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/onboarding" element={<Protected role="user"><Onboarding /></Protected>} />
        <Route path="/" element={<Protected role="user"><Home /></Protected>} />
        <Route path="/horoscope" element={<Protected><Horoscope /></Protected>} />
        <Route path="/horoscope/:sign" element={<Protected><Horoscope /></Protected>} />
        <Route path="/kundli" element={<Protected><Kundli /></Protected>} />
        <Route path="/astrologers" element={<Protected role="user"><Astrologers /></Protected>} />
        <Route path="/astrologers/:id" element={<Protected><AstrologerProfile /></Protected>} />
        <Route path="/chat/:id" element={<Protected><Chat /></Protected>} />
        <Route path="/chats" element={<Protected><Chats /></Protected>} />
        <Route path="/wallet" element={<Protected role="user"><Wallet /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />
        <Route path="/astro" element={<Protected role="astrologer"><AstroDashboard /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!hideNav && <BottomNav />}
    </div>
  )
}
