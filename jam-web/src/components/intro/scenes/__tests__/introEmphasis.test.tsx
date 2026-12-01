/**
 * /intro 큰 글자 오렌지 강조 (티켓 20261201_1851, C-9)
 * 모든 intro.* 문구의 표식 짝, 마디별 칠한 비율(≤0.5), PRD 표와 ko.ts 일치, 장면 어디에도 표식이 새지 않음, 오렌지×무대 바탕 대비를 본다.
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/introEmphasis.test.tsx
 */
import fs from 'node:fs'
import path from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { isEmphasisWellFormed, parseEmphasis } from '../../motion/emphasis'
import { ENDING_SCENES } from '../endingScenes'
import { MENU_SCENES } from '../menuScenes'
import { OPEN_SCENES } from '../openScenes'
import { PHILOSOPHY_SCENES } from '../philosophyScenes'
import { SCENARIO_A_SCENES } from '../scenarioAScenes'
import { SCENARIO_B_SCENES } from '../scenarioBScenes'
import { SCENARIO_C_SCENES } from '../scenarioCScenes'
import { SCENARIO_D_SCENES } from '../scenarioDScenes'

const i = d.intro

/** 마디별로 같은 화면에 놓이는 큰 글자 문구 전부(낱말 교체 단어 포함). 큰 글자가 없는 마디(⑥·㉓)는 없다 */
const SCENE_TEXTS: Record<string, readonly string[]> = {
  '①': [i.open.fixedPhrase, ...i.open.words, i.open.afterPhrase],
  '②': [i.open.receivedPhrase],
  '③': [i.philosophy.bigNew, i.philosophy.bigNone],
  '④': [i.philosophy.bigTogether],
  '⑤': [i.philosophy.bigTribes, ...i.philosophy.tribeNames],
  '⑦': [i.menu.todayBig],
  '⑧': [...i.menu.badgeBigWords],
  '⑨': [...i.menu.checkinBigLines],
  '⑩': [...i.menu.missionBigLines],
  '⑪': [i.menu.inventoryBig],
  '⑫': [i.menu.profileBig],
  '⑬': [i.scenarioD.titleBig],
  '⑭': [i.scenarioD.passPhrase, ...i.scenarioD.passWords],
  '⑮': [i.scenarioD.onlyThere],
  '⑯': [i.scenarioD.meetPhrase, ...i.scenarioD.benefitWords],
  '⑰': [i.scenarioB.scatterPhrase, i.scenarioB.pieceWord],
  '⑱': [i.scenarioB.onePerPlace],
  '⑲': [i.scenarioB.leavePhrase, ...i.scenarioB.takeWords],
  '⑳': [...i.scenarioB.completeWords],
  '㉑': [i.scenarioC.gatherPhrase],
  '㉒': [i.scenarioC.syncPhrase, i.scenarioC.placePhrase],
  '㉔': [i.scenarioC.completePhrase, ...i.scenarioC.benefitWords],
  '㉕': [...i.scenarioA.openWords],
  '㉖': [i.scenarioA.farPhrase],
  '㉘': [...i.scenarioA.closingWords],
  '㉙': [...i.ending.lines],
}

/** intro 아래 모든 문자열(배열·객체 안 포함) */
function collect(node: unknown, out: string[] = []): string[] {
  if (typeof node === 'string') out.push(node)
  else if (Array.isArray(node)) node.forEach((n) => collect(n, out))
  else if (node && typeof node === 'object') Object.values(node).forEach((n) => collect(n, out))
  return out
}

const glyphs = (s: string) => Array.from(s.replace(/\s/g, '')).length

describe('intro.* 문구의 강조 표식', () => {
  const all = collect(i)
  const marked = all.filter((s) => s.includes('{{') || s.includes('}}'))

  it('모든 문구의 표식 짝이 맞고 표식을 떼면 표식 글자가 남지 않는다', () => {
    for (const s of all) {
      expect(isEmphasisWellFormed(s), s).toBe(true)
      expect(parseEmphasis(s).text, s).not.toMatch(/\{\{|\}\}/)
    }
  })

  it('표식이 있는 문구는 모두 마디 목록(SCENE_TEXTS)에 들어 있다', () => {
    const listed = new Set(Object.values(SCENE_TEXTS).flat())
    for (const s of marked) expect(listed.has(s), s).toBe(true)
  })

  it('문장당 구 1~2개이고 구는 조사·어미를 품지 않는 한 덩어리다(문구마다 구간 수 ≤ 2)', () => {
    for (const s of marked) {
      const { emphasis } = parseEmphasis(s)
      expect(emphasis.length, s).toBeGreaterThanOrEqual(1)
      expect(emphasis.length, s).toBeLessThanOrEqual(2)
    }
  })

  it.each(Object.entries(SCENE_TEXTS))('마디 %s: 칠한 글자 수 ÷ 전체 글자 수가 0.5 이하이고 한 줄 전체가 오렌지인 문구는 많아야 하나다', (_scene, texts) => {
    let total = 0
    let painted = 0
    let wholeLine = 0
    for (const raw of texts) {
      const { text, emphasis } = parseEmphasis(raw)
      const chars = Array.from(text)
      total += glyphs(text)
      let lineAll = true
      chars.forEach((ch, k) => {
        const on = emphasis.some(([s, e]) => k >= s && k < e)
        if (on && ch.trim()) painted += 1
        if (!on && ch.trim()) lineAll = false
      })
      if (emphasis.length && lineAll) wholeLine += 1
    }
    expect(painted / total).toBeLessThanOrEqual(0.5)
    expect(wholeLine).toBeLessThanOrEqual(1)
  })

  it('같은 용어는 같은 처리다: 어느 마디에서든 칠한 «파트너 브랜드 혜택»은 구 전체다', () => {
    const benefit = all.filter((s) => parseEmphasis(s).text.includes('파트너 브랜드 혜택'))
    expect(benefit.length).toBeGreaterThan(0)
    for (const s of benefit) expect(s, s).toContain('{{파트너 브랜드 혜택}}')
  })
})

describe('PRD 강조 구간 표', () => {
  it('마디·문구가 ko.ts 표식과 같다', () => {
    const prd = fs.readFileSync(path.join(process.cwd(), '..', 'docs/service/prd/intro/PRD.md'), 'utf-8')
    const section = prd.split('## 2-2.')[1].split(/\n## 3\./)[0]
    const rows = section
      .split('\n')
      .filter((l) => /^\| [①-⑳㉑-㉙] \|/.test(l))
      .map((l) => {
        const cells = l.split('|').map((c) => c.trim())
        return `${cells[1]}|${cells[2].replace(/^`|`$/g, '')}`
      })
    const fromKo = Object.entries(SCENE_TEXTS).flatMap(([scene, texts]) => texts.filter((t) => t.includes('{{')).map((t) => `${scene}|${t}`))
    expect([...rows].sort()).toEqual([...fromKo].sort())
  })

  it('«칠한 구간» 칸이 표식 안 글자와 같다', () => {
    const prd = fs.readFileSync(path.join(process.cwd(), '..', 'docs/service/prd/intro/PRD.md'), 'utf-8')
    const section = prd.split('## 2-2.')[1].split(/\n## 3\./)[0]
    for (const l of section.split('\n').filter((x) => /^\| [①-⑳㉑-㉙] \|/.test(x))) {
      const cells = l.split('|').map((c) => c.trim())
      const raw = cells[2].replace(/^`|`$/g, '')
      const { text, emphasis } = parseEmphasis(raw)
      const painted = emphasis.map(([s, e]) => Array.from(text).slice(s, e).join('')).join(' ')
      expect(cells[3], l).toBe(painted)
    }
  })
})

describe('장면 렌더', () => {
  const SCENES = [...OPEN_SCENES, ...PHILOSOPHY_SCENES, ...MENU_SCENES, ...SCENARIO_D_SCENES, ...SCENARIO_B_SCENES, ...SCENARIO_C_SCENES, ...SCENARIO_A_SCENES, ...ENDING_SCENES]

  it('모든 마디·여러 시각·움직임 줄이기에서 {{·}} 표식이 화면에도 aria-label에도 새지 않는다', () => {
    for (const scene of SCENES) {
      const Scene = scene.Component
      const times = [0, 500, 1500, 3000, 4500, 6000, 8000, 10000, 12000]
      for (const t of times) {
        for (const reduced of [true, false]) {
          const html = renderToStaticMarkup(<Scene t={t} reduced={reduced} actions={{ restart: () => {} }} />)
          expect(html, `${scene.id} t=${t} reduced=${reduced}`).not.toMatch(/\{\{|\}\}/)
        }
      }
    }
  })

  it('움직임 줄이기 화면의 오렌지 span 안 글자는 PRD가 정한 구간뿐이다', () => {
    const allowed = new Set(
      collect(i)
        .filter((s) => s.includes('{{'))
        .flatMap((s) => {
          const { text, emphasis } = parseEmphasis(s)
          return emphasis.map(([a, b]) => Array.from(text).slice(a, b).join(''))
        }),
    )
    for (const scene of SCENES) {
      const Scene = scene.Component
      const html = renderToStaticMarkup(<Scene t={3000} reduced actions={{ restart: () => {} }} />)
      for (const m of html.matchAll(/<span class="text-point-text">([^<]*)<\/span>/g)) expect(allowed.has(m[1]), `${scene.id} ${m[1]}`).toBe(true)
    }
  })
})

describe('색', () => {
  const tokens = path.join(process.cwd(), 'design-system/tokens')
  const css = ['primitive.css', 'semantic.css', 'component.css'].map((f) => fs.readFileSync(path.join(tokens, f), 'utf-8')).join('\n')

  /** `--이름: var(--다른이름)` 사슬을 따라 #rrggbb까지 푼다 */
  function resolve(name: string): string {
    const m = css.match(new RegExp(`${name}:\\s*([^;]+);`))
    if (!m) throw new Error(`${name} 정의 없음`)
    const v = m[1].replace(/\/\*.*?\*\//g, '').trim()
    const ref = v.match(/^var\((--[\w-]+)\)$/)
    return ref ? resolve(ref[1]) : v
  }
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const ratio = (a: string, b: string) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }

  it('--point-text × --intro-stage-background 대비가 4.5 이상이다', () => {
    expect(ratio(resolve('--point-text'), resolve('--intro-stage-background'))).toBeGreaterThanOrEqual(4.5)
  })
})
