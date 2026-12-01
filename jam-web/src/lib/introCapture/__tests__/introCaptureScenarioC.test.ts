/**
 * 시나리오 C 캡처 화면 props (티켓 20261201_1042)
 * 입력은 내보내기 조회 결과 모양의 고정 값이다(content.json이 없어도 통과한다).
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/introCaptureScenarioC.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import type { IntroContent } from '../content'
import { buildCombineProps, buildCombineResultItems, buildPoiCardProps, buildRevealItems, COMBINE_FILLED_STEPS } from '../buildProps'
import { SCENARIO_C_BOOK_ID, SCENARIO_C_POI_IDS, SCENARIO_C_RECIPE_ID } from '../scenario'
import { recipeBadgeIds } from '../../../../scripts/intro-capture/export-content.mjs'

const c = d.intro.scenarioC
const RARITIES = ['common', 'rare', 'epic', 'mystic'] as const
const badge = (id: string, name: string, rarity: string, bookId: string) =>
  ({ id, name, type: 'item', rarity, level: null, family_key: null, image_url: `/${rarity}/${name}.png`, sort_order: 0, item_book_id: bookId }) as IntroContent['badges'][number]

const materialBadges = c.materials.flatMap((name, i) => RARITIES.map((r) => badge(`m${i}-${r}`, name, r, SCENARIO_C_BOOK_ID)))
const rewardBadges = RARITIES.map((r) => badge(`reward-${r}`, c.reward, r, 'film-book'))
const fixture: IntroContent = {
  exportedAt: null,
  recipes: [{ id: SCENARIO_C_RECIPE_ID, name: c.recipeName, reward_points: c.rewardPoints, reward_badge_ids: rewardBadges.map((b) => b.id), grade_mode: 'follow_materials', description: null }],
  recipeSlots: c.materials.map((_, i) => ({ id: `slot-${i}`, recipe_id: SCENARIO_C_RECIPE_ID, slot_order: i, badge_type: 'item', allowed_badge_ids: RARITIES.map((r) => `m${i}-${r}`) })),
  badges: [...materialBadges, ...rewardBadges],
  pois: [
    { id: 'other-hapjeong', name: c.places[0].name, latitude: 1, longitude: 1, category: 'train_subway' },
    { id: SCENARIO_C_POI_IDS[0], name: c.places[0].name, latitude: 37.549, longitude: 126.914, category: 'train_subway' },
    { id: SCENARIO_C_POI_IDS[1], name: c.places[1].name, latitude: 37.557, longitude: 126.925, category: 'train_subway' },
  ],
  tribes: [],
  missions: [],
  todayCards: [],
}

describe('믹스 화면 props', () => {
  const props = buildCombineProps(fixture)
  const recipe = props.publicRecipes[0]

  it('레시피 이름·포인트·칸 순서가 실제 행과 같고 칸이 5개다', () => {
    expect(recipe.name).toBe(c.recipeName)
    expect(recipe.reward_points).toBe(50)
    expect(recipe.slots.map((s) => s.candidates[0].name)).toEqual([...c.materials])
  })

  it('재료·보상은 RARE 행만이고 이름·그림이 한 행에서 오며 Mystic이 없다', () => {
    const all = [...recipe.slots.flatMap((s) => s.candidates), ...recipe.rewardBadges]
    expect(all.length).toBe(6)
    for (const b of all) {
      expect(b.rarity).toBe('rare')
      expect(b.image_url).toBe(`/rare/${b.name}.png`)
    }
    expect(JSON.stringify(props)).not.toMatch(/mystic/i)
  })

  it('가방에는 칸마다 RARE 재료 하나가 있고 유저 정보가 없다', () => {
    expect(props.items.map((i) => i.badge.name)).toEqual([...c.materials])
    expect(JSON.stringify(props)).not.toMatch(/user_id|email|username/)
    expect(props.pendingCount).toBe(0)
  })

  it('레시피 행이 없으면 던지지 않고 빈 목록이다', () => {
    expect(buildCombineProps({ ...fixture, recipes: [] }).publicRecipes).toEqual([])
  })

  it('결과 연출은 보상 RARE 배지 한 장이다', () => {
    const items = buildCombineResultItems(fixture)
    expect(items.map((i) => [i.name, i.rarity, i.imageUrl])).toEqual([[c.reward, 'rare', `/rare/${c.reward}.png`]])
  })
})

describe('획득 연출·장소 카드', () => {
  it('동기화 획득 연출은 USB 메모리 RARE 행의 이름·그림·등급이고 트라이브 값이 없다', () => {
    const [item] = buildRevealItems(fixture, c.syncBadge.name, c.syncBadge.description, { bookId: SCENARIO_C_BOOK_ID, name: c.syncBadge.name, rarities: ['rare'] })
    expect([item.name, item.imageUrl, item.rarity]).toEqual(['USB 메모리', '/rare/USB 메모리.png', 'rare'])
    expect(JSON.stringify(item)).not.toMatch(/트라이브|tribe/i)
  })

  it('장소 카드는 id로 고른 행이고 드랍은 장소마다 지정한 재료 RARE 행이다', () => {
    c.places.forEach((place, i) => {
      const pieces = place.pieces.map((name) => ({ name, bookId: SCENARIO_C_BOOK_ID, rarities: ['rare'] as const }))
      const card = buildPoiCardProps(fixture, place.name, pieces, undefined, SCENARIO_C_POI_IDS[i])
      expect(card.poi.id).toBe(SCENARIO_C_POI_IDS[i])
      expect(card.drops.map((x) => x.badge_name)).toEqual([...place.pieces])
      expect(card.drops.every((x) => x.badge_rarity === 'rare' && x.badge_image_url === `/rare/${x.badge_name}.png`)).toBe(true)
    })
  })

  it('재료 다섯 개가 두 장소에 나뉘고 USB 메모리는 동기화다(다섯 모두 한 번씩)', () => {
    const all = [c.syncBadge.name, ...c.places.flatMap((p) => p.pieces)]
    expect([...all].sort()).toEqual([...c.materials].sort())
  })
})

describe('내보내기·캡처 설정', () => {
  const config = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts/intro-capture/targets.json'), 'utf8'))
  it('레시피 칸의 허용 배지와 보상 배지 id를 중복 없이 모은다', () => {
    const ids = recipeBadgeIds({ reward_badge_ids: ['a', 'b'] }, [{ allowed_badge_ids: ['b', 'c'] }, { allowed_badge_ids: ['d'] }])
    expect(ids.sort()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('믹스 캡처의 클릭 단계 수가 꽂힌 칸 수와 같고 재료 순서를 따른다', () => {
    for (const n of COMBINE_FILLED_STEPS) {
      const t = config.targets.find((x: { id: string }) => x.id === `combine-${n}`)
      expect(t.screen).toBe(`combine?filled=${n}`)
      const clicks = (t.steps ?? []).map((st: { click: string }) => st.click)
      expect(clicks).toEqual(c.materials.slice(0, n).map((m) => `button[aria-label='${m} 추가']`))
    }
  })
})
