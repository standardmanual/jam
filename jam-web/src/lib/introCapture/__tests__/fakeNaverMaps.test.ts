// @vitest-environment jsdom
/**
 * /intro 캡처 전용 대체 `naver.maps` 모듈 (티켓 20261201_1718 C-6)
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/fakeNaverMaps.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeNaverMaps, installFakeGeolocation, installFakeNaverMaps, projectToPixel, unprojectPixel, zoomForMetersPerPixel } from '../fakeNaverMaps'

const config = { imageSrc: '/intro/map/base.webp', metersPerPixel: 4, anchorY: 0.4 }
const SIZE = { width: 390, height: 844 }
const CENTER = { lat: 37.5716645, lng: 126.976503 }

// 타입을 모르는 대체 객체를 시험에서 다루기 위한 느슨한 모양
/* eslint-disable @typescript-eslint/no-explicit-any -- 사유: 대체 모듈의 클래스를 생성자 그대로 시험한다(네이버 지도 타입과 무관) */
type Maps = Record<string, any>

function setup() {
  const container = document.createElement('div')
  container.getBoundingClientRect = () => ({ width: SIZE.width, height: SIZE.height, x: 0, y: 0, top: 0, left: 0, right: SIZE.width, bottom: SIZE.height, toJSON: () => ({}) }) as DOMRect
  document.body.appendChild(container)
  const maps: Maps = createFakeNaverMaps(config, document)
  const map = new maps.Map(container, { center: new maps.LatLng(CENTER.lat, CENTER.lng) })
  return { container, maps, map }
}

beforeEach(() => {
  vi.useFakeTimers()
  HTMLImageElement.prototype.decode = vi.fn(() => Promise.resolve())
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('투영', () => {
  it('중심은 가로 가운데·세로 anchorY 자리에 오고, 되돌리면 같은 좌표다', () => {
    const at = projectToPixel(CENTER, CENTER, SIZE, config)
    expect(at.x).toBeCloseTo(195)
    expect(at.y).toBeCloseTo(844 * 0.4)
    const east = projectToPixel(CENTER, { lat: CENTER.lat, lng: CENTER.lng + 0.001 }, SIZE, config)
    const north = projectToPixel(CENTER, { lat: CENTER.lat + 0.001, lng: CENTER.lng }, SIZE, config)
    expect(east.x).toBeGreaterThan(at.x) // 동쪽은 오른쪽
    expect(north.y).toBeLessThan(at.y) // 북쪽은 위쪽
    // 같은 축척: 위도 0.001도 ≈ 110.5m → 약 27.6px
    expect(at.y - north.y).toBeCloseTo(110.5 / 4, 0)
    const back = unprojectPixel(CENTER, east, SIZE, config)
    expect(back.lat).toBeCloseTo(CENTER.lat, 8)
    expect(back.lng).toBeCloseTo(CENTER.lng + 0.001, 8)
  })

  it('축척이 클수록(넓게 볼수록) 줌 값이 작다', () => {
    expect(zoomForMetersPerPixel(7, 37.57)).toBeLessThan(zoomForMetersPerPixel(2.5, 37.57))
    expect(zoomForMetersPerPixel(7, 37.57)).toBeGreaterThan(13)
  })
})

describe('대체 지도', () => {
  it('DOM은 바탕 이미지와 마커 층 두 층뿐이고, 이미지는 장식으로 숨긴다', () => {
    const { container } = setup()
    expect(container.children).toHaveLength(2)
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe(config.imageSrc)
    expect(img.alt).toBe('')
    expect(img.getAttribute('aria-hidden')).toBe('true')
    expect(img.draggable).toBe(false)
    expect(img.style.objectFit).toBe('cover')
    expect(img.style.pointerEvents).toBe('none')
    // 이미지에 덧씌우는 오버레이·그라디언트·블러가 없다
    expect(container.innerHTML).not.toMatch(/gradient|blur|backdrop-filter|rgba\(0/)
  })

  it('이미지 decode 전에는 마커 층이 inert·aria-hidden이고 준비 표식이 false다. decode 뒤에 풀린다', async () => {
    const { container } = setup()
    const layer = container.children[1]
    expect(layer.hasAttribute('inert')).toBe(true)
    expect(layer.getAttribute('aria-hidden')).toBe('true')
    expect(container.dataset.fakeMapReady).toBe('false')
    await Promise.resolve()
    await Promise.resolve()
    expect(layer.hasAttribute('inert')).toBe(false)
    expect(layer.hasAttribute('aria-hidden')).toBe(false)
    expect(container.dataset.fakeMapReady).toBe('true')
  })

  it('이미지 decode가 실패하면 준비 표식이 오지 않는다(캡처가 실패로 끝난다)', async () => {
    HTMLImageElement.prototype.decode = vi.fn(() => Promise.reject(new Error('x')))
    const { container } = setup()
    await Promise.resolve()
    await Promise.resolve()
    expect(container.dataset.fakeMapReady).toBe('false')
    expect(container.children[1].hasAttribute('inert')).toBe(true)
  })

  it('마커는 icon.content를 그대로 넣고 투영한 자리에서 anchor만큼 뺀 곳에 놓인다', () => {
    const { container, maps, map } = setup()
    const marker = new maps.Marker({
      position: new maps.LatLng(CENTER.lat, CENTER.lng),
      map,
      icon: { content: '<div data-x="1">m</div>', anchor: new maps.Point(10, 6) },
      zIndex: 5,
      title: '광화문역',
    })
    const el = container.children[1].children[0] as HTMLElement
    expect(el.innerHTML).toBe('<div data-x="1">m</div>')
    expect(el.style.left).toBe(`${195 - 10}px`)
    expect(el.style.top).toBe(`${844 * 0.4 - 6}px`)
    expect(el.style.zIndex).toBe('5')
    expect(el.title).toBe('광화문역')
    marker.setMap(null)
    expect(container.children[1].children).toHaveLength(0)
  })

  it('morph는 애니메이션 없이 중심만 옮겨 마커·원을 다시 놓고, 줌은 그대로다', () => {
    const { container, maps, map } = setup()
    const target = { lat: CENTER.lat + 0.002, lng: CENTER.lng }
    const marker = new maps.Marker({ position: new maps.LatLng(target.lat, target.lng), map, icon: { content: '', anchor: new maps.Point(0, 0) } })
    const circle = new maps.Circle({ map, center: new maps.LatLng(CENTER.lat, CENTER.lng), radius: 500, fillColor: '#123456', fillOpacity: 0.1, strokeColor: '#123456', strokeOpacity: 0.4, strokeWeight: 1 })
    const el = marker.element as HTMLElement
    const before = Number.parseFloat(el.style.top)
    const zoom = map.getZoom()
    map.morph(new maps.LatLng(target.lat, target.lng), 99)
    expect(Number.parseFloat(el.style.top)).toBeCloseTo(844 * 0.4)
    expect(Number.parseFloat(el.style.top)).toBeGreaterThan(before)
    expect(map.getZoom()).toBe(zoom)
    // 원: 반경 500m ÷ 4m/px = 125px, 지름 250px
    expect((circle.element as HTMLElement).style.width).toBe('250px')
    circle.setCenter(new maps.LatLng(target.lat, target.lng))
    expect(container.children[1].children).toHaveLength(2)
  })

  it('getBounds는 컨테이너 크기와 축척에서 계산한다', () => {
    const { map } = setup()
    const bounds = map.getBounds()
    const sw = bounds.getSW()
    const ne = bounds.getNE()
    expect(ne.lat()).toBeGreaterThan(sw.lat())
    expect(ne.lng()).toBeGreaterThan(sw.lng())
    // 가로 390px × 4m/px ≈ 1560m ≈ 경도 0.0177도(위도 37.57)
    expect(ne.lng() - sw.lng()).toBeCloseTo(1560 / (111_319.49 * Math.cos((CENTER.lat * Math.PI) / 180)), 3)
  })

  it('마커 클릭은 Event 리스너로 넘어가고, removeListener로 끊을 수 있다', () => {
    const { maps, map } = setup()
    const marker = new maps.Marker({ position: new maps.LatLng(CENTER.lat, CENTER.lng), map, icon: { content: 'a', anchor: new maps.Point(0, 0) } })
    const onClick = vi.fn()
    const handle = maps.Event.addListener(marker, 'click', onClick)
    ;(marker.element as HTMLElement).click()
    expect(onClick).toHaveBeenCalledTimes(1)
    maps.Event.removeListener(handle)
    ;(marker.element as HTMLElement).click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('idle은 리스너를 단 뒤에 알린다(MapView가 줌 값을 읽고 마커 조회를 시작한다)', () => {
    const { maps, map } = setup()
    const onIdle = vi.fn()
    maps.Event.addListener(map, 'idle', onIdle)
    expect(onIdle).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(onIdle).toHaveBeenCalled()
  })

  it('install은 window.naver.maps에 끼우고, 위치 조회는 정해 준 유저 위치를 돌려준다', () => {
    installFakeNaverMaps(window, config)
    expect((window as unknown as { naver: { maps: Maps } }).naver.maps.Map).toBeTypeOf('function')
    installFakeGeolocation(window.navigator, { latitude: 37.5, longitude: 127.1 })
    const success = vi.fn()
    const id = navigator.geolocation.watchPosition(success)
    expect(id).toBeTypeOf('number')
    vi.runAllTimers()
    expect(success.mock.calls[0][0].coords).toMatchObject({ latitude: 37.5, longitude: 127.1 })
  })
})

describe('MapView가 쓰는 API를 모두 갖춘다', () => {
  const mapView = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'components', 'map', 'MapView.tsx'), 'utf8')

  it('naver.maps.* 생성자·정적 객체', () => {
    const used = new Set([...mapView.matchAll(/naver\.maps\.(\w+)/g)].map((m) => m[1]))
    const { maps } = setup()
    expect([...used].sort()).toEqual(['Circle', 'Event', 'LatLng', 'Map', 'Marker', 'Point'])
    for (const name of used) expect(maps[name]).toBeDefined()
  })

  it('지도·마커·원·범위에 부르는 메서드', () => {
    // 지도(map·m), 마커(marker·userMarkerRef.current), 원(userCircleRef.current), 범위(bounds·sw·ne)에 부르는 메서드 이름
    const called = new Set<string>()
    for (const m of mapView.matchAll(/\b(?:map|m|marker|bounds|sw|ne)\??\.(\w+)\(/g)) called.add(m[1])
    for (const m of mapView.matchAll(/(?:userMarkerRef|userCircleRef)\.current\??\.(\w+)\(/g)) called.add(m[1])
    const { maps, map } = setup()
    const provided = new Set([
      ...Object.getOwnPropertyNames(Object.getPrototypeOf(map)),
      ...Object.getOwnPropertyNames(maps.Marker.prototype),
      ...Object.getOwnPropertyNames(maps.Circle.prototype),
      ...Object.getOwnPropertyNames(maps.LatLng.prototype),
      'getSW',
      'getNE',
    ])
    // 이 이름들은 DOM·배열·React의 메서드이거나 MapView 안의 보조 함수다
    const ignore = new Set(['forEach', 'push', 'then', 'catch', 'current', 'focusPoi', 'toString', 'getBoundingClientRect'])
    const missing = [...called].filter((name) => !ignore.has(name) && !provided.has(name))
    expect(missing).toEqual([])
  })
})
