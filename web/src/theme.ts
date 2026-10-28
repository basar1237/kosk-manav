import { createTheme, type MantineColorsTuple } from '@mantine/core'

// Açık, canlı ama mat yeşil (marka) — 6. ton ana renk
const forest: MantineColorsTuple = [
  '#f1f9f1',
  '#dff2df',
  '#bfe5bf',
  '#9ed79d',
  '#84cc83',
  '#74c573',
  '#66bb6a',
  '#57a85b',
  '#3f8a44',
  '#2f6b33',
]

// Açık yeşil (vurgu)
const lime: MantineColorsTuple = [
  '#f4fbe9',
  '#e7f6d1',
  '#cdeca3',
  '#b2e272',
  '#9bd94a',
  '#8fd14f',
  '#7cbf3a',
  '#64a42b',
  '#4f8820',
  '#3a6b14',
]

export const theme = createTheme({
  primaryColor: 'forest',
  primaryShade: 6,
  colors: { forest, lime },
  fontFamily: 'var(--font-jakarta), system-ui, -apple-system, Segoe UI, sans-serif',
  headings: { fontFamily: 'var(--font-jakarta), system-ui, sans-serif', fontWeight: '800' },
  defaultRadius: 'md',
  radius: { md: '12px', lg: '18px', xl: '28px' },
  black: '#1d2b23',
  components: {
    Button: { defaultProps: { radius: 'xl' } },
    TextInput: { defaultProps: { radius: 'md', size: 'md' } },
    PasswordInput: { defaultProps: { radius: 'md', size: 'md' } },
    Select: { defaultProps: { radius: 'md', size: 'md' } },
    Textarea: { defaultProps: { radius: 'md', size: 'md' } },
    Card: { defaultProps: { radius: 'lg' } },
    Paper: { defaultProps: { radius: 'lg' } },
  },
})
