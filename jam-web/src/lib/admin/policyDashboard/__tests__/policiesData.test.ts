import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { AMBIENT_DROP_EXCLUSION_WINDOW_MAX_MINUTES } from '@/lib/ambient-drop/schedule'
import { SERVICE_JAM_DEFAULT_AMOUNTS, SERVICE_JAM_DEFAULT_CAPS } from '@/lib/admin/balance/serviceJam'
import { CHAPTER_DEFAULT_REQUIRED_JAM } from '@/lib/admin/balance/chapter'
import { CHAPTER_REWARD_DEFAULT_COUNTS, CHAPTER_REWARD_DEFAULT_POLICY } from '@/lib/admin/balance/chapterReward'
import { BALANCE_SECTIONS } from '@/lib/admin/balance/sections'
import { INVENTORY_LOW_FREE_SLOTS, METRIC_SPECS, REACH_HORIZONS } from '@/lib/admin/balanceDashboard/targets'
import { POLICIES_DATA } from '../policiesData'

describe('POLICIES_DATA 카탈로그 정합성 검사 (티켓 20261022_1631)', () => {
  it('19개 장 전체가 누락 없이 최소 1개 이상의 정책을 포함한다', () => {
    const chapters = new Set(POLICIES_DATA.map((p) => p.chapter))
    for (let c = 1; c <= 19; c += 1) {
      expect(chapters.has(c), `${c}장이 카탈로그에 존재해야 합니다`).toBe(true)
    }
  })

  it('모든 정책의 id는 고유하며 공백이 없다', () => {
    const ids = new Set<string>()
    for (const p of POLICIES_DATA) {
      expect(p.id.trim()).toBe(p.id)
      expect(ids.has(p.id), `중복 id 발견: ${p.id}`).toBe(false)
      ids.add(p.id)
    }
  })

  it('모든 정책은 제목, 설명, 유저 경험, 근거 문서를 갖추고 있다', () => {
    for (const p of POLICIES_DATA) {
      expect(p.title.length).toBeGreaterThan(2)
      expect(p.currentSpec.length).toBeGreaterThan(2)
      expect(p.userExperience.length).toBeGreaterThan(5)
      expect(p.basisDoc.length).toBeGreaterThan(2)
    }
  })

  it('설정 화면에서 바꾸는(admin_link) 항목은 링크를 갖고, 직접 저장 설정은 어디에도 없다', () => {
    const linked = POLICIES_DATA.filter((p) => p.type === 'admin_link')
    expect(linked.length).toBeGreaterThan(5)

    for (const p of linked) {
      expect(p.adminLink, `${p.id}에 adminLink가 있어야 합니다`).toBeDefined()
      expect(p.adminLink?.href.startsWith('/admin/'), `${p.id}의 링크는 어드민 화면이어야 합니다`).toBe(true)
    }

    // 직접 저장하던 시절의 칸(editableConfig)과 옛 유형 이름은 남아 있지 않다
    for (const p of POLICIES_DATA) {
      expect('editableConfig' in p, `${p.id}에 editableConfig가 남아 있습니다`).toBe(false)
      expect(p.type as string).not.toBe('db_editable')
    }
  })

  it('adminLink는 admin_link 유형에만 있고, 읽어 보여 줄 칸(liveField)은 DB 칸과 같다', () => {
    for (const p of POLICIES_DATA) {
      if (p.type !== 'admin_link') {
        expect(p.adminLink, `${p.id}는 admin_link가 아니므로 adminLink가 없어야 합니다`).toBeUndefined()
        continue
      }
      if (p.adminLink?.liveField !== undefined) {
        expect(p.adminLink.liveField, `${p.id}의 liveField는 dbColumn과 같아야 합니다`).toBe(p.dbColumn)
      }
    }
  })

  it('밸런스 설정에 구역이 있는 항목은 해당 구역 링크(/admin/balance#구역)로 이어진다', () => {
    const hrefOf = (id: string) => POLICIES_DATA.find((p) => p.id === id)?.adminLink?.href

    // 잼 구역(강도 배율 3칸, 경보 기준 2칸)
    for (const id of [
      'ch4-intensity-light',
      'ch4-intensity-normal',
      'ch4-intensity-hard',
      'ch4-mass-earn-multiplier',
      'ch4-mass-earn-no-history',
    ]) {
      expect(hrefOf(id), id).toBe('/admin/balance#jam')
    }
    // 컬렉션과 믹스 구역
    expect(hrefOf('ch8-mix-fail-reward')).toBe('/admin/balance#collection')
    expect(hrefOf('ch8-collection-rewards')).toBe('/admin/balance#collection')
    // 잠긴 아이템 배지 구역
    expect(hrefOf('ch7-locked-min-requirements')).toBe('/admin/balance#locked')
    // 챕터 구역
    expect(hrefOf('ch5-costs-by-chapter')).toBe('/admin/balance#chapter')
    // 서비스 활동 잼 구역
    expect(hrefOf('ch4-service-jam')).toBe('/admin/balance#servicejam')
    expect(hrefOf('ch7-locked-open-score')).toBe('/admin/balance#servicejam')
    // 인벤토리 구역(옛 «인벤토리 최대치» 화면은 없앴다, 티켓 20261022_1134)
    expect(hrefOf('ch8-inventory-max-slots')).toBe('/admin/balance#inventory')
  })

  it('어뷰징 기준값 카드 10개는 모두 어뷰징 구역(/admin/balance#abusing)으로 이어진다. 옛 «정책 설정» 탭은 없앴다 (티켓 20261022_1134 2회)', () => {
    const abusing = POLICIES_DATA.filter((p) => p.dbTable === 'abusing_policy')
    expect(abusing.length).toBe(10)
    for (const p of abusing) {
      expect(p.adminLink?.href, p.id).toBe('/admin/balance#abusing')
    }
    // 이용 정지·장소 블록 화면(/admin/abusing)은 기준값 화면이 아니라 카드가 가리키지 않는다
    expect(POLICIES_DATA.filter((p) => p.adminLink?.href === '/admin/abusing')).toEqual([])
  })

  it('배지 포인트 일괄 값 카드는 14장에 있고 배지와 포인트 구역(/admin/balance#badgepoints)으로 이어진다 (티켓 20261022_1135)', () => {
    const card = POLICIES_DATA.find((p) => p.id === 'ch14-badge-point-defaults')
    expect(card).toBeDefined()
    expect(card?.chapter).toBe(14)
    expect(card?.type).toBe('admin_link')
    expect(card?.dbTable).toBe('badge_point_policy')
    expect(card?.adminLink?.href).toBe('/admin/balance#badgepoints')
    // 칸이 다섯이라 한 칸만 읽어 보이지 않는다
    expect(card?.adminLink?.liveField).toBeUndefined()
    // 값 문구: 일괄 값 5개와 숨김 0, 기존 배지가 바뀌지 않는다는 것, 온보딩 배지 예외
    for (const text of ['Common 10pt', 'Rare 20pt', 'Epic 50pt', 'Mystic 100pt', '레벨형 레벨마다 10pt', '숨김 배지 0pt']) {
      expect(card?.currentSpec, text).toContain(text)
    }
    expect(card?.currentSpec).toContain('이미 있는 배지의 포인트는 바뀌지 않음')
    expect(card?.currentSpec).toContain('온보딩 완료 배지 «JAM!»')
    expect(card?.currentSpec).toContain('100pt로 따로 정해져 있음')
  })

  it('옛 인벤토리 화면 주소(/admin/inventory-policy)를 가리키는 카드가 없다', () => {
    expect(POLICIES_DATA.filter((p) => p.adminLink?.href.startsWith('/admin/inventory-policy'))).toEqual([])
  })

  it('시스템 드랍 카드 3개는 모두 시스템 드랍 구역(/admin/balance#ambient)으로 이어진다. 옛 화면(/admin/ambient-drop)은 가리키지 않는다 (티켓 20261022_1134 3회)', () => {
    const ambient = POLICIES_DATA.filter((p) => p.dbTable === 'ambient_drop_config')
    expect(ambient.map((p) => p.id).sort()).toEqual(['ch9-ambient-exclusion-window', 'ch9-ambient-poi-cap', 'ch9-ambient-schedule-hour'])
    for (const p of ambient) {
      expect(p.adminLink?.href, p.id).toBe('/admin/balance#ambient')
    }
    expect(POLICIES_DATA.filter((p) => p.adminLink?.href.startsWith('/admin/ambient-drop'))).toEqual([])
  })

  it('설정 화면 링크가 있는 카드는 모두 밸런스 설정 구역으로 이어진다(옛 화면 링크가 하나도 남지 않아 화면의 링크 글자 분기를 지웠다)', () => {
    const linked = POLICIES_DATA.filter((p) => p.type === 'admin_link')
    expect(linked.length).toBeGreaterThan(5)
    for (const p of linked) {
      expect(p.adminLink?.href, p.id).toMatch(/^\/admin\/balance#[a-z_]+$/)
    }
  })

  it('상호 배제 창 카드의 상한은 코드 기준 180분이다(720분이 아니다)', () => {
    const card = POLICIES_DATA.find((p) => p.id === 'ch9-ambient-exclusion-window')
    expect(card?.currentSpec).toContain(`상한 ${AMBIENT_DROP_EXCLUSION_WINDOW_MAX_MINUTES}분`)
    expect(card?.currentSpec).not.toContain('720')
  })

  it('차량 속도 필터 카드는 기본값 60km/h를 읽어 보이고 밸런스 설정 어뷰징 구역으로 이어진다', () => {
    const vehiclePolicy = POLICIES_DATA.find((p) => p.id === 'ch16-vehicle-speed-filter')
    expect(vehiclePolicy).toBeDefined()
    expect(vehiclePolicy?.adminLink?.liveField).toBe('vehicle_speed_filter_kmh')
    expect(vehiclePolicy?.adminLink?.unit).toBe('km/h')
    expect(vehiclePolicy?.adminLink?.href).toBe('/admin/balance#abusing')
    expect(vehiclePolicy?.defaultValue).toBe(60)
  })

  it('등급 올리기 카드는 «6개, 컬렉션 선택 없음, 서비스의 활성 컬렉션 전체에서 트라이브 무관 균등, 바로 윗등급 70%·같은 등급 30%, Mystic 재료는 Mystic 100%, 후보 없으면 소각 전 거절, 아래 등급으로 내려가지 않음» 규칙을 말한다 (티켓 20261108_2323 3회차, 20261111_0847)', () => {
    const rule = POLICIES_DATA.find((p) => p.id === 'ch8-tier-up-recipes')
    expect(rule?.type).toBe('code_constant')
    for (const text of [
      '아이템 배지 6개',
      '컬렉션을 고르지 않음',
      'Mystic도 재료가 되고',
      'Mystic 100%',
      '소속 트라이브와 상관없이 서비스의 활성 컬렉션(공개 기간 안, 드랍 제외 아님) 전체에서',
      '소속 트라이브가 없는 유저도 할 수 있음',
      '서비스의 활성 컬렉션 전체에 재료 등급과 바로 위 등급의 아이템이 모두 있어야 시작',
      '같은 확률로 균등 추첨',
      '윗등급 확률(기본 70%)',
      '같은 등급이 나머지(기본 30%)',
      '소각하기 전에 거절',
      '아래 등급으로 내려가지 않음',
      '확률 안내 페이지가 재료 등급별 표',
    ]) {
      expect(rule?.currentSpec, text).toContain(text)
    }
    // 옛 규칙 문구(5개, 컬렉션 선택, Mystic 재료 제외)가 남아 있지 않다
    for (const old of ['캡슐 등급 확률', '합이 100%', '열린 컬렉션에서 균등', '캡슐과 같은 굴림', '한 등급씩 낮춤', '다른 트라이브일 확률', '소속 트라이브의 활성 컬렉션', '트라이브의 활성 컬렉션 전체에 재료', '5개', '받을 컬렉션', '고른 컬렉션', 'Mystic은 재료 아님']) {
      expect(`${rule?.currentSpec} ${rule?.userExperience}`, old).not.toContain(old)
    }
    expect(rule?.userExperience).toContain('아이템 배지 6개를 내면 소속 트라이브와 상관없이 서비스에 있는 새 아이템 1개를 받아요')
    expect(rule?.userExperience).not.toContain('내 트라이브')
    expect(rule?.ticketId).toBe('20261111_0847')
  })

  it('등급 올리기 윗등급 확률 카드는 combine_policy.tier_up_probability를 밸런스 설정 «컬렉션과 믹스» 구역으로 잇는다 (티켓 20261023_1648 4회)', () => {
    const card = POLICIES_DATA.find((p) => p.id === 'ch8-tier-up-probability')
    expect(card?.chapter).toBe(8)
    expect(card?.type).toBe('admin_link')
    expect(card?.dbTable).toBe('combine_policy')
    expect(card?.dbColumn).toBe('tier_up_probability')
    expect(card?.adminLink?.href).toBe('/admin/balance#collection')
    // DB는 0~1, 화면은 %라 한 칸 실측값은 읽어 보이지 않는다(0.7이 70%로 읽히지 않는다)
    expect(card?.adminLink?.liveField).toBeUndefined()
    expect(card?.currentSpec).toContain('기본 70%')
    expect(card?.currentSpec).toContain('Mystic 재료는 이 값과 무관하게 Mystic 100%')
    expect(card?.userExperience).toContain('6개')
    expect(card?.userExperience).not.toContain('5개')
    expect(card?.currentSpec).toContain('확률 안내 페이지')
  })

  it('확률 안내 페이지 카드가 등급 올리기 윗등급 확률(combine_policy)을 읽는다고 적는다 (티켓 20261023_1648 4회)', () => {
    const card = POLICIES_DATA.find((p) => p.id === 'ch18-probability-page')
    expect(card?.currentSpec).toContain('combine_policy')
  })

  it('밸런스 목표 카드 5개(캡슐·챕터 도달·월 아이템 배지·컬렉션 완성·인벤토리)는 밸런스 지표의 목표 정의(targets.ts)를 코드 위치로 가리키고 그 파일이 실재한다 (티켓 20261022_1136 1회 b)', () => {
    const kpi = POLICIES_DATA.filter((p) => p.id.startsWith('ch19-kpi-'))
    expect(kpi.map((p) => p.id).sort()).toEqual([
      'ch19-kpi-capsule-speed',
      'ch19-kpi-chapter-reach',
      'ch19-kpi-collection-speed',
      'ch19-kpi-inventory-full',
      'ch19-kpi-item-badges-monthly',
    ])
    const repoRoot = fileURLToPath(new URL('../../../../../../', import.meta.url))
    for (const p of kpi) {
      expect(p.chapter, p.id).toBe(19)
      expect(p.ticketId, p.id).toBe('20261022_1136')
      expect(p.codeLocation, p.id).toBe('jam-web/src/lib/admin/balanceDashboard/targets.ts')
      expect(existsSync(`${repoRoot}${p.codeLocation}`), `${p.id}의 코드 위치가 실재해야 합니다`).toBe(true)
    }
  })

  it('챕터 도달·인벤토리 카드의 숫자는 밸런스 지표의 목표 정의(targets.ts)와 같다 (티켓 20261022_1136 1회 b)', () => {
    const reach = POLICIES_DATA.find((p) => p.id === 'ch19-kpi-chapter-reach')
    for (const { chapterNo, days } of REACH_HORIZONS) {
      expect(reach?.currentSpec, `챕터 ${chapterNo}`).toContain(`${days}일 안에 챕터 ${chapterNo}`)
    }
    const inventory = POLICIES_DATA.find((p) => p.id === 'ch19-kpi-inventory-full')
    const target = METRIC_SPECS.inventory_full.parts[0].target
    expect(inventory?.currentSpec).toContain(`남은 칸이 ${INVENTORY_LOW_FREE_SLOTS} 이하`)
    expect(inventory?.currentSpec).toContain(`${Math.round((target?.high ?? 0) * 100)}% 미만`)
  })

  it('슬롭 금칙어가 정책 텍스트에 포함되지 않는다', () => {
    // 슬롭 검사기가 테스트 코드 자체를 오탐하지 않도록 분할 정의
    const forbidden = [
      ['다양', '한'].join(''),
      ['여러', ' 가지'].join(''),
      ['~을', ' 통해'].join(''),
      ['~되어', '진다'].join(''),
      ['~지게', ' 된다'].join(''),
      ['여', '정'].join(''),
    ]
    for (const p of POLICIES_DATA) {
      const combined = `${p.title} ${p.currentSpec} ${p.userExperience} ${p.basisDoc}`
      for (const word of forbidden) {
        expect(combined.includes(word), `금칙어 "${word}" 발견: ${p.id}`).toBe(false)
      }
    }
  })
})

describe('컬렉션 4등급 완성 체계 항목 (티켓 20261028_1408)', () => {
  const policy = POLICIES_DATA.find((p) => p.id === 'ch8-collection-4tiers')

  it('코드 위치가 실재하고 실제 동작(처음 장착한 등급으로 고정, 모두 빼면 풀림)을 적는다', () => {
    const repoRoot = fileURLToPath(new URL('../../../../../../', import.meta.url))
    expect(policy?.codeLocation).toBe('jam-web/src/lib/itembook/completion-basis.ts')
    expect(existsSync(`${repoRoot}${policy?.codeLocation}`), '코드 위치가 실재해야 합니다').toBe(true)
    expect(policy?.currentSpec).toContain('처음 장착한')
    expect(policy?.currentSpec).toContain('모두 빼면')
    expect(policy?.currentSpec).not.toContain('최저 등급')
    expect(policy?.userExperience).not.toContain('업그레이드')
  })
})

describe('챕터 필요 잼·진행값·보상 항목 (티켓 20261127_1741 C10a)', () => {
  const find = (id: string) => POLICIES_DATA.find((p) => p.id === id)
  const repoRoot = fileURLToPath(new URL('../../../../../../', import.meta.url))
  const format = (n: number) => n.toLocaleString('en-US')

  it('필요 잼 카드는 챕터 1~9의 기본값(870~3,960)을 적고 챕터 10은 필요 잼 없음이라고 적으며 챕터 구역으로 이어진다', () => {
    const card = find('ch5-costs-by-chapter')
    expect(card?.type).toBe('admin_link')
    expect(card?.dbTable).toBe('chapter_definitions')
    expect(card?.dbColumn).toBe('required_jam')
    expect(card?.adminLink?.href).toBe('/admin/balance#chapter')
    expect(CHAPTER_DEFAULT_REQUIRED_JAM).toEqual([870, 1120, 1260, 1600, 1980, 2205, 2700, 3300, 3960])
    for (const [index, jam] of CHAPTER_DEFAULT_REQUIRED_JAM.entries()) {
      expect(card?.currentSpec, `챕터 ${index + 1}`).toContain(`${index + 1}(${format(jam)}`)
    }
    expect(card?.currentSpec).toContain('챕터 10은 필요 잼 없음')
    expect(card?.currentSpec).toContain('넘친 잼은 다음 챕터로 이월')
  })

  it('옛 100% 횟수·누적 점수표 카드는 없고 필요 잼 값은 한 카드에만 있다', () => {
    expect(find('ch12-advance-count')).toBeUndefined()
    expect(find('ch12-score-thresholds')).toBeUndefined()
    expect(POLICIES_DATA.filter((p) => p.dbColumn === 'required_jam').map((p) => p.id)).toEqual(['ch5-costs-by-chapter'])
    for (const dead of ['capsule_chapter_costs', 'required_score', 'advance_count', 'fill_amount_v2']) {
      expect(POLICIES_DATA.some((p) => p.dbTable === dead || p.dbColumn === dead), dead).toBe(false)
    }
    expect(POLICIES_DATA.some((p) => p.dbTable === 'chapter_score_rules')).toBe(false)
  })

  it('진행값 적립 카드는 12장에 있고 멱등 키·이용 정지 거절·넘친 잼 이월을 적는다', () => {
    const card = find('ch12-jam-progress')
    expect(card?.chapter).toBe(12)
    expect(card?.dbTable).toBe('user_chapters')
    expect(card?.dbColumn).toBe('chapter_jam')
    for (const text of ['chapter_jam_apply', 'chapter_jam_events', 'duplicate', 'user_suspended', '넘친 잼을 이월', 'reachedChapters']) {
      expect(card?.currentSpec, text).toContain(text)
    }
    expect(existsSync(`${repoRoot}${card?.codeLocation}`), '코드 위치가 실재해야 합니다').toBe(true)
  })

  it('챕터 오름 보상 개수 카드는 A3 확정 개수(3·3·3·4·4·4·5·5·5)를 적고 챕터 보상 구역으로 이어진다', () => {
    const card = find('ch5-reward-count')
    expect(card?.type).toBe('admin_link')
    expect(card?.dbTable).toBe('chapter_definitions')
    expect(card?.dbColumn).toBe('reward_count')
    expect(card?.adminLink?.href).toBe('/admin/balance#chapter_reward')
    expect(CHAPTER_REWARD_DEFAULT_COUNTS).toEqual([3, 3, 3, 4, 4, 4, 5, 5, 5])
    for (const text of ['1~3은 3개', '4~6은 4개', '7~9는 5개', '챕터 10은 NULL', '(유저, 챕터)당 1회']) {
      expect(card?.currentSpec, text).toContain(text)
    }
  })

  it('챕터 오름 보상 확률 카드는 A3 확정 값을 적고 챕터 보상 구역으로 이어진다', () => {
    const P = CHAPTER_REWARD_DEFAULT_POLICY
    const rarity = find('ch5-rarity-probabilities')
    expect(rarity?.dbTable).toBe('chapter_reward_policy')
    expect(rarity?.adminLink?.href).toBe('/admin/balance#chapter_reward')
    expect(rarity?.currentSpec).toContain(
      `Common ${P.rarity_common}% · Rare ${P.rarity_rare}% · Epic ${P.rarity_epic}% · Mystic ${P.rarity_mystic}%`
    )
    const tribe = find('ch5-other-tribe-prob')
    expect(tribe?.dbTable).toBe('chapter_reward_policy')
    expect(tribe?.dbColumn).toBe('other_tribe_probability')
    expect(tribe?.adminLink?.href).toBe('/admin/balance#chapter_reward')
    expect(tribe?.currentSpec).toContain(`기본값 ${P.other_tribe_probability * 100}%`)
    // 트라이브 구성은 옛 규칙을 옮긴 가정이라고 밝힌다
    expect(tribe?.currentSpec).toContain('가정')
    const pity = find('ch5-pity-epic')
    expect(pity?.dbColumn).toBe('pity_epic_threshold')
    expect(pity?.adminLink?.href).toBe('/admin/balance#chapter_reward')
    expect(pity?.adminLink?.liveField).toBe(pity?.dbColumn)
    expect(pity?.currentSpec).toContain(`기본값 ${P.pity_epic_threshold}번`)
    expect(pity?.currentSpec).toContain('최대 9번')
    expect(pity?.currentSpec).toContain('미검증')
  })

  it('대기 보상·막힘·피드 제외 카드는 챕터 오름 보상의 실제 동작과 코드 위치를 적는다', () => {
    const pending = find('ch5-pending-reward')
    for (const text of ['chapter_reward_issue', 'chapter_reward_grants', 'drawn_items', 'pending', 'duplicate', 'user_suspended']) {
      expect(pending?.currentSpec, text).toContain(text)
    }
    const claim = find('ch5-claim-pending')
    for (const text of ['chapter_reward_claim', '오래된 순', 'insufficient_slots', '부분 지급은 없음', 'promoted_chapters', '소급하지 않음']) {
      expect(claim?.currentSpec, text).toContain(text)
    }
    const feed = find('ch5-feed-exclusion')
    for (const text of ['chapter_reward', '활동 피드에 올리지 않음', '잠긴 개체']) {
      expect(feed?.currentSpec, text).toContain(text)
    }
    for (const id of ['ch5-pending-reward', 'ch5-claim-pending', 'ch5-feed-exclusion', 'ch5-inventory-full-block', 'ch5-gauge-notice', 'ch5-past-reward-notices']) {
      expect(existsSync(`${repoRoot}${find(id)?.codeLocation}`), `${id}의 코드 위치가 실재해야 합니다`).toBe(true)
    }
  })

  it('막힘 카드는 이전 잼 보상 대기와 챕터 보상 대기의 합산과 서비스 활동 잼 거절을 적는다', () => {
    const card = find('ch5-inventory-full-block')
    expect(card?.chapter).toBe(5)
    for (const text of ['capsule_receive_blocked', 'chapter_reward_grants', 'capsule_inventory_blocked', 'user_suspended', 'tribe_required', 'sync_pending_items', '이 막힘 안내가 먼저', 'shortfall', '지급 0·blocked', '읽지 못하면 막지 않고 진행함']) {
      expect(card?.currentSpec, text).toContain(text)
    }
  })

  it('게이지 카드 항목은 필요 잼 숫자 위치·모은 잼 숫자 움직임·막힘 안내를 적고 옛 위젯 서술이 없다', () => {
    const card = find('ch5-gauge-notice')
    for (const text of ['필요 잼 숫자(오렌지)는 트랙 안 오른쪽 끝', '모은 잼 숫자는 채움 끝을 따라 움직임', '마지막 챕터', '«인벤토리 가기»']) {
      expect(card?.currentSpec, text).toContain(text)
    }
    expect(`${card?.title} ${card?.currentSpec} ${card?.userExperience}`).not.toContain('퍼센트')
  })

  it('이용 정지 카드는 진행값 적립과 챕터 오름 보상 지급을 막는다고 적는다', () => {
    const card = find('ch16-suspension-chapter-jam')
    expect(card?.chapter).toBe(16)
    for (const text of ['chapter_jam_apply', 'chapter_reward_issue', 'user_suspended', '풀린 뒤에 동기화해도 정산하지 않음']) {
      expect(card?.currentSpec, text).toContain(text)
    }
    expect(existsSync(`${repoRoot}${card?.codeLocation}`), '코드 위치가 실재해야 합니다').toBe(true)
  })

  it('확률 안내 페이지 카드는 보상 설정 표를 읽는다고 적고 옛 정책 표를 적지 않는다', () => {
    const spec = find('ch18-probability-page')?.currentSpec ?? ''
    for (const text of ['chapter_reward_policy', 'chapter_definitions.reward_count', 'jam_policy', 'combine_policy']) {
      expect(spec, text).toContain(text)
    }
    expect(spec).not.toContain('capsule_policy')
  })

  it('옛 자동 채움·소멸·보지 않은 결과 카드는 지웠고 과거 소식 보존 카드가 남는다', () => {
    for (const id of ['ch5-auto-fill', 'ch5-jam-forfeit', 'ch5-forfeit-weekly', 'ch5-unseen-result', 'ch5-result-overlay', 'ch5-guaranteed-count']) {
      expect(find(id), id).toBeUndefined()
    }
    const card = find('ch5-past-reward-notices')
    for (const text of ['capsule_nearly_full', 'capsule_jam_blocked', '더는 보내지 않음', '그대로 보이고', '지우지 않음']) {
      expect(card?.currentSpec, text).toContain(text)
    }
  })
})

describe('카탈로그에서 옛 캡슐 기능 용어를 걷는다 (티켓 20261127_1741 C10a)', () => {
  // 생태계 마디(nodes.ts)와 밸런스 지표(capsule_open)가 아직 이 카드를 id로 가리켜 C10b가 지표를 바꿀 때까지 남는다
  const ALLOWED_LEGACY_IDS = ['ch19-kpi-capsule-speed']
  // 코드 식별자(capsule_*, lib/capsule)와 DB 표 이름은 그대로 쓴다. 화면·설명 글에 쓰는 «캡슐»만 센다
  const textOf = (p: (typeof POLICIES_DATA)[number]) => [p.title, p.currentSpec, p.userExperience, p.basisDoc].join(' ')

  it('허용 목록 밖의 항목은 제목·설명·유저 경험·근거 문서에 «캡슐»이 없다', () => {
    const offenders = POLICIES_DATA.filter((p) => !ALLOWED_LEGACY_IDS.includes(p.id) && textOf(p).includes('캡슐')).map((p) => p.id)
    expect(offenders).toEqual([])
  })

  it('허용 목록의 항목도 «캡슐»을 현재형으로 적지 않는다(옛 지표 이름만 남는다)', () => {
    for (const id of ALLOWED_LEGACY_IDS) {
      const p = POLICIES_DATA.find((item) => item.id === id)
      expect(textOf(p!), id).not.toContain('캡슐')
      expect(p?.currentSpec, id).toContain('전환 단계 진행 중')
    }
  })

  it('«캡슐» 글자가 들어간 id는 허용 목록뿐이다', () => {
    const ids = POLICIES_DATA.filter((p) => /capsule/i.test(p.id)).map((p) => p.id)
    expect(ids).toEqual(ALLOWED_LEGACY_IDS)
  })

  it('모든 adminLink의 구역 키가 BALANCE_SECTIONS에 있고, 새 항목은 옛 «capsule» 구역을 가리키지 않는다', () => {
    const sectionIds = new Set(BALANCE_SECTIONS.map((section) => section.binding.id))
    for (const p of POLICIES_DATA) {
      if (!p.adminLink) continue
      const key = p.adminLink.href.split('#')[1]
      expect(sectionIds.has(key), `${p.id}의 구역 키 ${key}`).toBe(true)
      expect(key, `${p.id}는 옛 capsule 구역을 가리키지 않아야 합니다`).not.toBe('capsule')
    }
  })

  it('모든 id는 유일하다', () => {
    const ids = POLICIES_DATA.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('서비스 활동 잼 항목 (티켓 20261028_1735 4회)', () => {
  const find = (id: string) => POLICIES_DATA.find((p) => p.id === id)
  const repoRoot = fileURLToPath(new URL('../../../../../../', import.meta.url))

  it('서비스 활동 잼 카드는 4장에 있고 service_jam_rules를 밸런스 설정 «서비스 활동 잼» 구역으로 잇는다', () => {
    const card = find('ch4-service-jam')
    expect(card?.chapter).toBe(4)
    expect(card?.type).toBe('admin_link')
    expect(card?.dbTable).toBe('service_jam_rules')
    expect(card?.adminLink?.href).toBe('/admin/balance#servicejam')
    // 값이 아홉 칸이라 한 칸만 읽어 보이지 않는다
    expect(card?.adminLink?.liveField).toBeUndefined()
    expect(card?.ticketId).toBe('20261028_1735')
    expect(existsSync(`${repoRoot}${card?.codeLocation}`), '코드 위치가 실재해야 합니다').toBe(true)
  })

  it('기본 고정값 7종과 하루·주간 상한은 설정 구역의 기본값과 같다', () => {
    const spec = find('ch4-service-jam')?.currentSpec ?? ''
    const A = SERVICE_JAM_DEFAULT_AMOUNTS
    for (const text of [
      `잠긴 아이템 배지 열기 ${A.locked_unlock}`,
      `배지 받기 ${A.badge_earned}`,
      `믹스 성공(등급 UP 포함) ${A.combine_success}`,
      `미션 완료 ${A.mission_complete}`,
      `컬렉션 완성(등급 무관) ${A.collection_complete}`,
      `드랍 ${A.drop}`,
      `픽업 ${A.pickup}잼`,
      `하루(KST) ${SERVICE_JAM_DEFAULT_CAPS.service_jam_daily_cap}잼`,
      `주간(월~일 KST) ${SERVICE_JAM_DEFAULT_CAPS.service_jam_weekly_cap}잼`,
    ]) {
      expect(spec, text).toContain(text)
    }
  })

  it('상한 0은 «지급 0»이고 일부 지급·한 번만 지급·이용 정지·지급 직후 진행값 적립을 적는다', () => {
    const spec = find('ch4-service-jam')?.currentSpec ?? ''
    for (const text of [
      '상한 0은 «상한 없음»이 아니라 지급 0',
      '남은 만큼만 일부 지급',
      '한 번만 지급',
      '이용 정지 중에는 지급하지 않음',
      '지급 직후 이번 챕터 진행값에 적립함',
      'chapter_jam_apply',
      'chapter_reached',
    ]) {
      expect(spec, text).toContain(text)
    }
    expect(spec).not.toContain('자동 채움')
  })

  it('막혀 있으면 지급하지 않음(거절, 나중에 보충하지 않음)과 운영자 지급 예외를 적는다 (티켓 20261105_0102, 20261127_1730)', () => {
    const spec = find('ch4-service-jam')?.currentSpec ?? ''
    for (const text of ['지급하지 않음(거절, 나중에 보충하지 않음', '챕터 오름 보상 대기를 읽어', 'capsule_receive_blocked', 'blocked', '실패 기록도 남기지 않음', '운영자 지급·회수는 이 함수를 지나지 않아 막히지 않음']) {
      expect(spec, text).toContain(text)
    }
  })

  it('잠김 해금 카드는 서비스 활동 잼 5잼을 적고 챕터 점수 가산 문구가 남아 있지 않다', () => {
    const card = find('ch7-locked-open-score')
    expect(card?.currentSpec).toContain('locked_unlock')
    expect(card?.currentSpec).toContain('기본 5잼')
    expect(card?.adminLink?.href).toBe('/admin/balance#servicejam')
    expect(`${card?.title} ${card?.userExperience}`).not.toContain('챕터 점수')
    expect(card?.currentSpec).not.toContain('10점 가산')
  })
})

describe('잼 조건 합산·기준값 카드 (티켓 20261028_1736 2회)', () => {
  const find = (id: string) => POLICIES_DATA.find((p) => p.id === id)
  const repoRoot = fileURLToPath(new URL('../../../../../../', import.meta.url))

  it('합산 카드는 4장에 있고 활동 잼과 서비스 활동 잼을 더하며 소멸·채움·운영자 조정은 세지 않는다고 적는다', () => {
    const card = find('ch4-jam-condition-sum')
    expect(card?.chapter).toBe(4)
    expect(card?.ticketId).toBe('20261028_1736')
    expect(card?.nodes).toContain('jam')
    for (const text of ['total_earned', 'jam_service_daily', 'jam_daily_earned', 'service_activity', 'capsule_forfeit', '운영자 지급·회수']) {
      expect(card?.currentSpec, text).toContain(text)
    }
    expect(existsSync(`${repoRoot}${card?.codeLocation}`), '코드 위치가 실재해야 합니다').toBe(true)
  })

  it('잼 이정표 카드는 확정 기준값을 적고 옛 값을 남기지 않으며 오픈 전 적용 대기로 둔다', () => {
    const card = find('ch10-jam-milestone-thresholds')
    expect(card?.chapter).toBe(10)
    expect(card?.type).toBe('pre_launch_pending')
    for (const text of ['1,100·5,500·22,000·55,000·110,000', '230·360·880·1,250', '1·5·20주', '2·3·4주', '230 이상']) {
      expect(card?.currentSpec, text).toContain(text)
    }
    for (const old of ['1,000·5,000', '200·330', '830·1,200', '200 이상']) {
      expect(card?.currentSpec, old).not.toContain(old)
    }
    expect(existsSync(`${repoRoot}${card?.codeLocation}`), '코드 위치가 실재해야 합니다').toBe(true)
  })
})

describe('잠긴 아이템 배지 여는 포인트 항목 (티켓 20261028_1737 3회)', () => {
  const find = (id: string) => POLICIES_DATA.find((p) => p.id === id)
  const repoRoot = fileURLToPath(new URL('../../../../../../', import.meta.url))

  it('여는 포인트 카드는 jam_policy.locked_points_*를 잠긴 아이템 배지 구역으로 잇고 기본값 50·100·200·400을 적는다', () => {
    const card = find('ch7-locked-min-requirements')
    expect(card?.chapter).toBe(7)
    expect(card?.type).toBe('admin_link')
    expect(card?.dbTable).toBe('jam_policy')
    expect(card?.dbColumn).toBe('locked_points_*')
    expect(card?.adminLink?.href).toBe('/admin/balance#locked')
    expect(card?.ticketId).toBe('20261028_1737')
    expect(existsSync(`${repoRoot}${card?.codeLocation}`), '코드 위치가 실재해야 합니다').toBe(true)
    const spec = card?.currentSpec ?? ''
    for (const text of ['Common 50pt', 'Rare 100pt', 'Epic 200pt', 'Mystic 400pt', 'insufficient_points', 'locked_unlock_cost', 'badge_point_reward']) {
      expect(spec, text).toContain(text)
    }
  })

  it('잼 최소값(locked_min_*)이 20261030_0947이 정할 때까지 옛 채우기 방식으로 남는다는 사실을 같은 카드에 적는다', () => {
    const spec = find('ch7-locked-min-requirements')?.currentSpec ?? ''
    for (const text of ['locked_min_*', 'Common 30잼', '20261030_0947']) expect(spec, text).toContain(text)
  })

  it('포인트 14장 카드는 차감 경로 두 곳과 유저가 포인트를 쓰는 곳을 적는다', () => {
    expect(find('ch14-non-negative-wallet')?.currentSpec).toContain('locked_item_open_points')
    expect(find('ch14-non-negative-wallet')?.currentSpec).toContain('admin_deduct_points')
    expect(find('ch14-ledger-audit')?.currentSpec).toContain('locked_unlock_cost')
  })
})
