// Vanderbilt's look for the pane, measured on vanderbilt.edu/career: #1C1C1C ink on white, #F5F3EF cream cards with no
// shadow, #946E24 gold for links and accents, #E0D5C0 cream-gold on black. Paint props take any color, so the pane
// takes these on desktop in Claude's dark theme; the terminal keeps its own.
import type { MarkdownProps, RenderElement } from 'claude-code'

import type { UI } from './views'

export type Paper = 'light' | 'dark'

export const TOKENS = {
  light: {
    page: '#FFFFFF', card: '#F5F3EF', soft: '#ECE8E0', line: '#E6E0D4', ink: '#000000', text: '#1C1C1C', muted: '#555555',
    faint: '#8F887B', gold: '#946E24', green: '#2E7D4F', amber: '#A66A00', red: '#B3412E', blue: '#1F5FA8',
  },
  dark: {
    page: '#0D0D0D', card: '#1C1C1C', soft: '#262420', line: '#2E2A24', ink: '#F5F3EF', text: '#E8E4DC', muted: '#B5AC9A',
    faint: '#7D7567', gold: '#CFAE70', green: '#7FC89A', amber: '#D9B44A', red: '#E08A72', blue: '#8FB3E8',
  },
}
type Tokens = typeof TOKENS.light

// the theme keys the views were written with, as these colors
const KEY: Record<string, keyof Tokens> = {
  success: 'green', warning: 'amber', error: 'red', subtle: 'faint', suggestion: 'gold', claude: 'gold', inactive: 'soft',
}

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g
type TextP = Parameters<UI['Text']>[0]
type BoxP = Parameters<UI['Box']>[0]
// the pane refuses a tree with a prop set to undefined, so a prop with nothing to say is left out
const set = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T

export function paint(ui: UI, paper: Paper): UI & { page: string } {
  const t = TOKENS[paper]
  const tone = (c: unknown) => (typeof c === 'string' ? (KEY[c] ? t[KEY[c]!] : c) : undefined)
  const Text = (p: TextP) => ui.Text(set({ ...p, color: tone(p.color) ?? (p.dimColor ? t.muted : t.text), dimColor: p.color ? p.dimColor : undefined }))
  const Box = (p: BoxP) => ui.Box(set({
    ...p,
    backgroundColor: tone(p.backgroundColor) ?? (p.borderStyle ? t.card : undefined),
    borderColor: tone(p.borderColor) ?? (p.borderStyle ? t.line : undefined),
    borderDimColor: undefined,
    hover: p.hover && set({ ...p.hover, backgroundColor: tone(p.hover.backgroundColor), borderColor: tone(p.hover.borderColor) }),
  }))
  // Markdown takes its color from Claude's theme, pale on a white page: drawn as lines of Text, links kept
  const Markdown = (p: MarkdownProps) => ui.Box({
    flexDirection: 'column',
    children: p.text.split('\n').map((line, i): RenderElement => {
      const head = line.match(/^(#{1,4})\s+(.*)/)
      if (head) return Text({ weight: 'bold', size: head[1]!.length <= 2 ? 'heading' : 'body', children: head[2] })
      const bullet = line.replace(/^\s*[-*]\s+/, '• ').replace(/\*\*([^*]+)\*\*/g, '$1')
      const parts: RenderElement[] = []
      let at = 0
      for (const m of bullet.matchAll(LINK)) {
        if (m.index! > at) parts.push(Text({ children: bullet.slice(at, m.index) }))
        parts.push(ui.Link({ href: m[2]!, children: m[1] }))
        at = m.index! + m[0].length
      }
      if (at < bullet.length || !parts.length) parts.push(Text({ wrap: 'wrap', children: bullet.slice(at) || ' ' }))
      return ui.Box({ key: `md-${i}`, flexDirection: 'row', flexWrap: 'wrap', children: parts })
    }),
  })
  // Claude's buttons, menus and fields keep its theme's colors whatever a mod asks, so they are left as they are
  return { ...ui, Text, Box, Markdown: ui.Markdown ? Markdown : undefined, page: t.page }
}
