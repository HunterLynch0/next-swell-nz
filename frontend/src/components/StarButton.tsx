interface StarButtonProps {
  isStarred: boolean
  spotName: string
  onToggle: () => void
  compact?: boolean
}

export function StarButton({
  isStarred,
  spotName,
  onToggle,
  compact = false,
}: StarButtonProps) {
  return (
    <button
      aria-label={`${isStarred ? 'Unstar' : 'Star'} ${spotName}`}
      className={`grid shrink-0 place-items-center rounded-full border transition ${
        compact ? 'size-8' : 'size-10'
      } ${
        isStarred
          ? 'border-amber-300/40 bg-amber-300/15 text-amber-300'
          : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-slate-100'
      }`}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
      type="button"
    >
      <svg
        aria-hidden="true"
        className={compact ? 'size-4' : 'size-5'}
        fill={isStarred ? 'currentColor' : 'none'}
        viewBox="0 0 24 24"
      >
        <path
          d="m12 3 2.75 5.57 6.15.9-4.45 4.33 1.05 6.12L12 17.03l-5.5 2.89 1.05-6.12L3.1 9.47l6.15-.9L12 3Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.7"
        />
      </svg>
    </button>
  )
}
