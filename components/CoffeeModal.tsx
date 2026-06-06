'use client'

import { useEffect } from 'react'
import { X, Coffee, MapPin, Home, Store, Droplets, ExternalLink } from 'lucide-react'
import { CoffeeLog } from '@/lib/types'
import { isVideo } from '@/lib/media'
import StarRating from './StarRating'

const ROAST_COLORS: Record<string, string> = {
  Light: 'bg-amber-100 text-amber-800',
  Medium: 'bg-orange-100 text-orange-800',
  Dark: 'bg-stone-200 text-stone-700',
}

const PROCESSING_COLORS: Record<string, string> = {
  Natural: 'bg-rose-50 text-rose-700',
  Washed: 'bg-sky-50 text-sky-700',
  Honey: 'bg-yellow-50 text-yellow-700',
  Anaerobic: 'bg-purple-50 text-purple-700',
  Experimental: 'bg-fuchsia-50 text-fuchsia-700',
}

function Badge({ label, colorClass }: { label: string; colorClass: string }) {
  return (
    <span className={`inline-block text-xs font-medium px-2.5 py-1 rounded-full ${colorClass}`}>
      {label}
    </span>
  )
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-amber-400 shrink-0">{icon}</span>
      <div>
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm text-gray-800 mt-0.5">{value}</p>
      </div>
    </div>
  )
}

interface Props {
  log: CoffeeLog
  onClose: () => void
}

export default function CoffeeModal({ log, onClose }: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const roastClass = ROAST_COLORS[log.roast] ?? 'bg-gray-100 text-gray-700'
  const processingClass = log.processing_method
    ? (PROCESSING_COLORS[log.processing_method] ?? 'bg-gray-100 text-gray-700')
    : null

  const isShop = log.brew_location_type === 'Coffee Shop'

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Media */}
        <div className="relative shrink-0">
          {log.image_url ? (
            <div className="aspect-video">
              {isVideo(log.image_url) ? (
                <video
                  src={log.image_url}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="w-full h-full object-cover"
                />
              ) : (
                <img src={log.image_url} alt={log.name} className="w-full h-full object-cover" />
              )}
            </div>
          ) : (
            <div className="aspect-video bg-amber-50 flex items-center justify-center">
              <Coffee size={52} className="text-amber-200" />
            </div>
          )}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 bg-black/30 hover:bg-black/50 text-white rounded-full p-1.5 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto p-6 space-y-6">

          {/* Title + rating */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{log.name}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge label={log.roast} colorClass={roastClass} />
              {log.drink_type && (
                <Badge label={log.drink_type} colorClass="bg-amber-50 text-amber-800" />
              )}
              {log.processing_method && processingClass && (
                <Badge label={log.processing_method} colorClass={processingClass} />
              )}
            </div>
            {log.rating != null && (
              <div className="mt-3">
                <StarRating value={log.rating} />
              </div>
            )}
          </div>

          {/* The Beans */}
          {(log.origin || log.region || log.processing_method || log.notes) && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-700">
                The Beans
              </h3>
              <div className="space-y-3">
                {(log.origin || log.region) && (
                  <DetailRow
                    icon={<MapPin size={15} />}
                    label="Origin"
                    value={[log.origin, log.region].filter(Boolean).join(' · ')}
                  />
                )}
                {log.processing_method && (
                  <DetailRow
                    icon={<Droplets size={15} />}
                    label="Processing"
                    value={log.processing_method}
                  />
                )}
                {log.notes && (
                  <div className="bg-amber-50 rounded-xl p-4">
                    <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 mb-1.5">
                      Tasting Notes
                    </p>
                    <p className="text-sm text-gray-700 leading-relaxed">{log.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* The Final Product */}
          {(log.drink_type || log.brew_location_type || log.location_name) && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-700">
                The Cup
              </h3>
              <div className="space-y-3">
                {log.drink_type && (
                  <DetailRow
                    icon={<Coffee size={15} />}
                    label="Drink Type"
                    value={log.drink_type}
                  />
                )}
                {(log.brew_location_type || log.location_name) && (
                  <DetailRow
                    icon={isShop ? <Store size={15} /> : <Home size={15} />}
                    label={log.brew_location_type ?? 'Location'}
                    value={log.location_name ?? log.brew_location_type ?? ''}
                  />
                )}
                {log.location_link && (
                  <a
                    href={log.location_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-500 hover:text-blue-700 transition-colors pl-7"
                  >
                    <ExternalLink size={14} /> View on Google Maps
                  </a>
                )}
              </div>
            </div>
          )}

          <p className="text-xs text-gray-300 pb-2">
            {new Date(log.created_at).toLocaleDateString('en-US', {
              year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>
        </div>
      </div>
    </div>
  )
}
