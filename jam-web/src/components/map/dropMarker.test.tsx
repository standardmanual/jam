/** 티켓 20261201_1108 — 지도 지점 서클: 안쪽 아이콘이 없고 크기가 절반이다 */
import { describe, it, expect } from 'vitest'
import { dropMarkerIconHtml } from './MapView'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

describe('dropMarkerIconHtml', () => {
  it('서클 안에 아이콘(svg·span)이 없다', () => {
    const html = dropMarkerIconHtml({ hasDrops: true, inRange: true, size: 12 })
    expect(html).not.toContain('<svg')
    expect(html).not.toContain('<span')
    expect(html).toMatch(/<div [^>]*><\/div>$/)
  })

  it('색 규칙은 그대로다: 드랍 있음=초록, 없음=muted, 범위 밖은 반투명 0.5', () => {
    expect(dropMarkerIconHtml({ hasDrops: true, inRange: true, size: 12 })).toContain('background:var(--map-drop-marker-active)')
    const off = dropMarkerIconHtml({ hasDrops: false, inRange: false, size: 12 })
    expect(off).toContain('background:var(--muted)')
    expect(off).toContain('opacity:0.5')
  })

  it('크기는 지름 그대로 들어간다', () => {
    const html = dropMarkerIconHtml({ hasDrops: true, inRange: true, size: 12 })
    expect(html).toContain('width:12px')
    expect(html).toContain('height:12px')
  })
})

describe('지점 서클 크기 배율', () => {
  const src = readFileSync(join(__dirname, 'MapView.tsx'), 'utf8')
  it('기본 서클은 12px(0.6배)이고 배지 마커의 띄움은 반경 6px + 간격 4px이다', () => {
    expect(src).toContain('const DROP_MARKER_SCALE = 0.6')
    expect(src).toContain('const BADGE_MARKER_LIFT = 10')
    expect(src).not.toContain('dropMarkerGlyph')
  })
})
