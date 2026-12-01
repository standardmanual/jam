/**
 * 오픈 마디 ② 캡처 화면 props (티켓 20261201_1443)
 * 입력은 내보내기 조회 결과 모양의 고정 값이다(content.json이 없어도 통과한다).
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/introCaptureOpen.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseEmphasis } from '@/components/intro/motion/emphasis'
import { d } from '@/lib/i18n'
import { introContent, type ExportedTodayCard, type IntroContent } from '../content'
import { buildOpenRevealItems, buildOpenTodayProps } from '../buildProps'
import { buildOpenFeedCard, OPEN_FEED_CARD_ID, OPEN_REVEAL_PICKS, pickOpenFeedCard } from '../scenario'
import { CAPTURE_IDS } from '../captureMeta'

const o = d.intro.open
const RARITIES = ['common', 'rare', 'epic', 'mystic'] as const
const badge = (id: string, name: string, rarity: string, bookId: string) =>
  ({ id, name, type: 'item', rarity, level: null, family_key: null, image_url: `/${rarity}/${name}.png`, sort_order: 0, item_book_id: bookId }) as IntroContent['badges'][number]
const card = (id: string, over: Partial<ExportedTodayCard> = {}): ExportedTodayCard => ({
  id,
  template_type: 'mission_spotlight',
  feed_type: 'text_box',
  title: `카드 ${id}`,
  subtitle: null,
  description: null,
  cover_image_url: null,
  region_label: null,
  ...over,
})

const badges = OPEN_REVEAL_PICKS.flatMap((pick, i) => RARITIES.map((r) => badge(`open${i}-${r}`, o.revealBadgeNames[i], r, pick.bookId)))
const fixture: IntroContent = {
  exportedAt: null,
  badges,
  pois: [],
  tribes: [{ id: 't1', name: '실제 트라이브', name_en: null, tagline: null, image_url: null, sort_order: 0 }],
  missions: [],
  todayCards: [
    card('hero', { feed_type: 'hero_box', cover_image_url: '/cover.png' }),
    card('drop', { template_type: 'drop_alert', title: '드랍 카드' }),
    card('catch', { title: '지금 아니면 못 받는 배지', template_type: 'badge_spotlight' }),
    card(OPEN_FEED_CARD_ID, { title: '이번 시즌 최대 400P 미션', subtitle: "'전체 활동 누적 300km' — 종목 무관" }),
    card('plain', { title: '두 번째 후보' }),
  ],
}

describe('오픈 투데이의 홈 피드 카드', () => {
  it('실제 행 «이번 시즌 최대 400P 미션»을 id로 고른다', () => {
    expect(pickOpenFeedCard(fixture)?.title).toBe('이번 시즌 최대 400P 미션')
  })

  it('id 행이 없으면 표지 없는 텍스트 박스 중 «받다»·«줍다»·Mystic이 없는 첫 행을 고른다', () => {
    const without = { ...fixture, todayCards: fixture.todayCards.filter((x) => x.id !== OPEN_FEED_CARD_ID) }
    expect(pickOpenFeedCard(without)?.title).toBe('두 번째 후보')
  })

  it('id 행에 금지 단어가 있으면 다른 행으로 바꾼다', () => {
    const banned = { ...fixture, todayCards: fixture.todayCards.map((x) => (x.id === OPEN_FEED_CARD_ID ? { ...x, subtitle: '배지를 받아요' } : x)) }
    expect(pickOpenFeedCard(banned)?.title).toBe('두 번째 후보')
    const mystic = { ...fixture, todayCards: [card('m', { title: 'Mystic 배지 소개' })] }
    expect(pickOpenFeedCard(mystic)).toBeNull()
  })

  it('props는 인사·게이지·상태 띠와 카드 한 장이고 푸드트럭 카드·유저 정보가 없다', () => {
    const props = buildOpenTodayProps(fixture)
    expect(props.cards).toHaveLength(1)
    expect(props.cards[0]).toMatchObject({ title: '이번 시즌 최대 400P 미션', feed_type: 'text_box', cover_image_url: null, mission_id: null })
    expect(props.chapter).toMatchObject({ tribeName: '실제 트라이브' })
    expect(JSON.stringify(props)).not.toMatch(/푸드트럭|파트너 브랜드|user_id|email|username|mystic|받/i)
  })

  it('행이 없으면 카드를 지어내지 않고 빈 목록이다', () => {
    expect(buildOpenTodayProps({ ...fixture, todayCards: [] }).cards).toEqual([])
  })

  it('카드 값은 행의 제목·소개 글을 그대로 쓴다', () => {
    const row = card('x', { title: '제목', subtitle: '부제', description: '설명' })
    expect(buildOpenFeedCard(row)).toMatchObject({ id: 'x', title: '제목', subtitle: '부제', description: '설명', resolved_mission: null })
  })
})

describe('오픈 획득 카드 3장', () => {
  const items = buildOpenRevealItems(fixture)

  it('이름·그림·등급이 한 행에서 오고 Rare·Epic이 섞이며 Mystic·Common이 없다', () => {
    expect(items.map((i) => i.name)).toEqual([...o.revealBadgeNames])
    for (const item of items) {
      expect(item.imageUrl).toBe(`/${item.rarity}/${item.name}.png`)
      expect(item.description).toBe(o.revealDescription)
    }
    expect(new Set(items.map((i) => i.rarity))).toEqual(new Set(['rare', 'epic']))
    expect(new Set(items.map((i) => i.id)).size).toBe(3)
    expect(JSON.stringify(items)).not.toMatch(/mystic/i)
  })

  it('행을 못 찾아도 다른 배지의 그림을 끌어오지 않고 이름만 두며 id가 겹치지 않는다', () => {
    const none = buildOpenRevealItems({ ...fixture, badges: [] })
    expect(none.map((i) => i.name)).toEqual([...o.revealBadgeNames])
    expect(none.every((i) => i.imageUrl === null)).toBe(true)
    expect(new Set(none.map((i) => i.id)).size).toBe(3)
  })

  it('«받다»가 들어간 새 문구가 없다', () => {
    expect([o.receivedPhrase, o.revealDescription, ...o.revealBadgeNames].join(' ')).not.toMatch(/받/)
    expect(parseEmphasis(o.receivedPhrase).text).toBe('오늘 획득한')
  })
})

describe('내보낸 실제 컨텐츠(content.json)', () => {
  it('획득 카드 3장이 모두 실제 행(이름·그림·등급이 한 행)에서 오고 Mystic이 없다', () => {
    if (introContent.badges.length === 0) return
    const items = buildOpenRevealItems(introContent)
    for (const item of items) {
      const row = introContent.badges.find((b) => b.id === item.id)
      expect(row).toBeTruthy()
      expect(row).toMatchObject({ name: item.name, image_url: item.imageUrl, rarity: item.rarity, type: 'item' })
      expect(['rare', 'epic']).toContain(item.rarity)
    }
    expect(new Set(items.map((i) => i.rarity)).size).toBe(2)
  })

  it('투데이 카드가 «이번 시즌 최대 400P 미션» 행이다', () => {
    if (introContent.todayCards.length === 0) return
    expect(pickOpenFeedCard(introContent)?.id).toBe(OPEN_FEED_CARD_ID)
    expect(buildOpenTodayProps(introContent).cards[0].title).toBe('이번 시즌 최대 400P 미션')
  })
})

describe('오픈 캡처 설정', () => {
  const config = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts/intro-capture/targets.json'), 'utf8'))
  const target = (id: string) => config.targets.find((t: { id: string }) => t.id === id)

  it('캡처 id가 알려져 있고 targets.json에 주소가 맞게 있다', () => {
    for (const id of ['today-open', 'reveal-open-1', 'reveal-open-2', 'reveal-open-3', 'reveal-open-jam']) expect(CAPTURE_IDS as readonly string[]).toContain(id)
    expect(target('today-open').screen).toBe('today?open=1')
    expect(Object.keys(target('today-open').boxes)).toEqual(['syncButton', 'todayFeedCard'])
  })

  it('획득 카드 캡처는 같은 화면에서 방향키를 0·1·2·3번 눌러 카드 1·2·3·JAM을 만든다', () => {
    const presses = (id: string) => (target(id).steps ?? []).map((s: { press: string }) => s.press)
    expect(presses('reveal-open-1')).toEqual([])
    expect(presses('reveal-open-2')).toEqual(['ArrowRight'])
    expect(presses('reveal-open-3')).toEqual(['ArrowRight', 'ArrowRight'])
    expect(presses('reveal-open-jam')).toEqual(['ArrowRight', 'ArrowRight', 'ArrowRight'])
    for (const id of ['reveal-open-1', 'reveal-open-2', 'reveal-open-3', 'reveal-open-jam']) expect(target(id).screen).toBe('reveal?open=1')
  })

  it('캡처 스크립트가 방향키 단계를 처리한다', () => {
    expect(fs.readFileSync(path.join(process.cwd(), 'scripts/intro-capture/capture.mjs'), 'utf8')).toContain('page.keyboard.press(step.press)')
  })

  it('슬롯에 쓰는 배지 그림 파일 3장이 있다', async () => {
    const { OPEN_SLOT_IMAGES } = await import('@/components/intro/demoData')
    expect(OPEN_SLOT_IMAGES).toHaveLength(3)
    for (const src of OPEN_SLOT_IMAGES) expect(fs.existsSync(path.join(process.cwd(), 'public', src))).toBe(true)
  })
})
