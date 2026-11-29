/**
 * BadgeForm 조건 빌더 — 라운드트립·유실 방지 회귀 테스트
 * (티켓 20260825_031 / 20260825_032 / 20260905_0032)
 *
 * 배경: buildConditionJson(현 buildConditionJsonFromFields)이 빈 객체에서 시작해
 * 하드코딩된 필드만 조립하는데 mission_reward용 입력 state가 없었다. 그 결과 미션보상배지
 * 15종 중 하나를 어드민에서 열어 그대로 저장하면 mission_reward 플래그가 조용히 유실되는
 * 회귀가 있었다(084_badge_condition_cleanup.sql과 같은 유형의 사고가 어드민 경로로 재발
 * 가능했음).
 *
 * 티켓 20260905_0032에서 폼이 레지스트리 기반으로 바뀌면서 위험 지점이 «state 키 오타»로
 * 옮겨갔다 — `form.read`가 받는 값이 `Record<string, string | boolean>`이라 컴파일이 오타를
 * 잡지 못하고 그 필드가 조용히 유실된다. 아래 「모든 form.fields가 state 키에 존재한다」가
 * 그 대응을 기계적으로 고정한다.
 *
 * 실행: `npx vitest run src/app/admin/badges/__tests__/conditionFormFields.test.ts`
 */

import {
  buildConditionJsonFromFields,
  conditionFormFieldsFrom,
  emptyConditionFormFields,
  findConditionIntegerError,
  findUnrepresentableConditionKeys,
  parsePaceToSec,
  getUnsupportedConditionKeys,
  FORM_UNSUPPORTED_CONDITION_KEYS,
  FORM_COVERED_CONDITION_KEYS,
  type ConditionFormFields,
} from '../conditionFormFields'
import {
  ALL_CONDITION_FORM_FIELDS,
  CONDITION_FIELDS,
  CONDITION_FORM_ENTRIES,
  CONDITION_FORM_SECTIONS,
  CONDITION_FORM_SECTION_DESCRIPTION,
  CONDITION_FORM_SECTION_LABEL,
  conditionFormEntriesOf,
  conditionFormSectionOf,
  findNonIntegerFormInputs,
  retiredConditionKeysIn,
  formatConditionChipEntries,
  formatConditionChips,
  formatConditionDetail,
  formatConditionDetailEntries,
} from '@/lib/badge-engine/conditionRegistry'
import type { BadgeCondition } from '@/types/database'

/** BadgeForm의 조건 빌더 state 초기값(빈 폼)과 동일한 기본값 */
function emptyFields(overrides: Partial<ConditionFormFields> = {}): ConditionFormFields {
  return { ...emptyConditionFormFields(), ...overrides }
}

describe('폼 state 키 ↔ 레지스트리 form.fields 대응 (티켓 20260905_0032)', () => {
  it('모든 form.fields 항목이 emptyConditionFormFields()의 키에 존재한다 — 조용한 유실 방지', () => {
    const stateKeys = new Set(Object.keys(emptyConditionFormFields()))
    const missing = ALL_CONDITION_FORM_FIELDS.filter((f) => !stateKeys.has(f))
    expect(missing).toEqual([])
  })

  it('반대로, 쓰이지 않는 state 키가 남아 있지 않다', () => {
    const declared = new Set<string>(ALL_CONDITION_FORM_FIELDS)
    const unused = Object.keys(emptyConditionFormFields()).filter((k) => !declared.has(k))
    expect(unused).toEqual([])
  })

  it('form.fields에 중복된 state 키가 없다 — 두 필드가 한 입력을 공유하면 서로를 덮어쓴다', () => {
    const seen = new Set<string>()
    const duplicated = ALL_CONDITION_FORM_FIELDS.filter((f) => (seen.has(f) ? true : (seen.add(f), false)))
    expect(duplicated).toEqual([])
  })

  it('입력 UI를 그리는 컨트롤의 field는 모두 state 키다', () => {
    const stateKeys = new Set(Object.keys(emptyConditionFormFields()))
    const missing = CONDITION_FORM_ENTRIES.filter((e) => !stateKeys.has(e.control.field)).map(
      (e) => e.control.field
    )
    expect(missing).toEqual([])
  })

  it('form이 선언된 필드는 write도 함께 갖는다 — 없으면 폼을 열어 저장하는 것만으로 값이 사라진다', () => {
    const missingWrite = CONDITION_FIELDS.filter((f) => f.form && typeof f.form.write !== 'function').map(
      (f) => f.key
    )
    expect(missingWrite).toEqual([])
  })
})

describe('condition_json ↔ 폼 라운드트립 (티켓 20260905_0032)', () => {
  /** 폼이 다루는 모든 필드를 한 번에 담은 표본 — 하나라도 왕복이 깨지면 여기서 걸린다 */
  const sample: BadgeCondition = {
    distance_km: 30.5,
    total_count: 10,
    streak_days: 7,
    active_days_count: 100,
    elevation_gain_m: 500,
    min_speed_kmh: 25,
    max_pace_sec_per_km: 330,
    duration_minutes: 60,
    activity_type: 'running',
    same_activity: true,
    cumulative_duration_hours: 120,
    weekend_duration_hours: 2,
    weekly_count: 3,
    month: 8,
    monthly_km: 100,
    monthly_count: 8,
    season: 'winter',
    season_count: 5,
    season_count_all: 3,
    weekly_streak: 12,
    day_of_month: 1,
    temperature_min_c: 30,
    temperature_max_c: 0,
    time_range: { start: '22:00', end: '05:00' },
    distinct_time_bands: 3,
    max_elevation_m: 1200,
    max_speed_kmh: 60,
    single_distance_km: 100,
    single_elevation_m: 1000,
    avg_heartrate_bpm: 150,
    avg_watts: 200,
    avg_cadence: 90,
    negative_split: true,
    rest_after_streak: 2,
    rest_after_long: 3,
    return_gap_days: 90,
    interval_days: 90,
    daily_once_count: 30,
    activities_within_hours: { hours: 24, count: 3 },
    personal_record_break: 3,
    personal_record_break_metric: 'distance_km',
    month_over_month_ratio: 1.5,
    vs_personal_average: 2,
    repeat_count: 5,
    prerequisite_badge_names: ['첫 페달', '아스팔트 입문'],
    cross_in_axis: { family_keys: ['running:tempo'] },
    cross_between_axis: { family_keys: ['running:streak'], min_rarity: 'rare' },
    gate_mission_badge: { family_keys: ['running:oath'], min_count: 1 },
    mission_reward: true,
    // JAM! 카테고리 — 서비스 사용량 3종 (티켓 20260910_1557)
    follower_count: 100,
    following_count: 50,
    daily_sync_count: 7,
    // JAM! 카테고리 — 연속 동기화 일수 1종 (티켓 20260911_2304)
    daily_sync_streak_days: 7,
    // JAM! 카테고리 — 체크인 배지 보유 조건 2종 (티켓 20260914_1725)
    checkin_category_count: { category: 'train_subway', count: 5 },
    checkin_badge_count: { checkin_badge_names: ['성수역', '왕십리역'], count: 1 },
    // JAM! 카테고리 — 믹스 행동 지표 3종 (티켓 20261001_0631)
    combine_attempt_count: 10,
    combine_success_count: 5,
    combine_fail_count: 3,
    // JAM! 카테고리 — 드랍·픽업 행동 지표 4종 (티켓 20261001_0632)
    drop_item_count: 5,
    pickup_item_count: 20,
    pickup_from_user_count: 3,
    picked_up_by_user_count: 3,
    // JAM! 카테고리 — 미션·컬렉션·가입 경과일·활동일·체크인 일수 지표 6종 (티켓 20261001_0633)
    mission_complete_count: 3,
    collection_complete_count: 2,
    days_since_signup: 100,
    signup_recent_active_days: 4,
    weekly_active_days: 3,
    same_spot_checkin_days: 10,
    // JAM! 카테고리 — 새 JAM 조건 5종과 잼·챕터 3종 (티켓 20261018_1815)
    capsule_open_count: 5,
    locked_item_open_count: 3,
    locked_item_pickup_count: 3,
    other_tribe_item_kinds_count: 5,
    cross_tribe_combine_success_count: 3,
    jam_total_earned: 1000,
    jam_weekly_earned: 300,
    chapter_reached: 3,
    // JAM! 카테고리 — 활동 기반 새 지표 6종 (티켓 20261019_0542)
    active_week_streak: 2,
    active_week_min_days: 3,
    return_streak_weeks: 2,
    full_week_count: 3,
    full_season_year_count: 1,
    distinct_activity_type_count: 3,
    // JAM! 카테고리 — 체크인·드랍·잼 새 지표 6종 (티켓 20261019_0542 2회)
    new_checkin_badge_count: 3,
    checkin_season_year_count: 1,
    dropped_item_picked_up_count: 5,
    jam_week_count: 5,
    jam_week_streak: 3,
    jam_week_min_earned: 200,
  }

  it('표본이 폼 지원 필드를 전부 덮는다 — 새 필드를 추가하면 여기도 채워야 한다', () => {
    const covered = new Set(Object.keys(sample))
    expect(FORM_COVERED_CONDITION_KEYS.filter((k) => !covered.has(k))).toEqual([])
  })

  it('폼으로 되돌렸다가 다시 조립해도 값이 그대로다', () => {
    expect(buildConditionJsonFromFields(conditionFormFieldsFrom(sample))).toEqual(sample)
  })

  it('왕복이 깨지는 필드가 하나도 없다', () => {
    expect(findUnrepresentableConditionKeys(sample)).toEqual([])
  })

  it('여러 달(month 배열)도 유실 없이 왕복한다 — 예전에는 첫 달로 접혔다', () => {
    const cond: BadgeCondition = { month: [6, 7], monthly_km: 100 }
    expect(buildConditionJsonFromFields(conditionFormFieldsFrom(cond))).toEqual(cond)
  })

  it('쉼표가 든 선행 배지 이름은 「재현 불가」로 잡힌다 (저장은 막지 않고 경고한다)', () => {
    const cond: BadgeCondition = { prerequisite_badge_names: ['첫 페달, 두 번째'] }
    expect(findUnrepresentableConditionKeys(cond)).toEqual(['prerequisite_badge_names'])
  })

  it('형태가 깨진 교차 게이트도 「재현 불가」로 잡힌다', () => {
    const cond = { cross_in_axis: { family_keys: 'running:tempo' } } as unknown as BadgeCondition
    expect(findUnrepresentableConditionKeys(cond)).toEqual(['cross_in_axis'])
  })
})

describe('buildConditionJsonFromFields — mission_reward 라운드트립', () => {
  it('미션 보상 배지를 로드 후 그대로 저장하면(다른 필드 변경 없음) mission_reward가 유실 없이 보존된다', () => {
    // BadgeForm이 condition_json = {mission_reward: true}인 배지를 열면 initCond.mission_reward
    // === true → condFields.missionReward가 true로 초기화되고, 다른 필드는 전부 빈 값이다.
    const loadedFields = emptyFields({ missionReward: true })
    const saved = buildConditionJsonFromFields(loadedFields)
    expect(saved).toEqual({ mission_reward: true })
  })

  it('mission_reward 체크를 해제하면 저장 결과에서 빠진다', () => {
    const fields = emptyFields({ missionReward: false })
    expect(buildConditionJsonFromFields(fields)).toBeNull()
  })

  it('mission_reward와 다른 조건 필드가 함께 있어도 둘 다 보존된다', () => {
    const fields = emptyFields({ missionReward: true, distanceKm: '10', activityType: 'running' })
    const saved = buildConditionJsonFromFields(fields)
    expect(saved).toEqual({ mission_reward: true, distance_km: 10, activity_type: 'running' })
  })

  it('조건 필드만 있고 mission_reward는 없으면 그 키 자체가 결과에 없다', () => {
    const fields = emptyFields({ distanceKm: '10' })
    const saved = buildConditionJsonFromFields(fields)
    expect(saved).not.toBeNull()
    expect(saved).not.toHaveProperty('mission_reward')
  })

  it('빈 폼은 null을 반환한다 (기존 동작 유지)', () => {
    expect(buildConditionJsonFromFields(emptyFields())).toBeNull()
  })
})

describe('buildConditionJsonFromFields — 기존 조건 필드 조립 (회귀 방지)', () => {
  it('숫자 필드들을 올바르게 파싱한다', () => {
    const fields = emptyFields({
      distanceKm: '30.5',
      totalCount: '10',
      elevationM: '500',
      minSpeedKmh: '25',
      streakDays: '7',
    })
    expect(buildConditionJsonFromFields(fields)).toEqual({
      distance_km: 30.5,
      total_count: 10,
      elevation_gain_m: 500,
      min_speed_kmh: 25,
      streak_days: 7,
    })
  })

  it('mm:ss 페이스 입력을 초/km로 변환한다', () => {
    expect(parsePaceToSec('5:30')).toBe(330)
    expect(parsePaceToSec('bad-input')).toBeNull()
    expect(buildConditionJsonFromFields(emptyFields({ maxPace: '5:30' }))).toEqual({ max_pace_sec_per_km: 330 })
  })

  it('선행 배지 이름을 쉼표 기준으로 분리한다', () => {
    const fields = emptyFields({ prerequisiteNames: '첫 페달, 아스팔트 입문' })
    expect(buildConditionJsonFromFields(fields)).toEqual({
      prerequisite_badge_names: ['첫 페달', '아스팔트 입문'],
    })
  })

  it('시작/종료 시각이 모두 있어야 time_range가 만들어진다', () => {
    expect(buildConditionJsonFromFields(emptyFields({ timeStart: '22:00' }))).toBeNull()
    expect(buildConditionJsonFromFields(emptyFields({ timeStart: '22:00', timeEnd: '06:00' }))).toEqual({
      time_range: { start: '22:00', end: '06:00' },
    })
  })

  it('교차 게이트는 계열 키가 있을 때만 만들어진다 (티켓 20260905_0032 A-4)', () => {
    expect(buildConditionJsonFromFields(emptyFields({ crossInAxisMinRarity: 'rare' }))).toBeNull()
    expect(
      buildConditionJsonFromFields(
        emptyFields({ crossInAxisFamilyKeys: 'running:tempo, running:interval', crossInAxisMinCount: '2' })
      )
    ).toEqual({
      cross_in_axis: { family_keys: ['running:tempo', 'running:interval'], min_count: 2 },
    })
  })
})

describe('buildConditionJsonFromFields — 폼 미지원 필드 보존 (티켓 20260825_032)', () => {
  it('day_of_week가 설정된 배지를 폼이 모르는 채로 그대로 저장해도 유실되지 않는다', () => {
    const initCond = { day_of_week: 'sunday' as const, total_count: 1000 }
    // BadgeForm은 total_count 입력 UI가 있으므로 폼 state에도 반영되지만, day_of_week는
    // 폼에 입력 UI가 없어 initCond를 통해서만 전달된다.
    const fields = emptyFields({ totalCount: '1000' })
    const saved = buildConditionJsonFromFields(fields, initCond)
    expect(saved).toEqual({ total_count: 1000, day_of_week: 'sunday' })
  })

  it('route·poi_id도 원본 그대로 보존된다', () => {
    const initCond = { route: 'hangang', poi_id: 'poi-uuid' }
    const saved = buildConditionJsonFromFields(emptyFields(), initCond)
    expect(saved).toEqual({ route: 'hangang', poi_id: 'poi-uuid' })
  })

  it('initCond를 넘기지 않으면(신규 등록) 기존 동작과 동일하다', () => {
    const fields = emptyFields({ distanceKm: '10' })
    expect(buildConditionJsonFromFields(fields)).toEqual({ distance_km: 10 })
  })

  it('폼이 다루는 필드는 initCond 값이 있어도 폼 입력값(state)이 우선한다', () => {
    // 관리자가 폼에서 값을 바꾼 경우, 보존 로직이 그 변경을 덮어쓰면 안 된다.
    const initCond = { distance_km: 10 }
    const saved = buildConditionJsonFromFields(emptyFields({ distanceKm: '20' }), initCond)
    expect(saved).toEqual({ distance_km: 20 })
  })

  it('FORM_UNSUPPORTED_CONDITION_KEYS는 day_of_week·route·poi_id 3종만 남았다', () => {
    // 티켓 20260905_0032 A-2에서 v5 신규 20종 + repeat_count + 교차 게이트 3종 + 기존 3종
    // (active_days_count·same_activity·season_count_all)에 입력 UI가 생겼다.
    // 남은 셋은 전용 UI가 필요하거나(day_of_week: 요일 다중 선택) 엔진 평가가 없어
    // (route) 이번 범위 밖이거나, 다른 경로로 관리된다(poi_id: 지점 연결 UI).
    expect([...FORM_UNSUPPORTED_CONDITION_KEYS].sort()).toEqual(['day_of_week', 'poi_id', 'route'])
  })

  it('getUnsupportedConditionKeys는 값이 있는 미지원 필드만 돌려준다', () => {
    expect(getUnsupportedConditionKeys(null)).toEqual([])
    expect(getUnsupportedConditionKeys({ distance_km: 10 })).toEqual([])
    expect(getUnsupportedConditionKeys({ distance_km: 10, route: 'hangang' })).toEqual(['route'])
  })
})

// ─────────────────────────────────────────────────────────────────────────
// 게이트 FAIL 반영 — 키 순서가 달라도 「재현 불가」로 오탐하지 않는다
// ─────────────────────────────────────────────────────────────────────────

describe('findUnrepresentableConditionKeys — 키 순서에 속지 않는다', () => {
  // Postgres jsonb는 객체 키를 자기 순서로 돌려준다(time_range를 {end, start}로 준다).
  // 문자열 비교로는 값이 완전히 같은데도 「이대로 저장하면 값이 바뀌거나 사라져요」가 떴고,
  // 실측 207종 중 19종(time_range를 쓰는 배지 전부)이 수정 화면을 열기만 해도 걸렸다.
  it('time_range의 키 순서가 뒤집혀도 경고하지 않는다', () => {
    const fromDb = JSON.parse('{"time_range":{"end":"05:00","start":"22:00"}}') as BadgeCondition
    expect(findUnrepresentableConditionKeys(fromDb)).toEqual([])
    expect(findUnrepresentableConditionKeys({ time_range: { start: '22:00', end: '05:00' } })).toEqual([])
  })

  it('activities_within_hours도 마찬가지다', () => {
    const fromDb = JSON.parse('{"activities_within_hours":{"count":3,"hours":6}}') as BadgeCondition
    expect(findUnrepresentableConditionKeys(fromDb)).toEqual([])
  })

  it('진짜로 값이 다르면 여전히 경고한다 — 오탐만 없앤 것이지 검사를 끈 게 아니다', () => {
    // 폼이 분 단위를 다루지 못하는 형태 → 왕복하면 값이 달라진다
    const broken = { time_range: { start: '22:00', end: '05:00', extra: 'x' } } as unknown as BadgeCondition
    expect(findUnrepresentableConditionKeys(broken)).toContain('time_range')
  })

  it('배열은 순서가 의미를 가지므로 정렬하지 않는다', () => {
    const a = { prerequisite_badge_names: ['첫 발자국', '만보왕'] } as BadgeCondition
    const b = { prerequisite_badge_names: ['만보왕', '첫 발자국'] } as BadgeCondition
    // 둘 다 폼이 그대로 재현하므로 경고는 없지만, 비교 함수가 순서를 무시해서는 안 된다
    expect(findUnrepresentableConditionKeys(a)).toEqual([])
    expect(findUnrepresentableConditionKeys(b)).toEqual([])
  })
})

describe('조건 폼 그룹 재편 (티켓 20260911_0901)', () => {
  it('폼 컨트롤이 있는 레지스트리 필드는 모두 9개 그룹 중 하나에 속한다', () => {
    const sections = new Set<string>(CONDITION_FORM_SECTIONS)
    const outside = CONDITION_FIELDS.filter((f) => f.form?.controls && !sections.has(f.form.section)).map((f) => f.key)
    expect(outside).toEqual([])
    expect(CONDITION_FORM_SECTIONS).toEqual([
      'scope', 'cumulative', 'single', 'period', 'rhythm', 'record', 'repeat', 'gate', 'meta',
    ])
  })

  it('모든 그룹이 라벨과 한 줄 설명을 갖는다', () => {
    for (const s of CONDITION_FORM_SECTIONS) {
      expect(CONDITION_FORM_SECTION_LABEL[s]).toBeTruthy()
      expect(CONDITION_FORM_SECTION_DESCRIPTION[s]).toBeTruthy()
    }
  })

  it('그리는 입력은 conditionFormEntriesOf()로 빠짐없이 한 번씩만 나온다 (퇴역 키는 옛 행이 가진 경우에만)', () => {
    const keep = new Set(CONDITION_FIELDS.filter((f) => f.retired).map((f) => f.key as string))
    const drawn = CONDITION_FORM_SECTIONS.flatMap((s) => conditionFormEntriesOf(s, keep).map((e) => e.control.field))
    expect([...drawn].sort()).toEqual(CONDITION_FORM_ENTRIES.map((e) => e.control.field).sort())
  })

  it('플레이스홀더에 「예:」가 남아 있지 않다', () => {
    const offending = CONDITION_FORM_ENTRIES.filter((e) => e.control.placeholder?.includes('예:')).map(
      (e) => e.control.field
    )
    expect(offending).toEqual([])
  })

  it('라벨에 단위 괄호가 남아 있지 않다 — 단위는 입력칸 접미사로 그린다', () => {
    const units = [...new Set(CONDITION_FIELDS.map((f) => f.unit).filter((u): u is string => !!u))]
    const offending = CONDITION_FORM_ENTRIES.filter((e) => {
      const label = e.control.label ?? e.meta.label
      return units.some((u) => label.includes(`(${u})`)) || /\((HH:MM|mm:ss|1~12|1~31)/.test(label)
    }).map((e) => e.control.field)
    expect(offending).toEqual([])
  })

  it('짝 입력의 상대는 같은 그룹에 있다', () => {
    for (const e of CONDITION_FORM_ENTRIES) {
      if (!e.control.pair) continue
      const partner = CONDITION_FORM_ENTRIES.find((x) => x.control.field === e.control.pair!.with)
      expect(partner, `${e.control.field} → ${e.control.pair.with}`).toBeDefined()
      expect(partner!.section).toBe(e.section)
    }
  })

  it('티켓 매핑표대로 필드가 그룹에 들어간다', () => {
    const fieldsOf = (s: (typeof CONDITION_FORM_SECTIONS)[number]) =>
      new Set(CONDITION_FIELDS.filter((f) => f.form?.section === s).map((f) => f.key as string))
    expect(fieldsOf('scope')).toEqual(
      new Set(['activity_type', 'season', 'month', 'day_of_month', 'time_range', 'temperature_min_c', 'temperature_max_c'])
    )
    expect(fieldsOf('cumulative')).toEqual(
      new Set([
        'same_activity', 'distance_km', 'elevation_gain_m', 'cumulative_duration_hours', 'total_count',
        'active_days_count', 'streak_days', 'daily_once_count',
      ])
    )
    expect(fieldsOf('single')).toEqual(
      new Set([
        'single_distance_km', 'single_elevation_m', 'duration_minutes', 'max_elevation_m', 'min_speed_kmh',
        'max_speed_kmh', 'max_pace_sec_per_km', 'negative_split', 'avg_heartrate_bpm', 'avg_watts', 'avg_cadence',
      ])
    )
    expect(fieldsOf('period')).toEqual(
      new Set([
        'weekly_count', 'weekly_streak', 'monthly_count', 'monthly_km', 'weekend_duration_hours', 'season_count',
        'season_count_all',
      ])
    )
    expect(fieldsOf('rhythm')).toEqual(
      new Set([
        'rest_after_streak', 'rest_after_long', 'return_gap_days', 'interval_days', 'distinct_time_bands',
        'activities_within_hours',
      ])
    )
    expect(fieldsOf('record')).toEqual(
      new Set(['personal_record_break', 'personal_record_break_metric', 'month_over_month_ratio', 'vs_personal_average'])
    )
    expect(fieldsOf('repeat')).toEqual(new Set(['repeat_count']))
    expect(fieldsOf('gate')).toEqual(
      new Set(['prerequisite_badge_names', 'cross_in_axis', 'cross_between_axis', 'gate_mission_badge'])
    )
    // mission_reward는 입력 컨트롤 없이 획득 조건 섹션 맨 위의 「발급 방식」 세그먼트가 다룬다
    expect(fieldsOf('meta')).toEqual(
      new Set([
        'follower_count', 'following_count', 'daily_sync_count', 'daily_sync_streak_days', 'mission_reward',
        'checkin_category_count', 'checkin_badge_count',
        'combine_attempt_count', 'combine_success_count', 'combine_fail_count',
        'drop_item_count', 'pickup_item_count', 'pickup_from_user_count', 'picked_up_by_user_count',
        'mission_complete_count', 'collection_complete_count', 'days_since_signup', 'signup_recent_active_days',
        'weekly_active_days', 'same_spot_checkin_days',
        'capsule_open_count', 'locked_item_open_count', 'locked_item_pickup_count', 'other_tribe_item_kinds_count',
        'cross_tribe_combine_success_count', 'jam_total_earned', 'jam_weekly_earned', 'chapter_reached',
        'active_week_streak', 'active_week_min_days', 'return_streak_weeks', 'full_week_count',
        'full_season_year_count', 'distinct_activity_type_count',
        'new_checkin_badge_count', 'checkin_season_year_count', 'dropped_item_picked_up_count',
        'jam_week_count', 'jam_week_streak', 'jam_week_min_earned',
      ])
    )
  })

  it('폼 입력이 없는 필드(day_of_week·route·poi_id)는 「대상 활동」 그룹으로 모인다', () => {
    expect(conditionFormSectionOf('day_of_week')).toBe('scope')
    expect(conditionFormSectionOf('route')).toBe('scope')
    expect(conditionFormSectionOf('poi_id')).toBe('scope')
    expect(conditionFormSectionOf('mission_reward')).toBe('meta')
    expect(conditionFormSectionOf('unknown_key')).toBeNull()
  })

  it('칩·상세 문구는 키와 함께 뽑아도 기존 문자열 목록과 같다', () => {
    const cond: BadgeCondition = { distance_km: 30, month: [6, 7], monthly_km: 100, season: 'winter', season_count: 5 }
    expect(formatConditionChipEntries(cond).map((e) => e.text)).toEqual(formatConditionChips(cond))
    expect(formatConditionDetailEntries(cond).map((e) => e.text)).toEqual(formatConditionDetail(cond))
  })
})

describe('믹스 행동 지표 3종 — 폼 입력·저장·복원 (티켓 20261001_0631)', () => {
  it('폼 입력이 condition_json으로 조립된다', () => {
    const fields = emptyFields({
      combineAttemptCount: '10',
      combineSuccessCount: '5',
      combineFailCount: '3',
    })
    expect(buildConditionJsonFromFields(fields)).toEqual({
      combine_attempt_count: 10,
      combine_success_count: 5,
      combine_fail_count: 3,
    })
  })

  it('빈 입력이면 3키 모두 결과에 없다', () => {
    expect(buildConditionJsonFromFields(emptyFields())).toBeNull()
  })

  it('저장된 값을 폼 입력으로 되돌린다', () => {
    const fields = conditionFormFieldsFrom({
      combine_success_count: 7,
    })
    expect(fields.combineSuccessCount).toBe('7')
    expect(fields.combineAttemptCount).toBe('')
  })
})

describe('드랍·픽업 행동 지표 4종 — 폼 입력·저장·복원 (티켓 20261001_0632)', () => {
  it('폼 입력이 condition_json으로 조립된다', () => {
    const fields = emptyFields({
      dropItemCount: '5',
      pickupItemCount: '20',
      pickupFromUserCount: '3',
      pickedUpByUserCount: '4',
    })
    expect(buildConditionJsonFromFields(fields)).toEqual({
      drop_item_count: 5,
      pickup_item_count: 20,
      pickup_from_user_count: 3,
      picked_up_by_user_count: 4,
    })
  })

  it('빈 입력이면 4키 모두 결과에 없다', () => {
    expect(buildConditionJsonFromFields(emptyFields())).toBeNull()
  })

  it('저장된 값을 폼 입력으로 되돌린다 — 저장하지 않은 키는 빈 문자열이다', () => {
    const fields = conditionFormFieldsFrom({ pickup_item_count: 20, picked_up_by_user_count: 4 })
    expect(fields.pickupItemCount).toBe('20')
    expect(fields.pickedUpByUserCount).toBe('4')
    expect(fields.dropItemCount).toBe('')
    expect(fields.pickupFromUserCount).toBe('')
  })
})

describe('미션·컬렉션·가입 경과일·활동일·체크인 일수 지표 6종 — 폼 입력·저장·복원 (티켓 20261001_0633)', () => {
  it('폼 입력이 condition_json으로 조립된다', () => {
    const fields = emptyFields({
      missionCompleteCount: '3',
      collectionCompleteCount: '2',
      daysSinceSignup: '100',
      signupRecentActiveDays: '4',
      weeklyActiveDays: '3',
      sameSpotCheckinDays: '10',
    })
    expect(buildConditionJsonFromFields(fields)).toEqual({
      mission_complete_count: 3,
      collection_complete_count: 2,
      days_since_signup: 100,
      signup_recent_active_days: 4,
      weekly_active_days: 3,
      same_spot_checkin_days: 10,
    })
  })

  it('활동 기반 새 지표 6종(티켓 20261019_0542)이 폼 입력에서 condition_json으로 조립되고 되돌아온다', () => {
    const fields = emptyFields({
      activeWeekStreak: '2',
      activeWeekMinDays: '3',
      returnStreakWeeks: '4',
      fullWeekCount: '10',
      fullSeasonYearCount: '3',
      distinctActivityTypeCount: '5',
    })
    const cond = {
      active_week_streak: 2,
      active_week_min_days: 3,
      return_streak_weeks: 4,
      full_week_count: 10,
      full_season_year_count: 3,
      distinct_activity_type_count: 5,
    }
    expect(buildConditionJsonFromFields(fields)).toEqual(cond)
    expect(conditionFormFieldsFrom(cond)).toMatchObject({
      activeWeekStreak: '2',
      activeWeekMinDays: '3',
      returnStreakWeeks: '4',
      fullWeekCount: '10',
      fullSeasonYearCount: '3',
      distinctActivityTypeCount: '5',
    })
  })

  it('체크인·드랍·JAM 새 지표 6종(티켓 20261019_0542 2회)이 폼 입력에서 condition_json으로 조립되고 되돌아온다', () => {
    const fields = emptyFields({
      newCheckinBadgeCount: '25',
      checkinSeasonYearCount: '3',
      droppedItemPickedUpCount: '30',
      jamWeekCount: '20',
      jamWeekStreak: '4',
      jamWeekMinEarned: '200',
    })
    const cond = {
      new_checkin_badge_count: 25,
      checkin_season_year_count: 3,
      dropped_item_picked_up_count: 30,
      jam_week_count: 20,
      jam_week_streak: 4,
      jam_week_min_earned: 200,
    }
    expect(buildConditionJsonFromFields(fields)).toEqual(cond)
    expect(conditionFormFieldsFrom(cond)).toMatchObject({
      newCheckinBadgeCount: '25',
      checkinSeasonYearCount: '3',
      droppedItemPickedUpCount: '30',
      jamWeekCount: '20',
      jamWeekStreak: '4',
      jamWeekMinEarned: '200',
    })
  })

  it('보조 키만 비워 두면 가입 경과일만 저장된다', () => {
    expect(buildConditionJsonFromFields(emptyFields({ daysSinceSignup: '100' }))).toEqual({ days_since_signup: 100 })
  })

  it('빈 입력이면 6키 모두 결과에 없다', () => {
    expect(buildConditionJsonFromFields(emptyFields())).toBeNull()
  })

  it('저장된 값을 폼 입력으로 되돌린다 — 저장하지 않은 키는 빈 문자열이다', () => {
    const fields = conditionFormFieldsFrom({ days_since_signup: 100, signup_recent_active_days: 4, weekly_active_days: 3 })
    expect(fields.daysSinceSignup).toBe('100')
    expect(fields.signupRecentActiveDays).toBe('4')
    expect(fields.weeklyActiveDays).toBe('3')
    expect(fields.missionCompleteCount).toBe('')
    expect(fields.collectionCompleteCount).toBe('')
    expect(fields.sameSpotCheckinDays).toBe('')
  })
})

describe('새 JAM 조건 5종과 JAM·챕터 3종 — 폼 입력·저장·복원 (티켓 20261018_1815)', () => {
  it('폼 입력이 condition_json으로 조립된다', () => {
    const fields = emptyFields({
      capsuleOpenCount: '5',
      lockedItemOpenCount: '3',
      lockedItemPickupCount: '3',
      otherTribeItemKindsCount: '5',
      crossTribeCombineSuccessCount: '3',
      jamTotalEarned: '1000',
      jamWeeklyEarned: '300',
      chapterReached: '3',
    })
    expect(buildConditionJsonFromFields(fields)).toEqual({
      capsule_open_count: 5,
      locked_item_open_count: 3,
      locked_item_pickup_count: 3,
      other_tribe_item_kinds_count: 5,
      cross_tribe_combine_success_count: 3,
      jam_total_earned: 1000,
      jam_weekly_earned: 300,
      chapter_reached: 3,
    })
  })

  it('저장된 값을 폼 입력으로 되돌린다 — 저장하지 않은 키는 빈 문자열이다', () => {
    const fields = conditionFormFieldsFrom({ jam_weekly_earned: 300, chapter_reached: 3 })
    expect(fields.jamWeeklyEarned).toBe('300')
    expect(fields.chapterReached).toBe('3')
    expect(fields.capsuleOpenCount).toBe('')
    expect(fields.jamTotalEarned).toBe('')
  })
})

describe('퇴역 키 capsule_open_count — 새로 고를 수 없고 옛 행은 보존한다 (티켓 20261127_1743)', () => {
  const drawnFields = (keep?: ReadonlySet<string>) =>
    CONDITION_FORM_SECTIONS.flatMap((s) => conditionFormEntriesOf(s, keep).map((e) => e.control.field))

  it('새 입력 칸 목록에 없다', () => {
    expect(drawnFields()).not.toContain('capsuleOpenCount')
    expect(drawnFields(new Set())).not.toContain('capsuleOpenCount')
    // 퇴역이 아닌 이웃 키는 그대로 나온다
    expect(drawnFields()).toContain('lockedItemOpenCount')
  })

  it('옛 행이 이 키를 가졌으면 칸을 계속 그린다', () => {
    const keep = retiredConditionKeysIn({ capsule_open_count: 5 })
    expect([...keep]).toEqual(['capsule_open_count'])
    expect(drawnFields(keep)).toContain('capsuleOpenCount')
  })

  it('이 키가 없는 행은 퇴역 키 집합이 비어 있다', () => {
    expect(retiredConditionKeysIn({ total_count: 3 }).size).toBe(0)
    expect(retiredConditionKeysIn(null).size).toBe(0)
  })

  it('옛 행을 열어 저장해도 값이 남는다 (읽기·쓰기는 그대로)', () => {
    const init = { capsule_open_count: 20, locked_item_open_count: 3 }
    const fields = conditionFormFieldsFrom(init)
    expect(fields.capsuleOpenCount).toBe('20')
    expect(buildConditionJsonFromFields(fields, init)).toEqual(init)
  })
})

describe('정수 칸의 소수·지수 표기는 저장 전에 막는다 (티켓 20261023_1748)', () => {
  const message = (label: string, raw: string) =>
    `${label}에는 정수만 쓸 수 있어요. 소수나 e가 든 값은 정수로 고쳐 주세요. (입력한 값: ${raw})`

  it('입력 글자 → 읽기 → 저장 전 검사: «2.5»는 읽기에서 2로 잘리고, 저장 전 검사가 칸 이름과 함께 먼저 막는다', () => {
    const fields = emptyFields({ totalCount: '2.5' })
    // 읽기(int)는 그대로다 — 이 잘림 때문에 조립된 JSON만 보는 검사로는 문제를 잡지 못한다
    expect(buildConditionJsonFromFields(fields)).toEqual({ total_count: 2 })
    expect(findConditionIntegerError('activity', fields)).toBe(message('누적 활동 횟수', '2.5'))
  })

  it('«1e3»은 1로, «7.9»는 7로 읽히지만 저장 전에 막힌다', () => {
    const exp = emptyFields({ streakDays: '1e3' })
    expect(buildConditionJsonFromFields(exp)).toEqual({ streak_days: 1 })
    expect(findConditionIntegerError('activity', exp)).toBe(message('연속 활동 일수', '1e3'))

    const fraction = emptyFields({ weeklyCount: '7.9' })
    expect(buildConditionJsonFromFields(fraction)).toEqual({ weekly_count: 7 })
    expect(findConditionIntegerError('activity', fraction)).toBe(message('한 주(월~일) 최소 횟수', '7.9'))
  })

  it('«7»·«+7»·빈 칸은 통과한다', () => {
    expect(findConditionIntegerError('activity', emptyFields({ totalCount: '7', streakDays: '+7' }))).toBeNull()
    expect(findConditionIntegerError('activity', emptyFields())).toBeNull()
  })

  it('소수를 받는 칸의 소수는 막지 않는다', () => {
    expect(findConditionIntegerError('activity', emptyFields({ distanceKm: '12.5', weekendDurationHours: '1.5' }))).toBeNull()
  })

  it('여러 칸이 틀리면 화면 순서로 첫 칸만 이름을 보이고 나머지는 칸 수로 알린다', () => {
    const error = findConditionIntegerError('activity', emptyFields({ streakDays: '1.5', totalCount: '2.5', weeklyCount: '3.5' }))
    expect(error).toBe(`${message('누적 활동 횟수', '2.5')} 이 밖에 2칸에도 정수가 아닌 값이 있어요.`)
  })

  it('체크인 배지는 보이지 않는 조건 칸을 검사하지 않는다 — 옛 입력 때문에 저장이 막히면 안 된다', () => {
    const fields = emptyFields({ totalCount: '2.5' })
    expect(findConditionIntegerError('checkin', fields)).toBeNull()
    expect(findConditionIntegerError('activity', fields)).not.toBeNull()
    expect(findConditionIntegerError('item', fields)).not.toBeNull()
  })

  it('월 목록의 소수 조각도 막는다', () => {
    expect(findConditionIntegerError('activity', emptyFields({ month: '6, 7' }))).toBeNull()
    expect(findConditionIntegerError('activity', emptyFields({ month: '6, 7.5' }))).toBe(message('해당 월', '7.5'))
  })

  it('2단 게이트·짝 입력·객체 조건 안쪽 개수 칸도 막는다', () => {
    expect(findConditionIntegerError('activity', emptyFields({ crossInAxisFamilyKeys: 'a:b', crossInAxisMinCount: '1.5' }))).toBe(
      message('축 내 교차의 필요 계열 수', '1.5')
    )
    expect(findConditionIntegerError('activity', emptyFields({ activitiesWithinHoursHours: '24', activitiesWithinHoursCount: '2.5' }))).toBe(
      message('그 안의 활동 횟수', '2.5')
    )
    expect(findConditionIntegerError('activity', emptyFields({ checkinBadgeCountNames: '성수역', checkinBadgeCountCount: '1e1' }))).toBe(
      message('보유 개수', '1e1')
    )
  })

  describe('누락 방지 — 각 폼 state 키에 «2.5»를 넣었을 때 읽은 값이 «2»를 넣었을 때와 같으면 정수 목록에 있어야 한다', () => {
    // 다른 칸을 모두 «2»로 채워 짝이 있어야 값이 만들어지는 칸(게이트·짝 입력·객체 조건)도 읽히게 한다
    const base = Object.fromEntries(
      Object.entries(emptyConditionFormFields()).map(([key, value]) => [key, typeof value === 'string' ? '2' : value])
    ) as ConditionFormFields
    const stringKeys = Object.entries(emptyConditionFormFields())
      .filter(([, value]) => typeof value === 'string')
      .map(([key]) => key)

    /** 조립 결과가 «2.5»와 «2»에서 같고(소수가 잘렸고), 칸이 읽기에 쓰이는(«2»와 빈 칸이 다른) state 키 */
    const truncated = stringKeys.filter((key) => {
      const build = (value: string) => JSON.stringify(buildConditionJsonFromFields({ ...base, [key]: value }))
      return build('2') !== build('') && build('2.5') === build('2')
    })

    it('소수가 잘리는 state 키가 있다 — 이 검사가 빈 표본으로 통과하지 않는다', () => {
      expect(truncated).toEqual(expect.arrayContaining(['totalCount', 'month', 'crossInAxisMinCount', 'checkinCategoryCountCount']))
    })

    it('그 키마다 «2.5»를 넣으면 저장 전 검사가 그 칸을 짚는다', () => {
      const notCaught = truncated.filter(
        (key) => !findNonIntegerFormInputs({ ...base, [key]: '2.5' }).some((input) => input.field === key)
      )
      expect(notCaught).toEqual([])
    })

    it('«1e3»도 같다 — 1로 잘려 읽히는 키(«1e3»의 읽은 값이 «1»과 같다)는 모두 짚는다', () => {
      const exponent = stringKeys.filter((key) => {
        const build = (value: string) => JSON.stringify(buildConditionJsonFromFields({ ...base, [key]: value }))
        return build('1') !== build('') && build('1e3') === build('1')
      })
      expect(exponent).toEqual(expect.arrayContaining(['totalCount', 'month']))
      const notCaught = exponent.filter(
        (key) => !findNonIntegerFormInputs({ ...base, [key]: '1e3' }).some((input) => input.field === key)
      )
      expect(notCaught).toEqual([])
    })
  })
})
