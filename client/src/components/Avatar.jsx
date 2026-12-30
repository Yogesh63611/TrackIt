/** Round monogram for a company (first letters of up to two words). Neutral tone so it never competes with status colours. */
export default function Avatar({ name, size = 'md' }) {
  // Only words that start with a letter or digit count, so "Maple & Pine" gives "MP", not "M&".
  const initials = name.split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
  const dim = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm'
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-lg bg-indigo-50 font-semibold text-indigo-700 ${dim}`}>
      {initials}
    </span>
  )
}
