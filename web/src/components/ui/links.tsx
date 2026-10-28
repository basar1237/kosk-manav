'use client'

// Server component'lerden Mantine + next/link kullanmak için istemci sarmalayıcıları
// (component={Link} fonksiyon geçtiği için server tarafında doğrudan kullanılamaz).
import { Anchor, Button, type AnchorProps, type ButtonProps } from '@mantine/core'
import Link from 'next/link'
import type { ReactNode } from 'react'

type Base = { href: string; children?: ReactNode; target?: string }

export function LinkButton(props: ButtonProps & Base) {
  return <Button component={Link} {...props} />
}

export function LinkAnchor(props: AnchorProps & Base) {
  return <Anchor component={Link} {...props} />
}
