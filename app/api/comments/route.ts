export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase-server'

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams
  const coffeeId = searchParams.get('coffeeId')
  const adminMode = searchParams.get('admin') === 'true'

  const sb = createServiceClient()
  let query = sb
    .from('comments')
    .select('id, coffee_id, reviewer_name, rating, comment_text, likes_count, created_at')
    .order('created_at', { ascending: false })

  if (!adminMode) {
    if (!coffeeId) {
      return NextResponse.json({ error: 'coffeeId is required' }, { status: 400 })
    }
    query = query.eq('coffee_id', coffeeId)
  }

  const { data, error } = await query
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const body = await req.json()

  const coffeeId = body.coffee_id?.toString()?.trim() ?? ''
  const reviewerName = body.reviewer_name?.toString()?.trim() ?? ''
  const rating = Number(body.rating)
  const commentText = body.comment_text?.toString()?.trim() ?? ''

  if (!coffeeId) {
    return NextResponse.json({ error: 'coffee_id is required' }, { status: 400 })
  }
  if (!reviewerName) {
    return NextResponse.json({ error: 'Reviewer name is required' }, { status: 400 })
  }
  if (!commentText) {
    return NextResponse.json({ error: 'Comment is required' }, { status: 400 })
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    return NextResponse.json({ error: 'Rating must be an integer between 1 and 10' }, { status: 400 })
  }

  const sb = createServiceClient()
  const { data, error } = await sb
    .from('comments')
    .insert({
      coffee_id: coffeeId,
      reviewer_name: reviewerName,
      rating,
      comment_text: commentText,
      likes_count: 0,
    })
    .select('id, coffee_id, reviewer_name, rating, comment_text, likes_count, created_at')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  try {
    revalidatePath('/')
    revalidatePath('/admin')
  } catch (e) {}

  return NextResponse.json(data, { status: 201 })
}
