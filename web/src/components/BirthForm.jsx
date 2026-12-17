import { useState } from 'react'
import CityPicker from './CityPicker.jsx'

export default function BirthForm({ initial = {}, submitLabel = 'Save', onSubmit, askName = false, askGender = false }) {
  const [name, setName] = useState(initial.name || '')
  const [gender, setGender] = useState(initial.gender || '')
  const [date, setDate] = useState(initial.date || '')
  const [time, setTime] = useState(initial.time || '')
  const [city, setCity] = useState(initial.cityId != null ? { id: initial.cityId, label: initial.place } : null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (askName && !name.trim()) return setError('Please enter a name')
    if (!date || !time) return setError('Please enter the date and time of birth')
    if (!city) return setError('Please pick a birth place from the list')
    setError('')
    setSaving(true)
    try {
      await onSubmit({ name: name.trim(), gender, date, time, cityId: city.id })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="stack" onSubmit={submit} style={{ gap: 14 }}>
      {askName && (
        <div className="field"><label>Name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" /></div>
      )}
      {askGender && (
        <div className="field">
          <label>Gender</label>
          <div className="chips">
            {['female', 'male', 'other'].map((g) => (
              <button type="button" key={g} className={`chip ${gender === g ? 'active' : ''}`} onClick={() => setGender(g)}>{g[0].toUpperCase() + g.slice(1)}</button>
            ))}
          </div>
        </div>
      )}
      <div className="grid-2">
        <div className="field"><label>Date of birth</label><input className="input" type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="field"><label>Time of birth</label><input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
      </div>
      <div className="field"><label>Place of birth</label><CityPicker value={city} onChange={setCity} /></div>
      <p className="small faint">An exact birth time matters for your ascendant. If you only know it roughly, use your best guess and you can change it later.</p>
      {error && <p className="error">{error}</p>}
      <button className="btn primary block" disabled={saving}>{saving ? 'Calculating…' : submitLabel}</button>
    </form>
  )
}
