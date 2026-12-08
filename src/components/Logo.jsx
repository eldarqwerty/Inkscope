export default function Logo({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <rect width="64" height="64" rx="16" fill="var(--ink)" />
      <path d="M32 9.5S14.5 28 14.5 40c0 9.4 7.8 16.5 17.5 16.5S49.5 49.4 49.5 40C49.5 28 32 9.5 32 9.5Z" fill="var(--marker)" />
      <circle cx="32" cy="40.2" r="7.8" fill="none" stroke="var(--ink)" strokeWidth="3.2" />
      <path d="M32 26.5v5.9M32 48v5.9M18.3 40.2h5.9M39.8 40.2h5.9" stroke="var(--ink)" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}
