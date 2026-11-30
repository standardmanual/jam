'use client'

import type { CSSProperties } from 'react'
import Image from 'next/image'
import { d } from '@/lib/i18n'
import Button from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { LabelChip } from '@/components/ui/LabelChip'
import { ListRow } from '@/components/ui/ListRow'
import { NameCursor } from '@/components/ui/NameCursor'
import { RarityBadge } from '@/components/ui/RarityBadge'
import { Camera } from '../IntroStage'
import { EASE_OUT, PANEL_HEIGHT } from '../introConfig'
import { DEMO_FEED_IMAGES, DEMO_FEED_ROWS, DEMO_TRIBES } from '../demoData'
import { BlurIn } from '../motion/BlurIn'
import { WordSwap } from '../motion/WordSwap'
import { BadgeThumb, type SceneDefinition, type SceneProps } from './openScenes'

/**
 * 철학 마디 ③④⑤(티켓 20261130_1728). 시간축은 상위 티켓 20261130_1514 스토리보드 «철학 (15초)» 표다(마디당 5초).
 * 시각 값(색·글자 크기)은 정본 컴포넌트와 토큰 클래스가 정하고, 이 파일은 위치·크기·간격·opacity·transform·transition만 쓴다.
 */

const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }
const FILL = { position: 'absolute', inset: 0 } as const

// ── 마디 ③ (0–5초): Strava 카드가 물러나고 «새 운동 습관은» → «필요 없어요» ──
const S3_CARD_AT = 100
const S3_RECEDE_AT = 1000
const S3_RECEDE_MS = 1000
const S3_FIRST_AT = 1200
const S3_SECOND_AT = 3000
const S3_CARD_WIDTH = 300
const S3_RECEDED = { opacity: 0.25, scale: 0.92, blur: 6 }

export function PhilosophyScene3({ t: time, reduced }: SceneProps) {
  const receded = reduced || time >= S3_RECEDE_AT
  const showCard = reduced || time >= S3_CARD_AT
  const showFirst = !reduced && time >= S3_FIRST_AT && time < S3_SECOND_AT
  const showSecond = reduced || time >= S3_SECOND_AT
  return (
    <div style={FILL}>
      <div aria-hidden="true" className="flex items-center justify-center pointer-events-none" style={FILL}>
        <BlurIn show={showCard} reduced={reduced}>
          <div
            style={{
              width: S3_CARD_WIDTH,
              opacity: receded ? S3_RECEDED.opacity : 1,
              transform: `scale(${receded ? S3_RECEDED.scale : 1})`,
              filter: receded && !reduced ? `blur(${S3_RECEDED.blur}px)` : undefined,
              transition: reduced ? 'none' : `opacity ${S3_RECEDE_MS}ms ${EASE_OUT}, transform ${S3_RECEDE_MS}ms ${EASE_OUT}, filter ${S3_RECEDE_MS}ms ${EASE_OUT}`,
            }}
          >
            <Card className="flex flex-col items-start gap-3">
              <LabelChip>{d.intro.philosophy.strava.chip}</LabelChip>
              <p className="m-0 text-base font-bold break-keep">{d.intro.philosophy.strava.title}</p>
              <p className="m-0 text-sm text-muted break-keep">{d.intro.philosophy.strava.body}</p>
              <Button size="xs" tabIndex={-1} aria-hidden="true" style={{ pointerEvents: 'none' }}>
                {d.intro.philosophy.strava.button}
              </Button>
            </Card>
          </div>
        </BlurIn>
      </div>

      {/* 가운데 큰 글자: 같은 자리에서 바뀐다 */}
      <div className="flex items-center justify-center" style={FILL}>
        <div className="relative whitespace-nowrap break-keep text-3xl font-extrabold" style={bigText}>
          <BlurIn show={showFirst} reduced={reduced}>
            {d.intro.philosophy.bigNew}
          </BlurIn>
          <BlurIn show={showSecond} reduced={reduced} style={{ position: 'absolute', left: 0, top: 0 }}>
            {d.intro.philosophy.bigNone}
          </BlurIn>
        </div>
      </div>
    </div>
  )
}

// ── 마디 ④ (0–5초): 친구 활동 피드에 행이 차례로 나오고 이름표 커서가 자기 행을 가리킨다 ──
const S4_ROW_FIRST_AT = 300
const S4_ROW_STEP_MS = 300
const S4_ROW_FADE_MS = 300
const S4_ROW_RISE_PX = 10
const S4_ROW_HEIGHT = 80
const S4_PANEL_PAD = 16 // 판 안쪽 여백(p-4)
const S4_CURSOR_MS = 800
const S4_HARU_AT = 1500
const S4_MIN_AT = 1900 // 하루 뒤 0.4초
const S4_TEXT_AT = 500
const S4_CURSOR_X = 330 // 행 오른쪽 끝 빈 곳(판 좌표)
const S4_CURSOR_START_Y = 450 // 판 아래쪽 바깥
const S4_HARU_ROW = 0
const S4_MIN_ROW = 2
const S4_CURSOR_OFFSET_Y = 6 // 행 위쪽에서 화살표 끝까지
const S4_TEXT_BOX = { left: 400, width: 216 }

const rowTop = (row: number) => S4_PANEL_PAD + row * S4_ROW_HEIGHT

function FeedPanel({ time, reduced }: { time: number; reduced: boolean }) {
  return (
    <div
      data-page-base=""
      aria-hidden="true"
      className="overflow-hidden rounded-2xl p-4"
      style={{ width: '100%', height: PANEL_HEIGHT, background: 'var(--background)' }}
    >
      <Card style={{ padding: 0 }}>
        <div className="px-4">
          {d.intro.philosophy.feedRows.map((row, i) => {
            const shown = reduced || time >= S4_ROW_FIRST_AT + i * S4_ROW_STEP_MS
            return (
              <div
                key={row.id}
                style={{
                  height: S4_ROW_HEIGHT,
                  opacity: shown ? 1 : 0,
                  transform: `translateY(${shown ? 0 : -S4_ROW_RISE_PX}px)`,
                  transition: reduced ? 'none' : `opacity ${S4_ROW_FADE_MS}ms ${EASE_OUT}, transform ${S4_ROW_FADE_MS}ms ${EASE_OUT}`,
                }}
              >
                <ListRow
                  tone="flat"
                  separator={i < DEMO_FEED_ROWS.length - 1}
                  lead={<BadgeThumb src={DEMO_FEED_IMAGES[i]} size={48} />}
                  title={row.text}
                  chips={row.rarity ? <RarityBadge rarity={row.rarity} size="row" /> : undefined}
                />
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}

function Cursor({ tone, name, row, departAt, time, reduced }: { tone: 'blue' | 'purple'; name: string; row: number; departAt: number; time: number; reduced: boolean }) {
  const arrived = reduced || time >= departAt
  const y = arrived ? rowTop(row) + S4_CURSOR_OFFSET_Y : S4_CURSOR_START_Y
  return (
    <div
      className="absolute left-0 top-0 pointer-events-none"
      style={{
        transform: `translate(${S4_CURSOR_X}px, ${y}px)`,
        transition: reduced ? 'none' : `transform ${S4_CURSOR_MS}ms ${EASE_OUT}`,
      }}
    >
      <NameCursor tone={tone} name={name} />
    </div>
  )
}

export function PhilosophyScene4({ t: time, reduced }: SceneProps) {
  return (
    <div style={FILL}>
      <Camera distance="mid" reduced={reduced}>
        <FeedPanel time={time} reduced={reduced} />
        <Cursor tone="blue" name={d.intro.philosophy.people.haru} row={S4_HARU_ROW} departAt={S4_HARU_AT} time={time} reduced={reduced} />
        <Cursor tone="purple" name={d.intro.philosophy.people.min} row={S4_MIN_ROW} departAt={S4_MIN_AT} time={time} reduced={reduced} />
      </Camera>

      {/* 오른쪽 큰 글자: 판 밖 무대 영역 */}
      <BlurIn
        show={reduced || time >= S4_TEXT_AT}
        reduced={reduced}
        className="flex items-center text-2xl font-extrabold break-keep"
        style={{ ...bigText, position: 'absolute', top: 0, bottom: 0, ...S4_TEXT_BOX }}
      >
        {d.intro.philosophy.bigTogether}
      </BlurIn>
    </div>
  )
}

// ── 마디 ⑤ (0–5초): 트라이브 카드 5장이 펼쳐지고 하나씩 밝아진다 ──
const S5_SPREAD_MS = 800
const S5_TEXT_AT = 800
const S5_SWAP_AT = 1600
const S5_SWAP_MS = 600
const S5_LIT_FADE_MS = 300
const S5_DIM = 0.35
const S5_CARD_W = 122
const S5_CARD_H = 200
const S5_GAP = 4
const S5_TOP = 152
const S5_FAN_DEG = 12
const S5_CARD_PAD = 8
const S5_IMAGE = 48
const S5_TEXT_TOP = 20
const S5_NAME_TOP = 74

export function PhilosophyScene5({ t: time, reduced }: SceneProps) {
  const spread = reduced || time >= 50
  const count = DEMO_TRIBES.length
  const rowWidth = count * S5_CARD_W + (count - 1) * S5_GAP
  const names = DEMO_TRIBES.map((tribe) => tribe.name)
  return (
    <div style={FILL}>
      {/* 위쪽 큰 글자 */}
      <BlurIn
        show={reduced || time >= S5_TEXT_AT}
        reduced={reduced}
        className="flex justify-center text-3xl font-extrabold whitespace-nowrap break-keep"
        style={{ ...bigText, position: 'absolute', left: 0, right: 0, top: S5_TEXT_TOP }}
      >
        {d.intro.philosophy.bigTribes}
      </BlurIn>
      {!reduced && (
        <div
          className="flex justify-center text-2xl font-bold whitespace-nowrap break-keep"
          style={{ ...bigText, position: 'absolute', left: 0, right: 0, top: S5_NAME_TOP }}
        >
          <WordSwap words={names} elapsedMs={time - S5_SWAP_AT} intervalMs={S5_SWAP_MS} reduced={reduced} />
        </div>
      )}

      {/* 카드 5장: 가운데 한 점에서 부채꼴로 펼친다 */}
      <div aria-hidden="true" className="pointer-events-none" style={{ position: 'absolute', left: '50%', top: S5_TOP, width: rowWidth, marginLeft: -rowWidth / 2, height: S5_CARD_H }}>
        {DEMO_TRIBES.map((tribe, i) => {
          const lit = reduced || time >= S5_SWAP_AT + i * S5_SWAP_MS
          const toCenter = ((count - 1) / 2 - i) * (S5_CARD_W + S5_GAP)
          const fan = (i - (count - 1) / 2) * S5_FAN_DEG
          return (
            <div
              key={tribe.id}
              style={{
                position: 'absolute',
                top: 0,
                left: i * (S5_CARD_W + S5_GAP),
                width: S5_CARD_W,
                height: S5_CARD_H,
                transformOrigin: '50% 100%',
                transform: spread ? 'translateX(0) rotate(0deg)' : `translateX(${toCenter}px) rotate(${fan}deg)`,
                opacity: lit ? 1 : S5_DIM,
                transition: reduced ? 'none' : `transform ${S5_SPREAD_MS}ms ${EASE_OUT}, opacity ${S5_LIT_FADE_MS}ms ${EASE_OUT}`,
              }}
            >
              <Card className="flex flex-col gap-1 overflow-hidden" style={{ height: '100%', padding: S5_CARD_PAD }}>
                <Image src={tribe.imageSrc} alt="" width={S5_IMAGE} height={S5_IMAGE} unoptimized className="rounded-2xl object-cover shrink-0" style={{ width: S5_IMAGE, height: S5_IMAGE }} />
                <span className="block text-base font-bold break-keep wrap-break-word">{tribe.name}</span>
                <span className="block text-sm text-muted text-balance break-keep wrap-break-word line-clamp-4">{tribe.tagline}</span>
              </Card>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** 마디 ③ 5초 + ④ 5초 + ⑤ 5초 */
export const PHILOSOPHY_SCENES: readonly SceneDefinition[] = [
  { id: 'philosophy-1', chapterId: 'philosophy', durationMs: 5000, Component: PhilosophyScene3 },
  { id: 'philosophy-2', chapterId: 'philosophy', durationMs: 5000, Component: PhilosophyScene4 },
  { id: 'philosophy-3', chapterId: 'philosophy', durationMs: 5000, Component: PhilosophyScene5 },
]
