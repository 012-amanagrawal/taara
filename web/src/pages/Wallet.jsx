import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TopBar } from '../components/Layout.jsx'
import Sheet from '../components/Sheet.jsx'
import { api, rupees } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

export default function Wallet() {
  const { user, showToast } = useAuth()
  const [params] = useSearchParams()
  const need = Number(params.get('need') || 0)
  const [data, setData] = useState(null)
  const [pack, setPack] = useState(null)
  const [checkout, setCheckout] = useState(null)
  const [paying, setPaying] = useState(false)

  const load = () => api('/wallet').then((d) => {
    setData(d)
    setPack((p) => p ?? (d.packs.find((x) => x.amount >= need && x.amount >= 100) || d.packs[3]))
  })
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function proceed() {
    const { order } = await api('/wallet/orders', { method: 'POST', body: { amount: pack.amount } })
    setCheckout(order)
  }
  async function pay(outcome) {
    setPaying(true)
    try {
      await api(`/wallet/orders/${checkout.id}/confirm`, { method: 'POST', body: { outcome } })
      showToast(`${rupees(checkout.amount + checkout.bonus)} added to your wallet`)
    } catch (e) {
      showToast(e.message)
    } finally {
      setPaying(false)
      setCheckout(null)
      load()
    }
  }

  return (
    <>
      <TopBar title="Wallet" back />
      <main className="page">
        <div className="hero stack" style={{ gap: 4 }}>
          <span className="tiny gold">Available balance</span>
          <h1 style={{ fontSize: 40 }}>{rupees(user.walletBalance)}</h1>
          {need > 0 && <p className="small muted">Add at least {rupees(need)} to start your chat.</p>}
        </div>
        {data && (
          <>
            <div className="section-head"><h2>Add money</h2>{data.testMode && <span className="tag gold">Test mode</span>}</div>
            <div className="grid-3">
              {data.packs.map((p) => (
                <button key={p.amount} className={`sign-tile ${pack?.amount === p.amount ? 'active' : ''}`} onClick={() => setPack(p)} style={{ padding: '14px 6px', position: 'relative' }}>
                  {p.tag && <span className="tag gold" style={{ position: 'absolute', top: -9, fontSize: 10 }}>{p.tag}</span>}
                  <b style={{ fontSize: 18 }}>{rupees(p.amount)}</b>
                  <span className="small" style={{ color: p.bonus ? 'var(--green)' : 'var(--faint)' }}>{p.bonus ? `+${rupees(p.bonus)} extra` : 'No bonus'}</span>
                </button>
              ))}
            </div>
            <button className="btn primary block" disabled={!pack} onClick={proceed}>Proceed to pay {pack && rupees(pack.amount)}</button>
            {data.testMode && <p className="small faint" style={{ textAlign: 'center' }}>Payments are simulated. No real money is charged.</p>}

            <h2>Transactions</h2>
            <div className="card">
              {data.transactions.length === 0 && <p className="muted small">No transactions yet.</p>}
              {data.transactions.map((t) => (
                <div key={t.id} className="list-item">
                  <div style={{ flex: 1 }}>
                    <p className="small">{t.description}</p>
                    <p className="small faint">{new Date(t.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                  </div>
                  <b style={{ color: t.type === 'credit' ? 'var(--green)' : 'var(--text)' }}>{t.type === 'credit' ? '+' : '−'}{rupees(t.amount)}</b>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
      <Sheet open={!!checkout} onClose={() => !paying && setCheckout(null)}>
        {checkout && (
          <>
            <div className="row between"><h2>Test checkout</h2><span className="tag gold">Simulated</span></div>
            <div className="card flat stack" style={{ gap: 6 }}>
              <div className="row between"><span className="muted">Recharge</span><b>{rupees(checkout.amount)}</b></div>
              {checkout.bonus > 0 && <div className="row between"><span className="muted">Bonus credit</span><b style={{ color: 'var(--green)' }}>+{rupees(checkout.bonus)}</b></div>}
              <div className="divider" />
              <div className="row between"><span>Wallet gets</span><b className="gold">{rupees(checkout.amount + checkout.bonus)}</b></div>
            </div>
            <p className="small faint">This stands in for a real payment gateway. Pick an outcome to test both paths.</p>
            <button className="btn primary block" disabled={paying} onClick={() => pay('success')}>Pay {rupees(checkout.amount)} (test)</button>
            <button className="btn danger block" disabled={paying} onClick={() => pay('failure')}>Simulate failed payment</button>
          </>
        )}
      </Sheet>
    </>
  )
}
