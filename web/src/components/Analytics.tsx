'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'

import { CONSENT_CHANGE_EVENT, readConsent, type Consent } from '@/lib/consent'

// Microsoft Clarity + Google Analytics 4 → "Analitik" rızası, Meta Pixel → "Pazarlama" rızası.
// ID'ler .env'den gelir; ID boşsa ya da rıza yoksa script yüklenmez.
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID
const GA_ID = process.env.NEXT_PUBLIC_GA_ID
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID

type W = Window & Record<string, unknown> & {
  clarity?: (...args: unknown[]) => void
  fbq?: (...args: unknown[]) => void
}

// Rıza geri çekilirse önceden yüklenmiş scriptleri susturur (sayfa yenilenince zaten yüklenmez)
function applyToLoaded(c: Consent | null) {
  const w = window as unknown as W
  try {
    if (GA_ID) w[`ga-disable-${GA_ID}`] = !c?.analytics
    if (w.clarity) w.clarity('consent', Boolean(c?.analytics))
    if (w.fbq) w.fbq('consent', c?.marketing ? 'grant' : 'revoke')
  } catch {
    // yok say
  }
}

export function Analytics() {
  const [consent, setConsent] = useState<Consent | null>(null)

  useEffect(() => {
    setConsent(readConsent())
    const onChange = (e: Event) => {
      const c = (e as CustomEvent<Consent>).detail ?? readConsent()
      setConsent(c)
      applyToLoaded(c)
    }
    window.addEventListener(CONSENT_CHANGE_EVENT, onChange)
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onChange)
  }, [])

  const analytics = consent?.analytics === true
  const marketing = consent?.marketing === true

  return (
    <>
      {analytics && CLARITY_ID && (
        <Script id="clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");window.clarity("consent");`}
        </Script>
      )}
      {analytics && GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {marketing && PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  )
}
