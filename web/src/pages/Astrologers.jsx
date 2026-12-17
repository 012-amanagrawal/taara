import { useEffect, useState } from 'react'
import { TopBar } from '../components/Layout.jsx'
import AstrologerCard from '../components/AstrologerCard.jsx'
import Icon from '../components/Icon.jsx'
import { api } from '../lib/api.js'
import { useStartChat } from '../lib/useStartChat.jsx'

const SORTS = [['rating', 'Top rated'], ['price_low', 'Price: low'], ['price_high', 'Price: high'], ['experience', 'Experience']]

export default function Astrologers() {
  const [data, setData] = useState(null)
  const [q, setQ] = useState('')
  const [skill, setSkill] = useState('')
  const [language, setLanguage] = useState('')
  const [sort, setSort] = useState('rating')
  const { start, sheet } = useStartChat()

  useEffect(() => {
    const params = new URLSearchParams({ sort, ...(skill && { skill }), ...(language && { language }), ...(q && { q }) })
    const t = setTimeout(() => api(`/astrologers?${params}`).then(setData), 150)
    return () => clearTimeout(t)
  }, [q, skill, language, sort])

  return (
    <>
      <TopBar title="Chat with astrologer" />
      <main className="page">
        <div className="row" style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: 14, color: 'var(--faint)' }}><Icon name="search" size={18} /></span>
          <input className="input" style={{ paddingLeft: 42 }} placeholder="Search by name or skill" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {data && (
          <>
            <div className="scroll-x">
              <button className={`chip ${!skill ? 'active' : ''}`} onClick={() => setSkill('')}>All</button>
              {data.filters.skills.map((s) => <button key={s} className={`chip ${skill === s ? 'active' : ''}`} onClick={() => setSkill(skill === s ? '' : s)}>{s}</button>)}
            </div>
            <div className="row">
              <select className="input" value={language} onChange={(e) => setLanguage(e.target.value)} style={{ flex: 1 }}>
                <option value="">Any language</option>
                {data.filters.languages.map((l) => <option key={l}>{l}</option>)}
              </select>
              <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} style={{ flex: 1 }}>
                {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            <div className="stack">
              {data.astrologers.map((a) => <AstrologerCard key={a.id} a={a} onChat={start} />)}
              {data.astrologers.length === 0 && <div className="empty">No astrologers match these filters.</div>}
            </div>
          </>
        )}
        {!data && <div className="spinner" />}
      </main>
      {sheet}
    </>
  )
}
