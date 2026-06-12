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

  const { id: commentId } = await params
  if (!commentId) {
    return NextResponse.json({ error: 'Comment id is required' }, { status: 400 })
  }

  const sb = createServiceClient()
  const { error } = await sb.from('comments').delete().eq('id', commentId)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  try {
    revalidatePath('/')
    revalidatePath('/admin')
  } catch (e) {}
  return new NextResponse(null, { status: 204 })
}
