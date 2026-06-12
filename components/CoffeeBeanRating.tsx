interface Props {
  rating: number
  onChange?: (rating: number) => void
  max?: number
}

function CoffeeBeanIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={filled ? 'w-4 h-4 text-[#7d4a2d] drop-shadow-sm' : 'w-4 h-4 text-gray-300'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M12 3.5c2.7 0 5 2.4 5 5.4 0 3-1.4 5.4-2.7 6.8-1.6 1.8-3.8 2.3-5.3 2.3-1.4 0-3.7-.6-5.1-2.6C4 13.7 3 11.2 3 8.9 3 5.9 5.3 3.5 8 3.5c1.2 0 2.2.5 3 1.2.8-.7 1.7-1.2 3-1.2Z"
        fill={filled ? 'currentColor' : 'none'}
      />
      <path
        d="M12 3.5c-1.4 1.5-1.7 3.8-1.7 6.5 0 2.7.3 5 .9 6.5"
        stroke={filled ? '#5b341f' : 'currentColor'}
      />
    </svg>
  )
}

export default function CoffeeBeanRating({ rating, onChange, max = 10 }: Props) {
  const interactive = typeof onChange === 'function'

  return (
    <div className="flex flex-nowrap items-center gap-0.5 max-w-full overflow-hidden">
      {Array.from({ length: max }, (_, index) => {
        const filled = index < rating
        const bean = <CoffeeBeanIcon filled={filled} />

        return interactive ? (
          <button
            key={index}
            type="button"
            onClick={() => onChange?.(index + 1)}
            aria-label={`Rate ${index + 1}`}
            className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2"
          >
            {bean}
          </button>
        ) : (
          <span key={index} className="inline-flex">
            {bean}
          </span>
        )
      })}
      <span className="ml-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-500 flex-shrink-0">
        ({rating}/{max})
      </span>
    </div>
  )
}
