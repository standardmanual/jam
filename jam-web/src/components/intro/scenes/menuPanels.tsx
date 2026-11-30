'use client'

import type { CSSProperties, ReactNode } from 'react'
import Image from 'next/image'
import { d, t } from '@/lib/i18n'
import Avatar from '@/components/ui/Avatar'
import BadgeGridCard from '@/components/ui/BadgeGridCard'
import Button from '@/components/ui/Button'
import ChapterGaugeCard from '@/components/ui/ChapterGaugeCard'
import CollectionGridCard from '@/components/ui/CollectionGridCard'
import { LabelChip } from '@/components/ui/LabelChip'
import { ListCard } from '@/components/ui/ListCard'
import { ListRow } from '@/components/ui/ListRow'
import { PointText } from '@/components/ui/PointText'
import { ProgressBar } from '@/components/ui/ProgressBar'
import ProgressCountBar from '@/components/ui/ProgressCountBar'
import { RarityBadge } from '@/components/ui/RarityBadge'
import SlidingTabs, { type SlidingTabItem } from '@/components/ui/SlidingTabs'
import SlotCircleButton from '@/components/ui/SlotCircleButton'
import { TabBarStatic } from '@/components/ui/TabBar'
import { TopNavBar } from '@/components/ui/TopNavBar'
import ChapterLine from '@/components/chapter/ChapterLine'
import { PoiCard } from '@/components/PoiCarouselModal'
import { dropMarkerGlyphSvg } from '@/components/map/dropMarkerGlyph'
import { Card } from '@/components/ui/Card'
import FeedTextBoxCard from '@/components/today/feed/FeedTextBoxCard'
import {
  EASE_OUT,
  MENU_NEAR_CENTER_X,
  MENU_TOPNAV_HEIGHT,
  PANEL_HEIGHT,
  SCENARIO_B_COUNT_SCALE,
  SCENARIO_FEED_CARD_WIDTH,
  SCENARIO_GAUGE_ROW_HEIGHT,
  SCENARIO_NEWS_ROW_HEIGHT,
  SCENARIO_PRESS_MS,
  SCENARIO_PRESS_SCALE,
} from '../introConfig'
import {
  DEMO_CHAPTER,
  DEMO_FEED_CARD,
  DEMO_LIMITED_BADGE,
  DEMO_MENU_BADGES,
  DEMO_MENU_COLLECTIONS,
  DEMO_MENU_DROPS,
  DEMO_MENU_POIS,
  DEMO_PIECES,
} from '../demoData'
import { BlurIn } from '../motion/BlurIn'

/**
 * 메뉴 마디 ⑥~⑫와 오픈 마디 ②가 같이 쓰는 판(서비스 화면) 조립 (티켓 20261130_1843).
 * 정본·표시 전용 컴포넌트를 배치만 한다. 판 안은 눌리지 않는다(inert·pointer-events none·aria-hidden).
 * 시각 값은 정본이 정하고, 이 파일은 위치·크기·간격·opacity·transform·transition만 쓴다.
 */

const noop = () => {}

// ── 판 안 배치 값(판 좌표) ──────────────────────────────────────────────────
const STATUS_ROW_HEIGHT = 80
/** 오늘 현황이 위로 밀리는 거리(두 줄) */
const STATUS_SCROLL_PX = STATUS_ROW_HEIGHT * 2
const STATUS_SCROLL_MS = 3000
const TABS_PAD = 16
const TAB_HALF_HEIGHT = 24
/** 배지 판 탭 3개의 가운데 점(판 좌표). 순서: 액티비티·체크인·컬렉션 */
export const BADGE_TAB_POINTS = [82, 215, 348].map((x) => ({ x, y: MENU_TOPNAV_HEIGHT + TABS_PAD + TAB_HALF_HEIGHT }))
/** 체크인 판 마커 가운데 점(판 좌표) */
export const CHECKIN_MARKERS = [
  { x: 96, y: 126 },
  { x: 232, y: 104 },
  { x: 346, y: 150 },
  { x: 168, y: 176 },
]
const MARKER_SIZE = 40
const MARKER_GLYPH_SIZE = 32
const MARKER_LABEL_GAP = 6
const POI_CARD_TOP = 196
const POI_CARD_PAD = 16
const POI_CARD_RISE_MS = 500
/** 미션 판 카드 장수 */
const MISSION_COUNT = d.intro.menu.missions.length
const MISSION_SCROLL_MS = 600
/** 인벤토리 판 */
const INVENTORY_EMPTY_INDEX = 1
const INVENTORY_CELLS = 9
const INVENTORY_FILLED = INVENTORY_CELLS - 1 // 격자에 보이는 채운 칸 수와 같게: 빈 칸 하나가 채워지면 9/9로 완성된다
const BADGE_FLY_FROM = { x: 90, y: 110 }
const BADGE_FLY_MS = 700
const BADGE_FLY_SIZE = 72
const PRESS_SCALE = 1.06
const PRESS_IN_MS = 120
const PRESS_OUT_MS = 200
const PROFILE_AVATAR = 64
const PROFILE_TOP = 72
const PROFILE_WIDTH = 234
const GRID_PAD = 16

/** 판 틀 모서리 클래스. 캡처 판(CapturePanel)도 같은 값을 쓴다 */
export const PANEL_FRAME_CLASS = 'relative overflow-hidden rounded-2xl'

export const frameStyle = (height: number): CSSProperties =>
  ({ width: '100%', height, background: 'var(--background)', '--topnav-safe-top': '0px', pointerEvents: 'none' }) as CSSProperties

interface PanelFrameProps {
  height: number
  /** 아래 탭바에서 켤 탭. 없으면 탭바를 그리지 않는다 */
  activeHref?: string
  /** 없으면 윗줄을 그리지 않는다(윗줄이 무대 밖에 걸린 가까운 장면용) */
  nav?: { title?: string; logo?: ReactNode; centerSlot?: ReactNode }
  children: ReactNode
}

/** 판 틀: 윗줄(TopNavBar) · 내용 · 아래 탭바(TabBarStatic). 내용이 넘치면 잘린다 */
function PanelFrame({ height, activeHref, nav, children }: PanelFrameProps) {
  return (
    <div data-page-base="" aria-hidden="true" inert className={`${PANEL_FRAME_CLASS} flex flex-col`} style={frameStyle(height)}>
      {nav && <TopNavBar showBack={false} {...nav} headerStyle={{ position: 'relative' }} />}
      <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
      {activeHref && (
        <div className="flex shrink-0 justify-center px-4 py-2">
          <TabBarStatic activeHref={activeHref} />
        </div>
      )}
    </div>
  )
}

/** 눌림 한 번: 대상이 줄었다가 돌아온다(시간은 introConfig) */
function pressStyle(pressed: boolean, reduced = false): CSSProperties {
  return {
    transform: `scale(${pressed ? SCENARIO_PRESS_SCALE : 1})`,
    transition: reduced ? 'none' : `transform ${SCENARIO_PRESS_MS}ms ${EASE_OUT}`,
  }
}

interface SyncPillProps {
  /** 동기화가 진행 중인가(버튼 안 진행 표시) */
  loading?: boolean
  /** 눌리는 순간 */
  pressed?: boolean
  reduced?: boolean
}

export function SyncPill({ loading = false, pressed = false, reduced = false }: SyncPillProps) {
  return (
    <Button size="sm" tabIndex={-1} aria-hidden="true" loading={loading} style={{ pointerEvents: 'none', minHeight: 36, ...pressStyle(pressed, reduced) }}>
      {d.today.syncButton}
    </Button>
  )
}

export function BadgeThumb({ src, size }: { src: string; size: number }) {
  return <Image src={src} alt="" width={size} height={size} unoptimized style={{ width: size, height: size, objectFit: 'contain' }} />
}

const logoMark = <span aria-hidden="true" className="jam-logo-mark block h-6 bg-foreground-on-page" />

interface GaugeValue {
  tribeName: string
  chapterNo: number
  filled: number
  required: number
}

/** 챕터 게이지 카드(정본 ChapterGaugeCard) 래퍼. 값을 넘기지 않으면 오픈·메뉴 마디의 기본 값이다 */
export function Gauge({ value = DEMO_CHAPTER }: { value?: GaugeValue }) {
  const label = t(d.chapterGauge.ariaLabel, { chapterNo: value.chapterNo, tribeName: value.tribeName })
  const trackLabel = t(d.chapterGauge.trackAriaLabel, { filled: value.filled, required: value.required })
  return (
    <ChapterGaugeCard
      tribeName={value.tribeName}
      chapterNo={value.chapterNo}
      chapterLabel={d.chapterGauge.label}
      filled={value.filled}
      required={value.required}
      ariaLabel={label}
      trackAriaLabel={trackLabel}
    />
  )
}

interface TodayPanelProps {
  height?: number
  /** open = 오픈 ②의 인사말 판, menu = 메뉴 ⑥⑦의 게이지·오늘 현황 판 */
  mode?: 'open' | 'menu'
  reduced?: boolean
  gaugeShown?: boolean
  statusShown?: boolean
  /** 오늘 현황이 위로 밀렸는가 */
  scrolled?: boolean
  /** 윗줄 동기화 알약: 눌리는 순간·진행 중(시나리오 D ⑭) */
  syncPressed?: boolean
  syncLoading?: boolean
}

/** 투데이 판. 오픈 ②와 메뉴 ⑥⑦이 같이 쓴다 */
export function TodayPanel({
  height = PANEL_HEIGHT,
  mode = 'open',
  reduced = false,
  gaugeShown = true,
  statusShown = true,
  scrolled = false,
  syncPressed = false,
  syncLoading = false,
}: TodayPanelProps) {
  const nav = { logo: logoMark, centerSlot: <SyncPill pressed={syncPressed} loading={syncLoading} reduced={reduced} /> }
  if (mode === 'open') {
    return (
      <PanelFrame height={height} nav={nav}>
        <p className="m-0 p-4 text-xl font-extrabold break-keep" style={{ color: 'var(--foreground-on-page)' }}>
          {d.intro.open.greeting}
        </p>
        <div className="p-4">
          <Gauge />
        </div>
      </PanelFrame>
    )
  }
  return (
    <PanelFrame height={height} activeHref="/" nav={nav}>
      <div className="flex h-full flex-col">
        <BlurIn show={gaugeShown} reduced={reduced} className="shrink-0 p-4">
          <Gauge />
        </BlurIn>
        <BlurIn show={statusShown} reduced={reduced} className="relative min-h-0 flex-1 overflow-hidden px-4">
          <LabelChip>{d.intro.menu.statusLabel}</LabelChip>
          <div
            style={{
              transform: `translateY(${scrolled ? -STATUS_SCROLL_PX : 0}px)`,
              transition: reduced ? 'none' : `transform ${STATUS_SCROLL_MS}ms ${EASE_OUT}`,
            }}
          >
            {d.intro.menu.statusRows.map((row, i) => (
              <div key={row.id} style={{ height: STATUS_ROW_HEIGHT }}>
                <ListRow
                  tone="flat"
                  separator={i < d.intro.menu.statusRows.length - 1}
                  lead={<BadgeThumb src={DEMO_MENU_BADGES[i].imageUrl} size={48} />}
                  title={row.text}
                  chips={row.rarity ? <RarityBadge rarity={row.rarity} size="row" /> : undefined}
                />
              </div>
            ))}
          </div>
        </BlurIn>
      </div>
    </PanelFrame>
  )
}

export type BadgeTabKey = 'activity' | 'checkin' | 'collection'

const BADGE_TABS: SlidingTabItem<BadgeTabKey>[] = [
  { key: 'activity', label: d.badges.tabActivity },
  { key: 'checkin', label: d.badges.tabCheckin },
  { key: 'collection', label: d.badges.tabItembook },
]

/** 배지 판: 윗부분 SlidingTabs, 아래 격자 */
export function BadgePanel({ height, tab }: { height: number; tab: BadgeTabKey }) {
  return (
    <PanelFrame height={height} activeHref="/badges" nav={{ title: d.nav.badges }}>
      <div style={{ padding: TABS_PAD }}>
        <SlidingTabs items={BADGE_TABS} value={tab} onChange={noop} outlined={false} aria-label={d.badges.title} />
      </div>
      <div className="px-4">
        {tab === 'collection' ? (
          <div className="grid grid-cols-2 gap-2">
            {DEMO_MENU_COLLECTIONS.map((book) => (
              <CollectionGridCard key={book.id} name={book.name} imageUrl={book.imageUrl} collected={book.collected} total={book.total} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {DEMO_MENU_BADGES.map((badge) => (
              <BadgeGridCard
                key={badge.id}
                name={badge.name}
                imageUrl={badge.imageUrl}
                rarity={badge.rarity}
                showCommonChip={tab === 'activity'}
                visitCount={tab === 'checkin' ? badge.visitCount : undefined}
                earned
              />
            ))}
          </div>
        )}
      </div>
    </PanelFrame>
  )
}

function Marker({ x, y, filled, name, showLabel = true }: { x: number; y: number; filled: boolean; name: string; showLabel?: boolean }) {
  return (
    <>
      <span
        className="absolute flex items-center justify-center rounded-full"
        style={{
          left: x - MARKER_SIZE / 2,
          top: y - MARKER_SIZE / 2,
          width: MARKER_SIZE,
          height: MARKER_SIZE,
          background: filled ? 'var(--map-drop-marker-active)' : 'var(--muted)',
          border: '2px solid var(--surface)',
          color: filled ? 'var(--foreground)' : 'var(--snow)',
        }}
      >
        <span className="flex" dangerouslySetInnerHTML={{ __html: dropMarkerGlyphSvg({ filled, size: MARKER_GLYPH_SIZE }) }} />
      </span>
      {showLabel && (
        <span
          className="absolute text-xs font-bold text-foreground whitespace-nowrap break-keep"
          style={{ left: x, top: y + MARKER_SIZE / 2 + MARKER_LABEL_GAP, transform: 'translateX(-50%)' }}
        >
          {name}
        </span>
      )}
    </>
  )
}

interface CheckinPanelProps {
  height: number
  reduced?: boolean
  /** 채워진(눌린) 마커 번호. 없으면 null */
  pressedIndex: number | null
  /** 장소 카드가 올라왔는가 */
  cardUp: boolean
  /** 장소 카드 내용: poi = 드랍 목록(메뉴 ⑨), limited = 푸드트럭 한정 아이템 배지 한 장과 «픽업»(시나리오 D ⑮), piece = 조각 한 줄과 «픽업»(시나리오 B ⑱⑲), none = 카드 없음 */
  card?: 'poi' | 'limited' | 'piece' | 'none'
  /** limited·piece 카드의 «픽업» 눌림 */
  pickupPressed?: boolean
  /** piece 카드 내용. 조각 줄은 pieceShown일 때만 보인다(자리는 늘 잡는다) */
  piece?: { placeName: string; pieceIndex: number; pieceShown: boolean }
  /** 핀 목록(판 좌표). 없으면 메뉴 마디의 4곳 */
  pins?: readonly { x: number; y: number; name: string }[]
  /** 핀 아래 이름표를 판 안에 그리는가. 원경(시나리오 B ⑰)은 판 밖 무대 레이어가 맡아 끈다 */
  pinLabels?: boolean
  /** 모든 핀을 채운 색으로 그린다(⑰ 조각이 있는 장소 9곳) */
  allFilled?: boolean
}

/** 체크인 판: 지도 없이 서비스 바탕 위 마커와 장소 카드만 둔다 */
export function CheckinPanel({
  height,
  reduced = false,
  pressedIndex,
  cardUp,
  card = 'poi',
  pickupPressed = false,
  piece,
  pins,
  pinLabels = true,
  allFilled = false,
}: CheckinPanelProps) {
  const pinList = pins ?? CHECKIN_MARKERS.map((point, i) => ({ ...point, name: DEMO_MENU_POIS[i].name }))
  return (
    <PanelFrame height={height} activeHref="/drops" nav={{ title: d.nav.drops }}>
      {/* 판 좌표 기준으로 놓기 위해 윗줄 높이만큼 올려 그린다 */}
      <div className="absolute left-0" style={{ top: -MENU_TOPNAV_HEIGHT, width: '100%', height }}>
        {pinList.map((point, i) => (
          <Marker key={`${point.name}-${i}`} x={point.x} y={point.y} filled={allFilled || pressedIndex === i} name={point.name} showLabel={pinLabels} />
        ))}
      </div>
      {card !== 'none' && <div
        className="absolute left-0 right-0"
        style={{
          top: POI_CARD_TOP - MENU_TOPNAV_HEIGHT,
          padding: `0 ${POI_CARD_PAD}px`,
          zIndex: 2,
          transform: `translateY(${cardUp ? '0%' : '110%'})`,
          transition: reduced ? 'none' : `transform ${POI_CARD_RISE_MS}ms ${EASE_OUT}`,
        }}
      >
        {card === 'limited' ? (
          <LimitedPoiCard pressed={pickupPressed} reduced={reduced} />
        ) : card === 'piece' && piece ? (
          <PiecePoiCard {...piece} pressed={pickupPressed} reduced={reduced} />
        ) : (
          <PoiCard
            poi={DEMO_MENU_POIS[pressedIndex ?? 1]}
            isActive
            drops={DEMO_MENU_DROPS}
            loading={false}
            showInventory={false}
            inventoryLoading={false}
            pendingDropItem={null}
            dropping={false}
            dropGridItems={[]}
            onClose={noop}
          />
        )}
      </div>}
    </PanelFrame>
  )
}

/** ⑮ 장소 카드: 장소 이름 아래 푸드트럭 한정 아이템 배지 한 줄(BadgeThumb·RarityBadge)과 «픽업» 단추 */
const LIMITED_ROW_HEIGHT = 64
function LimitedPoiCard({ pressed, reduced }: { pressed: boolean; reduced: boolean }) {
  const limited = d.intro.scenarioD.limitedBadge
  return (
    <Card className="flex flex-col gap-3">
      <p className="m-0 text-lg font-bold break-keep">{d.intro.menu.pois[0].name}</p>
      <div style={{ height: LIMITED_ROW_HEIGHT }}>
        <ListRow
          tone="flat"
          lead={<BadgeThumb src={DEMO_LIMITED_BADGE.imageUrl} size={48} />}
          title={DEMO_LIMITED_BADGE.name}
          chips={<RarityBadge rarity={DEMO_LIMITED_BADGE.rarity} size="row" />}
          meta={limited.caption}
          trail={
            <Button size="sm" tabIndex={-1} aria-hidden="true" style={{ pointerEvents: 'none', ...pressStyle(pressed, reduced) }}>
              {limited.pickup}
            </Button>
          }
        />
      </div>
    </Card>
  )
}

interface MissionPanelProps {
  height: number
  reduced?: boolean
  /** 나타난 카드 수 */
  shownCount: number
  /** 목록이 위로 넘어간 칸 수 */
  step: number
}

/** 미션 판: ListCard 세로 목록. 넘어감은 판 안 스크롤(translateY)이다 */
export function MissionPanel({ height, reduced = false, shownCount, step }: MissionPanelProps) {
  return (
    <PanelFrame height={height} activeHref="/missions" nav={{ title: d.nav.missions }}>
      <div
        className="flex flex-col p-4"
        style={{
          gap: 'var(--gap-card-detail)',
          transform: `translateY(${-(step * 100) / MISSION_COUNT}%)`,
          transition: reduced ? 'none' : `transform ${MISSION_SCROLL_MS}ms ${EASE_OUT}`,
        }}
      >
        {d.intro.menu.missions.map((mission, i) => (
          <BlurIn key={mission.id} show={i < shownCount} reduced={reduced}>
            <ListCard
              imageUrl={DEMO_MENU_BADGES[i * 2].imageUrl}
              title={mission.title}
              chips={<RarityBadge rarity={mission.rarity} size="row" />}
              value={<PointText value={mission.points} />}
              footer={<ProgressBar as="span" current={mission.current} total={mission.total} />}
            />
          </BlurIn>
        ))}
      </div>
    </PanelFrame>
  )
}

interface InventoryPanelProps {
  height: number
  /** 빈 칸에 배지가 꽂혔는가 */
  filled: boolean
  /** 날아오는 배지: hidden(안 보임) · from(출발점) · to(칸 위) */
  flight: 'hidden' | 'from' | 'to'
  /** 꽂히는 순간 눌림 */
  pressed: boolean
  reduced?: boolean
}

/** 인벤토리 판: 위쪽 ProgressCountBar, 아래 칸 격자. 빈 칸 하나에 배지가 꽂힌다 */
export function InventoryPanel({ height, filled, flight, pressed, reduced = false }: InventoryPanelProps) {
  const used = INVENTORY_FILLED + (filled ? 1 : 0)
  const slotBadge = DEMO_MENU_BADGES[INVENTORY_EMPTY_INDEX]
  return (
    <PanelFrame height={height} activeHref="/inventory" nav={{ title: d.nav.inventory }}>
      <div style={{ padding: GRID_PAD }}>
        <ProgressCountBar percent={(used / INVENTORY_CELLS) * 100} current={used} total={INVENTORY_CELLS} color="var(--capsule-fill)" />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DEMO_MENU_BADGES.slice(0, INVENTORY_CELLS).map((badge, i) => {
            if (i !== INVENTORY_EMPTY_INDEX) {
              return <BadgeGridCard key={badge.id} name={badge.name} imageUrl={badge.imageUrl} rarity={badge.rarity} earned />
            }
            const flyStyle: CSSProperties = {
              opacity: flight === 'hidden' ? 0 : 1,
              transform: flight === 'from' ? `translate(${BADGE_FLY_FROM.x}px, ${BADGE_FLY_FROM.y}px)` : 'translate(0px, 0px)',
              transition: reduced ? 'none' : `transform ${BADGE_FLY_MS}ms ${EASE_OUT}, opacity 150ms ${EASE_OUT}`,
            }
            return (
              <div key={badge.id} className="relative">
                {filled ? (
                  <div
                    style={{
                      transform: `scale(${pressed ? PRESS_SCALE : 1})`,
                      transition: reduced ? 'none' : `transform ${pressed ? PRESS_IN_MS : PRESS_OUT_MS}ms ${EASE_OUT}`,
                    }}
                  >
                    <BadgeGridCard name={badge.name} imageUrl={badge.imageUrl} rarity={badge.rarity} earned />
                  </div>
                ) : (
                  <>
                    <BadgeGridCard name={slotBadge.name} imageUrl={slotBadge.imageUrl} rarity={null} undiscovered />
                    <SlotCircleButton icon="plus" label={d.itembooks.slotButton} position="center" onClick={noop} />
                  </>
                )}
                {!filled && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ zIndex: 2, ...flyStyle }}>
                    <BadgeThumb src={slotBadge.imageUrl} size={BADGE_FLY_SIZE} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </PanelFrame>
  )
}

/** 프로필 판: 아바타 · 이름 줄 · «트라이브 · 챕터 N» 한 줄. 근경에서 줄이 화면 가운데에 오도록 판 좌표로 놓는다 */
export function ProfilePanel({ height }: { height: number }) {
  return (
    <PanelFrame height={height} nav={{ title: d.nav.profile }}>
      <div
        className="absolute flex flex-col items-center gap-2"
        style={{ left: MENU_NEAR_CENTER_X - PROFILE_WIDTH / 2, top: PROFILE_TOP - MENU_TOPNAV_HEIGHT, width: PROFILE_WIDTH }}
      >
        <Avatar src={null} alt="" size={PROFILE_AVATAR} />
        <p className="m-0 text-lg font-bold break-keep">{d.intro.menu.profileName}</p>
        <ChapterLine chapter={{ tribeName: DEMO_CHAPTER.tribeName, chapterNo: DEMO_CHAPTER.chapterNo }} />
      </div>
    </PanelFrame>
  )
}

// ── 시나리오 D(티켓 20261130_1926) 판 ───────────────────────────────────────

interface FeedPanelProps {
  height: number
  reduced?: boolean
  /** 게이지 줄이 위로 밀려 피드 카드가 판 안 윗부분에 온다 */
  scrolled: boolean
  /** 피드 카드 눌림 */
  pressed: boolean
}

/** 홈 피드 카드가 얹힌 투데이 판: 챕터 게이지 줄 아래에 정사각 텍스트 박스 카드(FeedTextBoxCard) */
export function FeedPanel({ height, reduced = false, scrolled, pressed }: FeedPanelProps) {
  return (
    <PanelFrame height={height} activeHref="/" nav={{ logo: logoMark, centerSlot: <SyncPill /> }}>
      <div
        style={{
          transform: `translateY(${scrolled ? -SCENARIO_GAUGE_ROW_HEIGHT : 0}px)`,
          transition: reduced ? 'none' : `transform ${FEED_SCROLL_MS}ms ${EASE_OUT}`,
        }}
      >
        <div className="p-4" style={{ height: SCENARIO_GAUGE_ROW_HEIGHT }}>
          <Gauge />
        </div>
        <div style={{ width: SCENARIO_FEED_CARD_WIDTH, margin: '0 auto', ...pressStyle(pressed, reduced) }}>
          <FeedTextBoxCard view={DEMO_FEED_CARD} />
        </div>
      </div>
    </PanelFrame>
  )
}
const FEED_SCROLL_MS = 600

interface MissionDetailPanelProps {
  height: number
  /** «참가» 말고 나머지(카드·설명)가 보이는가. false면 BlurIn으로 흐려진다 */
  othersShown: boolean
  /** «참가» 눌림 */
  pressed: boolean
  reduced?: boolean
}

/** 미션 상세 판: Card(제목·보상·진행 0/4) · 설명 ListRow 2줄 · 아래 «참가» 단추. 진행은 판에서 올리지 않는다 */
export function MissionDetailPanel({ height, othersShown, pressed, reduced = false }: MissionDetailPanelProps) {
  const mission = d.intro.scenarioD.mission
  return (
    <PanelFrame height={height} nav={{ title: d.nav.missions }}>
      <div className="flex h-full flex-col p-4" style={{ gap: 'var(--gap-card-detail)' }}>
        <BlurIn show={othersShown} reduced={reduced} className="flex flex-col" style={{ gap: 'var(--gap-card-detail)' }}>
          <Card className="flex flex-col gap-3">
            <p className="m-0 text-xl font-extrabold break-keep">{mission.title}</p>
            <PointText value={mission.points} unit={d.points.unitSuffix} layout="inline" />
            <ProgressBar as="span" current={mission.current} total={mission.total} />
          </Card>
          <div className="flex flex-col">
            {mission.rows.map((row, i) => (
              <ListRow key={row.id} tone="flat" separator={i < mission.rows.length - 1} title={row.text} titleVariant="regular" />
            ))}
          </div>
        </BlurIn>
        <div className="mt-auto" style={pressStyle(pressed, reduced)}>
          <Button fullWidth tabIndex={-1} aria-hidden="true" style={{ pointerEvents: 'none' }}>
            {mission.join}
          </Button>
        </div>
      </div>
    </PanelFrame>
  )
}

interface NewsPanelProps {
  height: number
  /** 쌓인 행 수(0~4). 가장 새 행이 맨 위다 */
  shownCount: number
  reduced?: boolean
}

/** 소식 판: ListRow 행이 위에서 아래로 쌓인다. 새 행은 맨 위에 흐려지며 나오고 이전 행은 한 칸 아래로 밀린다(transform만 쓴다) */
export function NewsPanel({ height, shownCount, reduced = false }: NewsPanelProps) {
  const rows = d.intro.scenarioD.newsRows
  return (
    <PanelFrame height={height} nav={{ title: d.notifications.title }}>
      <div className="relative" style={{ height: rows.length * SCENARIO_NEWS_ROW_HEIGHT }}>
        {rows.map((text, k) => (
          <div
            key={text}
            className="absolute left-0 right-0 top-0 px-4"
            style={{
              height: SCENARIO_NEWS_ROW_HEIGHT,
              transform: `translateY(${Math.max(0, shownCount - 1 - k) * SCENARIO_NEWS_ROW_HEIGHT}px)`,
              transition: reduced ? 'none' : `transform ${NEWS_SHIFT_MS}ms ${EASE_OUT}`,
            }}
          >
            <BlurIn show={k < shownCount} reduced={reduced}>
              <ListRow tone="flat" separator lead={<BadgeThumb src={DEMO_LIMITED_BADGE.imageUrl} size={48} />} title={text} />
            </BlurIn>
          </div>
        ))}
      </div>
    </PanelFrame>
  )
}
const NEWS_SHIFT_MS = 500

// ── 시나리오 B(티켓 20261130_2217) 판 ───────────────────────────────────────

/** ⑱⑲ 장소 카드: 장소 이름 아래 조각 한 줄(BadgeThumb·RarityBadge)과 «픽업» 단추. 조각이 아직 없으면 줄 자리만 비워 둔다 */
function PiecePoiCard({
  placeName,
  pieceIndex,
  pieceShown,
  pressed,
  reduced,
}: {
  placeName: string
  pieceIndex: number
  pieceShown: boolean
  pressed: boolean
  reduced: boolean
}) {
  const piece = DEMO_PIECES[pieceIndex]
  return (
    <Card className="flex flex-col gap-3">
      <p className="m-0 text-lg font-bold break-keep">{placeName}</p>
      <div style={{ height: LIMITED_ROW_HEIGHT }}>
        <BlurIn show={pieceShown} reduced={reduced}>
          <ListRow
            tone="flat"
            lead={<BadgeThumb src={piece.imageUrl} size={48} />}
            title={piece.name}
            chips={<RarityBadge rarity={piece.rarity} size="row" />}
            trail={
              <Button size="sm" tabIndex={-1} aria-hidden="true" style={{ pointerEvents: 'none', ...pressStyle(pressed, reduced) }}>
                {d.intro.scenarioB.pickup}
              </Button>
            }
          />
        </BlurIn>
      </div>
    </Card>
  )
}

const DETAIL_PAD = 16
const DETAIL_GAP = 8
const DETAIL_CELLS = 9

interface CollectionDetailPanelProps {
  height: number
  /** 채운 칸 수. 위 진행 숫자와 늘 같다 */
  filledCount: number
  reduced?: boolean
}

/**
 * 컬렉션 상세 판(시나리오 B ⑱⑲): 위쪽 ProgressCountBar, 아래 3×3 칸. 앞에서부터 filledCount칸이 조각으로 차고 나머지는 점선 칸이다.
 * 가까운 장면이라 윗줄·탭바는 그리지 않는다. 칸 이름은 비워(글자 없음) 3줄이 무대 높이에 들어오게 한다.
 * 진행 숫자(12px)는 판 배율에서 작아지므로 SCENARIO_B_COUNT_SCALE만큼 키워 그린다.
 */
export function CollectionDetailPanel({ height, filledCount, reduced = false }: CollectionDetailPanelProps) {
  const slotBadge = DEMO_PIECES[0]
  return (
    <PanelFrame height={height}>
      <div style={{ padding: `12px ${DETAIL_PAD}px` }}>
        <div style={{ width: `${100 / SCENARIO_B_COUNT_SCALE}%`, transform: `scale(${SCENARIO_B_COUNT_SCALE})`, transformOrigin: '0 0', height: 16 * SCENARIO_B_COUNT_SCALE }}>
          <ProgressCountBar percent={(filledCount / DETAIL_CELLS) * 100} current={filledCount} total={DETAIL_CELLS} color="var(--capsule-fill)" />
        </div>
        <div className="mt-3 grid grid-cols-3" style={{ gap: DETAIL_GAP }}>
          {DEMO_PIECES.map((piece, i) => (
            <div key={piece.id} className="relative">
              <BadgeGridCard imageUrl={slotBadge.imageUrl} rarity={null} undiscovered />
              <BlurIn show={i < filledCount} reduced={reduced} className="absolute inset-0">
                <BadgeGridCard imageUrl={piece.imageUrl} rarity={null} earned className="h-full" />
              </BlurIn>
            </div>
          ))}
        </div>
      </div>
    </PanelFrame>
  )
}
