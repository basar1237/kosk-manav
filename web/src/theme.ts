import { createTheme, type MantineColorsTuple } from '@mantine/core'

// Parlak, taze yeşil (marka) — 6. ton ana renk
const forest: MantineColorsTuple = [
  '#edfaf0',
  '#d6f3dd',
  '#ade6ba',
  '#80d894',
  '#5ccb74',
  '#43c260',
  '#2fb552',
  '#269a45',
  '#1f7f39',
  '#17612c',
]

// Vurgu: domates turuncusu (indirim, kampanya)
const tomato: MantineColorsTuple = ['#fff3e8', '#ffe2cc', '#ffc199', '#ff9d61', '#ff8033', '#ff6d16', '#ff6200', '#e35400', '#ca4900', '#b03c00']

// Vurgu: güneş sarısı (mevsim, rozet)
const sun: MantineColorsTuple = ['#fffbe1', '#fff5c7', '#ffea91', '#ffde5a', '#ffd52d', '#ffcf12', '#ffcc00', '#e3b500', '#c99f00', '#ae8900']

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
  colors: { forest, lime, tomato, sun },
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
