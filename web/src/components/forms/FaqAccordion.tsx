'use client'

import { Accordion, Text } from '@mantine/core'

export function FaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <Accordion variant="separated" radius="lg" chevronPosition="right" defaultValue="faq-0">
      {items.map((f, i) => (
        <Accordion.Item key={i} value={`faq-${i}`} style={{ background: '#fff', borderColor: 'var(--km-border)' }}>
          <Accordion.Control>
            <Text fw={800} c="forest.8">
              {f.question}
            </Text>
          </Accordion.Control>
          <Accordion.Panel>
            <Text c="var(--km-muted)" style={{ whiteSpace: 'pre-line' }}>
              {f.answer}
            </Text>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  )
}
