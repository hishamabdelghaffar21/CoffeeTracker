import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase-server'

async function incrementLikes(commentId: string) {
  const sb = createServiceClient()
  const { data: existing, error: fetchError } = await sb
    .from('comments')
    .select('likes_count')
    .eq('id', commentId)
    .single()

  if (fetchError) {
    throw new Error(fetchError.message)
  }
  if (!existing) {
    throw new Error('Comment not found')
  }

  const nextLikes = (existing.likes_count ?? 0) + 1
  const { data, error } = await sb
    .from('comments')
    .update({ likes_count: nextLikes })
    .eq('id', commentId)
    .select('id, likes_count')
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'Unable to update likes')
  }

  return data
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: commentId } = await params
    if (!commentId) {
      return NextResponse.json({ error: 'Comment id is required' }, { status: 400 })
    }

    const data = await incrementLikes(commentId)
      try {
        revalidatePath('/')
        revalidatePath('/admin')
      } catch (e) {}
      return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to process request' }, { status: 500 })
  }
}
