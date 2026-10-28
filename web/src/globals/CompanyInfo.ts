import type { GlobalConfig } from 'payload'

import { adminOnly, anyone } from '../access'
import { revalidateGlobal } from '../lib/revalidate'

// Yasal künye (6563 sayılı Kanun / ETBİS). Dolu alanlar sitenin alt bilgisinde gösterilir.
export const CompanyInfo: GlobalConfig = {
  slug: 'company-info',
  label: 'Kurumsal Bilgiler',
  admin: { group: 'Ayarlar' },
  access: { read: anyone, update: adminOnly },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    { name: 'legalName', label: 'Ünvan', type: 'text', admin: { description: 'Şahıs şirketiyse ad soyad, aksi halde ticari ünvan.' } },
    {
      type: 'row',
      fields: [
        { name: 'taxOffice', label: 'Vergi dairesi', type: 'text' },
        { name: 'taxNo', label: 'Vergi kimlik no (VKN/TCKN)', type: 'text' },
        { name: 'mersisNo', label: 'MERSİS no', type: 'text' },
      ],
    },
    { name: 'kepAddress', label: 'KEP adresi', type: 'text' },
    { name: 'address', label: 'Merkez adresi', type: 'textarea' },
    {
      type: 'row',
      fields: [
        { name: 'etbisQrImage', label: 'ETBİS karekodu', type: 'upload', relationTo: 'media' },
        { name: 'etbisUrl', label: 'ETBİS doğrulama linki', type: 'text', admin: { description: 'ETBİS kaydından verilen karekod bağlantısı.' } },
      ],
    },
  ],
}
