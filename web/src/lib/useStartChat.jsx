import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, rupees } from './api.js'
import { useAuth } from './auth.jsx'
import Sheet from '../components/Sheet.jsx'

/** Starts a chat, and explains what to do when the wallet is short or a chat is already open. */
export function useStartChat() {
  const nav = useNavigate()
  const { user, showToast } = useAuth()
  const [need, setNeed] = useState(null)
  const [busy, setBusy] = useState(false)

  async function start(astrologer) {
    if (busy) return
    setBusy(true)
    try {
      const { session } = await api('/chat/sessions', { method: 'POST', body: { astrologerId: astrologer.id } })
      nav(`/chat/${session.id}`)
    } catch (e) {
      if (e.status === 402) setNeed({ astrologer, needed: e.body.needed })
      else if (e.status === 409 && e.body.sessionId) nav(`/chat/${e.body.sessionId}`)
      else showToast(e.message)
    } finally {
      setBusy(false)
    }
  }

  const sheet = (
    <Sheet open={!!need} onClose={() => setNeed(null)}>
      {need && (
        <>
          <h2>Recharge to chat with {need.astrologer.name.split(' ').slice(-2).join(' ')}</h2>
          <p className="muted">
            A chat needs at least 5 minutes of balance: {rupees(need.needed)} at ₹{need.astrologer.pricePerMin}/min.
            Your wallet has {rupees(user?.walletBalance)}.
          </p>
          <button className="btn primary block" onClick={() => nav(`/wallet?need=${need.needed - (user?.walletBalance || 0)}`)}>Recharge wallet</button>
          <button className="btn ghost block" onClick={() => setNeed(null)}>Not now</button>
        </>
      )}
    </Sheet>
  )
  return { start, sheet, busy }
}
