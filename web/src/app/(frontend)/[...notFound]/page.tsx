import { notFound } from 'next/navigation'

// Eşleşmeyen tüm adresler (frontend) layout'u içindeki not-found.tsx'e düşsün
// (birden fazla kök layout olduğu için Next varsayılan 404'ü kullanırdı).
export default function CatchAll() {
  notFound()
}
