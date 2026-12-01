/**
 * /intro 캡처 전용 `window.naver.maps` 대체 모듈 (티켓 20261201_1718 C-6)
 *
 * 실제 체크인 화면(`DropsClient` → `MapView`)은 네이버 지도 스크립트를 불러 마커를 얹는다. 캡처 때는 이 스크립트가 localhost 인증에서
 * 거절되므로(401), 캡처 경로에서만 `window.naver.maps` 자리에 이 모듈을 끼운다. `MapView`·`DropsClient`는 고치지 않는다 —
 * `MapView`는 `window.naver?.maps`가 이미 있으면 스크립트를 부르지 않고 그대로 이 값을 쓴다.
 *
 * 이 파일을 불러오는 곳은 캡처 경로(`CaptureClientParts.tsx`)뿐이다. 서비스·`/intro` 번들에 들어가지 않는다(시험이 import 그래프로 확인한다).
 *
 * 그리는 것(DOM은 두 층뿐):
 * - 바탕 층: 제공받은 지도 이미지(`imageSrc`)를 컨테이너에 `object-fit: cover`로 깐다.
 * - 마커 층: 컨테이너와 같은 크기. `icon.content` HTML(`MapView`가 만든 그대로)을 마커마다 넣고, 좌표를 투영한 자리에서 `icon.anchor`만큼 뺀 곳에 놓는다.
 * 색·모서리·그림자는 직접 칠하지 않는다. 시각은 이미지와 `MapView`의 마커 HTML이 전부다.
 *
 * 투영: 지도 중심이 컨테이너 가로 가운데·세로 `anchorY` 비율 자리에 오고, 가로·세로가 같은 축척(`metersPerPixel`)이다.
 * 이미지의 지명·좌표에는 의존하지 않는다 — 컨테이너 크기와 축척만 쓴다. 다른 지역 지도는 이미지 파일만 바꾸면 된다.
 * `morph`·`setCenter`는 애니메이션 없이 즉시 중심만 옮긴다(캡처가 매번 같은 화면이 되게).
 *
 * `MapView`가 쓰는 만큼만 만든다: Map(getZoom·morph·getBounds), Marker(setMap·setPosition), Circle(setCenter), LatLng, Point, Event(addListener·removeListener).
 */

export interface FakeMapConfig {
  /** 바탕 지도 이미지 주소 */
  imageSrc: string
  /** 화면 1px이 나타내는 미터. 가로·세로 공통이다 */
  metersPerPixel: number
  /** 지도 중심이 놓이는 세로 위치(컨테이너 높이 대비 0~1). 0.5면 화면 가운데 */
  anchorY: number
}

export interface GeoPoint {
  lat: number
  lng: number
}
export interface PixelSize {
  width: number
  height: number
}

const EARTH_RADIUS_M = 6371008.8
/** 웹 메르카토르 줌 0에서의 적도 기준 1px당 미터 */
const WEB_MERCATOR_METERS_PER_PIXEL_AT_ZOOM_0 = 156543.03392
const toRad = (deg: number) => (deg * Math.PI) / 180

/** 중심에서 대상까지의 동쪽(x)·북쪽(y) 미터. 가까운 거리에서 쓰는 등장방형 근사다 */
export function metersFromCenter(center: GeoPoint, point: GeoPoint): { east: number; north: number } {
  return {
    east: toRad(point.lng - center.lng) * EARTH_RADIUS_M * Math.cos(toRad(center.lat)),
    north: toRad(point.lat - center.lat) * EARTH_RADIUS_M,
  }
}

/** 좌표를 컨테이너 안 픽셀로 옮긴다. 가로는 가운데, 세로는 `anchorY` 자리가 중심이다 */
export function projectToPixel(center: GeoPoint, point: GeoPoint, size: PixelSize, view: Pick<FakeMapConfig, 'metersPerPixel' | 'anchorY'>): { x: number; y: number } {
  const { east, north } = metersFromCenter(center, point)
  return { x: size.width / 2 + east / view.metersPerPixel, y: size.height * view.anchorY - north / view.metersPerPixel }
}

/** `projectToPixel`의 반대. 픽셀 자리의 좌표 */
export function unprojectPixel(center: GeoPoint, pixel: { x: number; y: number }, size: PixelSize, view: Pick<FakeMapConfig, 'metersPerPixel' | 'anchorY'>): GeoPoint {
  const east = (pixel.x - size.width / 2) * view.metersPerPixel
  const north = -(pixel.y - size.height * view.anchorY) * view.metersPerPixel
  return {
    lat: center.lat + (north / EARTH_RADIUS_M) * (180 / Math.PI),
    lng: center.lng + (east / (EARTH_RADIUS_M * Math.cos(toRad(center.lat)))) * (180 / Math.PI),
  }
}

/** 축척에 대응하는 지도 줌 값(웹 메르카토르 환산). 마커 크기 배율(`MapView`의 줌 규칙)과 클러스터 임계값 판정이 이 값을 읽는다 */
export function zoomForMetersPerPixel(metersPerPixel: number, latitude: number): number {
  return Math.log2((WEB_MERCATOR_METERS_PER_PIXEL_AT_ZOOM_0 * Math.cos(toRad(latitude))) / metersPerPixel)
}

type Listener = () => void

interface MarkerIcon {
  content?: string
  anchor?: { x: number; y: number }
}
interface MarkerOptions {
  position: GeoPoint & { lat(): number; lng(): number }
  map?: FakeMapInstance | null
  icon?: MarkerIcon
  title?: string
  zIndex?: number
}
interface CircleOptions {
  map?: FakeMapInstance | null
  center: { lat(): number; lng(): number }
  radius: number
  fillColor?: string
  fillOpacity?: number
  strokeColor?: string
  strokeOpacity?: number
  strokeWeight?: number
}

interface Projector {
  project(p: GeoPoint): { x: number; y: number }
}
/** 마커·원이 지도에 붙고 떨어질 때 쓰는 지도 쪽 창구 */
interface FakeMapInstance extends Projector {
  attach(item: Placeable): void
  detach(item: Placeable): void
}
interface Placeable {
  readonly element: HTMLElement
  place(map: Projector): void
}

const asLatLng = (lat: number, lng: number) => ({ lat: () => lat, lng: () => lng })

/**
 * 대체 `naver.maps` 객체를 만든다. `doc`은 마커·이미지를 만들 문서다.
 * 반환 값은 `window.naver.maps`에 그대로 놓는다.
 */
export function createFakeNaverMaps(config: FakeMapConfig, doc: Document): Record<string, unknown> {
  const listeners = new WeakMap<object, Map<string, Set<Listener>>>()
  const fire = (target: object, name: string) => {
    listeners.get(target)?.get(name)?.forEach((fn) => fn())
  }

  class LatLng {
    constructor(private readonly latitude: number, private readonly longitude: number) {}
    lat() {
      return this.latitude
    }
    lng() {
      return this.longitude
    }
  }

  class Point {
    constructor(readonly x: number, readonly y: number) {}
  }

  const Event = {
    addListener(target: object, name: string, fn: Listener) {
      const byName = listeners.get(target) ?? new Map<string, Set<Listener>>()
      const set = byName.get(name) ?? new Set<Listener>()
      set.add(fn)
      byName.set(name, set)
      listeners.set(target, byName)
      return { target, name, fn }
    },
    removeListener(handle: { target: object; name: string; fn: Listener }) {
      listeners.get(handle.target)?.get(handle.name)?.delete(handle.fn)
    },
  }

  class Marker implements Placeable {
    readonly element: HTMLElement
    private position: GeoPoint
    private map: FakeMapInstance | null = null
    private readonly anchor: { x: number; y: number }

    constructor(options: MarkerOptions) {
      this.position = { lat: options.position.lat(), lng: options.position.lng() }
      this.anchor = options.icon?.anchor ?? { x: 0, y: 0 }
      const el = doc.createElement('div')
      el.style.position = 'absolute'
      el.style.zIndex = String(options.zIndex ?? 0)
      el.style.pointerEvents = 'auto'
      el.innerHTML = options.icon?.content ?? ''
      if (options.title) el.title = options.title
      el.addEventListener('click', () => fire(this, 'click'))
      this.element = el
      if (options.map) this.setMap(options.map)
    }

    setMap(map: unknown) {
      this.map?.detach(this)
      this.map = (map as FakeMapInstance | null) ?? null
      this.map?.attach(this)
    }

    setPosition(latlng: { lat(): number; lng(): number }) {
      this.position = { lat: latlng.lat(), lng: latlng.lng() }
      if (this.map) this.place(this.map)
    }

    place(map: Projector) {
      const { x, y } = map.project(this.position)
      this.element.style.left = `${x - this.anchor.x}px`
      this.element.style.top = `${y - this.anchor.y}px`
    }
  }

  class Circle implements Placeable {
    readonly element: HTMLElement
    private center: GeoPoint
    private map: FakeMapInstance | null = null

    constructor(private readonly options: CircleOptions) {
      this.center = { lat: options.center.lat(), lng: options.center.lng() }
      const el = doc.createElement('div')
      el.style.position = 'absolute'
      el.style.zIndex = '0'
      el.style.pointerEvents = 'none'
      el.style.boxSizing = 'border-box'
      el.style.borderRadius = '50%'
      // 색은 `MapView`가 넘긴 값이다. 투명도는 색 섞기로 얹는다
      const mix = (color: string | undefined, opacity: number | undefined) => `color-mix(in srgb, ${color ?? 'transparent'} ${Math.round((opacity ?? 1) * 100)}%, transparent)`
      el.style.background = mix(options.fillColor, options.fillOpacity)
      el.style.border = `${options.strokeWeight ?? 0}px solid ${mix(options.strokeColor, options.strokeOpacity)}`
      this.element = el
      if (options.map) this.setMap(options.map)
    }

    setMap(map: unknown) {
      this.map?.detach(this)
      this.map = (map as FakeMapInstance | null) ?? null
      this.map?.attach(this)
    }

    setCenter(latlng: { lat(): number; lng(): number }) {
      this.center = { lat: latlng.lat(), lng: latlng.lng() }
      if (this.map) this.place(this.map)
    }

    place(map: Projector) {
      const { x, y } = map.project(this.center)
      const radiusPx = this.options.radius / config.metersPerPixel
      this.element.style.width = `${radiusPx * 2}px`
      this.element.style.height = `${radiusPx * 2}px`
      this.element.style.left = `${x - radiusPx}px`
      this.element.style.top = `${y - radiusPx}px`
    }
  }

  class NaverMap implements FakeMapInstance, Projector {
    private center: GeoPoint
    private readonly zoom: number
    private readonly layer: HTMLElement
    private readonly items = new Set<Placeable>()

    constructor(private readonly container: HTMLElement, options: { center: { lat(): number; lng(): number } }) {
      this.center = { lat: options.center.lat(), lng: options.center.lng() }
      this.zoom = zoomForMetersPerPixel(config.metersPerPixel, this.center.lat)

      container.style.position = 'relative'
      container.style.overflow = 'hidden'

      // 바탕 이미지: 장식이라 보조기기에서 숨기고, 눌림·끌기를 받지 않는다
      const image = doc.createElement('img')
      image.src = config.imageSrc
      image.alt = ''
      image.draggable = false
      image.setAttribute('aria-hidden', 'true')
      Object.assign(image.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', userSelect: 'none' })

      // 마커 층: 이미지가 준비되기 전에는 보이지 않으므로 inert·aria-hidden을 걸고, 준비되면 푼다
      const layer = doc.createElement('div')
      Object.assign(layer.style, { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none' })
      layer.setAttribute('inert', '')
      layer.setAttribute('aria-hidden', 'true')

      container.append(image, layer)
      this.layer = layer
      container.dataset.fakeMapReady = 'false'
      // 이미지 decode가 끝난 뒤에만 «준비됨»이다. 캡처는 이 표식을 기다린 뒤 찍는다. 이미지가 없으면 표식이 끝내 오지 않아 캡처가 실패로 끝난다
      const ready = () => {
        layer.removeAttribute('inert')
        layer.removeAttribute('aria-hidden')
        container.dataset.fakeMapReady = 'true'
      }
      if (typeof image.decode === 'function') image.decode().then(ready, () => {})
      else image.addEventListener('load', ready)

      // `MapView`가 idle 리스너를 단 뒤에 한 번 알린다(줌 값 읽기·마커 조회가 이 신호로 시작된다)
      setTimeout(() => fire(this, 'idle'), 0)
    }

    private size(): PixelSize {
      const rect = this.container.getBoundingClientRect()
      const win = this.container.ownerDocument.defaultView
      return { width: rect.width || win?.innerWidth || 0, height: rect.height || win?.innerHeight || 0 }
    }

    project(p: GeoPoint) {
      return projectToPixel(this.center, p, this.size(), config)
    }

    attach(item: Placeable) {
      this.items.add(item)
      this.layer.appendChild(item.element)
      item.place(this)
    }

    detach(item: Placeable) {
      this.items.delete(item)
      item.element.remove()
    }

    getZoom() {
      return this.zoom
    }

    /** 애니메이션 없이 중심만 옮기고 마커·원을 다시 놓는다. 줌은 바꾸지 않는다 */
    morph(center: { lat(): number; lng(): number }) {
      this.center = { lat: center.lat(), lng: center.lng() }
      this.items.forEach((item) => item.place(this))
      setTimeout(() => fire(this, 'idle'), 0)
    }

    getBounds() {
      const size = this.size()
      const sw = unprojectPixel(this.center, { x: 0, y: size.height }, size, config)
      const ne = unprojectPixel(this.center, { x: size.width, y: 0 }, size, config)
      return { getSW: () => asLatLng(sw.lat, sw.lng), getNE: () => asLatLng(ne.lat, ne.lng) }
    }
  }

  return { Map: NaverMap, Marker, Circle, LatLng, Point, Event }
}

/** 창에 대체 `naver.maps`를 끼운다. `MapView`가 지도 스크립트를 부르기 전에 불러야 한다 */
export function installFakeNaverMaps(win: Window, config: FakeMapConfig): void {
  ;(win as unknown as { naver?: { maps: unknown } }).naver = { maps: createFakeNaverMaps(config, win.document) }
}

/** 데모 유저 위치를 고정하는 대체 `navigator.geolocation`. 캡처 장면마다 유저가 서 있는 자리가 다르다 */
export function installFakeGeolocation(nav: Navigator, user: { latitude: number; longitude: number }): void {
  const position = () => ({
    coords: { latitude: user.latitude, longitude: user.longitude, accuracy: 15, altitude: null, altitudeAccuracy: null, heading: null, speed: null },
    timestamp: Date.now(),
  })
  let nextId = 1
  const fake = {
    getCurrentPosition: (success: (p: unknown) => void) => void setTimeout(() => success(position()), 0),
    watchPosition: (success: (p: unknown) => void) => {
      setTimeout(() => success(position()), 0)
      return nextId++
    },
    clearWatch: () => {},
  }
  Object.defineProperty(nav, 'geolocation', { value: fake, configurable: true })
}
