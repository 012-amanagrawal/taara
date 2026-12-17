export default function Logo({ size = 34, text = true }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="taara-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffd27a" />
            <stop offset="1" stopColor="#f08a24" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#1d1744" />
        <path d="M32 8l5.6 15.4L54 24l-12.8 10.2L45.6 52 32 42.6 18.4 52l4.4-17.8L10 24l16.4-.6z" fill="url(#taara-g)" />
        <circle cx="48" cy="14" r="3" fill="#b9a8ff" />
      </svg>
      {text && <span>Taara</span>}
    </span>
  )
}
