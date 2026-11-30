import type { SyntheticEvent } from 'react'
import { d } from '@/lib/i18n'
import Button from '@/components/ui/Button'
import { EASE_OUT } from '../introConfig'

export interface ChapterNavItem {
  id: string
  label: string
  /** 지금 재생 중인 챕터 */
  current: boolean
  /** 아직 만들어지지 않은 챕터는 false(비활성으로 보인다) */
  enabled: boolean
}

interface ControlsOverlayProps {
  /** 조작 장치(탭하면 3초) */
  visible: boolean
  playing: boolean
  onTogglePlay: () => void
  chapters: readonly ChapterNavItem[]
  onChapter: (id: string) => void
  /** 위치 표시(마디를 넘길 때 1초). 예: «오픈 · 1/2» */
  positionLabel: string
  positionVisible: boolean
  reduced: boolean
}

const MIN_TOUCH_PX = 44

/**
 * 조작 장치와 위치 표시(티켓 20261130_1518). 평소에는 없고, 보이지 않는 동안에는 눌리지도 않는다.
 * 일시정지·재생과 챕터 이동은 정본 Button으로 그린다(정본 IconButton에 일시정지·재생 아이콘이 없어서다). 상시 진행 막대는 두지 않는다.
 */
export default function ControlsOverlay({
  visible,
  playing,
  onTogglePlay,
  chapters,
  onChapter,
  positionLabel,
  positionVisible,
  reduced,
}: ControlsOverlayProps) {
  const fade = reduced ? 'none' : `opacity 250ms ${EASE_OUT}`
  // 버튼을 누르는 포인터 이벤트가 무대 핸들러(탭 → 조작 장치 표시 타이머 갱신, 쓸기 판정)로 올라가지 않게 막는다
  const stop = (e: SyntheticEvent) => e.stopPropagation()
  return (
    <>
      <p
        aria-hidden="true"
        className="m-0 text-xs"
        style={{
          position: 'absolute',
          top: 'calc(12px + env(safe-area-inset-top))',
          left: 0,
          right: 0,
          textAlign: 'center',
          color: 'var(--muted-on-page)',
          opacity: positionVisible ? 1 : 0,
          transition: fade,
          pointerEvents: 'none',
        }}
      >
        {positionLabel}
      </p>
      <div
        onPointerDown={stop}
        onPointerUp={stop}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 'calc(12px + env(safe-area-inset-bottom))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          paddingInline: 16,
          opacity: visible ? 1 : 0,
          transition: fade,
          pointerEvents: visible ? 'auto' : 'none',
        }}
      >
        <div role="group" aria-label={d.intro.controls.chapterNav} className="flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="dim"
            size="sm"
            onClick={onTogglePlay}
            tabIndex={visible ? 0 : -1}
            style={{ minHeight: MIN_TOUCH_PX, minWidth: MIN_TOUCH_PX }}
          >
            {playing ? d.intro.controls.pause : d.intro.controls.play}
          </Button>
          {chapters.map((chapter) => (
            <Button
              key={chapter.id}
              variant={chapter.current ? 'primary' : 'dim'}
              size="sm"
              disabled={!chapter.enabled}
              aria-current={chapter.current ? 'true' : undefined}
              tabIndex={visible ? 0 : -1}
              onClick={() => onChapter(chapter.id)}
              style={{ minHeight: MIN_TOUCH_PX, minWidth: MIN_TOUCH_PX }}
            >
              {chapter.label}
            </Button>
          ))}
        </div>
        <span className="whitespace-nowrap text-xs" style={{ color: 'var(--muted-on-page)' }}>
          {d.intro.controls.soundOff}
        </span>
      </div>
    </>
  )
}
