'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { X, Coffee, MapPin, Home, Store, Droplets, ExternalLink, Heart, ChevronLeft, ChevronRight } from 'lucide-react'
import { CoffeeLog, Comment } from '@/lib/types'
import { isVideo } from '@/lib/media'
import CoffeeBeanRating from './CoffeeBeanRating'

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
  const [comments, setComments] = useState<Comment[]>([])
  const [commenterName, setCommenterName] = useState('')
  const [commentText, setCommentText] = useState('')
  const [commentRating, setCommentRating] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [likeLoading, setLikeLoading] = useState<Record<string, boolean>>({})
  const [likedCommentIds, setLikedCommentIds] = useState<string[]>([])
  const mediaRef = useRef<HTMLDivElement | null>(null)

  const canSubmit = Boolean(
    commenterName.trim() &&
    commentText.trim() &&
    commentRating >= 1 &&
    commentRating <= 10 &&
    !isSubmitting
  )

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

  useEffect(() => {
    const stored = window.localStorage.getItem('likedCommentIds')
    if (stored) {
      try {
        setLikedCommentIds(JSON.parse(stored))
      } catch {
        setLikedCommentIds([])
      }
    }
  }, [])

  useEffect(() => {
    setCommenterName('')
    setCommentText('')
    setCommentRating(0)
    setFormError(null)
    setLikeLoading({})

    async function fetchComments() {
      try {
        const response = await fetch(`/api/comments?coffeeId=${encodeURIComponent(log.id)}`)
        if (!response.ok) throw new Error('Unable to load comments')
        const data = await response.json()
        setComments(data)
      } catch (error) {
        setComments([])
      }
    }
    fetchComments()
  }, [log.id])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit) return
    setIsSubmitting(true)
    setFormError(null)

    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coffee_id: log.id,
          reviewer_name: commenterName,
          rating: commentRating,
          comment_text: commentText,
        }),
      })

      if (!response.ok) {
        const body = await response.json()
        throw new Error(body?.error || 'Failed to submit comment')
      }

      const newComment = await response.json()
      setComments(current => [newComment, ...current])
      setCommenterName('')
      setCommentText('')
      setCommentRating(0)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to submit comment')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleLike(commentId: string) {
    if (likedCommentIds.includes(commentId) || likeLoading[commentId]) return

    const nextLiked = [...likedCommentIds, commentId]
    const revertLiked = likedCommentIds.filter(id => id !== commentId)

    setLikedCommentIds(nextLiked)
    window.localStorage.setItem('likedCommentIds', JSON.stringify(nextLiked))

    setComments(current =>
      current.map(comment =>
        comment.id === commentId
          ? { ...comment, likes_count: comment.likes_count + 1 }
          : comment
      )
    )
    setLikeLoading(current => ({ ...current, [commentId]: true }))

    try {
      const response = await fetch(`/api/comments/${commentId}/like`, {
        method: 'PATCH',
      })
      if (!response.ok) {
        throw new Error('Failed to like comment')
      }
      const updated = await response.json()
      setComments(current =>
        current.map(comment =>
          comment.id === commentId ? { ...comment, likes_count: updated.likes_count } : comment
        )
      )
    } catch (error) {
      setLikedCommentIds(revertLiked)
      window.localStorage.setItem('likedCommentIds', JSON.stringify(revertLiked))
      setComments(current =>
        current.map(comment =>
          comment.id === commentId
            ? { ...comment, likes_count: Math.max(comment.likes_count - 1, 0) }
            : comment
        )
      )
    } finally {
      setLikeLoading(current => ({ ...current, [commentId]: false }))
    }
  }

  function scrollMedia(direction: -1 | 1) {
    if (!mediaRef.current) return
    const width = mediaRef.current.clientWidth
    mediaRef.current.scrollBy({ left: direction * width * 0.85, behavior: 'smooth' })
  }

  const roastClass = ROAST_COLORS[log.roast] ?? 'bg-gray-100 text-gray-700'
  const processingClass = log.processing_method
    ? (PROCESSING_COLORS[log.processing_method] ?? 'bg-gray-100 text-gray-700')
    : null
  const mediaUrls = log.media_urls?.length ? log.media_urls : log.image_url ? [log.image_url] : []
  const displayRating = log.rating != null ? (log.rating <= 5 ? log.rating * 2 : log.rating) : 0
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
        <div className="relative shrink-0 bg-black">
          {mediaUrls.length > 0 ? (
            <>
              <div
                ref={mediaRef}
                className="flex h-80 w-full overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory touch-pan-x bg-black"
              >
                {mediaUrls.map((url, index) => (
                  <div key={url + index} className="relative min-w-full h-full snap-center shrink-0 flex items-center justify-center bg-black">
                    {isVideo(url) ? (
                      <video
                        src={url}
                        controls
                        className="w-full h-full object-contain bg-black"
                      />
                    ) : (
                      <img
                        src={url}
                        alt={`${log.name} media ${index + 1}`}
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => scrollMedia(-1)}
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/30 p-2 text-white shadow-lg transition hover:bg-black/50"
                aria-label="Previous image"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollMedia(1)}
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/30 p-2 text-white shadow-lg transition hover:bg-black/50"
                aria-label="Next image"
              >
                <ChevronRight size={18} />
              </button>
            </>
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
                <CoffeeBeanRating rating={displayRating} />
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

          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-700">
                    Community Reviews
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {comments.length} review{comments.length === 1 ? '' : 's'} shared by the community.
                  </p>
                </div>
              </div>

              {comments.length === 0 ? (
                <div className="rounded-3xl border border-amber-100 bg-amber-50 p-4 text-sm text-gray-600">
                  No reviews yet — be the first to leave one.
                </div>
              ) : (
                <div className="space-y-3">
                  {comments.map(comment => (
                    <div key={comment.id} className="rounded-3xl border border-slate-100 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-sm text-gray-900">{comment.reviewer_name}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(comment.created_at).toLocaleDateString('en-US', {
                              month: 'short', day: 'numeric', year: 'numeric',
                            })}{' '}
                            · {comment.rating}/10
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLike(comment.id)}
                          disabled={likedCommentIds.includes(comment.id) || likeLoading[comment.id]}
                          aria-pressed={likedCommentIds.includes(comment.id)}
                          title={likedCommentIds.includes(comment.id) ? 'Already liked' : 'Like review'}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Heart
                            size={14}
                            className={
                              likedCommentIds.includes(comment.id)
                                ? 'text-red-500 fill-current'
                                : 'text-slate-400'
                            }
                          />
                          {comment.likes_count}
                        </button>
                      </div>
                      <p className="mt-3 text-sm text-gray-700 whitespace-pre-line">{comment.comment_text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-amber-100 bg-amber-50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-700">
                Leave a Review
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Name</label>
                  <input
                    value={commenterName}
                    onChange={e => setCommenterName(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-gray-900 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-100"
                    placeholder="Your name"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Rating</label>
                  <div className="mt-2">
                    <CoffeeBeanRating rating={commentRating} onChange={setCommentRating} />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Comment</label>
                  <textarea
                    value={commentText}
                    onChange={e => setCommentText(e.target.value)}
                    rows={4}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-gray-900 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-100"
                    placeholder="Tell us what you loved about this coffee"
                    required
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="w-full rounded-2xl bg-amber-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit review'}
                  </button>
                </div>
                {formError && (
                  <p className="text-sm text-red-600">{formError}</p>
                )}
              </form>
            </div>
          </div>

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
