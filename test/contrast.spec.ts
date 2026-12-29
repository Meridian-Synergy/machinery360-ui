import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Le contraste, CALCULÉ depuis les jetons, dans les deux thèmes.
 *
 * ⚠️ Le bouton discret est resté à 1,43:1 en thème sombre : son bleu de texte
 * n'avait pas de valeur sombre, et rien ne le disait. Les boutons pleins, eux,
 * gardaient un blanc en dur sur des teintes éclaircies (2,16:1 pour l'ambre).
 */
const src = join(import.meta.dirname, '..', 'src')
const css = readFileSync(join(src, 'tokens', 'tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

function block(selector: string) {
  const start = css.indexOf(`${selector} {`)
  const body = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries([...body.matchAll(/(--mc-[\w-]+):\s*([^;]+);/g)].map(m => [m[1]!, m[2]!.trim()]))
}
const light = block(':root')
const dark = { ...light, ...block(`:root[data-theme='dark']`) }

function hex(tokens: Record<string, string>, name: string): string {
  const value = tokens[name] ?? ''
  const ref = value.match(/^var\((--mc-[\w-]+)\)$/)
  return ref ? hex(tokens, ref[1]!) : value
}
function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(color.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function ratio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** [texte, fond] : ce que les composants superposent vraiment. */
const TEXT_PAIRS = [
  ['--mc-color-on-accent', '--mc-color-blue'],
  ['--mc-color-on-accent', '--mc-color-blue-dark'],
  ['--mc-color-on-accent', '--mc-color-warning'],
  ['--mc-color-on-accent', '--mc-color-error'],
  ['--mc-color-blue-dark', '--mc-color-surface'],
  ['--mc-color-blue-dark', '--mc-color-bg'],
  ['--mc-color-text', '--mc-color-surface'],
  ['--mc-color-text', '--mc-color-bg'],
  ['--mc-color-muted', '--mc-color-surface'],
  ['--mc-color-muted', '--mc-color-bg'],
] as const

const BUCKETS = ['past', 'overdue', 'due', 'soon', 'done']

describe.each([['clair', light], ['sombre', dark]] as const)('thème %s', (_name, tokens) => {
  it.each(TEXT_PAIRS)('%s sur %s tient 4,5:1', (fg, bg) => {
    expect(ratio(hex(tokens, fg), hex(tokens, bg))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(BUCKETS)('la pastille « %s » se distingue de la surface (3:1)', (bucket) => {
    expect(ratio(hex(tokens, `--mc-bucket-${bucket}`), hex(tokens, '--mc-color-surface'))).toBeGreaterThanOrEqual(3)
  })
})

it('aucun composant ne pose du blanc en dur sur une teinte qui change avec le thème', () => {
  const dir = join(src, 'components')
  const offenders = readdirSync(dir).flatMap((name) => {
    const source = readFileSync(join(dir, name, `${name}.vue`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    return [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(m => /background:\s*var\(--mc-color-(blue|blue-dark|warning|error)\b/.test(m[2]!) && /color:\s*(#fff\b|#ffffff|white)/i.test(m[2]!))
      .map(m => `${name} ${m[1]!.trim()}`)
  })
  expect(offenders).toEqual([])
})
