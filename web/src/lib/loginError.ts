import { LOGIN_LOCK } from '@/access'

const LOCK_MINUTES = Math.round(LOGIN_LOCK.lockTime / 60_000)

/**
 * Başarısız `/api/{customers|couriers}/login` yanıtını kullanıcıya gösterilecek Türkçe mesaja çevirir.
 *  - 429: proxy.ts istek sınırı → `{ error }` metni olduğu gibi gösterilir
 *  - Payload `LockedAuth` (401, mesaj "…kilitlendi…" / "…locked…"): çok fazla hatalı deneme
 *  - diğerleri: genel "E-posta veya şifre hatalı"
 */
export async function loginErrorOf(res: Response): Promise<string> {
  const j = await res.json().catch(() => null)
  if (res.status === 429) return j?.error || 'Çok fazla giriş denemesi yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.'
  const message: string = j?.errors?.[0]?.message ?? ''
  if (/kilit|locked/i.test(message)) {
    return `Çok fazla hatalı giriş denemesi nedeniyle hesabınız geçici olarak kilitlendi. Lütfen ${LOCK_MINUTES} dakika sonra tekrar deneyin.`
  }
  return 'E-posta veya şifre hatalı'
}
