import { createClient } from '@supabase/supabase-js'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
import { Coffee } from 'lucide-react'
import Gallery from '@/components/Gallery'
import { CoffeeLog } from '@/lib/types'

async function getCoffeeLogs(): Promise<CoffeeLog[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  const { data } = await supabase
    .from('coffee_logs')
    .select('*')
    .order('created_at', { ascending: false })
  return data ?? []
}

export const revalidate = 60

export default async function HomePage() {
  const logs = await getCoffeeLogs()

  return (
    <main className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-amber-100 bg-white/80 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Coffee className="text-amber-800" size={26} />
            <div>
              <p className="text-xl font-bold text-amber-900 tracking-tight">CoffeeTracker</p>
              <p className="text-xs uppercase tracking-[0.25em] text-gray-500">Gallery</p>
            </div>
          </div>
        </div>
      </header>
      <section className="max-w-5xl mx-auto px-4 py-10">
        <Gallery logs={logs} />
      </section>
    </main>
  )
}
