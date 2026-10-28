import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

// CMS'te içerik değişince sitenin önbelleğini anında yeniler (seed gibi Next dışı çalıştırmalarda sessizce geçer)
async function revalidateSite() {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    // Next istek bağlamı dışında (ör. seed script) — yok say
  }
}

export const revalidateOnChange: CollectionAfterChangeHook = async ({ doc }) => {
  await revalidateSite()
  return doc
}
export const revalidateOnDelete: CollectionAfterDeleteHook = async ({ doc }) => {
  await revalidateSite()
  return doc
}
export const revalidateGlobal: GlobalAfterChangeHook = async ({ doc }) => {
  await revalidateSite()
  return doc
}
