export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase-server'

function isAuthorized(req: NextRequest) {
  return req.headers.get('x-admin-password') === process.env.ADMIN_PASSWORD
}

export async function GET() {
  const sb = createServiceClient()
  const { data, error } = await sb
    .from('coffee_logs')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()

  const name: string = body.name?.trim() ?? ''
  const roast: string = body.roast?.trim() || 'Medium'

  if (!name) {
    return NextResponse.json({ error: 'Coffee name is required' }, { status: 400 })
  }

  const sb = createServiceClient()

  // Explicitly map only known columns so unknown keys never reach Postgres.
  const record = {
    name,
    roast,
    origin:              body.origin              ?? null,
    region:              body.region              ?? null,
    processing_method:   body.processing_method   ?? null,
    notes:               body.notes               ?? null,
    rating:              body.rating              ?? null,
    drink_type:          body.drink_type          ?? null,
    temperature:         body.temperature         ?? null,
    brew_location_type:  body.brew_location_type  ?? null,
    location_name:       body.location_name       ?? null,
    location_link:       body.location_link       ?? null,
    image_url:           body.image_url           ?? null,
    media_urls:          body.media_urls          ?? null,
  }

  const { data, error } = await sb
    .from('coffee_logs')
    .insert(record)
    .select()
    .single()

  if (error) {
    return NextResponse.json(
      { error: error.message, hint: error.hint, details: error.details },
      { status: 500 }
    )
  }
  // Revalidate cached pages so the public gallery and admin list update immediately
  try {
    revalidatePath('/')
    revalidatePath('/admin')
  } catch (e) {
    // ignore revalidation errors
  }

  return NextResponse.json(data, { status: 201 })
}
