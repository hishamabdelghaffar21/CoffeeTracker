import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase-server'

function isAuthorized(req: NextRequest) {
  return req.headers.get('x-admin-password') === process.env.ADMIN_PASSWORD
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await params
  const sb = createServiceClient()
  const { error } = await sb.from('coffee_logs').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  try {
    revalidatePath('/')
    revalidatePath('/admin')
  } catch (e) {}
  return new NextResponse(null, { status: 204 })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await req.json()
  const updateData: Record<string, unknown> = {
    name: body.name,
    roast: body.roast,
    origin: body.origin,
    region: body.region,
    processing_method: body.processing_method,
    notes: body.notes,
    rating: body.rating,
    drink_type: body.drink_type,
    temperature: body.temperature,
    brew_location_type: body.brew_location_type,
    location_name: body.location_name,
    location_link: body.location_link,
  }

  if (body.image_url !== undefined) updateData.image_url = body.image_url
  if (body.media_urls !== undefined) updateData.media_urls = body.media_urls

  const sb = createServiceClient()
  const { data, error } = await sb
    .from('coffee_logs')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  try {
    revalidatePath('/')
    revalidatePath('/admin')
  } catch (e) {}
  return NextResponse.json(data)
}
