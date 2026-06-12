import { Coffee, MapPin } from 'lucide-react'
import { CoffeeLog } from '@/lib/types'
import { isVideo } from '@/lib/media'
import CoffeeBeanRating from './CoffeeBeanRating'

const ROAST_COLORS: Record<string, string> = {
  Light: 'bg-amber-100 text-amber-800',
  Medium: 'bg-orange-100 text-orange-800',
  Dark: 'bg-stone-200 text-stone-700',
}

interface Props {
  log: CoffeeLog
  onClick: () => void
}

export default function CoffeeCard({ log, onClick }: Props) {
  const roastClass = ROAST_COLORS[log.roast] ?? 'bg-gray-100 text-gray-700'
  const mediaUrls = log.media_urls?.length ? log.media_urls : log.image_url ? [log.image_url] : []
  const thumbnailUrl = mediaUrls[0]
  const displayRating = log.rating != null ? (log.rating <= 5 ? log.rating * 2 : log.rating) : 0

  return (
    <button
      onClick={onClick}
      className="group text-left bg-white rounded-2xl shadow-sm border border-amber-50 overflow-hidden hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 w-full"
    >
      <div className="relative aspect-video overflow-hidden">
        {thumbnailUrl ? (
          isVideo(thumbnailUrl) ? (
            <video
              src={thumbnailUrl}
              muted
              loop
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <img
              src={thumbnailUrl}
              alt={`${log.name} thumbnail`}
              className="w-full h-full object-cover"
            />
          )
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-amber-50">
            <Coffee size={40} className="text-amber-200" />
          </div>
        )}
      </div>
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-semibold text-gray-900 text-base leading-snug">{log.name}</h2>
          <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${roastClass}`}>
            {log.roast}
          </span>
        </div>
        {log.drink_type && (
          <p className="text-xs text-amber-700 font-medium">{log.drink_type}</p>
        )}
        {log.rating != null && <CoffeeBeanRating rating={displayRating} />}
        {(log.origin || log.region) && (
          <p className="text-xs text-gray-400">
            {[log.origin, log.region].filter(Boolean).join(' · ')}
          </p>
        )}
        {log.location_link && (
          <a
            href={log.location_link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-500 hover:text-blue-700 transition-colors mt-0.5"
          >
            <MapPin size={11} /> View Location
          </a>
        )}
      </div>
    </button>
  )
}
