import type { Access, FieldAccess, PayloadRequest, Where } from 'payload'

// Üç AYRI giriş tipi var:
//  - users     → SADECE CMS yöneticileri (içerik girişi). Panele yalnızca bunlar girer.
//  - customers → site / mobil uygulama müşterileri (CMS'e giremez)
//  - couriers  → kurye uygulaması / /kurye sayfası (CMS'e giremez)
type AuthCollection = 'users' | 'customers' | 'couriers'

const authCollection = (req: PayloadRequest) => (req.user as { collection?: AuthCollection } | null)?.collection

export const isAdmin = (req: PayloadRequest) => authCollection(req) === 'users'
export const isCourier = (req: PayloadRequest) => authCollection(req) === 'couriers'
export const isCustomer = (req: PayloadRequest) => authCollection(req) === 'customers'

// Kaba kuvvet (brute-force) koruması: 5 hatalı denemede hesap 15 dk kilitlenir.
// Üç giriş koleksiyonunun auth ayarına yayılır. Kilidi panelden yalnızca yönetici açabilir (access.unlock).
export const LOGIN_LOCK = { maxLoginAttempts: 5, lockTime: 15 * 60 * 1000 } as const

export const anyone: Access = () => true
export const adminOnly: Access = ({ req }) => isAdmin(req)
export const adminFieldOnly: FieldAccess = ({ req }) => isAdmin(req)

// Admin hepsini, hesap sahibi sadece kendi kaydını görür (customers / couriers için)
export const adminOrSelf =
  (collection: AuthCollection): Access =>
  ({ req }) => {
    if (isAdmin(req)) return true
    if (authCollection(req) === collection) return { id: { equals: req.user!.id } } as Where
    return false
  }

// Yayındaki içerik herkese açık, pasif olanlar sadece admine
export const publishedOrAdmin =
  (field = 'active'): Access =>
  ({ req }) => {
    if (isAdmin(req)) return true
    return { [field]: { equals: true } }
  }
