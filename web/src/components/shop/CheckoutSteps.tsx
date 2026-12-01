import { IconCheck } from '@tabler/icons-react'
import Link from 'next/link'

const STEPS = [
  { label: 'Sepet', href: '/sepet' },
  { label: 'Teslimat ve ödeme', href: '/odeme' },
  { label: 'Sipariş takibi', href: null },
]

/** Satın alma akışı başlığı: sade başlık + "Sepet → Teslimat ve ödeme → Takip" adımları */
export function CheckoutSteps({ current, title, subtitle }: { current: 0 | 1 | 2; title: string; subtitle?: string }) {
  return (
    <div className="km-container" style={{ paddingTop: 20 }}>
      <div className="km-flowhead">
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <ol className="km-flowsteps" aria-label="Sipariş adımları">
          {STEPS.map((s, i) => {
            const state = i < current ? 'done' : i === current ? 'current' : 'todo'
            const dot = <span className="km-flowdot">{state === 'done' ? <IconCheck size={14} stroke={3} /> : i + 1}</span>
            return (
              <li key={s.label} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
                {state === 'done' && s.href ? (
                  <Link href={s.href}>
                    {dot}
                    <span>{s.label}</span>
                  </Link>
                ) : (
                  <>
                    {dot}
                    <span>{s.label}</span>
                  </>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
