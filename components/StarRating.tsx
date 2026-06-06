import { Star } from 'lucide-react'

interface Props {
  value: number
  max?: number
  interactive?: boolean
  onChange?: (v: number) => void
}

export default function StarRating({ value, max = 5, interactive = false, onChange }: Props) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: max }, (_, i) => {
        const filled = i < value
        const star = (
          <Star
            size={interactive ? 22 : 15}
            className={filled ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}
          />
        )
        return interactive ? (
          <button key={i} type="button" onClick={() => onChange?.(i + 1)} className="focus:outline-none">
            {star}
          </button>
        ) : (
          <span key={i}>{star}</span>
        )
      })}
    </div>
  )
}
