'use client'

import type { ComponentType, CSSProperties } from 'react'
import Image from 'next/image'
import { d, t } from '@/lib/i18n'
import Button from '@/components/ui/Button'
import ChapterGaugeCard from '@/components/ui/ChapterGaugeCard'
import { TabBarStatic } from '@/components/ui/TabBar'
import { TopNavBar } from '@/components/ui/TopNavBar'
import { BadgeRevealCarousel } from '@/components/ui/BadgeRevealCarousel'
import { Camera } from '../IntroStage'
import { EASE_OUT, PANEL_HEIGHT } from '../introConfig'
import { DEMO_CHAPTER, DEMO_JAM, DEMO_REVEAL_ITEMS, DEMO_SLOT_IMAGES } from '../demoData'
import { BlurIn } from '../motion/BlurIn'
import { ImageSlot } from '../motion/ImageSlot'
import { TapDot } from '../motion/TapDot'
import { TypeText } from '../motion/TypeText'
import { WordSwap } from '../motion/WordSwap'

/**
 * 오픈 마디 ①②(티켓 20261130_1518). 시간축은 상위 티켓 20261130_1514 스토리보드 «오픈 (14초)» 표다.
 * 장면은 마디 안 경과 시간(`t`, ms)만 받아 그 시각의 모습을 그린다. 시간을 세는 곳은 useScenePlayer 한 곳이다.
 */
export interface SceneProps {
  /** 마디가 시작된 뒤 지난 시간(ms) */
  t: number
  reduced: boolean
}

// ── 마디 ① (스토리보드 0–7초) ──────────────────────────────────────────────
const TABBAR_FOCUS_AT = 300 // 투데이 아이콘만 남기 시작
const TABBAR_OUT_AT = 1500 // 탭바가 빠지고 글자가 시작
const PHRASE_WORDS_AT = 2000 // «하던 대로» 타자가 끝나고 뒤 단어가 나온다
const AFTER_PHRASE_AT = 5000 // 글자가 왼쪽으로 밀리고 오른쪽 문장이 나온다
const SHIFT_PX = 100 // 오른쪽 문장이 들어올 만큼 밀리는 거리(무대 px)
const TABBAR_WIDTH = 388 // 탭바 최대 폭(--floating-bar-max-width)과 같다
const TABBAR_ZOOM = 1.5
const TABBAR_ACTIVE_OFFSET = 151 // 탭바 가운데에서 투데이 칸 가운데까지 거리(무대 px). 확대할 때 이만큼 옮겨 투데이가 가운데에 오게 한다

const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }

function SyncPill() {
  return (
    <Button size="sm" tabIndex={-1} aria-hidden="true" style={{ pointerEvents: 'none', minHeight: 36 }}>
      {d.today.syncButton}
    </Button>
  )
}

export function OpenScene1({ t: time, reduced }: SceneProps) {
  const shifted = time >= AFTER_PHRASE_AT
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* 확대: 탭바에서 투데이만 남고 커진다 */}
      <BlurIn
        show={time < TABBAR_OUT_AT}
        reduced={reduced}
        style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <div
          style={{
            width: TABBAR_WIDTH,
            display: 'flex',
            justifyContent: 'center',
            transform: time >= TABBAR_FOCUS_AT ? `translateX(${TABBAR_ACTIVE_OFFSET * TABBAR_ZOOM}px) scale(${TABBAR_ZOOM})` : 'none',
            transition: reduced ? 'none' : `transform 1000ms ${EASE_OUT}`,
          }}
        >
          <TabBarStatic activeHref="/" onlyActive={time >= TABBAR_FOCUS_AT} />
        </div>
      </BlurIn>

      {/* 타자·교체·슬롯: «하던 대로 [달리고]» → «끝나면 [동기화 알약]» */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div
          className="relative whitespace-nowrap break-keep text-3xl font-extrabold"
          style={{
            ...bigText,
            transform: `translateX(${shifted ? -SHIFT_PX : 0}px)`,
            transition: reduced ? 'none' : `transform 700ms ${EASE_OUT}`,
          }}
        >
          <TypeText text={`${d.intro.open.fixedPhrase} `} elapsedMs={time - TABBAR_OUT_AT} reduced={reduced} />
          <WordSwap words={d.intro.open.words} elapsedMs={time - PHRASE_WORDS_AT} reduced={reduced} />
          <BlurIn
            show={shifted}
            reduced={reduced}
            className="flex items-center"
            style={{ position: 'absolute', left: '100%', top: 0, bottom: 0, marginLeft: 24, gap: 12 }}
          >
            <span>{d.intro.open.afterPhrase}</span>
            <ImageSlot frames={[<SyncPill key="sync" />]} elapsedMs={time - AFTER_PHRASE_AT} size={40} width={92} reduced={reduced} />
          </BlurIn>
        </div>
      </div>
    </div>
  )
}

// ── 마디 ② (스토리보드 7–14초) ─────────────────────────────────────────────
const PANEL_RISE_AT = 100
const DOT_AT = 1500 // 손가락 점이 나타나 동기화 알약으로 이동
const DOT_MOVE_MS = 1000
const DOT_OUT_AT = 3500
const CAROUSEL_AT = 3000 // 누른 결과: 획득 캐러셀
const CARD_FIRST_AT = 3200
const CARD_STEP_MS = 800
const PILL_POINT = { x: 322, y: 28 } // 판 좌표(430px 폭 기준) 동기화 알약 가운데
const DOT_START = { x: 330, y: 220 }
const CAROUSEL_BOX = { left: 24, top: 10, width: 352, height: 340 } // 중경에서 판이 차지하는 무대 영역

function TodayPanel() {
  const label = t(d.chapterGauge.ariaLabel, { chapterNo: DEMO_CHAPTER.chapterNo, tribeName: DEMO_CHAPTER.tribeName })
  const trackLabel = t(d.chapterGauge.trackAriaLabel, { filled: DEMO_CHAPTER.filled, required: DEMO_CHAPTER.required })
  return (
    <div
      data-page-base=""
      className="overflow-hidden rounded-2xl"
      style={{ width: '100%', height: PANEL_HEIGHT, background: 'var(--background)', '--topnav-safe-top': '0px' } as CSSProperties}
    >
      <TopNavBar
        showBack={false}
        logo={<span aria-hidden="true" className="jam-logo-mark block h-6 bg-foreground-on-page" />}
        centerSlot={<SyncPill />}
        headerStyle={{ position: 'relative' }}
      />
      <p className="m-0 p-4 text-xl font-extrabold break-keep" style={{ color: 'var(--foreground-on-page)' }}>
        {d.intro.open.greeting}
      </p>
      <div className="p-4">
        <ChapterGaugeCard
          tribeName={DEMO_CHAPTER.tribeName}
          chapterNo={DEMO_CHAPTER.chapterNo}
          chapterLabel={d.chapterGauge.label}
          filled={DEMO_CHAPTER.filled}
          required={DEMO_CHAPTER.required}
          ariaLabel={label}
          trackAriaLabel={trackLabel}
        />
      </div>
    </div>
  )
}

export function BadgeThumb({ src, size }: { src: string; size: number }) {
  return <Image src={src} alt="" width={size} height={size} unoptimized style={{ width: size, height: size, objectFit: 'contain' }} />
}

export function OpenScene2({ t: time, reduced }: SceneProps) {
  const risen = time >= PANEL_RISE_AT
  // 배지 카드 3장 다음 네 번째(마지막)가 JAM 카드다
  const cardIndex = Math.max(0, Math.min(DEMO_REVEAL_ITEMS.length, Math.floor((time - CARD_FIRST_AT) / CARD_STEP_MS)))
  const showResult = time >= CAROUSEL_AT
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* 상승: 투데이 판이 아래에서 올라온다(중경) */}
      <Camera distance="mid" reduced={reduced}>
        <div
          style={{
            transform: `translateY(${risen ? 0 : PANEL_HEIGHT / 2}px)`,
            opacity: risen ? 1 : 0,
            transition: reduced ? 'none' : `transform 900ms ${EASE_OUT}, opacity 400ms ${EASE_OUT}`,
          }}
        >
          <TodayPanel />
        </div>
        {/* 누름: 손가락 점이 동기화 알약으로 이동해 누른다 */}
        <TapDot
          elapsedMs={time >= DOT_OUT_AT ? -1 : time - DOT_AT}
          from={DOT_START}
          to={PILL_POINT}
          moveMs={DOT_MOVE_MS}
          reduced={reduced}
        />
      </Camera>

      {/* 결과: 판 영역 위 획득 캐러셀(판 안 표시 변형). 카드가 차례로 넘어가고 마지막이 JAM 카드다 */}
      <div style={{ position: 'absolute', ...CAROUSEL_BOX }}>
        <BlurIn show={showResult} reduced={reduced} style={{ position: 'relative', width: '100%', height: '100%' }}>
          <BadgeRevealCarousel
            open
            contained
            index={cardIndex}
            items={DEMO_REVEAL_ITEMS}
            jam={DEMO_JAM}
            cardWidth={200}
            className="rounded-2xl"
            style={{ background: 'var(--backdrop)' }}
          />
        </BlurIn>
      </div>

      {/* 오른쪽 약 40%: «오늘 받은 [배지 그림 슬롯]», 왼쪽 정렬 */}
      <BlurIn
        show={showResult}
        reduced={reduced}
        className="flex items-center text-2xl font-extrabold whitespace-nowrap break-keep"
        style={{ ...bigText, position: 'absolute', left: 400, top: 0, bottom: 0, gap: 10 }}
      >
        <span>{d.intro.open.receivedPhrase}</span>
        <ImageSlot
          frames={DEMO_SLOT_IMAGES.map((src) => (
            <BadgeThumb key={src} src={src} size={40} />
          ))}
          elapsedMs={time - CAROUSEL_AT}
          size={44}
          reduced={reduced}
        />
      </BlurIn>
    </div>
  )
}

export interface SceneDefinition {
  id: string
  chapterId: 'open' | 'philosophy' | 'menu' | 'scenario'
  durationMs: number
  Component: ComponentType<SceneProps>
}

/** 마디 ① 7초 + 마디 ② 7초 */
export const OPEN_SCENES: readonly SceneDefinition[] = [
  { id: 'open-1', chapterId: 'open', durationMs: 7000, Component: OpenScene1 },
  { id: 'open-2', chapterId: 'open', durationMs: 7000, Component: OpenScene2 },
]
