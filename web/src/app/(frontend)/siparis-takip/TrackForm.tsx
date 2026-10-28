'use client'

import { Button, Group, TextInput } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function TrackForm() {
  const router = useRouter()
  const [code, setCode] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (code.trim()) router.push(`/siparis-takip/${encodeURIComponent(code.trim().toUpperCase())}`)
      }}
    >
      <Group wrap="nowrap" gap="xs">
        <TextInput value={code} onChange={(e) => setCode(e.currentTarget.value)} placeholder="Örn. 7KQ2M9XA" style={{ flex: 1 }} leftSection={<IconSearch size={16} />} />
        <Button type="submit" size="md">
          Takip Et
        </Button>
      </Group>
    </form>
  )
}
