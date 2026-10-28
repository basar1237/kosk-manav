'use client'

import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import type { ReactNode } from 'react'

import { theme } from '@/theme'
import { AuthProvider } from './auth/AuthProvider'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MantineProvider theme={theme} defaultColorScheme="light">
      <Notifications position="top-center" zIndex={3000} />
      <AuthProvider>{children}</AuthProvider>
    </MantineProvider>
  )
}
