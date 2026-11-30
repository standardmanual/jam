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

/** 테이블별 읽을 열과 조건. 시험이 «유저 테이블 없음»과 «열 목록에 개인 정보 열 없음»을 확인한다. */
export const EXPORT_QUERIES = [
  { key: 'badges', table: 'badges', columns: 'id, name, type, rarity, level, family_key, image_url, sort_order', limit: 1000, filters: [['is', 'deleted_at', null], ['eq', 'is_hidden', false]] },
  { key: 'pois', table: 'poi', columns: 'id, name, latitude, longitude, category', limit: 1000, filters: [['eq', 'is_active', true]] },
  { key: 'tribes', table: 'tribes', columns: 'id, name, name_en, tagline, image_url, sort_order', limit: 50, filters: [['eq', 'is_active', true]] },
  { key: 'missions', table: 'missions', columns: 'id, title, description, mission_type, condition_json, reward_points, reward_badge_ids, image_url, starts_at, ends_at', limit: 300, filters: [] },
  // 컬렉션 탭 표지(읽기 전용 컨텐츠, 유저 정보 없음). 진행 수치는 유저 값이라 demoUser 쪽 데모 값을 쓴다
  { key: 'itemBooks', table: 'item_books', columns: 'id, name, image_url', limit: 100, filters: [['eq', 'is_active', true], ['not', 'image_url', 'is', null]] },
  { key: 'todayCards', table: 'today_cards', columns: 'id, template_type, feed_type, title, subtitle, description, cover_image_url, region_label', limit: 100, filters: [['eq', 'is_active', true]] },
]

const here = path.dirname(fileURLToPath(import.meta.url))
export const OUTPUT_PATH = path.join(here, '..', '..', 'src', 'lib', 'introCapture', 'content.json')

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
    out[q.key] = data ?? []
    console.log(`${q.table}: ${out[q.key].length}건`)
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
