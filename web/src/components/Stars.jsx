import Icon from './Icon.jsx'

export function Rating({ value, count }) {
  return (
    <span className="row small" style={{ gap: 4 }}>
      <Icon name="star" size={14} fill style={{ color: 'var(--gold)' }} />
      <b>{Number(value).toFixed(1)}</b>
      {count != null && <span className="faint">({Number(count).toLocaleString('en-IN')})</span>}
    </span>
  )
}

export function StarInput({ value, onChange }) {
  return (
    <div className="row" style={{ gap: 6, justifyContent: 'center' }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} aria-label={`${n} stars`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: n <= value ? 'var(--gold)' : 'var(--faint)' }}>
          <Icon name="star" size={32} fill={n <= value} />
        </button>
      ))}
    </div>
  )
}

export function ScoreBar({ score }) {
  return (
    <span className="score" aria-label={`${score} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= score ? 'on' : ''} />)}
    </span>
  )
}
