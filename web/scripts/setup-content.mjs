// Canlı/lokal içerik ayarları (idempotent): çerez politikası sayfası + kampanya kutusu renkleri.
// Kullanım: node scripts/setup-content.mjs <site-adresi>   (ADMIN_EMAIL / ADMIN_PASSWORD env)
const B = process.argv[2] || 'http://localhost:3000'
const h = { 'Content-Type': 'application/json', Origin: B, 'Sec-Fetch-Site': 'same-origin' }
const { token } = await (await fetch(`${B}/api/users/login`, { method: 'POST', headers: h, body: JSON.stringify({ email: process.env.ADMIN_EMAIL || 'admin@koskmanav.com', password: process.env.ADMIN_PASSWORD || 'Kosk1234!' }) })).json()
const auth = { ...h, Authorization: `JWT ${token}` }
const para = (text) => ({ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }] })
const PARAS = [
  'Köşk Manav olarak web sitemizde, 6698 sayılı Kişisel Verilerin Korunması Kanunu ve KVKK Çerez Uygulamaları Rehberi’ne uygun şekilde çerez kullanıyoruz.',
  'Zorunlu çerezler: Sepetinizin, oturumunuzun ve sitenin güvenli çalışması için gereklidir. Hukuki sebebi sözleşmenin ifası ve meşru menfaattir; açık rızanıza bağlı değildir ve kapatılamaz.',
  'Analitik çerezler (Microsoft Clarity, Google Analytics 4): Sitenin nasıl kullanıldığını ölçerek hizmetimizi iyileştirmemize yardım eder. Yalnızca açık rızanızla çalışır.',
  'Pazarlama çerezleri (Meta Pixel): Size uygun kampanyaları göstermek için kullanılır. Yalnızca açık rızanızla çalışır. Bu hizmet sağlayıcıları verileri yurt dışındaki sunucularda işleyebilir.',
  'Tercihlerinizi istediğiniz zaman sayfanın altındaki “Çerez Tercihleri” bağlantısından değiştirebilir, rızanızı geri alabilirsiniz. KVKK kapsamındaki haklarınız için Gizlilik & KVKK sayfamızı inceleyebilir, iletişim sayfamızdan bize ulaşabilirsiniz.',
]
const existing = await (await fetch(`${B}/api/pages?where[slug][equals]=cerez-politikasi&limit=1`, { headers: auth })).json()
if (!existing.docs?.length) {
  const r = await fetch(`${B}/api/pages`, { method: 'POST', headers: auth, body: JSON.stringify({ title: 'Çerez Politikası', slug: 'cerez-politikasi', content: { root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: PARAS.map(para) } } }) })
  console.log('çerez sayfası:', r.status)
} else console.log('çerez sayfası zaten var')
const mid = await (await fetch(`${B}/api/banners?where[placement][equals]=home_middle&sort=sortOrder&limit=2&depth=0`, { headers: auth })).json()
const colors = ['#ff6200', '#2fb552']
for (const [i, b] of (mid.docs ?? []).entries()) {
  const r = await fetch(`${B}/api/banners/${b.id}`, { method: 'PATCH', headers: auth, body: JSON.stringify({ bgColor: colors[i] ?? '#2fb552', textColor: '#ffffff' }) })
  console.log('banner rengi', b.title, r.status)
}
