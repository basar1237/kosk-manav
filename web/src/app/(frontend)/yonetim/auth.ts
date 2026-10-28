import 'server-only'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { getPayloadClient } from '@/lib/data'

// Sadece CMS yöneticileri (users koleksiyonu); diğerleri panele girişe yönlenir
export async function requireAdmin(next = '/yonetim') {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() }).catch(() => ({ user: null }))
  if (!user || user.collection !== 'users') redirect(`/admin/login?redirect=${encodeURIComponent(next)}`)
  return { payload, user }
}
