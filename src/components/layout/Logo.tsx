/** The Mochi Do mark: a pink mochi with a check-mark smile. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="14" fill="#FF9EC0" stroke="#3D2433" strokeWidth="3" />
      <circle cx="17" cy="20" r="2.6" fill="#3D2433" />
      <circle cx="31" cy="20" r="2.6" fill="#3D2433" />
      <path d="m16 28 5 5 11-10" fill="none" stroke="#3D2433" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
