import type { Payload } from 'payload'

const FALLBACK_ADMIN_EMAIL = process.env.ORDER_NOTIFY_EMAIL || 'basaryldrm1237@gmail.com'

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function emailLayout(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#f3f7f4;font-family:Segoe UI,Arial,sans-serif;color:#10231b">
  <div style="max-width:600px;margin:0 auto;padding:24px">
    <div style="background:#1f7f39;color:#fff;border-radius:16px 16px 0 0;padding:20px 24px">
      <div style="font-size:22px;font-weight:800">🥬 Köşk Manav</div>
      <div style="opacity:.85;font-size:13px">Osmaniye Merkez • Taze ve hızlı</div>
    </div>
    <div style="background:#fff;border-radius:0 0 16px 16px;padding:24px">
      <h2 style="margin:0 0 16px;color:#1f7f39">${escapeHtml(title)}</h2>
      ${bodyHtml}
    </div>
  </div></body></html>`
}

async function adminRecipients(payload: Payload): Promise<string[]> {
  try {
    const s = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    const list = (s.orderNotificationEmails ?? []).map((e) => e.email).filter(Boolean)
    return list.length ? list : [FALLBACK_ADMIN_EMAIL]
  } catch {
    return [FALLBACK_ADMIN_EMAIL]
  }
}

// Telegram: TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID tanımlıysa telefona anında bildirim düşer (ücretsiz)
async function sendTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID
  if (!token || !chatId) return
  try {
    // Telegram mesaj sınırı 4096 karakter; aşan mesaj sessizce reddedilir. Zaman aşımı: bildirim siparişi bekletmesin
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: text.length > 4000 ? `${text.slice(0, 4000)}
…` : text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) console.error('[notify] telegram hatası', res.status, await res.text().catch(() => ''))
  } catch (err) {
    console.error('[notify] telegram hatası', err)
  }
}

/** Yöneticiye (dükkân sahibine) e-posta + Telegram bildirimi. Hata siparişi asla bozmaz. */
export async function notifyAdmin(payload: Payload, msg: { subject: string; lines: string[]; html?: string }) {
  const text = msg.lines.join('\n')
  const html = msg.html ?? emailLayout(msg.subject, `<pre style="font-family:inherit;white-space:pre-wrap;margin:0">${escapeHtml(text)}</pre>`)
  try {
    const to = await adminRecipients(payload)
    await payload.sendEmail({ to, subject: msg.subject, html, text })
  } catch (err) {
    payload.logger.error({ err }, '[notify] admin e-postası gönderilemedi')
  }
  await sendTelegram(`${msg.subject}\n\n${text}`)
}

export async function notifyCustomer(payload: Payload, to: string | null | undefined, subject: string, html: string) {
  if (!to) return
  try {
    await payload.sendEmail({ to, subject, html })
  } catch (err) {
    payload.logger.error({ err }, '[notify] müşteri e-postası gönderilemedi')
  }
}

/**
 * SMS (Netgsm REST v2). NETGSM_USERCODE + NETGSM_PASSWORD + NETGSM_HEADER tanımlı değilse sadece loglar.
 * Sipariş bilgilendirmesi işlemsel mesajdır (iysfilter "0") → İYS onayı gerekmez. Asla hata fırlatmaz.
 */
export async function sendSms(to: string | null | undefined, text: string) {
  const gsm = (to ?? '').replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '')
  // Sadece cep numarası (5xx) — sabit hatta SMS gitmez
  if (gsm.length !== 10 || !gsm.startsWith('5')) return false
  const usercode = process.env.NETGSM_USERCODE
  const password = process.env.NETGSM_PASSWORD
  const header = process.env.NETGSM_HEADER
  if (!usercode || !password || !header) {
    console.log(`[sms] (sağlayıcı ayarlı değil) ${gsm}: ${text}`)
    return false
  }
  try {
    const res = await fetch('https://api.netgsm.com.tr/sms/rest/v2/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${usercode}:${password}`).toString('base64')}`,
      },
      body: JSON.stringify({ msgheader: header, encoding: 'TR', iysfilter: '0', messages: [{ msg: text, no: gsm }] }),
      signal: AbortSignal.timeout(8000),
    })
    const j = (await res.json().catch(() => null)) as { code?: string; description?: string } | null
    if (!res.ok || j?.code !== '00') {
      console.error('[sms] netgsm hatası', res.status, j?.code, j?.description)
      return false
    }
    return true
  } catch (err) {
    console.error('[sms] gönderilemedi', err)
    return false
  }
}
