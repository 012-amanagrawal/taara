import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'

export default function CityPicker({ value, onChange }) {
  const [q, setQ] = useState(value?.label || '')
  const [open, setOpen] = useState(false)
  const [cities, setCities] = useState([])

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => api(`/cities?q=${encodeURIComponent(q)}`).then((d) => setCities(d.cities)).catch(() => {}), 150)
    return () => clearTimeout(t)
  }, [q, open])

  return (
    <div style={{ position: 'relative' }}>
      <input
        className="input"
        placeholder="Search city, e.g. Jaipur"
        value={q}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => { setQ(e.target.value); onChange(null) }}
      />
      {open && cities.length > 0 && (
        <div className="card flat" style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 6, zIndex: 10, padding: 6, maxHeight: 260, overflowY: 'auto' }}>
          {cities.map((c) => (
            <button
              key={c.id}
              type="button"
              className="btn ghost block"
              style={{ justifyContent: 'flex-start', border: 'none', padding: '10px 10px', fontWeight: 500 }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { const label = `${c.name}, ${c.country}`; setQ(label); onChange({ id: c.id, label }); setOpen(false) }}
            >
              <span>{c.name}</span>
              <span className="faint small">{c.region}, {c.country}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
