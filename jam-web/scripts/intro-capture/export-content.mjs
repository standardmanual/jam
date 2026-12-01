#!/usr/bin/env node
/**
 * /intro 캡처용 프로덕션 컨텐츠 읽기 전용 내보내기 (티켓 20261130_2329 C-1)
 *
 * 실행(카리나, 메인 작업 폴더): node jam-web/scripts/intro-capture/export-content.mjs
 * 입력: jam-web/.env.local 의 NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * 출력: jam-web/src/lib/introCapture/content.json
 *
 * - SELECT만 한다. 쓰기 메서드를 쓰지 않는다(시험이 이 파일 글자를 검사한다).
 * - 컨텐츠 데이터(배지·장소·트라이브·미션·컬렉션 표지·홈 피드 카드)만, 화면에 필요한 열만 읽는다.
 *   유저 테이블(users·인벤토리·참가·완료 기록)은 읽지 않는다. 유저 쪽 값은 src/lib/introCapture/demoUser.ts의 데모 값이다.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from '../lib/loadEnv.mjs'

/** 시나리오 D·B가 쓰는 실제 값(티켓 20261201_0201 재작업). 상위 1000건 제한에 빠지지 않도록 이름·컬렉션 id로 따로 가져와 합친다 */
export const SCENARIO_CHECKIN_PLACES = ['광화문역', '서울숲역', '뚝섬역']
/** 시나리오 C(티켓 20261201_1042): 실제 레시피 «녹음 부스의 셔터 소리»와 그 재료·보상·장소. 모두 id로 읽는다 */
export const SCENARIO_C_RECIPE_ID = '6048cb5c-43e4-47e7-8e1a-a90dbd47bb58'
export const SCENARIO_C_POI_IDS = ['61f21513-81c9-4cd6-beda-8b5a443371a3', 'b0dec543-bca4-44ee-aa91-4d00e9f6422f']
/** 시나리오 A(티켓 20261201_1256): 실제 미션 «드랍하고, 픽업하고, 이어가기», 장소 «남산»·«북악산», 아이템 «종이 버스표» RARE. 모두 id로 읽는다 */
export const SCENARIO_A_MISSION_ID = 'e66f802f-dd8c-4d4f-97f2-3cd1cec2a3cf'
export const SCENARIO_A_POI_IDS = ['fa4c2e26-0179-4b3d-a1e3-4c46c91af5f5', 'f4048d0d-5980-4b65-9b68-4b67809d0a67']
export const SCENARIO_A_BADGE_ID = 'f7c3c7b2-8fb6-48fc-900c-78c68b241238'
export const SCENARIO_ITEM_BOOK_IDS = ['7ecbc840-6167-03a3-95b7-acca945951b1', '91696f3a-beb7-66f3-03c0-9398596ad56e']
const BADGE_COLUMNS = 'id, name, type, rarity, level, family_key, image_url, sort_order, item_book_id'

/** 테이블별 읽을 열과 조건. 시험이 «유저 테이블 없음»과 «열 목록에 개인 정보 열 없음»을 확인한다. */
export const EXPORT_QUERIES = [
  { key: 'badges', table: 'badges', columns: BADGE_COLUMNS, limit: 1000, filters: [['is', 'deleted_at', null], ['eq', 'is_hidden', false]] },
  // 시나리오 컬렉션 두 곳의 배지 전부(같은 이름이 등급·컬렉션마다 따로 있어 item_book_id가 필요하다)
  { key: 'scenarioItemBadges', mergeInto: 'badges', table: 'badges', columns: BADGE_COLUMNS, limit: 500, filters: [['is', 'deleted_at', null], ['eq', 'is_hidden', false], ['in', 'item_book_id', SCENARIO_ITEM_BOOK_IDS]] },
  // 시나리오 C 레시피와 칸(레시피 행·칸 행은 화면에 필요한 열만). 재료·보상 배지는 칸의 허용 배지 id와 보상 배지 id로 아래에서 따로 읽는다
  { key: 'recipes', table: 'combination_recipes', columns: 'id, name, reward_points, reward_badge_ids, grade_mode, description', limit: 1, filters: [['eq', 'id', SCENARIO_C_RECIPE_ID]] },
  { key: 'recipeSlots', table: 'combination_recipe_slots', columns: 'id, recipe_id, slot_order, badge_type, allowed_badge_ids', limit: 20, filters: [['eq', 'recipe_id', SCENARIO_C_RECIPE_ID]] },
  // 시나리오 장소의 체크인 배지
  { key: 'scenarioCheckinBadges', mergeInto: 'badges', table: 'badges', columns: BADGE_COLUMNS, limit: 50, filters: [['is', 'deleted_at', null], ['eq', 'is_hidden', false], ['eq', 'type', 'checkin'], ['in', 'name', SCENARIO_CHECKIN_PLACES]] },
  { key: 'pois', table: 'poi', columns: 'id, name, latitude, longitude, category, linked_badge_id', limit: 1000, filters: [['eq', 'is_active', true]] },
  { key: 'scenarioPois', mergeInto: 'pois', table: 'poi', columns: 'id, name, latitude, longitude, category, linked_badge_id', limit: 50, filters: [['eq', 'is_active', true], ['in', 'name', SCENARIO_CHECKIN_PLACES]] },
  { key: 'scenarioCPois', mergeInto: 'pois', table: 'poi', columns: 'id, name, latitude, longitude, category, linked_badge_id', limit: 10, filters: [['eq', 'is_active', true], ['in', 'id', SCENARIO_C_POI_IDS]] },
  // 시나리오 A: 장소 두 곳, 아이템 배지 한 행(이름·그림·등급·컬렉션이 한 행), 미션 한 행(상세 화면에 필요한 열만)
  { key: 'scenarioAPois', mergeInto: 'pois', table: 'poi', columns: 'id, name, latitude, longitude, category, linked_badge_id', limit: 10, filters: [['eq', 'is_active', true], ['in', 'id', SCENARIO_A_POI_IDS]] },
  { key: 'scenarioABadge', mergeInto: 'badges', table: 'badges', columns: BADGE_COLUMNS, limit: 5, filters: [['is', 'deleted_at', null], ['eq', 'id', SCENARIO_A_BADGE_ID]] },
  { key: 'missionDetails', table: 'missions', columns: 'id, title, description, mission_type, condition_json, condition_text, reward_points, reward_badge_ids, status_display_type, image_url, starts_at, ends_at', limit: 1, filters: [['eq', 'id', SCENARIO_A_MISSION_ID]] },
  { key: 'tribes', table: 'tribes', columns: 'id, name, name_en, tagline, image_url, sort_order', limit: 50, filters: [['eq', 'is_active', true]] },
  { key: 'missions', table: 'missions', columns: 'id, title, description, mission_type, condition_json, reward_points, reward_badge_ids, image_url, starts_at, ends_at', limit: 300, filters: [] },
  // 컬렉션 탭 표지(읽기 전용 컨텐츠, 유저 정보 없음). 진행 수치는 유저 값이라 demoUser 쪽 데모 값을 쓴다
  { key: 'itemBooks', table: 'item_books', columns: 'id, name, image_url, cover_params', limit: 100, filters: [['eq', 'is_active', true], ['not', 'image_url', 'is', null]] },
  { key: 'todayCards', table: 'today_cards', columns: 'id, template_type, feed_type, title, subtitle, description, cover_image_url, region_label', limit: 100, filters: [['eq', 'is_active', true]] },
]

const here = path.dirname(fileURLToPath(import.meta.url))
export const OUTPUT_PATH = path.join(here, '..', '..', 'src', 'lib', 'introCapture', 'content.json')

/** id가 같은 행은 한 번만 남긴다(앞선 목록 우선) */
export function mergeById(base, extra) {
  const seen = new Set(base.map((r) => r.id))
  return [...base, ...extra.filter((r) => !seen.has(r.id))]
}

/** 레시피의 보상 배지 id와 칸마다 허용된 배지 id를 모두 모은다(중복 없음) */
export function recipeBadgeIds(recipe, slots) {
  const ids = new Set(recipe?.reward_badge_ids ?? [])
  for (const slot of slots) for (const id of slot.allowed_badge_ids ?? []) ids.add(id)
  return [...ids]
}

async function run() {
  const env = loadEnv()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('jam-web/.env.local에 NEXT_PUBLIC_SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY가 있어야 해요.')
    process.exit(1)
  }
  const client = createClient(url, key, { auth: { persistSession: false } })
  const out = { exportedAt: new Date().toISOString() }
  for (const q of EXPORT_QUERIES) {
    let query = client.from(q.table).select(q.columns).limit(q.limit)
    for (const [op, ...args] of q.filters) query = query[op](...args)
    const { data, error } = await query
    if (error) {
      console.error(`${q.table} 조회 실패: ${error.message}`)
      process.exit(1)
    }
    const rows = data ?? []
    if (q.mergeInto) {
      out[q.mergeInto] = mergeById(out[q.mergeInto] ?? [], rows)
      console.log(`${q.key}: ${rows.length}건(${q.mergeInto}에 합침, 합계 ${out[q.mergeInto].length}건)`)
      continue
    }
    out[q.key] = rows
    console.log(`${q.table}: ${rows.length}건`)
  }
  // 레시피 칸의 허용 배지와 보상 배지(같은 아이템의 등급별 행)를 id로 읽어 배지 목록에 합친다
  const recipe = (out.recipes ?? [])[0]
  const materialIds = recipeBadgeIds(recipe, out.recipeSlots ?? [])
  if (materialIds.length > 0) {
    const { data, error } = await client.from('badges').select(BADGE_COLUMNS).in('id', materialIds).is('deleted_at', null)
    if (error) {
      console.error(`레시피 재료·보상 배지 조회 실패: ${error.message}`)
      process.exit(1)
    }
    out.badges = mergeById(out.badges ?? [], data ?? [])
    console.log(`레시피 재료·보상 배지: ${(data ?? []).length}건(badges에 합침, 합계 ${out.badges.length}건)`)
  }
  // 시나리오 A 미션의 달성 조건 라벨(조건 키마다 한 행). 키를 모르는 라벨은 읽지 않는다
  const conditionKeys = Object.keys((out.missionDetails ?? [])[0]?.condition_json ?? {})
  if (conditionKeys.length > 0) {
    const { data, error } = await client.from('badge_metric_labels').select('metric_key, label_ko, unit_ko').in('metric_key', conditionKeys)
    if (error) {
      console.error(`조건 라벨 조회 실패: ${error.message}`)
      process.exit(1)
    }
    out.metricLabels = data ?? []
    console.log(`badge_metric_labels: ${out.metricLabels.length}건`)
  }
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(out, null, 2) + '\n')
  console.log(`저장: ${OUTPUT_PATH}`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
