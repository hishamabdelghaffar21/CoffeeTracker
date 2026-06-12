'use client'

import { useState, useEffect } from 'react'
import { Coffee } from 'lucide-react'
import { CoffeeLog } from '@/lib/types'
import CoffeeCard from './CoffeeCard'
import CoffeeModal from './CoffeeModal'
import { useRouter } from 'next/navigation'

export default function Gallery({ logs }: { logs: CoffeeLog[] }) {
  const [selected, setSelected] = useState<CoffeeLog | null>(null)
  const router = useRouter()

  useEffect(() => {
    try {
      // Only refresh once per browser session to avoid refresh loops
      if (!sessionStorage.getItem('galleryRefreshed')) {
        sessionStorage.setItem('galleryRefreshed', '1')
        router.refresh()
      }
    } catch (e) {
      // ignore (sessionStorage may be unavailable)
    }
  }, [router])

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-amber-800/30">
        <Coffee size={52} />
        <p className="mt-4 text-lg font-medium">No coffees logged yet.</p>
        <p className="text-sm mt-1">Head to the admin page to add your first cup.</p>
      </div>
    )
  }

  return (
    <>
      <p className="text-sm text-gray-400 mb-6">
        {logs.length} cup{logs.length !== 1 ? 's' : ''} logged
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {logs.map(log => (
          <CoffeeCard key={log.id} log={log} onClick={() => setSelected(log)} />
        ))}
      </div>
      {selected && (
        <CoffeeModal log={selected} onClose={() => setSelected(null)} />
      )}
    </>
  )
}
