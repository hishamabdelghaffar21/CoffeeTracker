"use client"

import { useState, useRef, FormEvent, ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Coffee, Trash2, Film, Plus, LogIn, Loader2,
  ArrowLeft, Bean, CupSoda, MapPin, Pencil,
} from 'lucide-react'
import CoffeeBeanRating from '@/components/CoffeeBeanRating'
import { CoffeeLog, Comment } from '@/lib/types'

// ── Constants ────────────────────────────────────────────────
const PROCESSING_METHODS = ['Natural', 'Washed', 'Honey', 'Anaerobic', 'Experimental']
const DRINK_TYPES = [
  'Espresso', 'Americano', 'Flat White', 'Cappuccino', 'Latte',
  'Iced Latte', 'Spanish Latte', 'Macchiato', 'V60', 'Chemex',
  'AeroPress', 'Cold Brew', 'French Press', 'Pour Over', 'Other',
]
const ROASTS = ['Light', 'Medium', 'Dark']
const ROAST_COLORS: Record<string, string> = {
  Light: 'bg-amber-100 text-amber-800',
  Medium: 'bg-orange-100 text-orange-800',
  Dark: 'bg-stone-200 text-stone-700',
}

// ── Form state ───────────────────────────────────────────────
interface FormState {
  name: string
  roast: string
  origin: string
  region: string
  processing_method: string
  notes: string
  rating: number
  drink_type: string
  temperature: string
  brew_location_type: string
  location_name: string
  location_link: string
  imageFiles: File[]
  imagePreview: string | null
}

const EMPTY_FORM: FormState = {
  name: '',
  roast: 'Medium',
  origin: '',
  region: '',
  processing_method: '',
  notes: '',
  rating: 1,
  drink_type: '',
  temperature: '',
  brew_location_type: 'Coffee Shop',
  location_name: '',
  location_link: '',
  imageFiles: [],
  imagePreview: null,
}

// ── Section wrapper ──────────────────────────────────────────
function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-amber-100">
        <span className="text-amber-600">{icon}</span>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-700">{title}</h3>
      </div>
      {children}
    </div>
  )
}

// ── Field helpers ─────────────────────────────────────────────
const inputCls =
  'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300'
const labelCls = 'block text-xs font-medium text-gray-500 mb-1'

// ── Page ──────────────────────────────────────────────────────
export default function AdminPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [logs, setLogs] = useState<CoffeeLog[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [originalMediaUrls, setOriginalMediaUrls] = useState<string[] | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const pwRef = useRef('')

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setAuthError('')
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.ok) {
      pwRef.current = password
      setIsAuthenticated(true)
      loadLogs()
      loadComments()
    } else {
      setAuthError('Incorrect password')
    }
  }

  async function loadLogs() {
    const res = await fetch('/api/coffees')
    if (res.ok) setLogs(await res.json())
  }

  async function loadComments() {
    const res = await fetch('/api/comments?admin=true')
    if (res.ok) setComments(await res.json())
  }

  async function handleCommentDelete(id: string) {
    if (!confirm('Delete this comment?')) return
    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: 'DELETE',
        headers: { 'x-admin-password': pwRef.current },
      })
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.error ?? 'Failed to delete comment')
      }
      setComments(current => current.filter(comment => comment.id !== id))
    } catch (err) {
      alert(`Error deleting comment: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    setForm(f => ({
      ...f,
      imageFiles: files,
      imagePreview: files[0] ? URL.createObjectURL(files[0]) : null,
    }))
  }

  function startEdit(log: CoffeeLog) {
    setEditingId(log.id)
    setOriginalMediaUrls(log.media_urls ?? (log.image_url ? [log.image_url] : null))
    setForm({
      name: log.name,
      roast: log.roast,
      origin: log.origin ?? '',
      region: log.region ?? '',
      processing_method: log.processing_method ?? '',
      notes: log.notes ?? '',
      rating: log.rating ?? 0,
      drink_type: log.drink_type ?? '',
      temperature: log.temperature ?? '',
      brew_location_type: log.brew_location_type ?? 'Coffee Shop',
      location_name: log.location_name ?? '',
      location_link: log.location_link ?? '',
      imageFiles: [],
      imagePreview: log.image_url ?? log.media_urls?.[0] ?? null,
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setSubmitting(true)
    setFormError('')

    try {
      let imageUrl: string | null = null
      let mediaUrls: string[] = []

      if (form.imageFiles.length > 0) {
        const fd = new FormData()
        form.imageFiles.forEach(file => fd.append('file', file))
        const upRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'x-admin-password': pwRef.current },
          body: fd,
        })
        if (!upRes.ok) throw new Error('Media upload failed')
        const { urls } = await upRes.json()
        mediaUrls = Array.isArray(urls) ? urls : []
        imageUrl = mediaUrls[0] ?? null
      }

      const url = editingId ? `/api/coffees/${editingId}` : '/api/coffees'
      const method = editingId ? 'PATCH' : 'POST'
      const payload: any = {
        name: form.name.trim(),
        roast: form.roast,
        origin: form.origin.trim() || null,
        region: form.region.trim() || null,
        processing_method: form.processing_method || null,
        notes: form.notes.trim() || null,
        rating: form.rating || null,
        drink_type: form.drink_type || null,
        temperature: form.temperature || null,
        brew_location_type: form.brew_location_type || null,
        location_name: form.location_name.trim() || null,
        location_link: form.location_link.trim() || null,
      }

      if (form.imageFiles.length > 0) {
        payload.image_url = imageUrl
        payload.media_urls = mediaUrls.length > 0 ? mediaUrls : null
      }

      if (!editingId && form.imageFiles.length === 0) {
        payload.image_url = null
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': pwRef.current,
        },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.error ?? errBody.hint ?? errBody.details ?? 'Failed to save coffee log')
      }
      const updatedLog: CoffeeLog = await res.json()
      if (editingId) {
        setLogs(l => l.map(log => log.id === updatedLog.id ? updatedLog : log))
      } else {
        setLogs(l => [updatedLog, ...l])
      }
      try { router.refresh() } catch (e) {}
      setEditingId(null)
      setOriginalMediaUrls(null)
      try {
        if (form.imagePreview && form.imagePreview.startsWith && form.imagePreview.startsWith('blob:')) {
          URL.revokeObjectURL(form.imagePreview)
        }
      } catch (e) {}
      setForm({ ...EMPTY_FORM })
      if (fileRef.current) fileRef.current.value = ''
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this coffee log?')) return
    await fetch(`/api/coffees/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-password': pwRef.current },
    })
    setLogs(l => l.filter(x => x.id !== id))
  }

  // ── Login screen ─────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-amber-50 p-8 w-full max-w-sm">
          <div className="flex items-center gap-2.5 mb-6">
            <Coffee className="text-amber-800" size={26} />
            <h1 className="text-xl font-bold text-amber-900">Admin Login</h1>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Admin password"
              autoFocus
              className={inputCls}
            />
            {authError && <p className="text-red-500 text-sm">{authError}</p>}
            <button
              type="submit"
              className="w-full bg-amber-800 hover:bg-amber-900 text-white rounded-lg py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn size={15} /> Sign in
            </button>
          </form>
          <Link
            href="/"
            className="mt-4 flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            <ArrowLeft size={12} /> Back to gallery
          </Link>
        </div>
      </main>
    )
  }

  // ── Admin panel ──────────────────────────────────────────
  return (
    <main className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-amber-100 bg-white/80 backdrop-blur">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <Coffee className="text-amber-800" size={24} />
          <span className="text-xl font-bold text-amber-900 tracking-tight">CoffeeTracker</span>
          <span className="text-xs bg-amber-100 text-amber-800 font-medium px-2 py-0.5 rounded-full">Admin</span>
          <div className="ml-auto">
            <Link
              href="/"
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1"
            >
              <ArrowLeft size={12} /> Gallery
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-10">

        {/* ── Log form ─────────────────────────────────── */}
        <section className="bg-white rounded-2xl shadow-sm border border-amber-50 p-6">
          <h2 className="font-semibold text-gray-800 mb-6 flex items-center gap-2">
            {editingId ? (
              <><Pencil size={17} className="text-amber-700" /> Edit Coffee</>
            ) : (
              <><Plus size={17} className="text-amber-700" /> Log a Coffee</>
            )}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-8">

            {/* Section 1 — Rating */}
            <Section icon={<Bean size={14} />} title="Rating">
              <CoffeeBeanRating
                rating={form.rating}
                onChange={v => set('rating', v)}
              />
            </Section>

            {/* Section 2 — The Beans */}
            <Section icon={<Bean size={14} />} title="The Beans">
              <div>
                <label className={labelCls}>Coffee Beans Name *</label>
                <input
                  value={form.name}
                  onChange={e => set('name', e.target.value)}
                  placeholder="e.g. Ethiopia Yirgacheffe"
                  required
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Origin</label>
                  <input
                    value={form.origin}
                    onChange={e => set('origin', e.target.value)}
                    placeholder="e.g. Ethiopia"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Region</label>
                  <input
                    value={form.region}
                    onChange={e => set('region', e.target.value)}
                    placeholder="e.g. Yirgacheffe"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Roast</label>
                  <select
                    value={form.roast}
                    onChange={e => set('roast', e.target.value)}
                    className={inputCls}
                  >
                    {ROASTS.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Processing Method</label>
                  <select
                    value={form.processing_method}
                    onChange={e => set('processing_method', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">— Select —</option>
                    {PROCESSING_METHODS.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls}>Tasting Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => set('notes', e.target.value)}
                  placeholder="Describe the flavours, aroma, aftertaste…"
                  rows={3}
                  className={`${inputCls} resize-none`}
                />
              </div>
            </Section>

            {/* Section 3 — The Final Product */}
            <Section icon={<CupSoda size={14} />} title="The Final Product">
              <div>
                <label className={labelCls}>Drink Type</label>
                <select
                  value={form.drink_type}
                  onChange={e => set('drink_type', e.target.value)}
                  className={inputCls}
                >
                  <option value="">— Select —</option>
                  {DRINK_TYPES.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>

              <div>
                <label className={labelCls}>Temperature</label>
                <select
                  value={form.temperature}
                  onChange={e => set('temperature', e.target.value)}
                  className={inputCls}
                >
                  <option value="">— Select —</option>
                  <option value="Hot">Hot</option>
                  <option value="Iced">Iced</option>
                  <option value="Cold Brew">Cold Brew</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>Brew Location</label>
                <div className="flex gap-3 mt-1">
                  {['Coffee Shop', 'Homemade'].map(opt => (
                    <label
                      key={opt}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                        form.brew_location_type === opt
                          ? 'border-amber-400 bg-amber-50 text-amber-800 font-medium'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="brew_location_type"
                        value={opt}
                        checked={form.brew_location_type === opt}
                        onChange={() => set('brew_location_type', opt)}
                        className="sr-only"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  {form.brew_location_type === 'Coffee Shop'
                    ? 'Shop Name'
                    : 'Location (optional)'}
                </label>
                <input
                  value={form.location_name}
                  onChange={e => set('location_name', e.target.value)}
                  placeholder={
                    form.brew_location_type === 'Coffee Shop'
                      ? 'e.g. Nomad Coffee'
                      : 'e.g. Home'
                  }
                  className={inputCls}
                />
              </div>

              {form.brew_location_type === 'Coffee Shop' && (
                <div>
                  <label className={labelCls}>Google Maps Link</label>
                  <input
                    type="text"
                    value={form.location_link}
                    onChange={e => set('location_link', e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className={inputCls}
                  />
                </div>
              )}
            </Section>

            {/* Section 4 — Media */}
            <Section icon={<Film size={14} />} title="Media (Photo or Video)">
              <div
                className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-amber-300 transition-colors"
                onClick={() => fileRef.current?.click()}
              >
                {form.imagePreview ? (
                  form.imageFiles[0]?.type.startsWith('video/') ? (
                    <video
                      src={form.imagePreview}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="max-h-52 mx-auto rounded-lg object-cover"
                    />
                  ) : (
                    <img
                      src={form.imagePreview}
                      alt="preview"
                      className="max-h-52 mx-auto rounded-lg object-cover"
                    />
                  )
                ) : (
                  <div className="flex flex-col items-center gap-2 text-gray-300">
                    <Film size={32} />
                    <span className="text-sm">Click to upload a photo or video</span>
                  </div>
                )}
                {form.imageFiles.length > 1 && (
                  <p className="mt-3 text-xs text-gray-500">{form.imageFiles.length} files selected</p>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                multiple
                onChange={handleFileChange}
              />
            </Section>

            {formError && <p className="text-red-500 text-sm">{formError}</p>}

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="bg-amber-800 hover:bg-amber-900 disabled:opacity-50 text-white rounded-lg px-6 py-2.5 text-sm font-medium flex items-center gap-2 transition-colors"
              >
                {submitting ? (
                  <><Loader2 size={15} className="animate-spin" /> {editingId ? 'Updating…' : 'Saving…'}</>
                ) : (
                  <>{editingId ? <Pencil size={15} /> : <Plus size={15} />} {editingId ? 'Update Coffee' : 'Add Coffee'}</>
                )}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border border-slate-200 bg-white px-6 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* ── All logs ──────────────────────────────────── */}
        <section>
          <h2 className="font-semibold text-gray-700 mb-4">
            All Logs <span className="text-gray-400 font-normal">({logs.length})</span>
          </h2>
          {logs.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-10">No coffees logged yet.</p>
          ) : (
            <ul className="space-y-3">
              {logs.map(log => (
                <li
                  key={log.id}
                  className="bg-white rounded-xl border border-amber-50 shadow-sm p-4 flex items-start gap-4"
                >
                  {log.image_url ? (
                    <img
                      src={log.image_url}
                      alt={log.name}
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                      <Coffee size={20} className="text-amber-200" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-medium text-gray-900 text-sm">{log.name}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROAST_COLORS[log.roast] ?? 'bg-gray-100 text-gray-600'}`}>
                        {log.roast}
                      </span>
                      {log.drink_type && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-50 text-amber-700">
                          {log.drink_type}
                        </span>
                      )}
                    </div>
                    {log.rating != null && (
                      <div className="mt-1"><CoffeeBeanRating rating={log.rating} /></div>
                    )}
                    {(log.origin || log.location_name) && (
                      <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                        <MapPin size={10} />
                        {[log.origin, log.location_name].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => startEdit(log)}
                      className="text-gray-400 hover:text-amber-700 transition-colors shrink-0 mt-0.5"
                      title="Edit"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(log.id)}
                      className="text-gray-300 hover:text-red-400 transition-colors shrink-0 mt-0.5"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Manage comments ──────────────────────────────────── */}
        <section className="bg-white rounded-2xl shadow-sm border border-amber-50 p-6">
          <h2 className="font-semibold text-gray-700 mb-4">Manage Comments</h2>
          {comments.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-10">No comments available.</p>
          ) : (
            <ul className="space-y-3">
              {comments.map(comment => (
                <li
                  key={comment.id}
                  className="rounded-xl border border-slate-100 bg-white p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-gray-900 truncate">{comment.reviewer_name}</p>
                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {comment.rating}/10 · {new Date(comment.created_at).toLocaleDateString('en-US')}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                        {comment.likes_count} likes
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-gray-700 break-words">{comment.comment_text}</p>
                    <p className="mt-2 text-xs text-gray-400">Coffee ID: {comment.coffee_id}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCommentDelete(comment.id)}
                    className="self-start sm:self-auto text-gray-300 hover:text-red-500 transition-colors"
                    title="Delete comment"
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
