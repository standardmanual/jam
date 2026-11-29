---
type: engine-spec
description: "액티비티배지 엔진과 아이템배지 드랍 엔진의 배지 획득·드랍 판정 로직과 두 엔진의 역할 분담을 정의한 통합 문서다."
tags: [배지, 드랍, 획득]
code:
  - "jam-web/src/lib/badge-engine"
  - "jam-web/src/lib/drop-engine"
---

# JAM! 통합 배지 발급 로직 — 액티비티배지 엔진 + 아이템배지 드랍 엔진

> 최종 업데이트: 2026-10-01 (JAM! 종목 조건에 **믹스 행동 지표 3종** 추가 —
> `combine_attempt_count`(믹스 시도 횟수)·`combine_success_count`(성공 횟수)·
> `combine_fail_count`(실패 횟수). «가장 먼저 성공» 조건은 2026-11-14에 없앴고 레시피의 첫 성공자 보상이 대신한다
> (티켓 20261114_1705 4회차). 믹스 성공은 그동안 어디에도 기록되지 않아 `user_combine_success_logs` 테이블과
> `record_combine_success()` RPC를 신설했다(마이그레이션 200, 실행됨). 판정·발급은 신규
> `jamActionBadges.ts`(`evaluateJamActionBadges`)가 전담하고 발급 정책은 `usageBadges.ts`의
> `issueQualifyingBadges()`를 공유한다 — 이후 행동 지표가 이 틀에 키·계산 함수만 더해 이어
> 붙는다. CHECK 제약 확장(마이그레이션 199, 실행됨). 시도·성공은 성공 기록을 시작한 날부터,
> 실패는 실패 로그가 생긴 2026-09-10부터 센다(소급 없음) — 티켓 20261001_0631, 상위
> 20260930_1456)
>
> 같은 날 (JAM! 종목 조건에 **드랍·픽업 행동 지표 4종** 추가 — `drop_item_count`(드랍한 아이템
> 수)·`pickup_item_count`(픽업한 아이템 수)·`pickup_from_user_count`(픽업한 드랍의 드랍 유저
> 수)·`picked_up_by_user_count`(내 드랍을 픽업한 유저 수). 원천은 `poi_drops`이고 행 수가 아니라
> **서로 다른 아이템 개체·유저 수**로 센다 — 두 유저가 같은 아이템을 번갈아 놓고 주워도 지표가
> 부풀지 않는다. 믹스 행동 지표의 공용 틀(`jamActionBadges.ts`)에 키와 계산 함수
> (`jamActionDropMetrics.ts`)만 더했고, `POST /api/drops`·`POST /api/drops/[dropId]/pickup`이
> 성공한 뒤 `after()`로 판정한다. CHECK 제약 확장(마이그레이션 201)·`poi_drops` 조회 인덱스
> (202), 둘 다 실행됨 — 티켓 20261001_0632, 상위 20260930_1456 ②)
>
> 같은 날 (JAM! 종목 조건에 **미션·컬렉션·가입 경과일·활동일·체크인 일수 지표 6키** 추가 —
> `mission_complete_count`(완료한 미션 수)·`collection_complete_count`(완성한 컬렉션 수)·
> `days_since_signup`(가입 경과일)·`signup_recent_active_days`(가입 경과일의 보조 키, 최근 30일
> 활동일)·`weekly_active_days`(주간 활동일)·`same_spot_checkin_days`(같은 지점 체크인 일수).
> 2026-10-18(티켓 20261018_1815)에 새 JAM 조건 5종과 JAM·챕터 3종 8키를 더했다(아래 «새 JAM 조건 5종과 JAM·챕터 3종» 절).
> 2026-10-19(티켓 20261019_0542 1회)에 활동 기반 새 지표 6키(`active_week_streak`·`active_week_min_days`·`return_streak_weeks`·
> `full_week_count`·`full_season_year_count`·`distinct_activity_type_count`)를 더했고, 등급형 묶음 기준을 이름에서 계열(`family_key`)로
> 바꿨다(아래 «활동 기반 새 지표 6종» 절과 §2.4). 같은 티켓 2회에 체크인·드랍·JAM 새 지표 6키(`new_checkin_badge_count`·
> `checkin_season_year_count`·`dropped_item_picked_up_count`·`jam_week_count`·`jam_week_streak`·`jam_week_min_earned`)를 더했다
> (아래 «체크인·드랍·JAM 새 지표 6종» 절).
> 활동일은 «활동한 날»(가입한 날 이후, 종목·걷기 게이트·차량 속도 필터를 통과한 활동 날짜 ∪ 체크인한
> 날)을 KST 날짜로 세고, 동기화만 한 날은 세지 않는다. 판정은 `sync.ts`가 동기화 끝에서 한 번,
> 컬렉션 장착 라우트가 `after()`로 한다. 공용 틀(`jamActionBadges.ts`)에 키와 계산 모듈
> (`jamActionCompletionMetrics.ts`·`jamActionDayMetrics.ts`)을 더했다. CHECK 제약 확장(마이그레이션
> 203, 작성만 하고 실행 전) — 티켓 20261001_0633, 상위 20260930_1456 ③)
>
> 이전: 2026-09-14 (**인벤토리 슬롯 카운터 원자적 RPC 전환** — 드랍엔진·미션
> 보상(`missions/rewards.ts`)·아이템 조합 보상(`combine/index.ts`) 세 지급 경로가 각자
> `inventory.used_slots`를 read-then-write하던 구조를 `grant_inventory_item()`·
> `release_inventory_slots()` 신규 RPC(마이그레이션 173, `SELECT ... FOR UPDATE` 원자
> 트랜잭션)로 전환 — 두 지급 경로가 같은 유저에게 겹칠 때 슬롯 상한이 조용히 뚫리는 레이스
> 컨디션을 제거했다. §3.5-2 "표준 불변식 1"에 편입. 유저 화면 문구 변경 없음 — 티켓
> 20260914_1813)
>
> 이전: 2026-09-14 (JAM! 종목 조건에 **체크인 배지 보유 조건 2종** 추가 —
> `checkin_category_count`(지정 카테고리 내 보유 개수)·`checkin_badge_count`(지정 목록 중
> 보유 개수). 위 4종(사용량 지표)과 달리 값이 object라 후보 배지마다 카테고리·배지 목록이
> 달라 "유저당 미리 계산한 값 하나"로 판정할 수 없다 — `usageBadges.ts`의 신규
> `evaluateCheckinUsageBadges()`가 후보별로 현재값을 계산한다(카테고리 = effective
> category distinct count, 목록 = 지정 이름 중 보유 개수). `sync.ts`의 체크인 배지
> (`user_checkin_badge_earns`) insert 성공 직후 호출. 등급형·레벨형 순차 발급·섀도우밴은
> 4종과 같은 로직(`issueQualifyingBadges`)을 공유한다. CHECK 제약 확장(마이그레이션 171,
> 미실행), `checkin_badge_count`의 이름 목록은 저장 시점에 실제 `type='checkin'` 배지
> 이름인지 검증(`findCheckinBadgeNamesNotFoundError`) — 티켓 20260914_1725)
>
> 이전: 2026-09-14 (POI·체크인 배지 발급 경로에 섀도우밴 게이트 신설 — 액티비티
> 배지(20260910_1719)·서비스 사용량 배지(usageBadges.ts)에 이미 연결된 게이트가 세 번째
> 경로 `processFetchedActivities`의 POI 매칭 후 지급 블록(checkin 반복 획득·레거시
> activity+poi_id)에는 빠져 있었다. `isBlockedByShadowBan` 헬퍼로 `getUserBanLevel()`·
> `shouldAllowDrop()` 재사용, checkin은 최초 획득에만 적용(반복 방문 카운터 증가는 제외),
> 레거시 경로는 매번 적용. 어드민 시뮬레이터는 실유저 발급과 분리된 별도 함수라 게이트 밖에
> 의도적으로 유지. 자세한 판정은 §2.3의 `poi_id` 행 참고 — 티켓 20260910_1804)
>
> 이전: 2026-09-11 (JAM! 종목 조건에 **연속 동기화 일수**(`daily_sync_streak_days`)
> 1종 추가 — `daily_sync_count`(하루 누적 횟수)와 별개로, "오늘 기준 현재 연속 동기화
> 일수가 N일 이상이 되는 순간 달성"을 판정한다(역대 최장이 아니라 하루라도 거르면 리셋되는
> 진행 중 스트릭 — 사용자 확정 기준). 계산은 신규 `src/lib/badge-engine/dailySyncStreak.ts`
> (`calcCurrentSyncStreakDays()` 순수 함수 + `fetchCurrentSyncStreakDays()` DB 조회)가
> 전담하고, `usageBadges.ts`의 `recordDailySyncAndEvaluate()`가 `increment_daily_sync_count()`
> RPC 직후 `daily_sync_count`와 함께 평가한다. `conditionRegistry.ts`에 `role: 'meta'` +
> `evaluation: 'external'`로 등록(기존 3종과 같은 패턴), CHECK 제약 확장(마이그레이션 161),
> 어드민 조건 폼의 "사용량 지표" 그룹(`BadgeConditionSection.tsx`)에 입력 필드 자동 노출 —
> 티켓 20260911_2304)
>
> 이전: 2026-09-10 (`badges.admin_category` 컬럼 신설(마이그레이션 156) — JAM!
> 카테고리(서비스 사용량 배지)를 **어드민 화면**에서 구분·관리하기 위한 순수 분류 필드.
> 기존 `category`(지점 카테고리, 체크인 전용·`poi_categories` FK)와는 완전히 별개다 —
> `admin_category`는 `type`과 무관하게 독립적으로 저장되며(어드민 배지 생성·수정 API가
> `type==='checkin'`일 때만 저장하는 `category`와 달리 항상 그대로 병합), 화이트리스트
> CHECK 제약(현재 'jam' 1개)으로 관리한다. 판별은 이제 `condition_json`의 3키 존재 여부가
> 아니라 이 컬럼 하나로 한다(`badge-labels.ts`의 `isJamCategoryBadge`). 배지 목록 필터·
> 계열관리(종목·조건지표 칸)·게이트미션(계열 선택 — family_key 없이 `#name:` 폴백 키로
> 선택 가능하게 함)·아이템북(검색 결과 구분 표시)·시뮬레이터(`evaluateBadgesDetailed`
> 후보 조회에서 제외)·액티비티 배지 제작 화면의 검색(`/api/admin/activity-badge-image/search`, 후보에서 제외) 6개 화면에
> 반영 — 티켓 20260910_2055)
>
> 이전: 2026-09-10 (사용량 배지(팔로워·팔로잉·일일동기화) + 반복 획득(`repeat_count`)
> 조합 저장 시점 차단 — `usageBadges.ts`의 발급 경로는 등급형·레벨형만 구현돼 있는데
> `isLeveledBadge()`가 `rarity==null` 이진 판정만 해서, 어드민이 이 3개 키 중 하나와
> `repeat_count`를 함께 저장하면 에러 없이 저장되고도 실제로는 등급형 경로(이름 그룹 내
> 최상위 tier 1개만 발급)로 흘러가 반복 획득이 조용히 무시됐다. 저장 시점 가드
> `findUsageMetricRepeatConflictError`(`badge-condition-guards.ts`) 신설 + 어드민 폼의
> 충족 횟수(`repeat_count`) 도움말에 안내 추가 — 티켓 20260910_1719)
>
> 이전: 2026-09-10 (액티비티 배지 발급 경로에 섀도우밴 게이트 신설 — §1의 "공통
> 정책"에는 이미 명시돼 있었으나 실제로는 drop-engine·서비스 사용량 배지(usageBadges.ts)에만
> 연결돼 있고 이 경로(`evaluateBadgesDetailed`)엔 빠져 있었다. 과거 티켓·PRD를 조사했으나
> 의도적 제외 근거는 없어 놓친 구현으로 판단, §2.2 Step 4.9로 연결했다 — rarity가 있는 배지
> (등급형·반복형)만 대상이고 레벨형은 대상이 아니다. drop-engine과 달리 강등(rarity 하향)은
> 하지 않는다 — 티켓 20260910_1719)
>
> 이전: 2026-09-10 (JAM! 카테고리 — 서비스 사용량 배지 엔진 신설. badge-engine 밖의
> 세 번째 평가 경로 `src/lib/badge-engine/usageBadges.ts` 추가 — 팔로워 수·팔로잉 수·하루
> 동기화 횟수 3개 지표. `badge_type` enum은 그대로 두고 `type='activity'` +
> `activity_types=[]`로 저장(배지 트리 미노출, 일반 목록·프로필엔 노출). 조건 필드 3종
> (`follower_count`/`following_count`/`daily_sync_count`)은 `mission_reward`와 같은
> `role: 'meta'` + `evaluation: 'external'` 패턴. 신규 테이블 `user_daily_sync_counts` +
> 원자적 증가 RPC `increment_daily_sync_count()`(마이그레이션 154), CHECK 제약 확장
> (마이그레이션 155) — 티켓 20260910_1557)
>
> 이전: 2026-09-08 (`badgeProgress.ts`의 `classifyConditionKind`를 화이트리스트
> 기반으로 일반화 — 20260908_1318이 추가한 개별 가드 `NO_PROGRESS_AXIS_YET`(4개 키 하드코딩)를
> `KNOWN_MEASURABLE_AXIS_KEYS` 화이트리스트 + `unknownMeasurableAxisKeys()`로 대체. `role:
> 'measurable'`인 미지의 축이 하나라도 남으면 fail-safe로 `unsupported`를 반환하는 구조가 돼,
> 신규 조건 필드를 추가할 때마다 같은 「숨은 축」 버그가 재발하지 않는다. `season_count_all`
> (multi) 경로에도 같은 결함이 있었음을 실측으로 확인해 함께 막았다. `conditionRegistry.ts`의
> measurable+`engine` 키 전체를 화이트리스트와 자동 대조하는 회귀 테스트
> (`condition-registry-axis-coverage.test.ts`)도 신설 — 티켓 20260908_1343)
>
> 이전: 2026-09-08 (잔여 `pending` 5종 — `distinct_time_bands`·`day_of_month`·
> `activities_within_hours`·`month_over_month_ratio`·`vs_personal_average` — 을 `engine`으로
> 전환. `month_over_month_ratio`·`vs_personal_average`는 거리(km) 지표로 고정 판정. 부수 발견:
> `badgeProgress.ts` 진행률 분류의 「숨은 축」 결함(다축 결합 시 신규 축이 조용히 무시되는 문제)에
> 안전 가드 추가, `personal_record_break_metric` 미충족 4계열(`walking:B3`/`B4`·`running:R3`·
> `cycling:R2`, 32종)이 여전히 짝 필드 없이 막혀 있음을 확인 — 채우는 마이그레이션 별도 작성 —
> 티켓 20260908_1318. 이전: 2026-09-06 (휴식 4종 + `repeat_count` 조합 지원 — 휴식 키 1개까지,
> 전용 술어 `isRestDrivenRepeatCondition` 신설, 진행률 `'repeat'` 축 연결, 어드민 저장 가드도 함께
> 갱신 — 티켓 20260906_2056). 그 이전: v5 스칼라 7종(`max_elevation_m`·`max_speed_kmh`·`single_distance_km`·
> `single_elevation_m`·`avg_heartrate_bpm`·`avg_watts`·`avg_cadence`)·`weekly_streak`를
> `pending`→`engine`으로 전환, `cumulative_duration_hours`·`monthly_count` 신규 필드 추가(둘 다
> `engine`), `rest_after_long`의 짝 필드에 `duration_minutes`를 OR로 추가해 실제 발급 가능해짐,
> 반복 회차 계산에 「기간 단위 회차」(`streak_days`·`weekly_count`·`monthly_count`·`weekly_streak`
> + `repeat_count` 조합) 지원 추가, 케이던스 ×2 정규화(러닝·트레일러닝만, 자전거 제외) —
> 티켓 20260906_0110(CLOSED). 그 이전: `NormalizedActivity` 확장 6필드 수집·백필 경로(§2.1-1) 추가 —
> 티켓 20260905_0029. 그 이전: 배지트리 진행 계산 계층(§2.13) 신설·화면 연결(2b~2d)·계열 진행
> 스냅샷 테이블+정합성 트리거(3차 1단계, 마이그레이션 128)·직전 동기화 비교 배너(3차 2단계,
> 배너 텍스트만) — 티켓 20260904_0631/0921/1058/1156/1425)  
> **배지 운영 문서 4종 체계** — 이 문서(로직) + [`CONDITION_JSON_SPEC.md`](CONDITION_JSON_SPEC.md)(조건 필드 전체 스펙) + `액티비티배지 레시피.md`(액티비티배지 전체 목록) + `아이템북 레시피.xlsx`(아이템배지 전체 목록 + 트라이브 인접)  
> DB 시드: `supabase/migrations/033_reseed_activity_badges_v3.sql` (액티비티배지 115종) + `supabase/migrations/118_reapply_walking_badges_v4.sql` (걷기 신규 32종. 076_walking_badges_v4.sql로 2026-08-08 작성됐으나 프로덕션에 한 번도 실행되지 않은 채 방치돼 있던 것을 발견해 118로 재적용, 티켓 20260831_2100)

---

## 1. 전체 구조

Strava 활동 동기화(`src/lib/strava/sync.ts`) 1회가 두 엔진을 모두 호출한다:

```
Strava 싱크
 ├─ ① 액티비티배지 엔진 (badge-engine) — 조건 충족 시 결정론적 발급
 └─ ② 아이템배지 드랍 엔진 (drop-engine) — 확률·서사 기반 드랍
```

| 구분 | ① 액티비티배지 엔진 | ② 아이템배지 드랍 엔진 (JAM 2.0) |
|------|--------------------|--------------------------|
| 대상 | `type='activity'` (147종: 기존 5종목 체계 115종 + 걷기 v4 신규 32종) | `type='item'` (~900종: 10트라이브 × 10컬렉션) |
| 성격 | **성취의 증명** — 조건 달성 = 발급 (결정론) | **수집의 재미** — 활동당 최소 1개, 내용은 변동 (확률론) |
| 평가 기준 | 유저 **전체 활동 이력** 누적 평가 | **단일 활동**(이번 싱크 배치) 기준 |
| 저장 | `user_activity_badges` | `inventory_items` (일련번호 무작위) |
| 구현 파일 | `src/lib/badge-engine/index.ts` ✅ 구현 | `src/lib/drop-engine/syncIssue*.ts` ✅ JAM 2.0 발급(§3.0). 옛 v2(2026-07-21)는 2026-10-22에 지웠다 |
| 게이미피케이션 역할 | 장기 목표·티어 성장 (mastery) | 세션 보상·트라이브 서사·수집 (variable reward) |

**③ JAM! 카테고리 — 서비스 사용량 배지 (2026-09-10, 티켓 20260910_1557; 연속 동기화 일수
1종 추가 — 2026-09-11, 티켓 20260911_2304; 체크인 배지 보유 조건 2종 추가 — 2026-09-14,
티켓 20260914_1725; 믹스 행동 지표 3종 추가 — 2026-10-01, 티켓 20261001_0631; 드랍·픽업 행동
지표 4종 추가 — 2026-10-01, 티켓 20261001_0632; 미션·컬렉션·가입 경과일·활동일·체크인 일수 지표
6키 추가 — 2026-10-01, 티켓 20261001_0633)** —
badge-engine 밖의 세 번째 평가 경로.
`type='activity'`(위 ①과 같은 테이블)이지만 Strava 활동 이력이 아니라 팔로워 수·팔로잉 수·
하루 동기화 횟수·연속 동기화 일수·체크인 배지 보유 개수·믹스·드랍·픽업·미션 완료·컬렉션 완성·가입 경과일·활동일 같은 "서비스를 어떻게 쓰는가"를 잰다.
`badge_type` enum을 늘리는 대신 기존 `activity` 타입 안에서 `activity_types=[]`로 저장해
배지 트리에는 노출하지 않는다(`/badges` 일반 목록·프로필엔 정상 노출).

**체크인 배지 보유 조건 2종은 나머지 4종과 판정 구조가 다르다** — `follower_count` 등은
"유저 단위로 한 번 계산한 숫자"를 모든 후보에 그대로 비교하지만, `checkin_category_count`
(지정 카테고리 내 보유 개수)·`checkin_badge_count`(지정 목록 중 보유 개수)는 후보 배지마다
`condition_json`이 가리키는 카테고리·이름 목록이 달라 **후보별로** 현재값을 계산해야 한다.
그래서 `usageBadges.ts`는 발급 로직(등급형 성장 티어·레벨형 연속 발급)만
`issueQualifyingBadges()`로 공유하고, 현재값 계산 경로는 `evaluateUsageBadges()`(4종)와
`evaluateCheckinUsageBadges()`(체크인 2종)로 갈린다. 카테고리는 "effective category" —
`badges.category`(어드민 직접 지정) 우선, 없으면 연결된 `poi.category` 폴백 — 정의를
`admin/badges/page.tsx`와 공유한다. 트리거는 `sync.ts`의 `user_checkin_badge_earns` insert
성공 직후(체크인 배지 자체의 발급과는 별개 호출, try/catch로 격리해 이 평가가 실패해도
체크인 배지 발급·동기화 API 응답은 계속 성공한다).

**믹스 행동 지표 3종은 «유저가 한 행동»을 재는 별도 모듈이 판정한다** — 티켓
20261001_0631(상위 20260930_1456 ①)이 공용 틀을 만들었다. `combine_attempt_count`·
`combine_success_count`·`combine_fail_count`(정수 ≥1, 수치형)다. 판정·발급은
`jamActionBadges.ts`의 `evaluateJamActionBadges(userId, triggers, client?)`가 맡는다 —
후보 배지를 한 번 조회해 **요청한 지표를 가진 후보만** 남기고(없으면 값 계산 없이 종료),
지표별 계산 함수(`jamActionMetrics.ts`)로 현재값을 구해 `usageBadges.ts`의
`issueQualifyingBadges()`로 발급한다(등급형 성장 티어·레벨형 연속 발급·포인트·피드는
위 지표들과 같은 정책). 계산 함수는 DB 오류를 던지고, 호출부가 그 지표만 건너뛴다
(fail-closed) — 「센 값이 0」과 「세지 못함」을 섞지 않는다. `METRIC_COMPUTERS`가
`Record<JamActionMetric, …>`라 키를 더하고 계산 함수를 빠뜨리면 컴파일 오류다.
- **시도 = 성공 기록 수 + `no_recipe_match` 실패 수**(재료가 소각된 시도). 소각 전에 끝난
  실패(`invalid_count`·`items_not_found`·`recipe_not_found`)는 시도에도 실패에도 세지 않는다.
  빈손 성공(레시피는 일치했는데 보상이 전부 비어 재료만 소각됨)은 성공 1건이다.
- **운영자의 공개 전 시험 믹스는 2026-11-10부터 허용하지 않는다**(티켓 20261110_1030, 사용자 지시) — 공개 전 레시피는 운영자도
  믹스할 수 없고 `recipe_not_found`다. 아래는 엔진에 남아 있는 옵션(`allowUnreleased`)의 동작을 적은 것으로, 지금은 어디서도 켜지 않는다. 이전 서술: 운영자가 공개 시각 전의
  레시피를 믹스하면 `user_combine_success_logs`·`user_combine_fail_logs`에 행을 남기지 않고
  `jamTriggersForCombineResult`가 빈 배열을 돌려주므로 시도·성공·실패 횟수에
  들어가지 않는다(운영자가 «최초 성공» 표시를 먼저 차지하는 것을 막는다). 보상 지급과 재료 소각은
  일반 믹스와 같다. 시험 믹스의 범위와 이유는 `docs/service/content/COMBINE_RECIPES.md` 2절 「공개 시각」이
  단일 출처다.
- **«최초 성공» 표시는 배지 조건이 아니라 레시피의 첫 성공자 보상이 쓴다** — 성공 기록의 `is_recipe_first`는 레시피마다 DB가
  1행만 허용하고(부분 유일 인덱스), `record_combine_success_with_id`가 이번 믹스가 그 1행인지 돌려준다. 믹스가 이 값을 보고
  레시피의 `first_success_badge_id`를 지급한다(`docs/service/content/COMBINE_RECIPES.md`). 배지 조건 종류로는 쓰지 않는다
  (티켓 20261114_1705 4회차).
- **호출**: `POST /api/combine`이 믹스 결과가 나온 뒤 `runJamActionEvaluation()`
  (`jamActionRoute.ts`)을 부른다 — 성공이면 시도·성공(과 트라이브를 넘는 성공 수 등), `no_recipe_match`면
  시도·실패를 넘기고 그 밖의 실패는 판정하지 않는다(`jamTriggersForCombineResult`). 래퍼는
  획득한 배지가 있으면 기존 `activity_recap` 결산으로 알리고(`notifyActivityBadgesEarned`,
  `activityIds=[]`), **어떤 예외도 밖으로 던지지 않는다** — 판정·알림이 실패해도 믹스 응답은
  그대로다. 즉시 획득 연출 화면은 없다(알림함 결산과 피드만).
- **소급 한계**: 성공 기록은 마이그레이션 200 이후부터 쌓이고 과거 성공은 되살릴 수 없다.
  실패 로그는 2026-09-10(마이그레이션 153)부터 있다. 그래서 시도·성공 횟수는 성공 기록을
  시작한 날부터, 실패 횟수는 2026-09-10부터 센다.

**드랍·픽업 행동 지표 4종도 같은 틀 위에서 판정한다** — 티켓 20261001_0632(상위 20260930_1456 ②).
`jamActionBadges.ts`의 `JAM_ACTION_CONDITION_KEYS`·`METRIC_COMPUTERS`에 키와 계산 함수만 더했고
`evaluateJamActionBadges` 본문은 그대로다. 값은 전부 정수 ≥1이고, 계산은 `jamActionDropMetrics.ts`다.

| 키 | 세는 것 |
|---|---|
| `drop_item_count` | 내가 놓은 **서로 다른 아이템 개체** 수. 같은 개체를 몇 번 놓아도 1 |
| `pickup_item_count` | 내가 주운 서로 다른 개체 수. **자기 드랍은 뺀다.** 시스템 드랍·놓은 사람이 탈퇴한 드랍은 포함한다 |
| `pickup_from_user_count` | 내가 주운 드랍을 놓은 서로 다른 유저 수(함께 줍기). 자기·시스템·탈퇴 유저는 뺀다 |
| `picked_up_by_user_count` | 내가 놓은 드랍을 주운 서로 다른 유저 수(나눔가). 자기·탈퇴 유저(`picked_up_by` NULL)는 뺀다 |

- **원천은 `poi_drops`이고 드랍 1건 = 1행이다**(`create_user_drop`이 매번 INSERT, 픽업은
  `picked_up_by`를 채운다). 시스템 드랍(`source='system'`)과 놓은 사람이 탈퇴한 드랍
  (`dropper_user_id` NULL)을 구분해야 해서 `custody_events`가 아니라 `poi_drops`를 쓴다.
- **`inventory_item_id`가 있는 행만 센다**(2026-08-29 이전 행은 개체 연결이 없어 자동으로 빠진다).
  원시 행 수를 세는 지표는 없다 — A·B가 개체 X를 10번 왕복해 행이 20개여도 두 유저 모두 네 지표가
  1이다. 자기 드랍을 자기가 주운 것은 드랍 수에는 세고 픽업·함께 픽업·주워짐에는 세지 않는다.
  자기 픽업의 판별은 `src/lib/drop/self-pickup.ts`의 `isSelfPickup(drop, userId)` 한 곳이다(티켓 20261018_1812) — 챕터 점수(묶음 5)가 같은
  기준을 쓰고, 이 지표 계산·판정 트리거와 같은 정의인지는 `src/lib/drop/__tests__/self-pickup.test.ts`가 고정한다. 잠긴 개체의 드랍·픽업도 횟수는 똑같이 센다.
- **호출**: `POST /api/drops`가 성공한 뒤 놓은 사람의 `drop_item_count`를, `POST
  /api/drops/[dropId]/pickup`이 RPC 성공 뒤 줍는 사람과 놓은 사람을 각각 `after()`로 판정한다
  (`runJamActionEvaluation`). 실패 분기에서는 예약하지 않고 응답·상태·문구·소식 #13은 그대로다.
  어떤 드랍을 주웠느냐에 따라 다시 볼 지표가 갈리며 규칙은 `jamActionDropTriggers.ts`(순수)에 있다.

  | 픽업한 드랍 | 줍는 사람 | 놓은 사람 |
  |---|---|---|
  | 다른 유저의 드랍 | `pickup_item_count`·`pickup_from_user_count` | `picked_up_by_user_count`·`dropped_item_picked_up_count`(티켓 20261019_0542 2회) |
  | 시스템·탈퇴한 놓은 사람의 드랍 | `pickup_item_count` | 없음 |
  | 자기 드랍 | 없음(`after()` 예약 안 함) | 없음 |

  **주워짐은 놓은 사람에게 발급·알림한다**(기존 `activity_recap` 결산, `notifyActivityBadgesEarned`).
  믹스는 응답 전에 `await`하지만 픽업은 이미 왕복이 많고 두 유저 판정이 붙으며 획득 알림이
  알림함 결산뿐이라 응답 뒤(`after()`)로 미룬다. 한쪽 판정이 거부돼도 다른 쪽은 끝까지 돈다.
- **계산은 RPC가 아니라 순수 함수다**: `computeDropPickupMetrics(userId, myDrops, myPickups)`가
  규칙을 들고 있어 vitest로 직접 검증한다. 조회는 놓은 사람 기준·주운 사람 기준 두 가지이며
  `.order('id').range()` 1,000행 페이지로 끝까지 읽고 **30페이지(30,000행)를 넘으면 오류**를 던져
  그 지표만 건너뛴다(fail-closed). 한 유저의 대상 행이 약 2,000을 넘으면 `COUNT(DISTINCT)` RPC로
  옮긴다(SQL 등가식은 `jamActionDropMetrics.ts` 머리 주석과 마이그레이션 202 검증 주석).
  조회는 마이그레이션 202의 부분 인덱스(`idx_poi_drops_dropper_lookup`·`idx_poi_drops_picker_lookup`)가
  받친다.

**미션·컬렉션·가입 경과일·활동일·체크인 일수 지표 6키도 같은 틀 위에서 판정한다** — 티켓
20261001_0633(상위 20260930_1456 ③). `jamActionBadges.ts`의 `JAM_ACTION_CONDITION_KEYS`·`METRIC_COMPUTERS`에
주 키 5개와 계산 함수를 더했고, 보조 키 1개(`signup_recent_active_days`)는 트리거가 아니라
`JAM_ACTION_MODIFIER_KEYS`에 따로 둔다. 값은 전부 정수 ≥1이다. 계산은 두 모듈이 나눈다 —
`jamActionCompletionMetrics.ts`(미션·컬렉션)와 `jamActionDayMetrics.ts`(가입 경과일·활동일·체크인 일수).

| 키 | 값 | 세는 것 |
|---|---|---|
| `mission_complete_count` | 정수 ≥1 | 내가 완료한 **서로 다른 미션** 수. 전체 기록(가입 이전 포함). 원천 `user_mission_completions`는 `UNIQUE(user_id, mission_id)`라 행 수가 곧 서로 다른 미션 수다 |
| `collection_complete_count` | 정수 ≥1 | 내가 완성한 **서로 다른 컬렉션** 수. 전체 기록. 원천은 옛 완성 표 `user_item_book_completions`(PK `(user_id, item_book_id)`)와 등급 완성 표 `user_item_book_tier_completions`(PK `(user_id, item_book_id, tier)`) 둘이다. **등급 하나라도 완성하면 센다, 컬렉션당 최대 1** — 컬렉션 id 기준으로 합쳐 한 컬렉션의 등급 행이 여러 개여도, 두 표에 같은 컬렉션이 겹쳐도 한 번만 센다(티켓 20261022_0939 1회). 선택 인자 `window`는 두 표의 `completed_at`에 모두 건다. 장착 해제·교체는 이 기록을 지우지 않는다 |
| `days_since_signup` | 정수 1~3650 | 가입한 날(KST)부터 오늘(KST)까지의 **날짜 차**. 가입한 날이 0. 24시간 경과가 아니라 한국 날짜가 바뀐 횟수다 |
| `signup_recent_active_days` | 정수 1~30, 선택 | `days_since_signup`의 **보조 키**. 오늘(KST)을 포함한 최근 30일(오늘-29일 ~ 오늘) 가운데 활동한 날 수 |
| `weekly_active_days` | 정수 1~7 | 월~일(KST) 한 주 안의 활동한 날 수. **역대 최고 주**의 값 |
| `same_spot_checkin_days` | 정수 ≥1 | 지점(`poi_id`)별 체크인한 서로 다른 날(KST) 수의 **최댓값**. 지점별 일수의 합이 아니다 |

- **「활동한 날」은 하나의 정의를 쓴다**: 가입한 날(KST) 이후, 아래 ①을 통과한 활동의 시작 날짜(KST) ∪
  ②체크인한 날. 최근 30일 활동일과 주간 활동일이 이 정의를 공유한다.
  - **가입 이전 기록(R1)**: 가입한 날 이전의 활동·체크인은 세지 않는다. 가입한 날 당일은 센다.
    미션·컬렉션은 이 규칙이 아니라 전체 기록을 센다.
  - **① 활동의 범위(R2)**: JAM! 종목(`normalized.jamActivityType`이 있는 활동)만 센다. 걷기는 축1 게이트
    (`passesWalkingGate`: 0.5km·10분 이상, 평균 시속 2~8km, §2.10)를 통과해야 하고, 모든 종목은 차량
    속도 필터(평균 시속 ≤ `abusing_policy.vehicle_speed_filter_kmh`)를 통과해야 한다. 정책 값이 유한한
    양수가 아니면 기본값 60으로 판정한다 — 동기화(`sync.ts`)와 같은 해석을 `effectiveVehicleSpeedFilterKmh`
    (`abusing/policy.ts`) 한 함수로 모았다. `normalized`가 없거나 판정 필드가 숫자가 아니면 그 활동은 세지 않는다.
  - **② 체크인한 날(R5)**: 체크인을 만든 활동의 날짜(`user_checkin_badge_earns.triggered_by_activity_date`, KST)로
    센다. 이 값이 없는 행은 세지 않는다. 동기화 시각(`earned_at`)이 아닌 이유는 며칠 뒤에 동기화한
    체크인이 있기 때문이다(2026-10-01 라이브 71행 중 45행이 `earned_at`의 KST 날짜와 활동 날짜가 다르다).
    체크인한 날에는 ①의 필터를 적용하지 않는다. 같은 날 활동과 체크인이 함께 있으면 1일이다.
  - **동기화만 한 날은 세지 않는다**: `user_daily_sync_counts`(동기화한 날)는 읽지 않는다 — 코드 구조로 보장한다.
- **주 경계는 KST다**: 일요일 23:00 KST는 지난 주이고 월요일 00:00 KST는 새 주다. 예전 `activityFilters.ts`의
  `getMondayKey`는 서버 로컬 시간대로 자정을 만들어(`setHours`·`getDay`) 서버 시간대가 바뀌면 같은 입력의 주 경계가
  달라졌고, 티켓 20261019_1312 2회에 제거했다(활동 판정의 주 키는 `kstWeekKeyOf`). `jamActionDayMetrics.ts`의
  `kstWeekStartKey`는 `YYYY-MM-DD` 문자열을 `Date.UTC`로만 계산해 `process.env.TZ`와 무관하다.
  활동은 `strava_activities.start_date`(timestamptz, 현지 시각 열은 없다)를 KST 날짜로 옮긴다.
- **보조 키(R3)**: `days_since_signup` 배지에 `signup_recent_active_days`가 있으면 가입 일수와 최근 30일
  활동일을 둘 다 채워야 발급한다. 비우면 가입 일수만 본다. 전용 분기가 가입 경과일을 한 번 계산하고, 후보 중
  보조 키가 숫자인 배지가 있을 때만 최근 활동일을 한 번 더 계산한다. 어느 계산이든 던지면 이 분기 전체를
  건너뛴다(fail-closed). 보조 키는 **사용량 지표가 아니다** — `USAGE_METRIC_CONDITION_KEYS`에서 빼서 「한 배지에
  사용량 지표 하나」 가드(티켓 20261001_0712)가 `days_since_signup` + 보조 키 조합을 막지 않게 했다. 보조 키만
  저장하는 것은 막는다(`PAIR_ENFORCED_CONDITION_KEYS`, 짝 필드 오류 문구).
- **호출 지점**: 동기화는 `sync.ts` 안의 `evaluateJamActionSafely`가 부른다(주입된 supabase를 그대로 넘기고,
  던지면 로그만 남기고 빈 배열). 어떤 키를 넘기는지는 `jamActionProgressTriggers.ts`(순수)가 정한다.

  | 호출 지점 | 판정하는 지표 | 방식 |
  |---|---|---|
  | 새 활동이 있는 동기화의 끝(`processFetchedActivities`) | 주 키 17개(`JAM_SYNC_TRIGGERS`, 티켓 20261018_1815에서 JAM 2종·챕터가, 티켓 20261019_0542에서 활동 기반 5종과 체크인·JAM 4종이 늘었다) | 활동 기록 저장·`recordDailySyncAndEvaluate` 뒤, 결산 앞에서 1회. 획득 id는 결산(`notifyActivityBadgesEarned`)과 `earnedBadgeIds`에 합치고 반환의 `badges` 수에는 넣지 않는다 |
  | 새 활동이 없는 동기화(빈 배치 이른 반환) | 가입 경과일(`JAM_EMPTY_SYNC_TRIGGERS`) | `evaluateBadges` 뒤 1회. 날짜가 지나면 값이 바뀌는 지표는 이것뿐이다. 오래 쉰 계정은 보조 키가 막는다(R4) |
  | 컬렉션 장착 `POST /api/itembooks/[id]/slot` 성공 | `collection_complete_count`(`jamTriggersForSlot`) | `after()` 예약 1회 안에서 챕터 점수 «컬렉션 완성»(`awardSlotCollectionScore`)과 «컬렉션 보상 배지 발급(`runSlotRewardIssue`) 뒤 판정(`runJamActionEvaluation`)»을 `Promise.allSettled`로 함께 돌린다. 이용 정지 중이면 장착 자체를 403으로 막는다(티켓 20261019_1315 3회). 해제(DELETE)·교체(PATCH)·실패 분기에서는 예약하지 않는다. 장착 RPC가 완성 여부를 돌려주지 않아 장착이 성공할 때마다 판정하며, 완성이 아닌 장착이면 값이 그대로라 발급되지 않는다(R6) |
  | 기존 유저 재평가 배치 `POST /api/admin/badges/reevaluate-all`(`reevaluateUsersForCatalog`) | `JAM_ACTION_CONDITION_KEYS` 전체 + 사용량 지표 6종 | 유저마다 메인 엔진(`evaluateBadgesDetailed`) 뒤 JAM! → 사용량(`reevaluateUsageMetricBadges`) 순으로 각 1회, 각각 별도 `try/catch`. `dryRun`·`silent: true`·`triggeredByPrefix: 'catalog_reevaluation'`을 넘겨 dry-run은 아무것도 쓰지 않고 피드는 만들지 않으며 포인트는 정상 지급한다. 알림은 부르지 않는다. 절차·응답 필드는 §2.17 |

  동기화 끝에서 한 번에 판정하는 이유: 활동 기록 저장(`recordProcessedActivities`)이 판정보다 앞서야 주간 활동일이
  이번 배치를 본다. 체크인 루프나 미션 판정 직후에 따로 부르면 호출마다 배지 전체를 읽는다. `user_checkin_badge_earns`
  insert는 `sync.ts`에서만, 미션 완료(`checkMissions`)와 아이템북 완성 보정(`checkItemBookCompletion`)도 `sync.ts`에서만
  호출되어(2026-10-01 grep) 동기화가 끝나는 시점이면 충분하다. 컬렉션 완성은 장착 RPC(`slot_item_into_book`)에서도
  일어나서 장착 라우트가 따로 판정한다. 장착 RPC는 완성 기록과 JAM 포인트만 만들고 컬렉션 보상 배지(`reward_badge_id`)는 주지
  않으므로, 장착 라우트가 응답 뒤에 `runSlotRewardIssue`(`lib/itembook/slotReward.ts`)로 그 컬렉션의 보상 배지도 발급한다.
  동기화 보정과 장착 라우트는 같은 발급 함수 `issueItemBookRewardBadges`(`checker.ts`)를 쓰며, 보정은 완성 기록이 이미
  있어도 보상 배지가 없으면 따라잡아 발급한다. 이미 보유했거나 동시 발급 경합(`23505`)이면 건너뛰어 같은 배지는 한 번만
  나간다(티켓 20261001_0635). 기존 유저 재평가 배치(`reevaluateCatalog.ts`)는 위 표의 마지막 행처럼 유저마다
  `JAM_ACTION_CONDITION_KEYS` 전체를 한 번에 넘긴다(티켓 20261001_0634). 사용량 지표 6종도 그 뒤에 이어서 돌린다(티켓 20261001_1022).
- **순환 방지**: `sync.ts`가 `jamActionBadges.ts`를 import하므로 `jamActionBadges.ts`는 `@/lib/strava/sync`도,
  `sync.ts`를 import하는 `jamActionRoute.ts`도 import하지 않는다(테스트가 소스 텍스트로 확인한다).
  `jamActionProgressTriggers.ts`는 `jamActionBadges`를 type으로만 가져온다.
- **페이징**: 활동·체크인 조회는 `jamActionPaging.ts`의 공용 `selectAllPages`로 `.order('id').range()` 1,000행
  페이지를 끝까지 읽고, **30페이지(30,000행)를 넘으면 오류**를 던져 그 지표만 건너뛴다. 드랍·픽업 지표도 같은
  함수를 쓴다(오류 메시지 접두어는 모듈 이름으로 유지).
- **알려진 한계 — 수동 입력 활동**: `normalizeActivity`(`sync.ts`)가 Strava의 `manual` 표시를 옮기지 않아
  저장된 정보만으로는 손으로 입력한 활동을 가를 수 없다(아래 공통 정책의 «수동 입력 활동은 현재 걸러지지 않는다» 참고). 활동일
  지표에는 R2 필터만 걸린다. 잔여 위험은 배지 임계값과 포인트를 작게 두어 줄인다.
- SQL 등가식(읽기 전용 기준값)은 `jamActionDayMetrics.ts`·`jamActionCompletionMetrics.ts` 머리 주석과 마이그레이션
  203 검증 주석에 있다. 새 테이블·함수·인덱스는 없다(원천 네 테이블 모두 `user_id` 선두 인덱스가 있다).

**새 JAM 조건 5종과 JAM·챕터 3종도 같은 틀 위에서 판정한다** — 티켓 20261018_1815(JAM 2.0 운영 로직 10.2절, 2회). `jamActionBadges.ts`의
`JAM_ACTION_CONDITION_KEYS`·`METRIC_COMPUTERS`에 키 8개와 계산 함수를 더했다. 값은 전부 정수 ≥1이고 허용 키는 마이그레이션 242가 CHECK에 넓혔다(72 → 80).
계산은 두 모듈이 나눈다 — `jamActionItemMetrics.ts`(새 JAM 조건 5종)와 `jamActionJamMetrics.ts`(JAM·챕터). **새 SQL 없이 supabase-js 읽기만 쓴다.**

| 키 | 값 | 세는 것 | 판정 시점 |
|---|---|---|---|
| `capsule_open_count` | 정수 ≥1 | **퇴역 키(2026-11-28, 새로 고를 수 없고 옛 행만 평가, 티켓 20261127_1743)** — 캡슐 폐지(2026-11-27 사용자 결정, 상위 티켓 20261127_1720)로 어드민 폼의 새 입력 칸에서 빠졌고 옛 행의 값·평가는 그대로다. 캡슐을 연 횟수. `capsule_opens` 행 수. 이 키를 쓰던 J8-1 «봉투 속 한 장» 계열 배지 5개는 2026-11-28 마이그레이션 370으로 비활성(소프트 삭제)했다(티켓 20261127_1744) | 옛 동기화 자동 채움의 열기 뒤(옛 `POST /api/capsule/open`은 티켓 20261028_1742 1회에서 지움). 동기화는 챕터 게이지 승급 전환(티켓 20261127_1729) 뒤 이 지표를 더 판정하지 않는다(`strava/sync.ts` 주석) |
| `locked_item_open_count` | 정수 ≥1 | 잠긴 아이템 배지를 연 횟수. `inventory_item_events`의 `unlocked` 행 수 | `POST /api/inventory/items/[itemId]/open` 성공 뒤 `after()` |
| `locked_item_pickup_count` | 정수 ≥1 | 픽업 **당시 잠겨 있던 서로 다른 개체** 수. 자기 드랍 제외, 같은 개체는 1. 「당시 잠김」은 기록이 없어 개체의 현재 `locked`와 `unlocked_at`·`poi_drops.picked_up_at`으로 가린다(잠김은 한 번 열면 되돌아오지 않는다) | 픽업 성공 뒤 줍는 사람 |
| `other_tribe_item_kinds_count` | 정수 ≥1 | 지금 가진 개체(`inventory_id`가 내 인벤토리, `destroyed_at` 없음) 가운데 내 소속과 다른 트라이브 배지의 서로 다른 종류 수. 잠긴 개체도 센다. 내 소속이나 배지의 트라이브가 없으면 세지 않는다 | 픽업·믹스 성공 뒤(옛 캡슐 열기 뒤 판정은 캡슐 폐지로 더는 일어나지 않는다. 챕터 오름 보상 지급 뒤 판정은 미확인) |
| `cross_tribe_combine_success_count` | 정수 ≥1 | 믹스 성공 기록 중 재료가 `badges.tribe_id` 기준 2개 이상 트라이브에 걸친 행 수 | `POST /api/combine` 성공 뒤 |
| `jam_total_earned` | 정수 ≥1 | 지금까지 모은 JAM. `jam_wallets.total_earned`(가진 양이 아니다)에 `jam_service_daily.amount` 전체 합(서비스 활동 JAM)을 더한다. 소멸한 JAM은 세지 않는다 | 동기화 끝, 서비스 활동 JAM 지급 직후 |
| `jam_weekly_earned` | 정수 ≥1 | 월~일(KST) 한 주에 모은 JAM의 역대 최고 주 값. `jam_daily_earned`와 `jam_service_daily`를 날짜별로 더한 뒤 주별로 합산(`kstWeekStartKey`) | 동기화 끝, 서비스 활동 JAM 지급 직후 |
| `chapter_reached` | 정수 ≥1 | 도달한 챕터 번호. `user_chapters.chapter_no`(없거나 NULL이면 0) | 동기화 끝 + 챕터 오름 직후. 챕터가 오르면 오름 처리(`lib/chapter/rise.ts`, 티켓 20261019_1316)가 `runJamActionEvaluation(userId, ['chapter_reached'])`로 바로 판정한다(챕터 1 시작 포함). 동기화 안의 JAM 정산에서 난 오름만 동기화 끝 판정이 이어서 읽어 오름 직후 판정을 건너뛴다 |

- 트리거 규칙은 `jamActionProgressTriggers.ts`(`JAM_SYNC_TRIGGERS` 17키, `jamTriggersForCapsuleOpen`, `jamTriggersForLockedItemOpen`),
  `jamActionDropTriggers.ts`(`jamTriggersForPickup`의 줍는 사람에 2키, 놓은 사람에 `dropped_item_picked_up_count`), `lib/combine/index.ts`의 `jamTriggersForCombineResult`(성공에 2키)가 정한다.
- JAM 정산(`settleActivities`)이 동기화 안에서 `JAM_SYNC_TRIGGERS` 판정보다 앞서 일어나므로 같은 동기화의 JAM이 바로 보인다.
- 행을 끌어와 세는 지표(잠긴 픽업·다른 트라이브 종류·트라이브를 넘는 믹스·주간 JAM)도 `selectAllPages`의 30,000행 상한을 쓴다.
**활동 기반 새 지표 6종도 같은 틀 위에서 판정한다** — 티켓 20261019_0542 1회(JAM 2.0 액티비티 배지 조건 엔진 보강, 새 계열 1-4·2-2·3-4·3-5·5-2).
`jamActionKeys.ts`·`jamActionBadges.ts`의 `METRIC_COMPUTERS`에 키와 계산 함수를 더했고 값은 정수 ≥1(`active_week_min_days`만 1~7)이다. 허용 키는
마이그레이션 246이 CHECK에 넓혔다(80 → 86). 계산은 `jamActionActivityMetrics.ts`가 맡는다. **새 SQL 없이 supabase-js 읽기만 쓴다.**
「활동한 날」은 인정된 활동(`strava_activities`의 `filter_reason IS NULL`, 가입한 날(KST) 0시 이후, JAM! 종목이 있고 걷기는 축1 게이트를 통과)이 있는
KST 날짜다(`timeBands.ts`의 `kstDateKeyOfStart`). **체크인만 한 날은 세지 않는다**(`weekly_active_days`와 다르다). 같은 날 여러 활동은 1일이고 주는
월~일(KST)이다.

| 키 | 값 | 세는 것 | 판정 시점 |
|---|---|---|---|
| `active_week_streak` | 정수 ≥1 | 한 주(월~일)에 활동한 날이 `active_week_min_days` 이상인 주가 이어진 최장 주 수(1-4는 `active_week_min_days: 3`) | 동기화 끝 |
| `active_week_min_days` | 정수 1~7 | **보조 키**(선택, 기본 1, 단독 저장 불가). «채운 주»의 최소 활동일. 지표가 아니라 `USAGE_METRIC_CONDITION_KEYS`에서 빠지고 `JAM_ACTION_MODIFIER_KEYS`에 든다 | — |
| `return_streak_weeks` | 정수 ≥1 | 7일 이상 쉬었다가(`RETURN_REST_DAYS`, 두 활동일 사이 활동 없는 날 ≥ 7) 돌아온 뒤, **돌아온 날이 속한 주를 1주로** 바로 다음 주들에 활동이 이어지는 만큼의 최댓값(2-2). 첫 활동은 복귀가 아니다 | 동기화 끝 |
| `full_week_count` | 정수 ≥1 | 월~일 7일을 모두 활동한 주의 수(3-4) | 동기화 끝 |
| `full_season_year_count` | 정수 ≥1 | 달력 연도(KST) 안에 봄(3~5월)·여름(6~8월)·가을(9~11월)·겨울(12·1·2월)에 모두 활동한 해의 수(3-5). 1·2월과 12월은 모두 겨울이라 2025년 12월은 2026년의 겨울을 채우지 않는다 | 동기화 끝 |
| `distinct_activity_type_count` | 정수 ≥1 | 인정된 활동의 서로 다른 종목 수(5-2) | 동기화 끝 |

- `active_week_streak`는 후보마다 보조 키가 달라 `days_since_signup`처럼 **전용 분기**다: 활동을 한 번만 읽고 `active_week_min_days` 값별로
  연속 주 수를 한 번씩 계산해 후보에 비교한다. 나머지 4키는 `METRIC_COMPUTERS`의 수치형 지표다.
- 동기화 끝에서 5키가 모두 활동 기록을 따로 읽는다(후보 배지가 있는 키만 계산). 활동 행은 `selectAllPages`의 30,000행 상한을 쓴다.
- 이 키들은 아직 입력된 배지가 없다 — 계열 입력은 같은 티켓의 3회(마이그레이션 248 시드)다.

**체크인·드랍·JAM 새 지표 6종도 같은 틀 위에서 판정한다** — 티켓 20261019_0542 2회(새 계열 5-1·5-4·5-5·7-3·7-4·8-4. 8-5는 기존 `pickup_item_count`를 쓰므로
새 키가 없고, 레지스트리 최대값(1,000,000)이 레벨 사다리 1·5·30·50·100을 담는다). 키는 `jamActionKeys.ts`, 계산 함수는 `METRIC_COMPUTERS`에 더했고
허용 키는 마이그레이션 247이 CHECK에 넓혔다(86 → 92). **새 SQL 없이 supabase-js 읽기만 쓴다.** 값은 정수 ≥1이다.

| 키 | 세는 것 | 계산 | 판정 시점 |
|---|---|---|---|
| `new_checkin_badge_count` | 새로 받은 체크인 배지의 서로 다른 종류 수(5-1, 5-4는 값 1). 같은 배지를 다시 받거나 다른 장소에서 받아도 1종류 | `jamActionCheckinMetrics.ts` — `user_checkin_badge_earns`의 서로 다른 `badge_id` | 동기화 끝 |
| `checkin_season_year_count` | 달력 연도(KST) 안에 봄(3~5월)·여름(6~8월)·가을(9~11월)·겨울(12·1·2월) 네 계절 모두에서 **새 체크인 배지**를 받은 해의 수(5-5) | 같은 파일 — 배지별로 처음 받은 줄(날짜가 가장 이른 줄)의 날짜로 계절·해를 센다. 다시 받은 줄은 다른 계절을 채우지 못한다 | 동기화 끝 |
| `dropped_item_picked_up_count` | 내가 드랍한 서로 다른 아이템(`poi_drops`의 `dropper_user_id`가 나, `picked_up_by`가 다른 유저인 서로 다른 `inventory_item_id`) 수(8-4) | `jamActionDropMetrics.ts` — 왕복 드랍·픽업은 1아이템, 내가 줍은 것·미픽업·탈퇴한 줍는 사람은 제외 | 다른 유저가 픽업한 직후(놓은 사람에게, `jamTriggersForPickup`) |
| `jam_week_count` | 월~일(KST) 한 주에 `jam_week_min_earned` 이상 JAM을 모은 주의 수(7-3) | `jamActionJamMetrics.ts` — `jam_daily_earned`와 `jam_service_daily`(KST 날짜별)를 더해 주로 합산 | 동기화 끝, 서비스 활동 JAM 지급 직후 |
| `jam_week_streak` | 그런 주가 바로 다음 주끼리 이어진 최장 주 수(7-4). JAM을 못 모은 주가 끼면 끊긴다 | 같은 파일 | 동기화 끝, 서비스 활동 JAM 지급 직후 |
| `jam_week_min_earned` | **보조 키**(선택, 기본 1, 단독 저장 불가 — `jam_week_count`·`jam_week_streak` 중 하나와 함께). «기준을 넘긴 주»의 최소 모은 JAM(7-3·7-4는 230). `USAGE_METRIC_CONDITION_KEYS`에서 빠지고 `JAM_ACTION_MODIFIER_KEYS`에 든다 | — | — |

- 「새로 받은 체크인 배지」는 한 유저가 한 배지로 가진 방문 기록 가운데 **처음 받은 줄**이다(`record_checkin_earn`의 `is_first`와 같다, 마이그레이션 241).
  «처음»은 활동 시작 시각(`triggered_by_activity_date`, 없으면 `earned_at`)이 가장 이른 줄이다. 날짜는 KST이고 한 해는 달력 연도라 2025년 12월은
  2026년의 겨울을 채우지 않는다. `new_checkin_badge_count`는 날짜를 읽을 수 없는 줄도 배지 종류로 세고 `checkin_season_year_count`는 그런 배지를 뺀다.
- `jam_week_count`·`jam_week_streak`는 후보마다 보조 키가 달라 `active_week_streak`처럼 **전용 분기**다: 날짜별 JAM을 한 번만 읽고 `jam_week_min_earned`
  값별로 한 번씩 계산해 후보에 비교한다. 기존 `jam_weekly_earned`(역대 최고 한 주의 값)와 다르다 — 그쪽은 주 하나의 숫자라 «200 이상 모은 주의 수»를 세지 못한다.
- 체크인 배지 발급은 동기화 안의 체크인 루프에서, JAM 정산은 동기화 안에서 일어나므로 둘 다 끝난 뒤 동기화 끝(`JAM_SYNC_TRIGGERS`)에서 한 번에 판정한다.
  드랍 지표만 픽업 라우트가 `after()`로 판정한다. 행은 `selectAllPages`의 30,000행 상한을 쓴다.
- 이 키들도 아직 입력된 배지가 없다 — 계열 입력은 같은 티켓의 3회(마이그레이션 248 시드)다.

- 이용 조건(`daily_sync_count`)은 새 활동을 1개 이상 가져온 동기화만 센다 — 코드(`sync.ts`가 `evaluateWithoutNewActivities` 이른 반환 뒤에서만
  `recordDailySyncAndEvaluate`를 부른다)와 시험(`sync-usage-badge-hook.test.ts`의 «synced=0(빈 배치)에서는 훅이 호출되지 않는다»)이 같다.

**어드민 분류는 `admin_category='jam'`(마이그레이션 156, 티켓 20260910_2055)** — 위
평가 로직과는 별개로, 어드민이 이 배지들을 목록 필터·계열관리·게이트미션·아이템북·
시뮬레이터·액티비티 배지 제작 화면 검색 6개 화면에서 구분·관리하기 위한 순수 분류 컬럼이다.
체크인 배지 전용인 `category`(지점 카테고리, `poi_categories` FK)와는 완전히 별개 컬럼 —
이름이 비슷하다고 섞어 쓰지 않는다. 판별은 `badge-labels.ts`의 `isJamCategoryBadge()`가
단일 출처다.

**화면 표시는 종목의 여섯 번째 항목처럼 다룬다(2026-09-10, 티켓 20260910_2258)** —
판정 필드(`activity_types`, Strava 화이트리스트)는 손대지 않되, 어드민·유저가 보는 목록에서는
JAM!을 "달리기·자전거·트레일러닝·등산·걷기"와 나란한 분류 하나로 노출한다.
- **어드민**: `/admin/badges` 목록 필터가 "액티비티"와 "카테고리" 두 드롭다운으로 쪼개져
  있던 것을 하나로 통합했고, `BadgeSearchSelect`(아이템북 검색)·`BadgeForm`(활동 종류
  체크박스 그룹)도 JAM!을 별도 칩·별도 섹션이 아니라 같은 자리에 섞어 보여준다.
- **유저**: 배지 메뉴 액티비티 탭(`/badges`, `BadgesClient.tsx`)의 분류 필터에도 JAM!이
  여섯 번째 옵션으로 뜬다. 필터링은 `activity_types.includes()`가 아니라
  `admin_category==='jam'`로 판정한다 — `ActivityType`(DB `activity_types` 컬럼 유니온)
  자체에는 `'jam'`을 합치지 않고, `BadgesClient.tsx` 내부의 필터 전용 타입으로만 좁혔다.
  배지 트리(`/badges/tree`)는 이 변경 대상이 아니다 — 여전히 미노출.
- 알려진 잔여 이슈: `utils.ts`의 `ACTIVITY_TYPE_LABELS`가 배지 메뉴 전용이 아니라
  `/admin/activity-badge-template`(옛 `/admin/activity-badge-image`)과 공유하는 맵이라, JAM! 라벨 추가가 그 화면의 종목 검색
  드롭다운에도 새어 들어간다(검색 API가 이미 `admin_category='jam'`을 제외해 선택해도
  결과는 0건 — 기능 오작동은 없음). 정리는 후속 티켓([20260910_2316](../../tickets/p3-low/20260910_2316_UI_ACTIVITY_TYPE_LABELS공유모듈-JAM라벨오염.md)) 참고.

**발급 시 알림함(`/notifications`) 반영(2026-09-10, 티켓 20260910_2258)** — 새
`NotificationType`을 만들지 않고 기존 `activity_recap` 결산을 그대로 재사용한다.
- **동기화 경로**: `sync.ts`가 `recordDailySyncAndEvaluate` 평가 결과와 JAM! 행동 지표
  평가 결과(`evaluateJamActionSafely`, 티켓 20261001_0633)를 `notifyActivityBadgesEarned` 호출 인자에
  활동배지 id와 합쳐서(`[...activityBadgeIds, ...usageEarned.map(b => b.id),
  ...jamEarned.map(b => b.id)]`) 넘긴다. 호출 시점을 사용량 배지 평가 이후로 늦췄을
  뿐, 함수 내부 로직(badge id → `badges` 재조회 → 결산)은 배지 종류를 가정하지 않아
  그대로 재사용된다.
- **팔로우 경로**: `follows/route.ts`가 `evaluateUsageBadges` 발급 결과(actor의
  following_count, target의 follower_count 양쪽)가 있으면 `notifyActivityBadgesEarned`를
  `activityIds=[]`로 호출해 결산 알림을 남긴다. 이전에는 이 경로에 알림 생성 호출 자체가
  없어 JAM! 배지를 획득해도 본인에게 알림이 전혀 가지 않았다.

| | ① 액티비티배지 엔진 | ③ 서비스 사용량 배지 |
|---|---|---|
| 트리거 | Strava 동기화 1회(배치) | `POST /api/follows`(팔로우 성공 직후) · `syncStravaActivities()`(`synced>0`일 때만) · `user_checkin_badge_earns` insert 성공 직후(체크인 배지 발급 직후) · `POST /api/combine`(믹스 결과가 나온 직후) · `POST /api/drops`(드랍 성공 직후, `after()`) · `POST /api/drops/[dropId]/pickup`(픽업 성공 직후, `after()`) · `syncStravaActivities()`의 동기화 끝(새 활동이 있으면 주 키 17개, 새 활동이 없으면 `days_since_signup`) · `POST /api/itembooks/[id]/slot`(장착 성공 직후, `after()`) · `POST /api/capsule/open`·`POST /api/inventory/items/[itemId]/open`(열기 성공 직후, `after()`, 티켓 20261018_1815) |
| 조건 필드 | `evaluation: 'engine'` — badge-engine이 직접 수치 검사 | `follower_count`/`following_count`/`daily_sync_count`/`daily_sync_streak_days`/`checkin_category_count`/`checkin_badge_count`/`combine_attempt_count`/`combine_success_count`/`combine_fail_count`/`drop_item_count`/`pickup_item_count`/`pickup_from_user_count`/`picked_up_by_user_count`/`mission_complete_count`/`collection_complete_count`/`days_since_signup`/`weekly_active_days`/`same_spot_checkin_days`/`capsule_open_count`/`locked_item_open_count`/`locked_item_pickup_count`/`other_tribe_item_kinds_count`/`cross_tribe_combine_success_count`/`jam_total_earned`/`jam_weekly_earned`/`chapter_reached`/`active_week_streak`/`return_streak_weeks`/`full_week_count`/`full_season_year_count`/`distinct_activity_type_count`/`new_checkin_badge_count`/`checkin_season_year_count`/`dropped_item_picked_up_count`/`jam_week_count`/`jam_week_streak`(+ 보조 키 `signup_recent_active_days`·`active_week_min_days`·`jam_week_min_earned`), `role: 'meta'` + `evaluation: 'external'`(`mission_reward`와 같은 자리) — badge-engine의 `evaluateConditionDetailed`는 이 필드들을 **항상 fail** 처리(measurable 필드 없음) |
| 실제 평가·발급 | `src/lib/badge-engine/index.ts`의 `evaluateBadgesDetailed()` | `src/lib/badge-engine/usageBadges.ts`의 `evaluateUsageBadges()`(4종)·`evaluateCheckinUsageBadges()`(체크인 2종) · `src/lib/badge-engine/jamActionBadges.ts`의 `evaluateJamActionBadges()`(믹스·드랍·픽업·미션·컬렉션·가입 경과일·활동일·체크인 일수·캡슐(퇴역 키 `capsule_open_count`)·잠긴 개체·다른 트라이브·JAM·챕터·활동 기반·체크인·드랍·JAM 주 행동 31종, 보조 키 3개 별도) — 모두 §2.2 Step 3-A(등급형 성장 티어)·Step 3-B(레벨형 연속 발급)와 같은 정책을 `issueQualifyingBadges()`로 공유 재구현(선행 배지·교차 게이트·**반복형(`repeat_count`) 미지원** — `isLeveledBadge()` 이진 판정만 써서 등급형/레벨형만 가른다. 저장 시점 가드는 아래 참고, 티켓 20260910_1719·20260914_1725) |
| 카운터 원천 | `strava_activities` | `user_follows`(COUNT) · `user_daily_sync_counts`(`increment_daily_sync_count()` RPC로 원자 증가 — `daily_sync_count`·`daily_sync_streak_days` 파생) · `user_checkin_badge_earns` × effective category(카테고리 지표) · `user_checkin_badge_earns` × 이름→id 해석(목록 지표) · `user_combine_success_logs`(성공 기록 행 수·최초 표시 행) · `user_combine_fail_logs`(`fail_reason='no_recipe_match'` 수) · `poi_drops`(`inventory_item_id`가 있는 행의 서로 다른 개체·유저 수) · `user_mission_completions`(행 수) · `user_item_book_completions`·`user_item_book_tier_completions`(`collection_complete_count`: 두 표에서 읽은 컬렉션 id의 서로 다른 개수) · `strava_activities`(`start_date`·`normalized`)와 `user_checkin_badge_earns`(`poi_id`·`triggered_by_activity_date`)의 가입한 날 이후 행(활동한 날·같은 지점 일수), `users.created_at`(가입 경과일) |

필드 스펙은 [`CONDITION_JSON_SPEC.md`](CONDITION_JSON_SPEC.md) §3(메타데이터 필드) 참고.
언팔로우(`DELETE /api/follows/[userId]`)는 평가를 트리거하지 않는다 — 감소만 일어나고
신규 발급은 없으므로, 이미 발급된 배지도 회수하지 않는다(조건 미충족으로 돌아가도 그대로
보유).

**공통 정책 (①·② 두 엔진 공유 — ③은 아래 중 피드 이벤트만 같은 방식으로 따른다):**
- 첫 싱크 게이트: `users.initial_sync_done=false`인 첫 싱크는 고가치 발급 제한 (액티비티=계열의 첫 칸만 — 등급형은 Common 외 차단·무한레벨형은 Lv.1 외 차단, 아이템=첫 드랍 확정이되 rarity 정책 적용)
- **가입 시점 앵커**(티켓 20260905_0030 §5): 누적 조건이 보는 이력은 `users.created_at` 이후로 잘린다. `getActivityHistory(supabase, userId, sinceDate)`의 3번째 인자를 호출처(`badge-engine/index.ts` · `missions/checker.ts` 등. 진행 스냅샷 갱신과 배지 트리 화면은 지웠다)가 전부 넘긴다 — 한 곳이라도 빠지면 화면·미션·발급이 서로 다른 창을 본다. **이번 싱크 배치는 앵커를 거치지 않는다**(첫 싱크의 «마지막 활동 1건 정산»이 성립해야 하므로). 앵커로 `strava_connections.created_at`을 쓰지 않은 이유는 `activity-history.ts`의 `getSignupAnchorDate` 주석 참조
- 섀도우밴: **없앴다**(티켓 20261017_1426). 새 발급 경로(액티비티·사용량·체크인·POI 배지, 아이템 배지 드랍)는 `user_shadow_bans`를 읽지 않는다. JAM 2.0의 제재는 이용 정지 하나이고, 정지 중인 유저는 동기화 입구에서 막혀 발급 경로에 오지 않는다(`user_suspensions`, `lib/suspension/`). 옛 코드(`lib/abusing/shadow-ban.ts`, 드랍 엔진의 `applyShadowBanCap`, 픽업의 `applyBan`, 밴 관리 API `api/admin/abusing/bans/**`)는 6-4 2회(티켓 20261021_1250)에서 지웠다. `user_shadow_bans` 표는 코드가 쓰지 않음, 표 정리 대기(6-4 4회). 아래 Step 4.9 등 옛 서술은 이력으로 남긴다
- 피드 이벤트: 발급 시 `recordFeedEvent` ('badge_earned' / 'item_dropped')
- **새 활동 0건 동기화에서도 ① 배지 평가는 항상 실행된다** *(2026-09-06, 티켓 20260906_1430)*:
  유저가 "동기화" 버튼을 눌러도 새로 받아올 활동이 없으면 `evaluateBadges(userId, [])`를
  빈 배열로 호출한다 — 카탈로그가 확장된 시점부터 그 유저의 다음 새 활동까지 「조건은
  충족인데 미발급」인 창이 열리는 것을 막기 위함(실측 사고: 22일간 미발급). **② 아이템 배지 발급
  (`issueSyncItemBadges`)과 미션 평가는 여전히 새 활동이 1건 이상 있을 때만 실행된다** — 이
  게이트는 그대로 유지. 호출 경로는 `src/lib/strava/sync.ts`의 `processFetchedActivities`가
  정산할 활동이 0건일 때 타는 이른 반환(`evaluateWithoutNewActivities` — 새 활동이 0건이거나 전부 걸러진 경우)과
  `activitiesFiltered.length > 0` 삼항 게이트 두 곳 — 배지 평가에 한해서만 무조건 호출로 바뀌었다.
- **인정 활동 입구 — 거르기 → 어뷰징 필터 → 정산** *(2026-10-17, 티켓 20261017_1421, 운영 로직 3.3·3.4절)*:
  동기화가 가져온 활동은 `src/lib/strava/qualification.ts`의 `qualifyActivity` 한 함수를 먼저 통과해야 한다.
  인정 기준은 다섯이다 — 다섯 종목(러닝·트레일러닝·걷기·등산·자전거, 전기자전거·전기 산악자전거 포함),
  기기로 기록(수동 입력 아님, 파일 업로드 아님), GPS 경로(시작 좌표와 경로 요약 `map.summary_polyline` **둘 다**),
  움직인 시간 10분 이상, 가상 활동(`Virtual`로 시작하는 종목) 아님. 기준 순서와 사유 값은 아래와 같고, 처음 걸린 하나가 사유다.

  | 순서 | `filter_reason` | 걸리는 때 |
  |---|---|---|
  | 1 | `virtual` | `type`·`sport_type`이 `Virtual`로 시작 |
  | 2 | `unsupported_sport` | 다섯 종목 밖 |
  | 3 | `manual_entry` | `manual`이 true |
  | 4 | `file_upload` | **추정 기준** — 업로드 번호가 있고 외부 ID가 파일 이름 모양(`.gpx`·`.fit`·`.tcx`·`.kml`·`.kmz`, 뒤에 `.gz` 가능). 확장자 없는 기기 동기화 식별자는 인정. 기준은 `isFileUploadActivity` 한 함수에 모았다 |
  | 5 | `no_gps` | 시작 좌표나 경로 요약 중 하나라도 없음 |
  | 6 | `too_short` | 움직인 시간 600초 미만 |
  | (어뷰징 필터) | `too_short` | 교통수단 구간을 뺀 뒤 남은 움직인 시간이 600초 미만(같은 사유 값을 인정 판정과 함께 쓴다) |
  | (어뷰징 필터) | `vehicle_speed` | 평균 속도가 차량 속도 기준 초과 — 인정 판정이 아니라 어뷰징 필터가 붙인다 |

  처리 순서는 ① 인정 기준으로 거르기 → ② 어뷰징 필터 → 첫 동기화의 «최근 1건» 선택 → ③ 정산(체크인,
  아이템 배지 드랍, 활동 배지, 아이템북, 미션)이다. **체크인은 ②를 지난 활동에만 돈다** — 예전에는 체크인이
  차량 속도 필터보다 먼저 돌아 걸러질 활동도 체크인 배지를 받았다. ②의 어뷰징 필터는 활동 1건에 아래 순서로 건다
  (`processFetchedActivities`의 `checkAbusingFilters`).

  1. **교통수단 구간 검사**(`transitSegment.ts`, 운영 로직 16.2절): 인정하는 모든 종목(걷기·러닝·트레일러닝·등산·자전거)이
     대상이다. 등산은 걷기 기준 속도(`transit_walk_max_speed_kmh`)를 쓰고 트레일러닝은 러닝 기준을 쓴다. 기준 속도를 30초 넘게
     이어서 넘는 구간의 거리·시간을 뺀 값이 이후 모든 판정과 보상에 쓰인다. 남은 움직인 시간이 10분 미만이면 인정하지 않는다(`too_short`).
     **구간 검사용 Streams는 최대 속도가 종목 기준을 넘은 활동에만 조회한다**(`needsTransitStreams`) — 기준을 넘는 구간이 있으려면
     최대 속도가 기준을 넘어야 하므로 판정 결과는 같고 호출만 줄어든다. 같은 활동의 Streams는 체크인 경로 매칭과 합쳐 한 번만 조회한다.
     체크인용 경로 조회는 어뷰징 필터를 지난 활동 가운데 최신 10건 제한을 그대로 둔다.
  2. **종목과 움직임 불일치**(`typeMismatch.ts`): 러닝인데 평균 속도가 `mismatch_run_min_speed_kmh`(기본 6km/h)보다 느리거나 자전거인데
     `mismatch_cycling_min_speed_kmh`(기본 10km/h)보다 느리면 `jamActivityType`을 걷기(`walking`)로 바꿔 계산한다. 트레일러닝·등산·걷기는
     판정하지 않는다. 평균 속도는 1에서 구간을 뺀 뒤의 값이다. 바꾼 사실과 원래 종목은 `source_meta.typeMismatchFrom`(`running`·`cycling`)에
     남긴다. 걷기 «강도»(가벼움)를 JAM에 반영하는 일은 이 단계에 없다(JAM 2.0 JAM 강도 티켓). 기준값 두 칸은 `abusing_policy`에 있고 밸런스 설정의 «어뷰징» 구역에서 바꾼다.
  3. **차량 판정**(`lib/abusing/vehicleFilter.ts`의 `judgeVehicleActivity`, 티켓 20261103_1115): 세 규칙 중 하나라도 걸리면 `vehicle_speed`로 걸러진다. 순서는 ① 평균 속도가 `vehicle_speed_filter_kmh`(60)를 넘는다 → ② 구간 감지가 뺀 거리가 원래 거리의 `transit_ratio_filter_pct`%(기본 50) 이상이다(다섯 종목, 거리 기준) → ③ 걷기·등산의 평균 속도가 `walk_avg_max_speed_kmh`(기본 16km/h)를 넘는다. 2에서 걷기로 바뀐 활동에도 ③이 걸린다. 지난 활동은 다시 판정하지 않는다.

  **걸러진 활동의 처리**: 버리지 않고 `strava_activities`에 `filter_reason`(NULL이면 인정)과 함께 저장한다 — 같은
  활동을 다음 동기화에서 다시 가져와 다시 거르는 낭비를 막고 `UNIQUE(user_id, strava_id)`를 그대로 쓰기 위해서다.
  이력은 `getActivityHistory` 한 함수가 `filter_reason IS NULL`인 행만 읽는다(배지 엔진·미션·랭킹·
  조건 시뮬레이션이 모두 이 함수로 읽는다). 「활동한 날」 지표(`jamActionDayMetrics`)도
  같은 조건을 건다. 소급 백필(`fetchStoredActivities`)과 어드민 백필 통계(`fetchActivityStatRows`)도 같은 조건을
  걸어, 걸러진 행의 `normalized`를 다시 계산하지 않고 활동 수·종목별 커버리지·고아 행 수에 세지 않는다(티켓 20261017_1459).
  반대로 «이미 처리한 활동 id» 조회(`getProcessedStravaIds`)와 조회 커서(마지막 활동 시작 시각)는 걸러진 행도 포함한다.
  옛 행은 칸이 NULL이라 그대로 인정으로 읽히고 소급 판정하지 않는다. 판정에 쓴 원본 값의 유무·모양은
  `source_meta`에 남긴다(경로 요약 본문·좌표·외부 ID 원문은 저장하지 않는다).

  **첫 동기화**: 인정 기준과 어뷰징 필터를 **모두 통과한** 활동 가운데 가장 최근 1건만 정산한다(운영 로직 3.4절). 최신 활동부터
  차례로 검사해 통과한 첫 활동에서 멈추고, 가장 최근 활동이 걸러지면 그 전 활동을 본다(필요한 활동만 Streams를 조회). 걸러진 활동은
  사유와 함께 기록하고, 정산하지 않은 더 오래된 활동은 기록하지 않는다. 통과한 활동이 하나도 없으면 `users.initial_sync_done`을 true로
  바꾸지 않고 다음 동기화에서 다시 찾는다(`evaluateBadges`의 `skipInitialSyncFlagUpdate` 옵션). 한 번에 가져오는 건수 상한(200건)을 넘으면
  페이지를 끝까지 넘긴다(`getAllActivities`) — 처리 건수에 상한을 두지 않는다.

---

## 2. 액티비티배지 엔진 (구현됨 — v5)

### 2.1 입력 / 출력

```
입력: userId, activities[] (NormalizedActivity)
출력: { earned: BadgeEarnedInfo[], missed: BadgeMissedInfo[] }
```

#### 2.1-1 `NormalizedActivity` — 확장 6필드 (2026-09-05, 티켓 20260905_0029)

정규화 지점은 `src/lib/strava/sync.ts`의 `normalizeActivity()` **한 곳뿐**이다. 여기서 만든
객체가 그대로 `strava_activities.normalized`(jsonb)에 저장되고 두 엔진의 입력이 된다.

> **2026-09-09(티켓 20260909_1012) 추가**: 걷기·러닝·자전거 활동은 `normalizeActivity()` 직후
> `detectAndExcludeTransitSegments()`(`src/lib/strava/transitSegment.ts`)가 `maxSpeedKmh`가
> 활동 타입별 임계값(걷기 20km/h·러닝 27km/h·자전거 55km/h)을 30초 이상 연속으로 넘는 경우에
> 한해 `distanceKm`·`movingTimeSec`·`averageSpeedKmh` 3개 필드를 한 번 더 고쳐 쓴 뒤 두 엔진에
> 전달한다(임계값은 `abusing_policy`에서 조회, `getActivityStreams`가 이미 조회하던
> `velocity_smooth` 스트림을 재사용해 추가 API 호출 없음). "정규화는 한 곳뿐"이라는 명제는
> `strava_activities.normalized`에 최종 저장되는 객체 기준으로는 여전히 참이지만, 그 객체가
> `normalizeActivity()`의 순수 출력 그대로는 아니라는 점에 유의한다.

기존 12필드에 더해 **Strava Summary(목록) 응답에 이미 오던 6필드**를 함께 읽는다 —
추가 API 호출이 없다.

| 정규화 필드 | Strava 필드 | 변환 | 대응 조건 키 |
|---|---|---|---|
| `elapsedTimeSec` | `elapsed_time` | 없음(초) | 대응 조건 키 없음. **활동 1건 안의 «정지 시간»**(= `elapsedTimeSec - movingTimeSec`)을 계산할 수 있으나 §2.16의 「휴식」(날 단위 공백)과는 **다른 축**이다 — 한 단어를 두 뜻으로 쓰지 않도록 쓰게 되면 이름부터 다르게 만들 것 |
| `maxSpeedKmh` | `max_speed` | **m/s → km/h** | `max_speed_kmh` |
| `maxElevationM` | `elev_high` | 없음(m) | `max_elevation_m` |
| `avgHeartrateBpm` | `average_heartrate` | 없음(bpm) | `avg_heartrate_bpm` |
| `avgWatts` | `average_watts` | 없음(W) | `avg_watts` |
| `avgCadence` | `average_cadence` | **러닝·트레일러닝만 ×2**(양발 합계 spm으로 정규화). 사이클은 원값 그대로(rpm — 편족 개념이 없어 대상 아님) | `avg_cadence` |

- **케이던스 ×2 정규화** (2026-09-06, 티켓 20260906_0110 ⑤): Strava가 `average_cadence`로 주는
  값은 종목마다 관례가 다르다 — 러닝·트레일러닝은 한쪽 발만 센 spm, 사이클은 rpm(양발 개념
  자체가 없음). `normalizeCadenceForActivityType()`(`src/types/strava.ts`)이 러닝·트레일러닝에만
  ×2를 적용해 «양발 합계 spm»으로 통일하고, 저장 시점(신규 싱크의 `normalizeActivity` + 백필의
  `mergeExtendedFields` 양쪽)에 적용한다 — 조건값(`avg_cadence`)도 이 기준(예: 180)으로 쓴다.
  기존 저장분(러닝 574행·트레일러닝 52행)은 마이그레이션 141로 재정규화했다(자전거는
  `avgCadence` 보유 행 자체가 0건이라 영향 없음)
- **값이 없으면 키 자체를 만들지 않는다** (`null`을 넣지 않는다). 심박계·파워미터가 없는
  유저의 활동이 «데이터 없음 = 카운트 안 함»으로 자연히 동작해야 하고, 화면에
  「심박 데이터가 있는 활동에서만 계산돼요」 같은 안내를 넣지 않기로 확정했다. `0`은 버리지
  않는다 — 「해수면 고도 0m」과 「필드 없음」은 다른 사실이다
- 조건 키(snake_case) ↔ 정규화 필드(camelCase) 대응은 `conditionRegistry.ts`의 `activityField`가
  단일 출처다. 파생물 `CONDITION_ACTIVITY_FIELD`로 꺼내 쓴다
- **`splits_metric`(→ `negative_split`)은 수집하지 않는다.** 상세 엔드포인트에만 있어 활동
  1건당 호출 1회가 들고, 상한을 두면 조건을 채웠는데도 배지가 조용히 안 나온다. `getActivityById`의
  잘못 좁혀진 반환 타입만 `StravaDetailedActivity`로 고쳤다(수집 경로는 만들지 않았다)
- 기존 활동(2026-09-05 실측 873행)은 일반 싱크로 채워지지 않는다 — `getProcessedStravaIds`가
  전부 걸러내기 때문이다. 전용 백필 경로가 `src/lib/strava/backfill.ts` +
  `jam-web/scripts/backfill-strava-extended-fields.ts`이며 **목록 엔드포인트만 쓰고 배지·드랍·미션·소식을
  일절 호출하지 않는다**(재평가하면 배지 홍수가 난다). 갱신한 행은 `processed_via = 'manual_backfill'`

### 2.2 발급 파이프라인

```
Step 0. 초기 싱크 상태 조회 (users.initial_sync_done)
Step 0.5. [가입 앵커] 이력 조회 창을 users.created_at 이후로 자른다 — 「과거 이력은 아예 배제」
          (티켓 20260905_0030 §5. 이번 동기화 배치는 앵커와 무관하게 합쳐진다)
Step 1. type='activity' 배지 전체 조회 (유효기간 필터)
Step 2. 유저 보유 배지 조회 (오류 시 즉시 종료)
Step 2.5. [보유 컨텍스트] 보유 배지 «정의»를 조회해 세 가지를 만든다 —
          ownedBadgeNames(**등급형 이름만**, §2.15) · highestOwnedTierByGroup(계열 단위, §2.4) ·
          highestOwnedLevelByFamily · ownedBadgeDefs(계열·등급·종목, 교차 게이트용)
Step 3-A. [등급형] 계열(`family_key`, 없으면 이름) 그룹 단위 평가:
  A. 이미 보유 → 스킵
  B. 보유보다 낮은 tier → 스킵 (성장 티어)
  C-1. evaluateBadgeGates() — ① prerequisite_badge_names OR 매칭 ② 2단 교차 게이트 (§2.15)
  C-2. evaluateConditionDetailed — 전체 이력 기준 AND 평가
  D. eligible 중 최상위 tier 1개만 후보 (나머지 missed)
Step 3-B. [무한레벨형] 계열(family_key) 단위 평가 — 「보유 레벨 + 1」부터 연속:
  A. 보유 레벨 이하 → 스킵 / 프런티어보다 위 → missed('이전 레벨 미획득', 조건 평가 안 함)
  B. evaluateBadgeGates() — 등급형과 같은 규칙
  C. 통과하면 후보로 올리고 다음 레벨을 이어서 검사 (연속 발급, 최상위 1개가 아니다)
  ※ 화면은 계열당 최고 레벨만 보인다 — 배지함은 계열당 1장, 활동 피드는 같은 계열 행 간격 10분 이하 묶음당 1건 (DB 발급 구조는 그대로, 티켓 20261108_1622)
  ※ 등급 서열 비교(RARITY_TIER)를 적용하지 않는다 — rarityTier(null)=0이라 0 <= 0으로 매번 탈락한다
Step 3-C. [반복형] 배지 단위 평가 — **보유해도 후보에서 빠지지 않는 유일한 종류** (§2.14):
  A. evaluateBadgeGates() — 등급형과 같은 규칙 (세 경로가 이 함수 하나를 쓴다)
  B. evaluateConditionDetailed — repeat_count 회차 임계값 포함
  C. 미보유 → action='issue' / 보유 + 이번 배치에 새 회차 → action='increment'
  ※ 성장 티어 병합·트랙 병합 모두 적용하지 않는다 — 하위 등급도 계속 카운터를 받아야 한다
  ※ 세 경로의 evaluateConditionDetailed에는 **가입 앵커를 함께 넘긴다** — 휴식 조건이
    앵커를 하한으로 봐야 「데이터 없음」을 「쉬었음」으로 읽지 않는다 (§2.16)
Step 4. [진행 트랙 중복 제거] 단일 조건 배지는 activity_type:조건타입 트랙당 최고 1개
  ※ 무한레벨형·반복형은 트랙 병합 대상이 아니다(progressionKey=null) — 걸리면 발급분이 1개로 접힌다
Step 4.8. [첫 싱크 게이트] 첫 싱크면 계열의 첫 칸(등급형=Common / 레벨형=Lv.1) 외 전부 missed
          ※ action='increment'는 발급이 아니므로 이 게이트의 대상이 아니다
Step 4.9. [섀도우밴 게이트 — 2026-10-17 티켓 20261017_1426에서 없앴다, 아래는 이력] (2026-09-10, 티켓 20260910_1719) rarity가 있는 배지(등급형·
          반복형)만 대상 — getUserBanLevel()·shouldAllowDrop() 재사용, usageBadges.ts와
          같은 판정. 차단되면 missed(사유: '섀도우밴 — 고가치 등급 발급 차단'). 레벨형(rarity
          NULL)은 대상이 아니다. action='increment'도 새 행을 만들지 않으므로 대상이 아니다
          ※ drop-engine의 applyShadowBanCap()과 달리 **강등(rarity 하향)은 하지 않는다** —
          «조건을 충족한 그 배지»가 성취의 증명이라 대신 지급할 하위 등급이 없다
Step 5. [홍수 방지] ❌ **제거됨** — 30일 롤링 캡은 더 이상 없다 (§2.6 참조, 코드에도 캡 없음)
Step 6. [DB 반영] action='issue' → user_activity_badges INSERT (earn_count·earn_history 포함)
                  action='increment' → increment_activity_badge_earn() RPC (회차 카운터만)
Step 7. [부수효과] **DB 반영에 성공한 'issue'만** — earned 배열 · 챕터 점수(배지 받기) · JAM 포인트 ·
        피드 이벤트 · 결산 · 획득 연출. 'increment'는 여기 오지 않는다 (§2.14)
        ※ 챕터 점수 «배지 받기»는 `awardBadgeReceiveScore`가 거른다: 숨김 배지, 팔로워·팔로잉·챕터 조건 배지,
          카탈로그 재평가 배치(`catalog_reevaluation`), 이용 정지 중인 유저는 세지 않는다
          (규칙은 `02_DATA_MODEL.md` 9-3절, 티켓 20261019_1315 2a회)
        ※ 'increment'는 위 부수효과 가운데 챕터 점수만 센다 — 카운터가 실제로 늘었을 때(added > 0) 새 회차마다
          (유저, 배지, 활동 id) 키로 센다. 같은 평가에서 미보유 반복형이 'issue'될 때 이번 배치의 나머지 새 회차도
          같은 키로 세고 계기 활동은 (유저, 배지) 키로만 센다 (티켓 20261019_1315 2b회)
  ※ 계기 활동(`selectTriggerActivity`)은 4분기다 — ① 반복형의 그 회차 ② **휴식의 복귀 활동**
    (§2.16) ③ 종목 지정 배지의 첫 적격 활동 ④ 이력의 첫 활동
Step 8. initial_sync_done 갱신
```

> **Step 6~8을 가른 이유** (2026-09-05, 티켓 20260905_0030 B1): 예전에는 `earned.push`가
> INSERT보다 **먼저**라, 발급이 실제로 실패해도(중복키·FK 위반) 결산·획득 연출·피드에는
> 발급된 것으로 나갔다. 반복형은 「발급 O / 카운터만 O」를 구분해야 하는데 그 상태로는
> 진실 원천이 없다. 이제 `earned`에는 **DB 반영에 성공한 발급만** 담긴다.

### 2.3 조건 평가 필드 (모든 필드 AND)

| 조건 필드 | 평가 방식 |
|-----------|-----------|
| `activity_type` | 활동을 해당 타입으로 필터링 |
| `distance_km` / `elevation_gain_m` | **누적 합계** ≥ 조건값 (기본값). `same_activity: true`가 함께 있으면 예외적으로 **한 활동에서 동시/단독 충족**해야 한다 — 현재 카탈로그에서는 T1 `야생의 첫발`(두 필드 복합)과 T23 `그냥 나갔다 옴`(단독 `distance_km`) 2건이 이 플래그를 쓴다(2026-08-31 복원, 티켓 20260831_2100 및 후속). 자세한 배경은 §2.3-1 참고 |
| `same_activity` (2026-08-31 신규) | 그 자체로는 pass/fail을 만들지 않는 필터 성격 플래그. `distance_km`/`elevation_gain_m`과 함께 있을 때만 의미를 가지며, 이 필드(들)의 평가 방식을 "누적 합계"에서 "한 활동 동시/단독 충족"으로 전환한다. 필드가 하나뿐이어도(T23) 적용 가능 — 필드 조합만으로는 판별 불가하므로 명시적 플래그가 필수다 |
| `total_count` | 필터된 활동의 **활동한 날의 수**(KST 날짜, 같은 날 여러 건은 1회) ≥ 조건값 (2026-10-18, 티켓 20261018_1815 — 이미 받은 배지에는 소급하지 않는다) |
| `min_speed_kmh` / `duration_minutes` | **단일 활동 최고값** ≥ 조건값 (min_speed_kmh는 cycling 등 속도 단위) |
| `max_pace_sec_per_km` | **단일 활동 최고 페이스** ≤ 조건값 — 값이 작을수록 빠름(km/h와 부등호 반대). running 등 페이스 단위 종목에 사용 |
| `streak_days` | 최장 연속 활동일 ≥ 조건값. 날은 KST 날짜다(`calcMaxStreak`, 티켓 20261019_1312 2회) |
| `weekly_count` | 한 주(월~일, KST) 내 **활동한 날의 수** 최대값 — `time_range` 동반 시 **시간대 내 활동만 카운트** (엄격 평가) |
| `weekend_duration_hours` | 주말(토·일) 활동 이동시간 최대값(시간) ≥ 조건값 |
| `month` + `monthly_km` | 월별 누적 거리 최대값 ≥ 조건값 (month 없으면 전체 연-월 그룹 최대) |
| `season` + `season_count` | 해당 계절(KST 월 기준) **활동한 날의 수** ≥ 조건값 |
| `temperature_min_c` / `temperature_max_c` | Strava average_temp ≥/≤ 조건값 (폭염/혹한) — 날씨 데이터 없으면 fail |
| `time_range` | UTC `startDate`를 한국 시각(KST)으로 바꾼 HH:MM이 {start,end} 범위 내 (자정 걸침 지원). 시간대 6구간(새벽 5~7·오전 7~11·점심 11~14·오후 14~18·저녁 18~22·밤 22~5시)은 `timeBands.ts` 한 곳이 단일 출처이고 조건 문구·드랍 엔진도 같은 상수를 쓴다 (2026-10-18, 티켓 20261018_1815) |
| `poi_id` | ⚠️ 엔진 내 평가 불가 — GPS 경로 매칭(matchPoisForActivity)으로 별도 발급. **체크인 발급 (2026-10-18, 티켓 20261018_1814)**: `processFetchedActivities`의 POI 매칭 후 블록은 연결 배지가 `type='checkin'`일 때만 발급한다. ① 활동 시작 시각(`start_date`)이 배지의 `valid_from`~`valid_until`(경계 포함, NULL은 제한 없음) 밖이면 방문 기록·포인트·피드를 모두 남기지 않는다. ② `record_checkin_earn`(마이그레이션 241)으로 방문 기록과 «처음인지» 판정을 한 번에 한다(`duplicate`면 아무것도 새로 만들지 않음). ③ 처음 받을 때만 `badge.point_reward`를 `awardPoints`로 준다. 섀도우밴 게이트는 없다(티켓 20261017_1426). 장소에 연결된 `type!='checkin'` 배지를 `user_activity_badges`에 `triggered_by='poi_match'`로 한 번 발급하던 옛 경로는 삭제했다(이미 발급된 행은 그대로). 어드민 시뮬레이터(`/api/admin/simulate`)는 실유저 발급 경로와 분리된 별도 함수다 |
| `day_of_week` (2026-08-08 신규) | 단일값: `time_range`처럼 AND 필터. 배열+`total_count` 동시 지정 시 "요일별 독립 카운터" 특수모드(배열의 각 요일이 각각 `total_count` 충족 필요) — 현재 T08 전용 |
| `active_days_count` (2026-08-08 신규) | 축1 게이트 통과 활동의 고유 활동일(KST 날짜, `countActiveDays`) 수 ≥ 조건값 (연속 아님). 2026-10-19(티켓 20261019_1312 2회)부터 `startDateLocal`이 아니라 KST 날짜로 센다 |
| `season_count_all` (2026-08-08 신규) | 봄/여름/가을/겨울 각 계절 **활동한 날의 수**가 전부 조건값 이상 (계절별 독립 카운터, `season`+`season_count`와 별개 필드) |
| `month` (2026-08-08 확장) | 기존 `number`에서 `number | number[]`로 확장 — 배열이면 여러 달을 OR로 묶어 `monthly_km`와 결합(예: 장마철 6~7월) |
| `repeat_count` (2026-09-05 신규) | **기준 조건을 통째로 만족한 활동 건수** ≥ 조건값. `total_count`(필터 통과 건수)와 다르다 — 회차 정의는 `collectRepeatOccurrences()` 한 곳. 활동 1건 단위 축(`PER_ACTIVITY_KEYS`, v5 스칼라 7종 포함)뿐 아니라 **「기간 단위 회차」**(`streak_days`·`weekly_count`·`monthly_count`·`weekly_streak`와 결합 — 예: 「주 3회를 채운 주가 5번」)도 2026-09-06(티켓 20260906_0110 ②)부터, `streak_days`+`distinct_time_bands`·`activities_within_hours`(2026-09-08, 티켓 20260908_1318)·`month`+`monthly_km`(2026-09-08, 티켓 20260908_1536, 「그 달을 채운 연-월의 수」, `month` 배열은 각 달 독립 카운트)도 셀 수 있다. §2.14 · CONDITION_JSON_SPEC §2.11 |
| `prerequisite_badge_names` | Step 3 C-1에서 처리 (OR 매칭). **보유한 등급형의 이름만** 대상이다 — v5는 레벨형·반복형이 등급형과 이름을 공유할 수 있어 이름이 배지를 유일하게 식별하지 못한다 (§2.15) |
| `cross_in_axis` / `cross_between_axis` / `gate_mission_badge` (2026-09-05 신규) | Step 3 C-1에서 처리 — **계열(`family_key`) 기준** 2단 교차 게이트. 교차 둘은 서로 OR, 미션 게이트는 AND. §2.15 |
| `rest_after_streak` / `rest_after_long` / `return_gap_days` / `interval_days` (2026-09-05 신규) | **인접한 두 활동 사이의 «닫힌 공백»** 판정. 활동이 0~1건이면 공백을 계산하지 않는다. 판정은 `activityFilters.ts`의 `evaluateRestConditions()` 한 곳. `rest_after_long`의 짝 필드는 `single_distance_km` **또는** `duration_minutes`(OR, 2026-09-06 티켓 20260906_0110 ④ 추가) — 이제 실제로 발급된다. §2.16 |
| `max_elevation_m` / `max_speed_kmh` / `single_distance_km` / `single_elevation_m` / `avg_heartrate_bpm` / `avg_watts` / `avg_cadence` (v5 스칼라 7종) / `weekly_streak` (2026-09-06, 티켓 20260906_0110 ②) | `pending`에서 `engine`으로 전환됨. **활동 1건의 값**을 `CONDITION_ACTIVITY_FIELD`로 정규화 필드에서 꺼내 비교(스칼라 7종), `weekly_streak`는 `calcMaxWeeklyStreak`가 연속 주(월~일) 최장 길이를 계산. 목록과 의미는 [`CONDITION_JSON_SPEC.md`](CONDITION_JSON_SPEC.md) §2.10 |
| `cumulative_duration_hours` / `monthly_count` (2026-09-06 신규, 티켓 20260906_0110 ①) | 레지스트리에 키가 없어 v5 카탈로그 시딩(0035)에서 통째로 빠졌던 5계열 27종(누적 이동시간·월간 활동 횟수)을 복구하기 위한 신규 필드. 둘 다 `engine` — `cumulative_duration_hours`는 누적 이동시간 합계, `monthly_count`는 월별 활동 횟수 최대값(또는 `repeat_count`와 결합 시 그 횟수를 채운 달의 수) |
| `personal_record_break` / `personal_record_break_metric` (2026-09-06, 티켓 20260906_2055 · 2026-09-08, 티켓 20260908_1438에서 지표 방향 지원 확장 · 20260908_1512에서 필터 흡수 수정) | `pending`에서 `engine`으로 전환됨. 가입 시점 이후 활동을 시간순으로 훑어 `personal_record_break_metric`이 가리키는 지표(콘텐츠가 채워진 4종 — `single_distance_km`·`duration_minutes`·`max_elevation_m`·`max_pace_sec_per_km`)가 그때까지의 최고 기록을 갱신한 횟수 ≥ 조건값. `PERSONAL_RECORD_METRIC_DIRECTION`으로 지표별 갱신 방향이 갈린다 — 앞 3종은 `higher`(값이 클수록 갱신 = **엄격히 초과**), `max_pace_sec_per_km`(페이스)는 `lower`(값이 작을수록=빠를수록 갱신). 최초의 유효 활동은 항상 1회(직전 기록이 없으므로). 판정은 `activityFilters.ts`의 `countPersonalRecordBreaks()` 한 곳(발급·진행률 공유). 짝 필드 강제 목록(`PAIR_ENFORCED_CONDITION_KEYS`)에 편입돼 `personal_record_break_metric` 없이는 발급되지 않는다. **`PER_ACTIVITY_KEYS` 필터(예: `single_distance_km`)가 함께 있으면 「존재 여부 확인」이 아니라 「그 필터를 통과한 활동만 후보로 좁히는 필터」로 흡수된다** — `repeatOccurrences.ts`의 `personalRecordBreakConsumedAxisKeys()`/`personalRecordBreakPool()`이 단일 출처이며, `index.ts`(발급)·`badgeProgress.ts`의 `classifyConditionKind`·`buildCumulativeAxis`(진행률)가 전부 이 좁힌 풀을 공유한다 — 세 곳이 어긋나면 「발급은 옳게 세는데 진행률 숫자가 다른」 사고가 재발한다(`running:R2` 실측 사례) |
| `distinct_time_bands` / `activities_within_hours` / `month_over_month_ratio` / `vs_personal_average` / `day_of_month` (2026-09-08, 티켓 20260908_1318) | `pending`에서 `engine`으로 전환됨. `distinct_time_bands`는 `badgeConditionText.ts`와 같은 시간대 6구간(새벽 5~7·오전 7~11·점심 11~14·오후 14~18·저녁 18~22·밤 22~5시, 한국 시각, `timeBands.ts` 한 곳)으로 서로 다른 시간대 수를 센다(`streak_days`와 결합 시 그 스트릭 창 안에서만). `activities_within_hours`는 `startDate` 기준 슬라이딩 윈도우. `day_of_month`는 `total_count`와 짝을 이루는 필터. `month_over_month_ratio`/`vs_personal_average`는 지표를 **거리(km)로 고정**해 전월 대비·평소 평균 대비 배수를 판정(둘 다 지표 선택 짝 필드가 레지스트리에 없음). 판정은 `activityFilters.ts` 신규 헬퍼, 회차 결합은 `repeatOccurrences.ts`. 목록과 의미는 [`CONDITION_JSON_SPEC.md`](CONDITION_JSON_SPEC.md) §2.10 |
| **잔여 `pending` 2종 + `route`** (3종) | ❌ **평가 미구현 — fail-closed로 막힌다.** `daily_once_count`·`negative_split` + `route`. 목록과 의미는 [`CONDITION_JSON_SPEC.md`](CONDITION_JSON_SPEC.md) §2.10 |

> **조건 필드 선언의 단일 출처는 `src/lib/badge-engine/conditionRegistry.ts`다** (2026-09-05,
> 티켓 20260905_0028). 키·라벨·단위·입력 타입·min/max/step·짝 필드·방향성·**평가 구현 여부**를
> 한 곳에서 선언하고, `ALL_CONDITION_KEYS`·`MEASURABLE_CONDITION_KEYS`·어드민 조건 폼의
> 커버 목록·어드민 목록/상세의 조건 문구가 전부 여기서 파생된다. DB 쪽 2곳(CHECK 제약,
> 계열 정합성 트리거의 `measurable_keys`)은 가장 마지막 마이그레이션(**140**)이 같은 선언을 옮겨 적었고,
> 어긋나면 `condition-registry.test.ts`가 깨진다.

#### 2.3-0 fail-closed — 평가할 수 없는 필드가 있으면 발급하지 않는다 (2026-09-05, 티켓 20260905_0028)

`evaluateConditionDetailed`는 **조건 평가를 시작하기 전에** `condition_json`의 모든 키를
레지스트리와 대조한다. ① 레지스트리에 없는 키(오탈자) ② `evaluation: 'pending'`인 키
③ **짝 필드(`pairedWith`)가 하나도 없어 뜻이 완성되지 않는 키**(2026-09-05 추가, 티켓
20260905_0030 B3)가 하나라도 있으면 즉시 `pass:false`를 돌려주고, 사유는 「평가할 수 없는
조건 필드 — 알 수 없는 필드: … / 평가 구현 대기: … / 짝 필드 없음: …」로 남는다.
판정은 `findBlockingConditionKeys()` → `hasBlockingConditionKeys()` 한 쌍이다.

**짝 필드 강제는 `PAIR_ENFORCED_CONDITION_KEYS`(휴식 4종 + `personal_record_break`, 2026-09-06
티켓 20260906_2055 추가)에만 적용한다.** `rest_after_streak`는 `streak_days`가 없으면 「며칠
연속 뒤인가」가, `rest_after_long`은 `single_distance_km`이 없으면 「무엇이 장거리인가」가,
`personal_record_break`는 `personal_record_break_metric`이 없으면 「어느 지표의 기록인가」가
정의되지 않는데, DB CHECK는 키 이름만 보므로 **짝 없이 저장돼도 통과하고 평가 시점에 조용한
오판정이 된다.** 기존 필드(`same_activity`↔`distance_km` 등)는 카탈로그에 실적이 있어 즉시
강제하면 이미 발급된 배지가 미발급으로 뒤집힐 수 있어 **강제하지 않는다** — 새로 평가가 열리는
필드만 실적 0건인 시점에 못 박는다.

**평가 주체는 셋으로 구분한다** — `boolean` 하나가 세 가지 뜻을 겸하던 것을 풀었다:

| 값 | 뜻 | fail-closed |
|---|---|---|
| `engine` | `evaluateConditionDetailed`가 직접 수치·필터 검사 (43종) | 통과 |
| `external` | **`evaluateConditionDetailed` 밖**에서 처리 — `poi_id`(체크인 파이프라인) · `mission_reward`(미션 보상 경로) · `prerequisite_badge_names`와 교차 게이트 3종(엔진 안의 후보 선별 단계 `evaluateBadgeGates()`) (6종) | 통과 |
| `pending` | 아직 아무도 평가하지 않는다 — `daily_once_count`·`negative_split` + `route` (3종) | **막힘** |

이 방어가 필요한 이유는 `matchesPerActivityCondition()`(`index.ts`)이 **아는 키만 검사하고
마지막에 `return true`** 하기 때문이다. 막지 않으면 미구현 필드가 «발급 안 됨»이 아니라
**«무조건 발급»**이 된다 — §2.7의 084 사고와 같은 유형의, 에러 없이 조용히 뒤집히는 결함이다.

v5 신규 20종 중 **휴식 4종은 2026-09-05(티켓 20260905_0030 B3)에**, **v5 스칼라 7종 +
`weekly_streak`는 2026-09-06(티켓 20260906_0110 ②)에**, **`personal_record_break`·
`personal_record_break_metric`은 2026-09-06(티켓 20260906_2055)에**, **`distinct_time_bands`·
`day_of_month`·`activities_within_hours`·`month_over_month_ratio`·`vs_personal_average`는
2026-09-08(티켓 20260908_1318)에 `engine`으로 뒤집혔다**
(§2.16). 남은 `pending`은 `daily_once_count`·`negative_split`(전부 「이력 패턴」 계열)과 기존
필드 중 `route` 하나뿐이다.

⚠️ **`engine`으로 뒤집혔다고 곧바로 발급되는 것은 아니다.** `month_over_month_ratio`/
`vs_personal_average`를 `personal_record_break`와 함께 쓰는 4계열(`walking:B3`「지난달의
나에게」·`walking:B4`「평균의 배신」·`running:R3`「지난달의 주자」·`cycling:R2`「지난달의
라이더」, 32종)은 짝 필드 `personal_record_break_metric`이 콘텐츠에 채워져 있지 않아
`PAIR_ENFORCED_CONDITION_KEYS` 강제로 여전히 막힌다(`seed_personal_record_break_metric.sql`이
7계열만 채우고 이 4계열은 범위 밖으로 남겼던 결과). 채우는 마이그레이션
(`seed_personal_record_break_metric_month_avg_families.sql`)을 작성해뒀다 — 실행 여부는
별도 확인 필요.

`route`는 타입·스키마·DB CHECK에만 있고
badge-engine에 `condition.route` 참조가 **0건**이라(실측 2026-09-05) `pending`으로 두었다 —
쓰는 배지가 0건이라 회귀 없이 정직하게 표기할 수 있다. 평가 구현 없이 쓰려면 먼저 구현하거나
스키마에서 제거해야 한다(`CONDITION_JSON_SPEC.md` §6).

**미션 평가 경로는 예외 통로가 필요하다.** `missions/checker.ts`가 `MissionCondition`을
`BadgeCondition`으로 캐스팅해 같은 함수에 넘기는데, 미션 어휘에는 배지 조건에 없는 키가 있다
(`count`·`badge_id`). 열어 두지 않으면 fail-closed가 「알 수 없는 필드」로 판정해 **미션이 영구
미달성**이 된다. `evaluateConditionDetailed`의 `extraAllowedKeys` 옵션이 그 통로이며,
**`pending` 판정에는 영향을 주지 않는다** — 평가 구현이 없는 건 미션에서도 마찬가지다.

> 이 통로는 티켓 `20260906_2231`(게이트 미션 40종)에서 `mission_type='engine_condition'`
> 전용으로 한 번 더 확장됐다 — 다만 그쪽은 `evaluateConditionDetailed`를 직접 호출하지 않고
> `src/lib/missions/engineCondition.ts`가 **배지엔진 위임분만 골라 넘긴다**(미션 전용 신규
> 어휘 — 주기 축 「매기간 M회」·부분집합·서로 다른 요일/달 수 — 는 배지엔진이 모르는 필드라
> 그대로 넘기면 fail-closed에 걸린다). 상세는 §2.11 참고.

**진행률도 같은 기준을 쓴다.** `classifyBadgeProgressKind`는 아는 축만 세므로 «기존 축 1개 +
`pending` 필드 1개»인 조건은 대기 필드를 무시한 채 진행률을 그렸다 — 발급은 막히는데 화면에는
달성률이 뜨는 상태다. fail-closed에 걸리는 조건은 `unsupported`로 돌려 표시도 함께 막는다.
**평가가 열린 뒤에도 진행 축이 없는 필드는 같은 처리를 받는다** — `repeat_count`(§2.14)와
휴식 4종(§2.16)이 그렇다. 축이 하나 있다고 그것만 그리면 나머지 요구를 숨긴 채 100%가 뜬다.

#### 2.3-1 복합 조건 배지 — "이력 전반 독립 평가"가 기본, "동시 충족"이 예외 (2026-08-31 복원)

두 개 이상의 수치 필드가 같은 `condition_json`에 있을 때, 기본 평가 방식은 **필드마다 각자
이력 전체에서 최고 기록으로 독립 평가**한다 — 서로 다른 세션에서 각각 달성해도 AND를
만족하면 발급된다. 예를 들어 R7 `스피드 엔듀러`(`max_pace_sec_per_km` + `duration_minutes`)는
어제의 빠른 5km와 오늘의 느린 장거리 러닝을 조합해도 통과한다. 카테고리 2 배지 4종
(R7 스피드 엔듀러, C7 산악 라이더, H7 혹한 장정, T7 알파인 트레일러) 전부 이 방식으로
평가되며, 실제 코드(`relevantPerActivityKeys`의 "이력 전반 독립 평가" 분기)가 이렇게
동작함을 확인했다(`ACTIVITY_BADGES.md` §"카테고리 2 복합 배지 평가 주의" 참고).

`time_range`가 섞인 조합(W5 야간 걷기, W7/W8/T8 새벽·점심 빈도 등)은 예외다 — "그 시간대에
일어난 활동"이라는 결합이 본질적이므로 그 활동 자체가 시간대 조건을 만족해야 하고, 계속
단일 활동 동시 충족으로 평가된다.

**"한 활동에서 동시/단독 충족"이 필요한 배지는 현재 T1 `야생의 첫발`과 T23 `그냥 나갔다 옴`
2건뿐이다.** T1(`distance_km` + `elevation_gain_m`, 문서에 "이력전반" 문구 없음)은 두 필드
복합, T23(단독 `distance_km:0.6`, 문서에 "(단일 활동)" 명시)은 필드 하나뿐이라 필드 조합만으로는
판별 불가 — 둘 다 `condition_json`에 `same_activity: true`를 명시해 표시한다.

⚠️ **회귀 이력**: 커밋 `27163030`(2026-07-31)이 "서로 다른 활동의 필드를 조합해 잘못
통과되던 버그"(다중 필드 복합 조건에서만 실제로 발생)를 고치면서, 단독 `distance_km`/
`elevation_gain_m`(원래 누적 합계여야 함)과 카테고리 2의 "독립 이력" 평가까지 전부 "한
활동 동시 충족"으로 과잉 일반화했다. 2026-08-31(티켓 20260831_2100)에 문서 기준으로
복원하면서, 진짜 버그였던 T1 케이스만 `same_activity` 플래그로 명시적으로 남겼다. 이후 같은
티켓의 후속 작업으로 T23(단독 `distance_km`도 문서상 "단일 활동"이 맞는 예외)에도 동일
플래그를 적용했다(마이그레이션 120).

### 2.4 성장 티어 정책

같은 계열 그룹 내 common → rare → epic → mystic 순서로만 성장. 상위 달성 시 하위를 건너뛰고 **최상위 1개만** 발급.

**묶음 기준은 계열(`family_key`)이다**(티켓 20261019_0542, 사용자 결정 1). 이름이 아니다 — 이름 하나에 종목마다 계열을 따로 두는 배지(3-2·3-3)에서
한 종목의 상위 등급이 다른 종목의 하위 등급을 막거나 한 번에 1개만 발급되는 일이 없다. `family_key`가 없는 행은 이름(`familyKeyOf`의 `#name:` 폴백)으로
묶어 예전과 같다. 같은 이름이라도 `family_key`가 있는 행과 없는 행은 서로 묶이지 않는다. 단계마다 이름이 다른 구간 계열(6-x)은 같은 `family_key`라
**한 번에 가장 높은 단계 하나만** 발급된다(스펙대로). 구현은 `index.ts`의 `badgesByGradedGroup`·`highestOwnedTierByGroup`과 `usageBadges.ts`의
`gradedByGroup`(JAM! 행동 지표·사용량 지표 발급)이다.

```
예시: "첫 숨결" 그룹
  - common(3km) 보유 → rare(20km) 달성 시: rare만 발급
  - epic(60km) 달성 시 common·rare 조건도 통과하지만: epic 1개만 발급
```

**무한레벨형(`badges.rarity IS NULL`)에는 적용하지 않는다** (v5, 티켓 20260905_0030). 레벨형은
등급 서열에 속하지 않으므로 `family_key`별로 「보유 레벨 + 1」부터 **연속 순차 발급**한다 —
상위 레벨만 주면 레일에 획득하지 않은 하위 레벨 구멍이 영구히 남기 때문이다(다음 평가에서는
보유 최고 레벨이 이미 그 위라 하위가 다시 후보가 되지 않는다). 폭주는 첫 싱크 게이트(Lv.1만)와
가입 시점 앵커가 함께 막는다. 배지 종류 판정 기준은 **`rarity IS NULL` 하나뿐**이며
(`isLeveledBadge()`), 보유 배지 집계에서도 레벨형은 `highestOwnedTierByGroup`에 섞지 않는다 —
레벨형이 등급형 계열과 같은 계열 키나 이름을 쓸 수 있어 0이 섞이면 티어 판정이 오염된다.

**반복형(`rarity` + `condition_json.repeat_count`)에도 적용하지 않는다** (v5 B1). 반복형의
등급 사다리는 같은 이름의 4장이 임계값만 1·5·20·50회로 다른 형태라, 성장 티어를 적용하면
Rare를 얻는 순간 Common이 후보에서 빠져 **하위 등급의 회차 카운터가 멈춘다**. 보유 배지 집계
(`highestOwnedTierByGroup`)에도 넣지 않는다.

### 2.5 진행 트랙 정책

단일 조건 배지는 `activity_type:조건타입` 트랙으로 묶여 동일 트랙 내 최고값 1개만 발급.

```
트랙 키 예시: 'walking:distance_km', 'running:max_pace_sec_per_km', 'cycling:min_speed_kmh', 'cycling:elevation_gain_m'
```

복합 조건 배지(time_range+weekly_count, max_pace_sec_per_km+duration 등)는 트랙 제외 → 각각 독립 발급.

### 2.6 홍수 방지 (flood cap) — 현재 없음 (2026-08-31 정정)

과거엔 30일 롤링 윈도우 / activity_type당 최대 3개 / mystic → epic → rare → common 우선
통과라는 캡이 있었으나 **제거됐다**. 온보딩 첫 싱크에서 common 배지 여러 개가 동시에
발급되며 자기들끼리 캡을 소진해 이후 정당한 발급까지 막는 문제가 있었기 때문이다
(`src/lib/badge-engine/index.ts` 692~698행 주석 참고). 성과·루틴 배지(`type='activity'`)는
전부 명시적 수치 조건으로 검증되므로 조건 충족 시 항상 발급을 보장한다 — 캡을 두지 않는다.
아이템/드랍 배지는 §3의 발급 규칙이 따로 다룬다(옛 drop-engine의 일일 하향 로직은 2026-10-22에 코드와 함께 지웠다).

**v5의 홍수 방지는 캡이 아니라 «발급과 카운터의 분리»다** (2026-09-05, 티켓 20260905_0030 §2).
반복형은 매 회차 `earn_count`만 올리고 임계값(예: 1·5·20·50회)에서만 실제로 발급된다.
**회차 증가는 피드 이벤트도 결산도 만들지 않으므로 애초에 홍수 집계에 잡히지 않는다** —
1분에 16개가 쏟아지던 원인(모든 조건 충족이 곧 발급 1건)을 구조에서 제거한 것이다.
회차는 엔진 로그(`sync_result`)의 `counted` 배열에만 남아 사후 추적이 가능하다.

### 2.7 첫 싱크 게이트 + 선행 배지 게이트

- **첫 싱크**: `initial_sync_done=false`면 **계열의 첫 칸만** 발급한다 — 등급형은 Common(Rare+는 missed), 무한레벨형은 Lv.1(Lv.2+는 missed). 종료 후 true 갱신. 목적: 첫 연동 시 수백 km 이력 보유 유저라도 배지 폭발 방지. (v5 이전에는 `rarity !== 'common'` 한 줄이었고, 등급이 없는 배지는 이 판정에서 항상 탈락했다 — 티켓 20260905_0030 §6)
- **선행 배지**: Rare/Epic/Mystic의 condition_json에 `prerequisite_badge_names: ["배지명A", "배지명B"]` (OR). 해당 배지명의 **등급형** 배지 보유 시 통과. 목적: 동일 종목의 다른 속성 배지를 먼저 경험하게 유도. 계열을 정확히 지정하는 v5 게이트는 §2.15.

| 등급 | 첫 싱크 발급 | 선행 배지 |
|------|-------------|-----------|
| Common | ✅ 허용 | 불필요 |
| Rare/Epic/Mystic | ❌ 차단 | 동일 종목 다른 속성 배지 1개+ (OR) |
| Lv.1 (무한레벨형) | ✅ 허용 | 등급형과 같은 규칙 |
| Lv.2+ (무한레벨형) | ❌ 차단 | 등급형과 같은 규칙 |

**미션 보상 배지 제외** (2026-08-25, 티켓 20260825_028): `condition_json.mission_reward = true`인
배지는 **발급 후보 조회 단계(Step 1)에서 아예 제외**한다. 이 배지들은 미션 완료
(`grantMissionRewards`) 경로로만 지급되며, 동기화 평가로 발급되면 위 선행 배지 게이트가 통째로
열린다. 추가로 `evaluateConditionDetailed`에 두 개의 방어 분기를 둔다:

1. `mission_reward === true` → 항상 `pass:false`(사유: "미션 보상 배지 — 미션 완료로만 지급")
2. **수치 검사 필드(`MEASURABLE_CONDITION_KEYS`)가 하나도 없는 조건 → 항상 `pass:false`**
   (사유: "평가 가능한 조건 없음"). 필터 성격 필드(`activity_type`·`day_of_week`)나 엔진이 모르는
   필드만 남은 조건이 함수 마지막 줄의 `pass:true`로 새는 것을 막는다.

> **가입 완료 배지도 이 플래그를 재사용한다** (2026-09-28 도입, 티켓 20260928_1212 T7a. 지급 시점은 2026-11-15 티켓 20261115_2055·2056에서 가입 완료로 옮김):
> `badges`에 마이그레이션 196으로 넣은 배지 1종(처음 이름 '퀘스트 클리어', 마이그레이션 256으로 「JAM!」, `admin_category='jam'`,
> `condition_json = {"mission_reward": true}`)은 위 15종과 같은 방식으로 발급 후보에서 제외되고, 지급은 가입 완료 경로가 전담한다:
> `POST /api/onboarding/complete` 2단계(트라이브 저장 성공)가 `lib/chapter/signup-reward.ts`의 `grantSignupBadge`를 불러 배지와 그 `point_reward`를
> 1회 지급한다(`triggered_by`는 옛 값 `'onboarding_quest'`, 1회 보장은 `user_activity_badges` insert의 23505). 새 플래그를
> 만들지 않은 이유는 사용자 결정(재사용하면 엔진 코드가 바뀌지 않는다). 이 배지만 획득 조건 문장이 미션 문장이 아니라
> «트라이브를 고르고 가입을 마치면 받을 수 있는 배지예요»로 따로 정해진다(`lib/badgeConditionText.ts`).
> 지급 코드는 배지를 이름이 아니라 고정 id(`SIGNUP_COMPLETION_BADGE_ID`, `lib/chapter/signup-badge-id.ts`)로 찾으므로 이름이 바뀌어도 지급은 그대로다.

> 배경: 마이그레이션 `084_badge_condition_cleanup.sql`(2026-08-13)이 배지 상세 화면 표시용으로
> 미션보상배지 15종에 `{"mission_reward": true}`를 UPDATE하면서, "조건이 비어 있으면 미발급"이라는
> 기존 가드(키 0개일 때만 동작)를 우회하게 됐다. `mission_reward`는 엔진이 모르는 필드라 어떤 검사
> 블록에도 걸리지 않고 마지막 `pass:true`에 도달해, **해당 종목 활동을 한 번만 동기화해도 미션 없이
> 미션보상배지 3개가 발급되고 본 배지 Rare/Epic/Mystic 게이트가 전부 열리는** 상태였다
> (2026-08-25 발견). 잘못 발급된 이력은 `seed_reset_levelup_missions_20260825.sql`로 회수한다.

**데이터 계약 검증 계층** (2026-08-25, 티켓 20260825_031): 위 3중 방어는 084 사고의 *증상*을
막지만, "condition_json에 런타임 데이터 계약이 없다"는 근본 원인은 별도로 다룬다.
`MEASURABLE_CONDITION_KEYS`는 `src/lib/badge-engine/condition-schema.ts`로 이전해 DB
CHECK 제약·어드민 API 검증과 단일 소스를 공유한다(전체 허용 필드 목록·검증 계층 3단은
[`CONDITION_JSON_SPEC.md`](CONDITION_JSON_SPEC.md) 상단 "데이터 계약 검증" 안내, §2~§3 참조).
요약: ① DB CHECK 제약(`badges_condition_json_known_keys`)이 허용 목록 밖의 키가 담긴
`condition_json`의 INSERT/UPDATE를 거부(최후 방어선, 마이그레이션 포함 모든 쓰기 경로 커버) ②
어드민 API(`findUnknownConditionKeyError`)가 저장 전에 한국어 에러로 먼저 안내 ③
`BadgeForm.tsx`가 `mission_reward`를 조건 필드와 시각적으로 구분된 체크박스로 노출해, 폼
라운드트립(로드→그대로 저장) 중 플래그가 조용히 유실되던 회귀도 함께 수정했다.

**소프트 삭제와 보유 이력의 관계** (2026-08-25, 티켓 20260825_021): 배지 정의가 나중에
소프트 삭제(`badges.deleted_at IS NOT NULL`)되어도, 유저가 이미 획득한 이력은 §2.5
진행 트랙 최고 티어 판정과 위 선행 배지 게이트 판정에서 계속 유효하다. `evaluateBadgesDetailed()`는
"유저가 이미 가진 게 무엇인지"를 삭제 필터가 걸린 발급 후보 카탈로그(`allBadges`)가 아니라
유저의 실제 보유 배지(`user_activity_badges`)를 기준으로 별도 조회해 판단한다. 발급 후보
카탈로그 자체의 삭제 필터(신규 발급 대상에서 삭제 배지 제외)는 그대로 유지된다 — "소프트 삭제는
노출·신규지급만 막고 이미 획득한 유저의 이력은 그대로 유지"라는 20260823_004 원칙의 적용
누락을 바로잡은 수정이다(조사: 20260825_020).

**컬렉션 활성/비활성과 소속 배지** (티켓 20260914_1729, 20260914_1751): 컬렉션(`item_books`)의
활성/비활성과 노출 기간은 소속 배지의 `deleted_at`과 무관하다. 컬렉션이 비활성화돼도 소속 배지를
연쇄로 소프트 삭제하지 않고, 재활성화 때 되살리지도 않는다. 이 연쇄 동작의 판별에 쓰던
`badges.deactivated_by_item_book_id` 컬럼은 마이그레이션 177로 삭제했다. 배지의 소프트 삭제·복원은
배지 개별 활성/비활성 API로만 일어난다.

### 2.8 알려진 주의사항

| 항목 | 내용 | 위험도 |
|------|------|--------|
| temperature 조건 | Strava가 average_temp를 제공하지 않는 활동은 날씨 배지 미발급 | 데이터 의존 |
| 날 기준 | 요일·주말·주·월·계절·연속·휴식 공백·활동일·전월 대비 배수·회차의 일·주 키는 활동 시작 시각(UTC `startDate`)을 한국 시각으로 바꾼 날을 쓴다. 해외 활동도 한국 시각의 날이고 `startDateLocal`은 쓰지 않는다(`timeBands.ts`, 티켓 20261018_1815·20261019_1312). 랭킹 `total_count`는 활동 건수를 세어 단위가 다르다(티켓 20261018_2303) | 낮음 |
| poi_id | badge-engine 내 항상 fail — GPS 매칭 파이프라인으로만 발급 | 스켈레톤 |

### 2.9 배지 구성 (v5 — 2026-09-05 전면 교체)

5종목 **194계열 · 630종**. 계열은 `family_key`(`{종목}:{계열코드}`)로 식별한다.

| 종목 | 계열 | 종 | 미션 보상 |
|---|---:|---:|---:|
| 걷기 `walking` | 47 | 153 | 8 |
| 러닝 `running` | 40 | 132 | 8 |
| 자전거 `cycling` | 39 | 126 | 8 |
| 트레일 `trail_running` | 36 | 122 | 8 |
| 등산 `hiking` | 32 | 97 | 8 |
| **합계** | **194** | **630** | **40** |

배지 종류는 셋이고 **묶는 축이 다르다**(§2.14):
등급형(`rarity` 있음·`level` 없음) 298 · 레벨형(`rarity` **NULL**·`level` 있음) 193 ·
반복형(`rarity` + `condition_json.repeat_count`) 139.

**v4 162종은 2026-09-05 전량 폐기했다**(`deleted_at`). 그때 레거시 게이트 미션 15개도
함께 지웠다 — 배지가 폐기되면 `visibility.ts`가 게이트 배지를 못 찾아 `OPEN`을 반환해
**잠금이 전부 풀리기 때문이다**(§2.11).

전체 목록·조건값·설명: **`docs/service/content/ACTIVITY_BADGES.md`**.
DB 시드: `jam-web/supabase/migrations/seed_v5_activity_badges.sql`
(생성기 `docs/assets/content-seed/v5_seed_build.py` — 손으로 고치지 말 것).

⚠️ **카탈로그가 엔진 능력을 일부 앞선 상태다.** 630종 시딩 시점(0035)에는 엔진이 평가할 수
있는 것이 약 269종(그중 40종은 미션 전용)뿐이었다. 티켓 `20260906_0110`(CLOSED)이 v5 스칼라
7종·`weekly_streak`의 `pending`→`engine` 전환, 「기간 단위 회차」 지원, `rest_after_long`
짝 필드 확장, `cumulative_duration_hours`·`monthly_count` 신규 필드로 이 격차의 상당 부분을
줄였다(부수 효과로 이 필드들을 단독으로 쓰는 기존 23여 계열의 진행률도 함께 열렸다). 티켓
`20260906_2055`(진행 중)가 `personal_record_break`·`personal_record_break_metric`의 평가
구현을 열어 콘텐츠 값이 채워진 7계열(`walking:B1/B2`·`hiking:R1/R2`·`trail_running:R1~R3`)의
발급 경로를 추가로 열었다. 나머지는 조건 필드가 여전히 `pending`이거나(§2.3-0의 잔여 8종)
`repeat_count`를 셀 수 없어 **fail-closed로 막힌다.** 잘못 발급되는 경로는 없다. 티켓
`20260908_1318`이 잔여 `pending` 5종(`distinct_time_bands`·`day_of_month`·
`activities_within_hours`·`month_over_month_ratio`·`vs_personal_average`)을 마저 `engine`으로
전환했다(§2.3-0). **남은 것**:
① `cumulative_duration_hours`·`monthly_count`가 여는 신규 배지 27종 자체의 시딩(정확한
임계값 재산정 포함)은 별도 콘텐츠 작업 ② `personal_record_break_metric`이 비어 있는
`walking:B3/B4`·`running:R3`·`cycling:R2`(32종)는 `personal_record_break`의 짝 필드 강제로
여전히 막혀 있다 — 채우는 마이그레이션(`seed_personal_record_break_metric_month_avg_families.sql`)
작성 완료·실행은 별도 확인 필요 ③ 2단 교차 게이트
(`cross_in_axis`/`cross_between_axis`/`gate_mission_badge`)가 0행인 문제는 티켓
`20260906_1947`(OPEN)로 분리됐다(§2.11).

### 2.10 걷기 배지 — 축1 게이트 + 하루 1회 상한

> ⚠️ **2026-09-05 갱신** — 이 절이 설명하던 「걷기 v4 신규 배지 32종」은 v5 전면 교체로
> 폐기됐다(§2.9). **아래에서 지금도 유효한 것은 「축1 게이트」와 「하루 1회 상한」 두
> 엔진 규칙뿐이고, 배지 목록·조건값은 더 이상 사실이 아니다.**
> 현행 걷기 카탈로그는 47계열 153종이며 `docs/service/content/ACTIVITY_BADGES.md`에 있다.
>
> 배경·튜닝 파라미터 상세: `docs/tickets/p2-normal/20260808_001_Content_걷기배지체계-v4-전면개편.md`

**축1 게이트** — 걷기(`activity_type='walking'`) 조건 평가 전 사전 필터. `evaluateConditionDetailed`가 `filtered`를 구성하는 시점에 `condition.activity_type==='walking'`인 경우에만 적용되며, 걷기가 아닌 종목에는 영향 없음.

```ts
export const WALKING_GATE_MIN_DISTANCE_KM = 0.5   // 최소 거리(km)
export const WALKING_GATE_MIN_DURATION_MIN = 10    // 최소 이동시간(분)
export const WALKING_GATE_MIN_SPEED_KMH = 2.0      // 평균속도 하한(km/h)
export const WALKING_GATE_MAX_SPEED_KMH = 8.0      // 평균속도 상한(km/h) — 러닝과 구분
export function passesWalkingGate(a: NormalizedActivity): boolean
```

⚠️ 4개 상수는 초안값이며 튜닝 대상. `active_days_count`는 이 게이트를 통과한 `filtered` 목록 기준으로 계산되므로 "게이트 통과일의 고유일수"가 자동 보장된다.

**하루 1회 상한** (`dedupeOnePerDay`, 걷기 전용) — `weekly_count`(W3 소급 적용, 조건값 불변) / `day_of_week`(단일)+`total_count`(T05~T07, T09~T11) / `day_of_week`(배열)+`total_count`(T08, 요일별 서브풀 각각) 에 적용. `streak_days`(W4)는 기존 `calcMaxStreak`가 `uniqueDates`로 이미 압축 계산해 변경 불필요. 순수 `total_count`만 있는 경우(T01~T04, T12~T14, T22, T23)는 상한 미적용(예: T01 "누적 10만 번"에 상한을 걸면 영구 미달성이 되는 설계 모순).

**신규 배지 32종**: D01~D11(누적 활동일수 체크포인트, `active_days_count`) + 트로피 매트릭스 21종(T01~T18, T20, T22, T23 — T19·T21은 제외 확정). 전체 목록: `docs/service/content/ACTIVITY_BADGES.md` 걷기 섹션. 전부 `prerequisite_badge_names` 없는 독립 배지(성장 티어 dedup·진행 트랙 병합 대상 아님).

**버그 수정 2건** (걷기 v4 구현 중 발견, 다른 종목에도 적용됨):

1. **`getProgressionKey` 크로스 배지 충돌**: 기존 로직이 `prerequisite_badge_names` 유무와 무관하게 `activity_type`+조건타입(`distance_km`/`total_count` 등)이 같으면 이름이 다른 배지끼리도 진행 트랙으로 병합해버렸다. T01~T04(전부 `walking:total_count` 트랙 키 충돌)와 T23(`walking:distance_km`가 W1과 충돌)이 이 문제로 조용히 발급 누락될 뻔했음(missed 배열에도 안 잡히고 후보에서 그냥 사라짐). **수정**: `prerequisite_badge_names`가 없거나 빈 배열이면 `getProgressionKey`가 즉시 `null`을 반환해 병합하지 않도록 가드 추가. 기존 W1~W8 및 타 종목 배지는 종목당 bare-metric 트랙이 원래 1개씩만 존재해 영향 없음(확인 완료).
2. **`temperature_min_c`/`max_c` + `total_count` 조합 누수**: 기존 `matchesPerActivityCondition`/`relevantPerActivityKeys`가 온도 조건을 항상 "단일 활동 매칭"으로만 취급해, T12~T14(온도조건+`total_count`, 예: "33도 이상 5회")에서 `total_count`가 온도와 무관하게 채워질 수 있었다(온도 만족 활동 1건 + 나머지는 아무 걷기나 채우면 통과). **수정**: `total_count`와 온도 조건이 함께 있으면 `filtered`를 온도 조건 만족 활동으로 먼저 좁히고 `relevantPerActivityKeys`에서 제외 — `time_range`+`total_count`(T09~T11)가 이미 쓰던 패턴과 동일하게 맞춤.

---

### 2.11 미션 게이팅 — v5는 «축 기반»이다 (2026-09-05 전환)

> ⚠️ **이 절의 아래 내용은 폐기된 v4 방식이다.** 대표 배지 5종 + 미션 보상 배지 15종 +
> 레거시 미션 15개는 2026-09-05에 **전부 삭제**됐다(§2.9). 아래는 그 구조가 무엇이었는지
> 남겨 둔 기록이며, **현행 동작이 아니다.**
>
> **현행(v5)**: 미션 게이팅은 `missions.gated_badge_id`(배지 1개 지목)가 아니라
> **`gate_axis` · `gate_stage` · `visibility_rule_json`**(축·단계·노출 조건)으로 한다
> — 마이그레이션 135, 티켓 `20260905_0033`. 미션 보상 배지는 종목당 8개 × 5종목 = **40종**이고
> 각각 «여는 축»이 지정돼 있다(`docs/assets/content-seed/v5_mission_badges.json`).
> 판정은 `resolveMissionVisibility()`(`lib/missions/visibility.ts`)가 하며, 규칙 형태가
> 깨지면 `OPEN`이 아니라 `locked`로 **fail-closed**한다.
>
> **2단 교차 게이트(`cross_in_axis`·`cross_between_axis`·`gate_mission_badge`) 축→계열
> 매핑 — 티켓 `20260906_1947`(CLOSED), 2026-09-06 실행 완료.** 98 Mystic 중 86종(설계상
> 무관문 예외 12종 제외 — 연속·달력 축의 「이미 강도가 충분해 게이트 불필요」·「사계절
> 요약」류)에 게이트가 걸렸고, 그 86종과 같은 계열의 Epic 79종에도 축 내/축 간 교차
> 조건이 매핑됐다(`seed_v5_gate_conditions.sql`, 165행). 레벨형 계열 11건은 `min_level=6`
> (5종목 누적축 사다리 중 가장 짧은 것의 상한 — 콘텐츠 재검토 여지 있음, confidence:
> medium)으로 통일했다. 축→계열 상세 규칙표는 `docs/assets/content-seed/v5_gate_mapping.json`.
> 무한레벨형(누적) 계열 자신의 Lv.5+/Lv.8+ 자체 게이트는 이번 매핑 범위 밖 — 별도
> 콘텐츠 작업으로 남았다.
>
> **미션 엔진 조건 어휘 확장 + 게이트 미션 40종 시딩 SQL — 티켓 `20260906_2231`.**
> `v5_mission_axis_groups.json`(걷기 8)·`v5_mission_badges.json`(4종목 32) 40건을 전수
> 대조한 결과 대부분이 기존 `mission_type`/`MissionCondition` 6종(필드 하나씩만 보는 단순
> 타입)으로 표현 불가능했다. 새 `mission_type='engine_condition'`을 추가해 두 갈래로
> 해결한다:
> 1. **배지엔진 어휘 위임** — `repeat_count`·`rest_after_long`·`single_distance_km`·
>    `max_pace_sec_per_km`·`same_activity` 등 이미 배지엔진(`evaluateConditionDetailed`)이
>    아는 필드를 그대로 재사용한다(`missions/checker.ts`가 이미 갖고 있던 캐스팅 통로를
>    확장). 「한 번에 X 이상 / N회」·「다음 날 휴식 + N회」·「한 활동이 두 필드 동시 충족」류가
>    여기 해당한다.
> 2. **미션 전용 신규 어휘**(배지엔진에는 없음, `src/lib/missions/engineCondition.ts`가
>    직접 판정) — 「N주/개월 연속 한 기간에 M회[+부분집합]」(`weekly_streak_min_count`·
>    `monthly_streak`·`monthly_streak_min_count`·`streak_subset`)와 「서로 다른 K개
>    요일/두 달」(`distinct_weekday_count`·`distinct_months_required`+`_metric`+`_threshold`·
>    `time_band_counts`). 650여 종 배지 카탈로그에는 이 조합이 필요한 조건이 없어
>    `BadgeCondition`/배지엔진 레지스트리에는 넣지 않았다 — 기존 배지 판정에 회귀 위험이 없다.
>
> `checkGateMissionConsistency()`(`gateMissions.ts`)의 `axis_stage_gap` 검사가 모든 축의
> `rare_to_epic` 단계를 항상 구멍으로 오탐하던 버그도 함께 고쳤다 — v5 설계상 Rare→Epic은
> 축 교차만으로 충분하고 미션이 필요 없다(0033 설계, v5 게이트 확정 이전 가정이 남아 있었다).
>
> **미션 40종(걷기 8 + 4종목 32, 실제 DB 행은 축 중복으로 53행) 시딩 SQL** —
> `docs/assets/content-seed/v5_mission_seed_build.py`가 `v5_gate_build.py`(1947)의
> `MISSION_MAP`·`family_keys_of_axis`를 그대로 재사용해 생성한다
> (`jam-web/supabase/migrations/seed_v5_gate_missions.sql`, **미실행** — 사용자 승인 후
> 오케스트레이터가 처리). 마이그레이션 135가 남긴 "레거시 게이트 미션 15개 폐기 + v5 40개
> 신규 생성"(2026-09-05 사용자 확정, 판단 ②) 방침을 그대로 따라 걷기 8종도 기존 행을
> 재사용하지 않고 새로 만든다 — SQL 파일 상단에 실행 전 확인 SELECT를 남겨 뒀다.
>
> 실행 전까지는 `gate_mission_badge` 요구가 걸린 Mystic은 미션이 없어 그 보상 배지를 얻을
> 방법이 없으므로 계속 막혀 있다(fail-closed 방향이라 잘못 열리지는 않는다).
>
> 폐기된 v4 방식 기록 (티켓 `docs/tickets/p1-high/20260813_001_BadgeEngine_종목별-대표배지-레벨업-미션-게이팅-설계.md`):

종목별로 "운동 목표 달성감이 가장 큰" 대표 배지 1종씩(5개 트리) — 걷기 `동네 산책러`, 러닝 `첫 숨결`, 사이클 `언덕의 도전자`, 등산 `첫 고도`, 트레일러닝 `야생의 주자` — 는 Rare 이상에서 기존 크로스게이트(`prerequisite_badge_names`에 같은 종목 다른 속성 배지 2개 OR)를 쓰지 않고, **미션 완료로만 얻는 전용 배지 1개**를 선행조건으로 요구한다. 나머지 142개 배지는 기존 크로스게이트 그대로 유지.

**구조**:
1. 미션보상배지 15종(`badges`, `type='activity'`, `condition_json = {"mission_reward": true}`) — 이름은 `{배지명} 레벨업` / `레벨업 Hard` / `레벨업 Ultra`(Rare/Epic/Mystic 대응). 일반 활동 동기화로는 절대 발급되지 않고, 미션 완료(`grantMissionRewards`)로만 지급된다.
   - ⚠️ 2026-08-13 최초 설계는 `condition_json = NULL`(빈 조건 → 항상 `pass:false`)이었으나, 마이그레이션 084가 `{"mission_reward": true}`를 넣으면서 그 가드가 무력화됐다(§2.7 "미션 보상 배지 제외" 참조). 2026-08-25(티켓 20260825_028)에 **플래그를 유지하되 엔진이 명시적으로 제외**하는 방식으로 바로잡고, 15종 전부 `{"mission_reward": true}`로 통일했다(배지 상세 화면이 이 플래그로 "미션 보상 배지"임을 표시하고 있어 NULL 통일 대신 플래그 유지를 택함).
2. 미션 15종(`missions`) — `mission_type`은 `streak_days`(걷기)/`duration_minutes`(러닝·사이클·등산, 단일 활동 기준)/`elevation_gain_m`(트레일, 참가 시점 이후 누적 합계 기준 — 2026-08-31 티켓 20260831_2100·20260831_2152). `ends_at = NULL`(상시), `status_display_type = 'individual'`(본인 진행상황만 노출, 다른 참가자 비공개), `max_completions = NULL`(선착순 아님), `reward_points = 0`.
3. 대상 배지 5종 × Rare/Epic/Mystic의 `condition_json.prerequisite_badge_names`를 기존 OR 배열 대신 해당 미션보상배지명 1개만 담은 배열로 교체 — 엔진 스펙상 배열 원소가 1개면 사실상 AND(그 이름의 배지를 보유해야만 통과)로 동작한다(`CONDITION_JSON_SPEC.md`).

**미션 엔진 확장**: 기존 미션 엔진(`mission_type`: distance/checkin/activity_count/item_collect — `checkin`은 2026-08-26 이전 `poi_visit`)은 이 정책이 요구하는 연속일수·단일세션 지속시간·등반고도를 계산할 수 없었다. 새 계산 로직을 만드는 대신, `jam-web/src/lib/missions/checker.ts`가 이 3개 신규 타입에 대해 배지엔진의 `evaluateConditionDetailed`를 그대로 호출해 판정한다(§2.3 조건 어휘 재사용 — `activity_type`+`streak_days`/`duration_minutes`/`elevation_gain_m`). "미션 참가 시점 이후" 제약은 `evaluateConditionDetailed` 자체가 아니라 `checkMissions`가 활동 이력을 미리 필터링해서 넘기는 호출자 책임이다. 필터는 참가 시각(`joinedAt`)과 미션 시작(`starts_at`) 가운데 늦은 시각 이후, 종료(`ends_at`) 이전이다(`lib/missions/window.ts`, 티켓 20261019_1312).

**기존 발급 건 처리**: 정책 도입 시점에 5개 트리 Rare 이상을 이미 보유 중이던 유저 3명(5건)이 있었으며, 소급 회수(삭제)하기로 결정 — `jam-web/supabase/seed_revoke_pre_mission_badges_20260813.sql`(사용자 직접 실행).

**미션 노출 규칙** (2026-08-25, 티켓 20260825_028): 레벨업 미션 15종은 서로 선행 관계가 없어 3단계가 동시에 노출·참가되던 문제가 있었다. `missions.gated_badge_id`(이 미션이 여는 본 배지 id, FK → `badges.id`)를 추가하고, 노출 판정을 `jam-web/src/lib/missions/visibility.ts`의 순수 함수 하나로 모아 목록·상세·참가 API(`POST /api/missions/[id]/join`)·오늘카드(`mission_spotlight`)가 같은 규칙을 쓰게 했다.

| 상태 | 판정 | 화면 |
|---|---|---|
| `completed` | `user_mission_completions`에 기록 있음 (완료 판정의 **단일 기준** — "보상배지 보유" 기준은 소프트삭제 스킵 정책(§2.12)과 충돌해 쓰지 않는다) | '완료/지난' 탭으로 이동, 재참가 불가(409) |
| `open` | 게이트 배지 등급 ≤ 유저 보유 등급 + 1 (미보유는 Common 보유로 취급 — 신규 유저에게도 첫 레벨업 미션은 노출) | 정상 노출·참가 가능 |
| `locked` | 게이트 배지 등급 = 유저 보유 등급 + 2 | 회색 잠금 카드(상세 진입·참가 불가, "○○ Rare 배지를 획득하면 열려요") |
| `hidden` | 그보다 위 단계 | 목록에서 완전 제외(URL 직접 진입 시에도 잠금 처리) — **단, 참가 이력(`user_mission_participations`)이 있으면 `locked`로 완화**(아래 참조) |

`gated_badge_id`가 없는 미션(기간형 30종)은 완료 여부만 판정한다. 게이트 배지를 찾을 수 없으면(삭제·오설정) 게이팅 없이 노출한다(fail-open) — 이 경우 `visibility-server.ts`가 배지 id·영향받은 미션 id를 `console.warn`으로 남겨 조기 감지할 수 있게 한다(§2.11 부칙, 2026-08-25 티켓 20260825_029).

**참가 이력 반영** (2026-08-25, 티켓 20260825_029): 게이팅 도입 이전에 상위 단계 미션에 이미 참가해 둔 유저가 있을 경우, `hidden` 판정만으로는 참가 이력을 어디서도 볼 수 없게 되는 문제가 있었다. `MissionVisibilityContext`에 `participatedMissionIds`를 추가해, 게이트 미달로 `hidden`이 될 미션이라도 참가 기록이 있으면 `locked`로 완화한다(잠금 카드로는 계속 보임). `open`/`completed`/`locked` 판정 우선순위와 로직은 변경하지 않았다 — 오직 `hidden` 반환 직전에만 관여한다.

### 2.12 미션 보상 배지 소프트 삭제 지급 정책 (2026-08-25, 티켓 20260825_016)

`grantMissionRewards()`(`jam-web/src/lib/missions/rewards.ts`)가 `mission.reward_badge_ids`로
보상 배지를 조회할 때, 이미 소프트 삭제(`badges.deleted_at IS NOT NULL`)된 배지는 **지급하지
않고 조용히 스킵**한다.

- **근거**: 배지는 (a) 어드민 수동 소프트삭제(오배포·컨텐츠 오류·시즌 종료 등,
  `src/app/api/admin/badges/[id]/route.ts`), (b) 아이템북 비활성화 시 소속 배지 연쇄
  소프트삭제(`src/lib/admin/itembook-deactivation.ts`)로 삭제될 수 있다. 미션 어드민 화면에는
  보상 배지 선택 시 삭제 여부 체크가 없고, 배지 삭제 시에도 미션 보상 연결 경고가 없어 관리자가
  인지 없이 "삭제된 배지가 보상으로 걸린 미션"을 만들 수 있다.
- **범위**: 조회 쿼리(`badges` select)에 `.is('deleted_at', null)` 필터만 추가한다. 이후 지급
  분기(활동배지 insert / 아이템배지 인벤토리 insert / `granted` 플래그)는 조회 결과에 대해서만
  동작하므로 삭제된 배지는 자동으로 지급 루프에서 빠진다.
- **포인트**: 스킵된 배지의 `point_reward`(배지 자체 포인트)도 지급 자체가 일어나지 않으므로
  함께 스킵된다. `mission.reward_points`(미션 자체 포인트)는 배지 지급 여부와 무관하게 별개
  사유(`mission_point_reward`)로 그대로 지급한다 — 영향 없음.
- **채택하지 않은 대안**: 대체 배지 지급, 환산 포인트 지급은 새 규칙 정의가 필요해 범위가
  커지고, 그대로 지급(삭제 배지 무시하고 발급)은 §3.7.1의 "화면마다 다르게 보임" 불일치의
  지급판이 될 위험이 있어 배제.

---

### 2.13 진행 계산 계층 — `computeBadgeProgress()` (2026-09-04, 티켓 20260904_0631)

배지 트리 화면(`/badges/tree`)에 진행률·잔여값·병목 축을 보여주기 위한 **표시 전용 계층**이었다.

> **2026-10-19 갱신(티켓 20261018_1817 2회)**: 이 값을 그리던 배지 트리 화면과 «다음 목표»는 사용자 결정으로
> 제거했다. 지금 유저 화면에는 진행 표시가 어디에도 없다. 이 계층의 계산 함수를 부르던 계열 진행 스냅샷 갱신
> (`sync.ts`의 `updateFamilyProgressSnapshots`)은 2026-10-22(티켓 20261022_0938 1회)에 지웠다. `user_family_progress` 표는
> **코드가 쓰지 않음. 정리 SQL 273 작성됨, 출시 뒤 실행 대기(0938 2회)**다. `computeBadgeProgress` 자체는 코드와 시험에 남아 있지만 앱 코드에서 부르는 곳이 없다.
> 아래 소비처·화면 서술은 제거 전 기록이다.

`evaluateConditionDetailed`/`checkCondition`(§2.2 발급 파이프라인)은 이 계층이 존재하기 전과
**완전히 동일하게 동작**한다 — 발급 판정에 영향을 주지 않는 별도 함수를 옆에 추가했을 뿐이다.

- **위치**: `src/lib/badge-engine/badgeProgress.ts`(순수 함수 — Supabase·`next/headers` 의존
  없음, 클라이언트 컴포넌트에서도 import 가능). `classifyBadgeProgressKind()`가 분류만,
  `computeUserPeriodMetrics()`가 유저 지표 집계만, `computeBadgeProgress()`가 최종 조립을 맡는다.
- **다섯 유형 분류** — §2.3 조건 필드와 짝을 이룬다. `condition_json` 필드 조합만으로 결정되며
  추측이 아니라 `evaluateConditionDetailed`의 실제 분기를 근거로 한다: **누적형**(`distance_km`/
  `elevation_gain_m`이 `same_activity` 없이 단독, 또는 `total_count`·`streak_days`·
  `active_days_count`), **기록형**(스칼라 축 1개만 — 이력 전체 최댓값), **주기형**(`weekly_count`
  또는 `month`+`monthly_km`), **2축형**(스칼라 축 2개 — `same_activity:true`면 한 활동 동시 충족,
  아니면 독립 평가), **다중카운터형**(`day_of_week` 배열+`total_count`, 또는 `season_count_all`).
  다섯 유형 어디에도 안 걸리면 `{kind:'unsupported'}`를 명시적으로 반환한다 — 억지로 끼워
  맞추지 않는다(카탈로그 실측: 조건이 있는 192개 전부 다섯 유형에 들어가고, `mission_reward`
  배지 15종만 `unsupported`).
- **"이번 주/이번 달"은 발급 판정의 "역대 최고 주기"와 다른, 신규 계산이다.** §2.3의
  `weekly_count`/`monthly_km` 판정은 **이력 전체에서 가장 잘 나온 주/달**을 기준으로 통과
  여부를 가른다(주간 배지 발급 자체는 그대로 이 기준). 반면 화면은 **지금 진행 중인 주(월요일
  시작)·달(달력 1일~말일)** 만 보여줘야 유저가 행동할 수 있다 — 지난주 기록은 더 이상 유저가
  바꿀 수 없어 무의미하다. 두 계산은 서로 다른 질문에 답하므로 값이 다를 수 있는 게 정상이다.
- **게이트**는 새로 판정하지 않는다 — `badgeTree.ts`의 `BadgeTreeLock`을 그대로 매핑한다
  (`fulfilled`→`met`). **라벨**도 이 함수 내부에서 조회하지 않는다 — 호출부가
  `getMetricLabels()`(§5, `metricLabels.ts`)로 한 계열당 1회 배치 조회한 결과를 `labelMap`
  인자로 주입한다.
- **`index.ts` 구조 변경**: `matchesDayOfWeek`·`inTimeRange`·`dedupeOnePerDay`·`getMondayKey`(2026-10-19 제거, 티켓 20261019_1312 2회)·
  `calcMaxStreak`·`passesWalkingGate`(+ 걷기 게이트 상수 4개)를 `activityFilters.ts`로 이전했다
  (로직 변경 없음 — 순수 이동). `index.ts`는 이 이름들을 다시 `export`해 기존 소비처는 그대로
  동작한다. 계기: `badgeProgress.ts`가 이 헬퍼들을 재사용하려면 클라이언트 세이프해야 하는데,
  `index.ts`가 최상단에서 `@/lib/supabase/server`(→`next/headers`)를 무조건 import해서
  분리 없이는 전이 의존이 생겼다(1차 게이트 리뷰 FAIL로 발견 — 하루 전 티켓 20260903_2329의
  `badgeTreeConditionStatus.ts`/`.server.ts` 분리와 동일 유형 문제).
- **소비처(2c·2d, 티켓 20260904_0921/1058) — 다섯 유형 전부 화면 연결 완료(제거 전 기록).** 배지 트리
  레일(`BadgeStageRail`)·트로피그리드(`BadgeTrophyGridCard`)에 누적·기록·주기(단일 축,
  170개)를 2c가, 2축형(dual, 20개)을 2d가 신규 MODULAR 패턴 `DualAxisGauge`로 연결했다.
  숫자→한국어 문구 변환은 계산 계층에 섞지 않고 별도 표시 레이어 `src/lib/
  badgeProgressText.ts`가 담당한다(`computeRecordRegretLine()`의 기록형 "아쉬움 줄",
  `formatDualAxisGaugeProps()`의 2축 규칙 문장·병목 안내 포함).
  카탈로그 실측: **2축형 20개는 전부 레일(계열) 소속**(러닝·사이클링·등산·트레일러닝
  5계열×4등급, 16개는 "각각 다른 활동"·4개(야생의 첫발)만 "한 번의 활동에서 동시"),
  **다중카운터형(multi) 2개는 전부 트로피그리드 소속**(단일 등급, 선행 배지 없음) — 그리드는
  kind-무관 공통 포맷("병목 축 current/target 한 줄")이라 별도 컴포넌트 없이 이미 처리됐다.
  프로토타입이 설계했던 "다중 카운터 게이지"(세그먼트 바)는 현재 카탈로그에 쓰일 자리가
  없어 만들지 않았다 — 새 계열이 레일에 다중카운터형으로 추가되면 그때 판단한다.
  `BadgeProgressAxis`에 축 단위 진행비율 `fraction`이 노출돼 있다 — "작을수록 좋음"(페이스)·
  한파(`temperature_max_c`, 비선형 기준점) 축은 `current`/`target` 단순 비율로 재계산하면
  진행 바가 틀리므로 표시 레이어가 이 값을 그대로 써야 한다.
- **3차 1단계 — 진행 스냅샷 저장(티켓 20260904_1156).** *(2026-10-22 갱신: 이 훅과 `UserFamilyProgressRow` 타입은 티켓 20261022_0938 1회에서 지웠다. 표는 코드가 쓰지 않음. 정리 SQL 273 작성됨, 출시 뒤 실행 대기. 아래는 지우기 전 기록이다.)* 2b~2d는 전부 "지금 이 순간" 값만
  실시간 재계산해 이전 상태와 비교할 방법이 없었다. 신규 테이블 `user_family_progress`
  (`user_id, activity_type, family_name` PK, RLS는 service_role 전용으로 닫아둠 —
  `mission_rank_snapshots`·`poi_views`와 동일 방침)가 계열별 프런티어(첫 미획득 등급)의
  `progress`(0~1)·`current`(`BadgeProgress.axes` 스냅샷)·`prev`(직전 동기화 시점의
  `current`)를 저장해 "직전 동기화 대비 얼마나 나아갔는지"(3b, 레일 채움 막대 꼬리)의
  비교 기준을 만든다. write-hook `updateFamilyProgressSnapshots()`(`src/lib/strava/sync.ts`)가
  `processFetchedActivities()`의 `recordProcessedActivities()` 직후(활동이 이미
  `strava_activities`에 기록된 시점) 유저가 가진 계열 전체(약 72개, 미획득 프런티어가 있는
  것만)를 순회해 기존 `computeUserPeriodMetrics()`/`computeBadgeProgress()`를 그대로 호출한
  결과를 일괄 upsert한다 — **새 계산 없음.** `labelMap`은 빈 Map, `locks`도 빈 배열로
  넘긴다 — `axis.key` 원문 저장, `gate` 미저장이며 둘 다 표시 시점(3b)에 다시 채운다. 이
  훅은 실패해도 싱크 자체(배지 발급·미션 판정)를 막지 않는다(전체 try/catch로 격리).
- **계열 정합성 트리거 `badges_family_consistency`**(`102_condition_json_check_constraint.sql`과
  같은 "DB가 조건 형태를 직접 검증한다" 방침의 연장, `type='activity'`에만 적용) — 어드민이
  `condition_json`을 고쳐 같은 계열(`activity_types`+`name`) 안 형제 배지와
  `MEASURABLE_CONDITION_KEYS` 교집합이 어긋나면 쓰기 자체를 막는다. **비교 범위는
  `MEASURABLE_CONDITION_KEYS`(17개)로 한정** — 전체 `jsonb_object_keys`를 비교하면
  `prerequisite_badge_names`(Common엔 없고 Rare 이상엔 있는 정상 설계) 때문에 다등급 계열
  40/72개가 즉시 위반한다(1차 시도 실측, 사전 점검 재실측에서 위반 0건 확인 후 적용).
  형제 존재 여부로 비교 대상을 찾으므로 이름 오타로 계열이 쪼개지는 시나리오는 막지
  못한다(알려진 한계로 문서화만 하고 별도 대응은 후속 판단).
  **v5 조정(마이그레이션 130, 티켓 20260905_0027)** — 등급형에 대한 보장은 그대로 두고 두 줄만
  더했다: ① `NEW.level IS NOT NULL`(무한레벨형)이면 검사를 건너뛴다 — 레벨마다 조건 필드가
  달라지는 것이 정상 설계다. ② 형제 조회에서 `level IS NOT NULL`인 행을 뺀다 — 같은 이름을 쓰는
  레벨형이 등급형 계열의 «기존 조건 조합»을 오염시키지 않게 한다. 아울러 트리거의 `UPDATE OF`
  목록에 `level`·`rarity`를 추가했다 — 셋(name/activity_types/condition_json)뿐이던 예전 정의는
  레벨형을 등급형으로 되돌리는 UPDATE가 검사를 통째로 건너뛰게 했다. **그룹핑 키는 여전히
  `(activity_types, name)`이다** — `family_key`로 옮길지는 어드민 계열 관리(티켓 20260905_0032)에서
  결정한다.
- **3차 2단계 — "3b"는 배너 텍스트로 절반만 구현됨(티켓 20260904_1425).** *(배지 트리 화면과 함께 제거됐다. 스냅샷 쓰기도 2026-10-22에 지웠다.)* `user_family_progress`의
  `current`/`prev`에서 fraction 증가폭이 가장 큰 축 하나를 골라 "직전 동기화보다 {라벨}
  {델타}{단위} 가까워졌어요" 문장을 조립해 `RecentSyncBanner`(DS)에 배선했다 — 재계산 없이
  저장된 스냅샷만 읽는다. **위 3차 1단계 문단이 예고한 "레일 채움 막대 꼬리"(레일 진행바
  자체에 직전 위치를 시각적으로 표시하는 요소)는 이 티켓 범위가 아니다** — 배너 텍스트와
  레일 자체의 시각 표시는 별개 작업으로 갈렸다. `RecentSyncBanner`는 배지 트리 화면과 함께
  제거됨(티켓 20261018_1817, 20261019_1318 3회).

#### 2.13-1 v5 확장 — 진행 유형 8종 · 표시 값의 성격 분리 (2026-09-05, 티켓 20260905_0031)

v5(티켓 20260905_0030)가 만든 네 구조는 전부 진행률에서 `unsupported`였다 — 발급은 판정되는데
화면에는 아무것도 그리지 않는, **의도된** 상태였다(「발급은 막히는데 화면엔 100%가 뜨는 거짓말」을
막기 위해). 이 확장이 각각에 축을 만든다.

**진행 유형은 5종에서 8종이 됐다.**

| kind | 축 | 비고 |
|---|---|---|
| `leveled` | 기반 유형(누적·기록 등)과 **똑같이** 계산하고 `level`을 함께 싣는다 | 판정 기준이 `badges.rarity`라 조건만으로는 알 수 없다 — 호출부가 `badgeKindOf()` 결과를 `options.badgeKind`로 넘긴다. 기반 유형이 `unsupported`면 레벨형도 `unsupported`다 |
| `repeat` | 「현재 회차 / 임계 회차」(`repeat_count`) | 회차는 **발급 판정과 같은 함수**(`collectRepeatOccurrences`)로 센다. 회차 술어가 다루지 못하는 키가 섞이면(발급이 fail-closed로 회차 0) 진행률도 `unsupported` |
| `rest` | 「현재 최대 공백 / 요구 일수」(§2.16) | `evaluateRestConditions`의 fail 결과에 구조로 실린 `bestDays`·`shortfallKey`·`requiredDays`를 그대로 쓴다(문자열 파싱 없음). 「닫힌 공백」만 보므로 `now`가 필요 없다 |

**신규 3종도 「축 하나를 숨긴 100%」를 그리지 않는다.** 기존 5종은 축이 2개를 넘으면
`unsupported`로 떨어뜨려(축 하나만 그리고 나머지를 숨기는 상황을 막아) 이 규칙을 지켜 왔다.
휴식·회차 축은 **자기 술어가 보는 부분만** 그리므로 같은 가드가 필요하다 —
`{ return_gap_days: 5, distance_km: 1000 }`은 휴식만 보면 「5/5일 = 100%」인데 1,000km 축이
화면에서 사라지고 발급은 막혀 있다. 그래서 **술어가 흡수하지 못하는 측정 축이 조건에 남아
있으면 `unsupported`**다. 판단 근거는 각 술어 옆에 한 번만 적혀 있다 — 휴식은
`restConsumedPairKeys()`(짝 필드 `streak_days`·`single_distance_km`), 회차는
`repeatConsumedAxisKeys()`(활동 단위 축 + `same_activity:true`일 때의 `distance_km`/
`elevation_gain_m`), 측정 축 목록은 `conditionAxes.ts`의 `MEASURED_AXIS_KEYS`.

**이 가드는 2026-09-08(티켓 20260908_1343)부터 화이트리스트 방식으로 일반화됐다** —
`classifyConditionKind`가 조건에 남은 키 중 `role: 'measurable'`이면서 `KNOWN_MEASURABLE_AXIS_KEYS`
(`MEASURED_AXIS_KEYS` ∪ `month`·`time_range`·휴식 4종·`repeat_count`) 밖에 있는 키를 하나라도
발견하면 곧바로 `unsupported`로 fail-safe한다. 신규 조건 필드를 추가할 때 이 화이트리스트에
등록하지 않으면(즉 어느 술어도 그 축을 흡수하지 못하면) 자동으로 `unsupported`로 떨어지므로,
개별 조합마다 수동 가드를 추가할 필요가 없다. `conditionRegistry.ts`의 measurable+`engine`
키 전체를 이 화이트리스트와 자동 대조하는 회귀 테스트(`condition-registry-axis-coverage.test.ts`)가
있어, 화이트리스트 등록을 빠뜨리면 테스트가 즉시 실패한다.

> ⚠️ `repeatConsumedAxisKeys()`는 「회차를 **셀 수 있는가**」(`unconsumedRepeatConditionKeys`)와
> 다른 질문에 답한다. `{ repeat_count: 5, distance_km: 1000 }`은 회차가 정상적으로 세어지고
> 발급도 가능하다(1,000km는 엔진이 누적으로 따로 평가한다) — 그리지 못하는 것은 **진행률**뿐이다.

**표시 값의 성격이 갈린다 — 누적형은 「지금까지 쌓인 값」, 기록형은 「마지막 활동의 값」.**
기록형에 누적/역대 최고를 쓰면 표시가 목표에 붙어 진행률이 사실상 고정되고 「이번에 얼마나
가까웠나」가 사라진다. 다만 **판정(`met`)은 여전히 역대 최고 기준**이다 — 발급 판정은 기록형
필드를 이력 전반에서 보므로, 마지막 활동이 짧다고 「미달」로 그리면 이번엔 반대 방향으로
어긋난다.

**진행 바(`fraction`)는 캡션과 같은 값을 말한다** — `current / target`, 즉 마지막 활동 기준이다.
초안은 `met`이면 `fraction`을 1로 눌렀는데, 그러자 「캡션은 40/45분인데 바는 가득 참」이
실제로 재현됐다(「지구력의 전사」). 한 줄 안에서 숫자와 그림이 다른 말을 하면 안 된다.
`met`·`remaining`은 배지 상태(=발급 판정 기준)를 말하고, `current`·`fraction`은 마지막 활동을
말한다 — 역할이 갈릴 뿐 서로 모순되지 않는다.

- `UserPeriodMetrics`에 축별 최댓값(`maxScalarValues`)·마지막 활동값(`lastActivityValues`)과
  별칭(`maxSingleDistanceKm`·`maxSingleDurationMin`·`maxSpeedKmh`·`maxElevationM`)이 추가됐다.
  배지마다 `metrics.activities`를 재순회하던 계산을 (user, activity_type)당 1회로 접은 것이라
  **값은 이전과 동일**하고, 550종 시딩 후의 2패스 루프 비용이 줄어든다.
- `BadgeProgressAxis.remaining` — **방향이 보정된 「남은 양」.** 페이스·한파 축은
  `current − target`이다(`target − current`가 아니다). 측정값이 없으면 `null`(「남은 양을 말할
  수 없다」 — 0으로 두면 다 채운 것처럼 보인다).
- `BadgeProgress.crossGated` — **교차 게이트가 걸린 배지라 축을 다 채워도 발급되지 않을 수
  있다.** 이 계층은 게이트를 판정하지 않으므로(유저 보유 배지 정의가 필요하다) 「있다」는 사실만
  싣는다. 같은 이유로 `/badges/tree`의 「조건 충족」 집합에서도 제외한다 —
  `checkCondition`(=`evaluateConditionDetailed`)은 교차 게이트를 보지 않고, 그 필드는
  `evaluation: 'external'`이라 fail-closed에도 걸리지 않아 수치만 채우면 라임으로 뜨던 상태였다.

**계열 프런티어 산출이 `badgeKind.ts` 기준으로 바뀌었다.** 등급 순서 배열(`FAMILY_RARITY_ORDER`)만
훑던 `sync.ts`의 `updateFamilyProgressSnapshots`(2026-10-22에 지움)는 레벨형 계열을 통째로 누락했고, 반복형은
「보유하면 프런티어가 지나간다」는 전제가 틀렸다(§2.14 — 반복형은 보유해도 후보에서 빠지지 않는다).
이제 세 종류를 각각 고른다: 등급형=첫 미획득 등급 / 레벨형=`level` 오름차순 첫 미획득 /
반복형=**보유해도 대상**. 레벨형만 `family_key`로 묶는다(이름은 레벨형을 유일하게 식별하지
못한다 — §2.15 ①). `/badges/tree`의 진행 대상 선정도 같은 판정을 쓴다.

> **알려진 한계**: `badgeTree.ts`는 아직 `RARITY_ORDER` 루프로만 계열 눈금(`stages`)을 만들어
> **무한레벨형 배지가 트리 화면에 그려지지 않는다.** 진행 계산과 싱크 스냅샷은 준비됐지만 트리
> 렌더링은 티켓 20260905_0037(트리 리뉴얼)·20260905_0035(카탈로그 시딩)의 몫이다.

**재선언을 없앴다.** `badgeProgress.ts`의 `SCALAR_AXIS_KEYS`가 `index.ts`의 `PER_ACTIVITY_KEYS`
재선언이었다(주석이 스스로 인정하고 있었다). 두 목록이 어긋나면 진행률과 발급이 갈라지므로
`conditionAxes.ts`(축 키)와 `repeatOccurrences.ts`(회차 계산)로 뽑아 **양쪽이 같은 파일을
import한다** — `badgeKind.ts`·`activityFilters.ts`·`crossGate.ts`와 같은 태도다.
회귀 테스트가 소스에 재선언이 다시 생기는 것 자체를 막는다
(`__tests__/progress-layer-v5.test.ts`).

### 2.14 반복 획득 — 「발급」과 「카운터 증가」의 분리 (2026-09-05, 티켓 20260905_0030 B1)

**배지 종류는 셋이다.** 판정은 `src/lib/badge-engine/badgeKind.ts`의 `badgeKindOf()` 한 곳.

| 종류 | 판정 | 묶는 축 | 보유하면 |
|---|---|---|---|
| 등급형 `graded` | 그 외 전부 | 계열 (`family_key`, 없으면 이름) (`badgesByGradedGroup`) | 후보 제외 |
| 무한레벨형 `leveled` | `rarity IS NULL` | 계열 (`family_key`) | 후보 제외 (다음 레벨로 넘어감) |
| 반복형 `repeatable` | `rarity` 있음 **+** `condition_json.repeat_count` | 배지 하나하나 | **후보로 남는다** |

레벨형과 반복형이 동시에 성립하는 형태(`rarity IS NULL` + `repeat_count`)는 카탈로그 오류이며
레벨형이 우선한다 — 계열 레일에 구멍을 내지 않는 쪽이다.

#### 발급 O / 카운터만 O

반복형 계열은 같은 이름의 배지 여러 장이 `repeat_count`만 다르다(강도 «낮음»이면 1·5·20·50회 —
사다리는 강도에 따라 달라진다, 마스터 20260905_0026). 유저가 회차를 쌓으면:

- **아직 없는 등급 + 임계값 도달** → 실제 발급. `user_activity_badges` INSERT, 피드 이벤트,
  JAM 포인트, 결산, 획득 연출. `earn_count`는 그 시점까지 쌓인 회차 수로 시작한다
  (한 건만 심으면 다음 싱크에서 과거 회차가 뒤늦게 더해져 카운터가 흔들린다)
- **이미 보유** → **회차 카운터만 증가.** 피드 이벤트도 결산도 없다. `earned` 배열에 담기지
  않으므로 획득 연출·결산 알림에도 나타나지 않는다

이 분리가 §2.6 홍수 방지의 실체다.

반복형 축은 진행 계산(§2.13-1)에서 `kind: 'repeat'`로 지원된다(티켓 20260905_0031) — 회차는
발급 판정과 같은 함수(`collectRepeatOccurrences`)로 센다. **「기간 단위 회차」**(`streak_days`·
`weekly_count`·`monthly_count`·`weekly_streak` + `repeat_count`)는 2026-09-06(티켓
20260906_0110) 이어받아 마무리 단계에서 발견·수정된 어긋남이 있었다 — `badgeProgress.ts`의
`classifyConditionKind`가 이 네 조합을 `isPeriodDrivenRepeatCondition()`으로 먼저 확인하지
않아 발급은 열렸는데 화면은 `unsupported`(「진행 표시 준비 중」)로 떨어지는 사고였다. 지금은
발급(`repeatOccurrences.ts`)과 진행률(`badgeProgress.ts`)이 같은 판정 함수를 공유해 정합이
맞는다(회귀 테스트 `v5-extension.test.ts`).

#### 멱등 — 조건부 원자 UPDATE

`UNIQUE(user_id, badge_id)`를 유지하기로 확정했으므로(티켓 20260905_0027) 회차는 행이 아니라
`earn_count`/`earn_history` 두 컬럼에 쌓인다. 멱등 조건은 **근거 활동 id가 이미 `earn_history`에
있으면 올리지 않는다**이고, 이건 한 문장으로만 원자적으로 쓸 수 있다:

```sql
UPDATE public.user_activity_badges
   SET earn_count   = earn_count + 1,
       earn_history = earn_history || $entry::jsonb
 WHERE user_id = $1 AND badge_id = $2
   AND NOT (earn_history @> jsonb_build_array(jsonb_build_object('strava_activity_id', $3)))
```

supabase-js 쿼리 빌더에는 jsonb 포함 연산자를 조건절에 싣는 표현이 없어 앱 코드로 쓰면
읽고-고치고-쓰는 왕복이 된다 — 그 순간 동시 싱크에서 회차가 유실되거나 이중 계상된다.
그래서 `increment_activity_badge_earn()` RPC로 뺐다(마이그레이션 132, `SECURITY DEFINER` +
`service_role`만 EXECUTE). 이 조건절이 예전에 `23505`(중복키)로 대신하던 방어를 대체한다.

- `earn_history` 상한은 **200**. `earn_count`가 총계를 들고 있어 정보 손실이 작다
- ⚠️ 상한을 넘겨 밀려난 원소는 이 조건절이 막지 못한다. 다만 싱크는 `getProcessedStravaIds`가
  이미 처리한 활동을 상위에서 걸러내므로 **이중 방어**다
- 나머지 세 곳의 `23505` 처리(`missions/rewards.ts` · `itembook/checker.ts` ·
  `strava/sync.ts`의 POI 경로)는 **그대로 둔다** — 미션 보상·아이템북 보상·체크인 배지는
  반복형이 아니라 「이미 보유면 스킵」이 맞는 의미다

### 2.15 2단 교차 게이트 (2026-09-05, 티켓 20260905_0030 B2)

마스터 티켓 20260905_0026의 게이트 표를 조건 필드 3종으로 옮긴 것.
판정은 `src/lib/badge-engine/crossGate.ts`의 `evaluateCrossGates()` 한 곳이며,
`index.ts`의 `evaluateBadgeGates()`가 선행 배지 게이트 다음에 호출한다.

계열 하나가 요구를 만족하는지의 최소 단위 판정(`familyGateSatisfied()`)은 **엔진과
배지 트리 화면(`src/lib/badgeTree.ts`)이 공유한다**(2026-09-06, 티켓 `20260906_1947` ③).
예전엔 `badgeTree.ts`가 이 규칙을 화면 전용으로 재구현해서, 두 구현이 갈리면 「트리에서는
열려 보이는데 실제 발급은 안 되는 배지」가 생길 수 있었다.

| 관문 | 조건 | 조건 필드 |
|---|---|---|
| Rare → Epic | 축 내 교차 **또는** 축 간 교차 | `cross_in_axis` / `cross_between_axis` |
| Epic → Mystic | 축 간 교차 **+** 미션 보상 배지 | `cross_between_axis` + `gate_mission_badge` |

**값의 형태** (`BadgeGateRequirement`, `src/types/database.ts`):

```json
{ "family_keys": ["running:tempo", "running:interval"],
  "min_rarity": "rare",
  "min_count": 2 }
```

- `family_keys` — 대상 **계열**(`badges.family_key`). 기본 결합은 OR
- `min_rarity` — 생략하면 「그 계열의 배지를 하나라도 보유」. 지정하면 그 등급 이상의
  **등급이 있는** 배지여야 한다(무한레벨형 계열에는 지정하지 않는다 — 등급이 없어 영원히 막힌다)
- `min_level`(2026-09-06, 티켓 `20260906_1947` ④) — **무한레벨형 계열 전용**, `min_rarity`와
  **상호 배타**(둘 다 두면 저장 시 차단된다). 생략하면 「그 계열을 Lv.1이라도 보유」다.
  이 필드가 없던 시절엔 무한레벨형(누적 축)을 보완 축으로 지정해도 "Lv.1 보유"(=첫 주에
  달성)가 곧 「보완 축 Rare 이상」에 준하는 강도를 흉내 낸 관문을 자동 통과시켰다 —
  실측 11건(`v5_catalog_verified.json` 잔여_이슈)
- `min_count` — 생략하면 1. 2 이상이면 그만큼의 계열을 **AND**로 요구한다

**결합 규칙**: 교차 요구 둘(`cross_in_axis`·`cross_between_axis`)은 **서로 OR**,
미션 게이트(`gate_mission_badge`)는 **AND**다. 축 내 교차가 성립하지 않는 축(9축 중 5축)은
`cross_between_axis`만 선언하며, 그때는 OR의 한쪽이 없으므로 그 하나가 필수 요건이 된다.

#### 이름이 아니라 계열로 지정한다

**v5에서 이름은 배지를 유일하게 식별하지 못한다.** 「무한레벨형·반복형이 등급형과 이름을
공유할 수 있다」가 설계 전제이기 때문이다. 그래서:

- 신규 게이트 3종은 **`family_key` 기준**이다
- 기존 `prerequisite_badge_names`(이름 기준)는 그 모호성을 없앨 수 없어 **보유한 등급형의
  이름만** 본다. 레벨형 Lv.1이나 반복형 Common을 보유했다는 이유로 동명 등급형의 게이트가
  열리던 경로를 막은 것이다(카탈로그 시딩 전에 처리 — 티켓 20260905_0035에서 이름이 겹치는
  순간 실제 사고가 된다)

#### 엔진이 기계적으로 막는 것 / 카탈로그가 보장해야 하는 것

교차 대상은 **조건이 겹치지 않는 계열**이어야 한다. 겹치면 같은 활동으로 동시에 달성돼
게이트가 자동 통과된다. 엔진에는 «축» 데이터가 없으므로(`badges`에 축 컬럼이 없다) 다음만
기계적으로 판정한다 — 나머지는 카탈로그(티켓 20260905_0035)의 책임이다.

| 엔진이 막는다 | 카탈로그가 보장한다 |
|---|---|
| 자기 계열을 교차 대상으로 지정 (자동 통과) | 대상 계열이 실제로 조건이 겹치지 않는가 |
| `family_keys` 누락·빈 배열·형태 오류 (fail-closed) | 어떤 계열이 같은 축인가 |
| `min_count`가 대상 계열 수보다 큼 (영원히 미달성) | 축 내 교차가 성립하는 4개 축의 선정 |
| 종목이 다른 계열의 보유 (교차는 종목 경계를 넘지 않는다) | — |
| `gate_mission_badge`가 미션 보상 배지가 아닌 계열을 가리킴 | — |

⚠️ `cross_in_axis`와 `cross_between_axis`의 **판정 규칙은 완전히 같다.** 차이는 선언 의도와
미발급 사유 문자열뿐이다. 축 소속은 엔진이 검증할 수 없다.

⚠️ DB CHECK 제약(마이그레이션 133)은 **키 이름만** 검사한다. 값이 깨진 게이트는 엔진이
fail-closed로 막는다 — 「검사할 게 없으니 통과」로 두면 게이트가 조용히 사라진다.

### 2.16 휴식 조건 — 활동이 «없는» 기간 (2026-09-05, 티켓 20260905_0030 B3)

엔진의 다른 모든 조건은 「활동이 있었는가」를 세지만 휴식은 **「활동이 없었는가」**를 센다.
그래서 **「데이터 없음」을 「쉬었음」으로 읽는 사고**가 구조적으로 가능하다.
판정은 `src/lib/badge-engine/activityFilters.ts`의 `evaluateRestConditions()` **한 곳**이며,
`index.ts`(발급 판정)와 `badgeProgress.ts`(진행 계산)가 같은 파일의 `restConditionKeysIn()`으로
「무엇이 휴식 조건인가」를 공유한다 — 두 곳이 각자 정의하면 진행률과 발급이 어긋난다.

| 필드 | 판정 | 짝 필드 |
|---|---|---|
| `rest_after_streak` | **연속 N일 활동 직후**의 쉰 일수 ≥ 조건값 | `streak_days` (필수) |
| `rest_after_long` | **장거리 활동일 직후**의 쉰 일수 ≥ 조건값 | `single_distance_km` **또는** `duration_minutes` (둘 중 하나 필수, OR — 2026-09-06 티켓 20260906_0110 ④에서 `duration_minutes` 추가) |
| `return_gap_days` | 인접 두 활동 사이의 **쉰 일수** ≥ 조건값 (「겨울잠」) | — |
| `interval_days` | 인접 두 활동의 **날짜 차이** ≥ 조건값 | — |

- **쉰 일수 = 날짜 차이 − 1.** 1일과 3일에 활동했으면 쉰 일수는 1일(2일), 날짜 차이는 2일이다.
  이 한 칸 차이가 `return_gap_days`와 `interval_days`를 가른다
- 필드가 여럿이면 **각각 독립 평가 후 AND** (엔진의 「이력 전반 독립 평가」와 같은 규칙)

#### 「닫힌 공백」만 센다 — 이게 안전장치의 전부다

모든 판정은 **인접한 두 활동일 사이**의 간격으로만 이뤄진다. 양 끝이 전부 실제 활동이므로:

| 위험 | 닫힌 공백이 막는 방식 |
|---|---|
| 활동 0~1건인 신규 유저가 「90일 겨울잠」으로 오판 | 인접 쌍이 없어 「휴식 판정 불가 — 창 안에 인접 활동이 없음」으로 떨어진다 |
| 앵커가 자른 창 밖이 통째로 공백처럼 보임 | 창의 **첫 활동 앞에는 공백이 없다**. 앞쪽 경계는 공백이 아니다 |
| 「마지막 활동 ~ 지금」이 시각에 따라 달라짐 | **현재 시각(`now`)을 보지 않는다** — 화면과 발급이 다른 시각을 볼 여지가 없다 |
| 휴식은 싱크 트리거가 없다 | 공백은 **다음 활동이 들어온 순간에만 닫히므로** 소급 판정이 자연히 성립한다 |

#### 앵커는 하한이다

`evaluateConditionDetailed`의 `options.anchorDate`로 가입 앵커를 받아 **헬퍼가 직접 한 번 더
자른다.** `getActivityHistory`는 `gte(start_date, anchor)`라 「앵커 직전 활동 1건」을 아예 읽지
못하지만, 발급 엔진은 **이번 배치를 앵커와 무관하게 합치므로**(첫 싱크 정산분은 대개 가입 직전
활동) 넘어온 배열에는 앵커 이전 활동이 섞일 수 있다. 그 한 건이 창 밖 공백을 만들어 낸다.

> 앵커 직전 활동을 **별도 조회해 경계 공백을 살리는 안은 채택하지 않았다.** 그건 가입 이전
> 이력을 판정에 되살리는 것이고, 「과거 이력은 아예 배제 — 엄격 유지」(§5 확정)를 약화시킨다.

`/badges/tree`의 조건충족 표시(`computeConditionMetBadgeIds`)도 같은 앵커를 넘겨받는다 —
빠뜨리면 화면이 더 넓은 창에서 공백을 세어 「조건 충족(라임)」인데 엔진은 막는 상태가 된다.

#### 종목 필터는 그대로 적용한다

공백도 `activity_type` + 걷기 축1 게이트를 통과한 활동만으로 센다. 즉 **「그 종목을 하지 않은
기간」이 휴식**이다. 엔진의 다른 모든 블록이 같은 규칙 위에서 판정하므로 여기만 «전 종목»으로
두면 `activity_type`이 조용한 no-op이 되고 「가끔만 틀리는」 비대칭이 생긴다.

#### 역인센티브 차단

- `rest_after_streak`·`rest_after_long`은 **활동이 선행되어야** 성립한다 — 쉬는 것만으로는 안 된다
- 활동 선행 요구가 없는 «순수 공백» 두 종(`return_gap_days`·`interval_days`)에는 그 안전장치가
  없다. §4의 「순수 공백 기반(「겨울잠」)만 쿨다운 90일」은 **카탈로그 설계 지침이며 엔진이
  강제하지 않는다**(2026-09-05 스펙 소유자 확정). 초안은 엔진에서 90일 미만을 막았으나
  ① `conditionRegistry`가 두 필드를 `min: 1, max: 365`로 선언해 **조건 필드 메타의 단일 출처**가
  엔진과 다른 말을 하게 되고 ② 그 경고 로그가 «배지 × 유저 × 싱크»마다 찍혀 오설정 1건이
  로그 폭주가 되어 철회했다. **하한 준수는 티켓 20260905_0035(카탈로그 시딩)의 몫이다.**

#### 회차(`repeat_count`)와의 조합 — 휴식 키 1개까지 지원 (2026-09-06, 티켓 20260906_2056 갱신)

휴식은 **이력 패턴 술어**라 `repeat_count`에 그냥 얹으면 「휴식 조건을 무시한 회차」가 세어진다
(예: `{repeat_count: 5, rest_after_streak: 2}`를 단순 카운트하면 휴식 여부와 무관하게 활동
5번이 세어진다). 이를 막기 위해 전용 술어 `isRestDrivenRepeatCondition`/`collectRestOccurrences`
(`repeatOccurrences.ts`)를 신설했다 — "사건 하나" = `evaluateRestConditions`와 같은
`buildRestIntervals`가 만드는 인접 활동일 사이의 **닫힌 구간** 중 그 휴식 조건(eligible +
threshold)을 만족하는 구간 하나다. 기존 단발 판정(`evaluateRestConditions`)과 완전히 같은
구간 계산을 재사용해 두 판정이 어긋나지 않는다.

**휴식 키가 정확히 1개**(그 짝 필드만 동반)일 때만 지원한다. 휴식 키 2개 이상이 동시에
있으면 "사건 하나"가 두 키를 같은 구간에서 동시에 만족해야 하는지 각자 독립 구간이어도
되는지가 정의돼 있지 않아 **여전히 「회차와 함께 쓸 수 없는 조건」으로 막는다**
(실측 2026-09-06: 프로덕션에 이런 조합 0건 — fail-closed로 막아도 실무 영향 없음).
막힌 조합은 fail-closed 가드가 조용히 회차를 0으로 떨어뜨려 「충족 횟수 부족 / 0회」로만
보이므로, 카탈로그 담당자가 2개 이상 조합을 쓰려면 먼저 스펙 오너 판단을 받아야 한다.

> ⚠️ **게이트 필드 동반 허용 (2026-09-08, 티켓 20260908_1438)** — 위 "휴식 키 1개까지"와
> 아래 §2.14의 "기간 단위 회차" 동반 키 제한(`repeat_count`·`activity_type`·`day_of_week`뿐)에
> 게이트 필드(`cross_in_axis`/`cross_between_axis`/`gate_mission_badge`, `GATE_CONDITION_KEYS`)가
> 빠져 있었다. 활동 1건 단위 경로(`CONSUMED_REPEAT_KEYS`)는 이미 게이트 키를 허용하는데
> 이 두 경로만 허용하지 않아, 게이트가 붙는 상위 등급(주로 Epic·Mystic)의 반복형 배지
> **26계열 49종**이 회차 영원히 0으로 fail-closed됐던 것을 전수 감사로 발견해 수정했다.
> 게이트 필드는 "보유 여부"만 확인하는 필터라 회차 집계 의미에는 영향을 주지 않는다.

지원 대상(휴식 키 1개 + `repeat_count`)은 진행 계산(§2.13-1)에서도 `'repeat'` 축으로
분류돼 "N/M회" 진행률이 그려진다(기존 `'unsupported'` 고정 해제).

#### 계기 활동은 «복귀 활동»이다

`selectTriggerActivity()`가 휴식 조건일 때 **공백을 닫은 그 활동**을 돌려준다. 없으면 조건과
무관한 활동이 잡히고 그 날짜가 배지 상세의 「계기 활동일」로 유저에게 노출된다.
조건 키가 여럿이면 **각 키가 처음 성립한 구간 중 가장 늦은 것** = 조건 전체가 성립한 시점이다.

휴식 축은 진행 계산(§2.13-1)에서 `kind: 'rest'`로 지원된다(티켓 20260905_0031) —
`classifyBadgeProgressKind()`가 휴식 키만 있고 다른 측정 축을 흡수하지 못하는 조건만
`unsupported`로 떨어뜨린다.

`rest_after_long`은 이제 **실제로 발급된다.** 짝 필드 `single_distance_km` 또는
`duration_minutes` 중 하나만 있으면 되고(위 표), v5 스칼라 7종이 `engine`으로 뒤집히면서
(2026-09-06, 티켓 20260906_0110 ②) `single_distance_km` 짝도 fail-closed에 막히지 않는다.

### 2.17 카탈로그 시딩 후 재평가 절차 (2026-09-06, 티켓 20260906_1431)

발급은 각 유저의 **다음 활동 동기화**를 계기로만 일어난다. 카탈로그에 배지를 새로
시딩해도 기존 유저를 재평가할 자동 경로가 없어, 같은 날 시딩한 배지가 유저마다
며칠씩 흩어져 발급된다(실측: 티켓 20260906_1426, v5 630종 시딩 후 12명 중 1명만 발급).

> ⚠️ 이건 「소급 발급 기능 신설」이 아니다. `evaluateBadgesDetailed`는 매 호출마다
> `getActivityHistory(가입 앵커~)` 전체를 다시 보므로 소급 평가 능력은 원래 있다.
> 없는 것은 **평가를 돌릴 계기**뿐이다.

**채택안 — B안(시딩 후 1회 배치).** 정기 크론(C안)은 비용 문제로 채택하지 않았다
(근거: 티켓 20260906_1142). 대신 카탈로그 변경과 발급을 같은 작업으로 묶는다:

> **카탈로그에 배지를 새로 시딩할 때마다 오케스트레이터/운영자가
> `POST /api/admin/badges/reevaluate-all`을 반드시 함께 실행한다.**
> 자동 트리거가 아니라 시딩 작업과 항상 짝짓는 수동 절차다.

#### 요청/응답

```
POST /api/admin/badges/reevaluate-all
{ "dryRun": true, "userIds": ["..."] }   // userIds 생략 시 전체 유저 대상
```

`dryRun`은 **기본값 true**다 — `false`를 명시해야만 실제로 발급·포인트 지급이 일어난다.
응답은 대상 유저 수(`targetUserCount`)·영향받는 유저 수(`affectedUserCount`)·예상(또는
실제) 발급 건수 합계(`totalBadgesIssued`)·포인트 합계(`totalPointsAwarded`)·반복형 카운터
증가 합계(`totalCounterIncrements`)·JAM! 몫 합계 3종(아래 «JAM! 행동 지표도 같은 배치에서 돌린다»)·사용량 몫 합계 3종(아래 «사용량 지표 6종도 같은 배치에서 돌린다»)·유저별 상세(`users[]`)를 담는다. 대상이
`MAX_TARGET_USERS_PER_CALL`(500명)을 넘으면 400으로 거절한다 — `userIds`로 나눠 여러 번
호출한다(멱등이라 안전, 이미 보유한 배지는 재발급되지 않는다).

#### JAM! 행동 지표도 같은 배치에서 돌린다 (티켓 20261001_0634, 상위 20260930_1456 ④)

JAM! 행동 지표(`JAM_ACTION_CONDITION_KEYS` 전부 — 믹스·드랍·픽업·미션·컬렉션·가입 경과일·활동일·체크인 일수)는
`external` 조건이라 메인 엔진이 항상 fail 처리한다. 그래서 유저 루프에서 `evaluateBadgesDetailed` 다음에
`evaluateJamActionBadges(userId, JAM_ACTION_CONDITION_KEYS, supabase, { dryRun, silent: true,
triggeredByPrefix: CATALOG_REEVALUATION_TRIGGER })`를 한 번 더 부른다. 순서는 동기화(`sync.ts`)와 같다(메인 엔진 → JAM!).
새 JAM! 배지를 열 때의 순서는 「카탈로그에 넣기 → 바로 dry-run → 숫자 확인 → 실제 실행」이다. 그 사이 자연 발급된
배지는 정상 발급으로 본다.

- **발급 정책**: 등급형·레벨형·포인트는 `usageBadges.ts`의 `issueQualifyingBadges`가 그대로 한다.
  이 함수의 마지막 인자 `options?: { dryRun, silent, triggeredByPrefix }`가 재평가용 분기다 — 생략하면 자연 발급과 같다.
  `dryRun`은 등급형·레벨형 판정을 마친 **뒤**에서 갈라 통과한 배지를 `earned`에 담기만 하고
  `user_activity_badges` insert·`awardPoints`·`recordFeedEvent`를 하나도 부르지 않는다. `silent`는 피드만 건너뛴다.
- **`triggered_by` 접두**: 재평가로 발급한 JAM! 배지는 `catalog_reevaluation:jam_action:<지표 키>`로 기록된다. 자연 발급(`jam_action:…`)과 구분되어, 되돌릴 때
  골라내는 근거가 된다. 메인 엔진 몫은 기존대로 `catalog_reevaluation`이다.
- **알림은 만들지 않는다**: JAM! 알림은 호출부(`jamActionRoute.ts`·`sync.ts`)가 만들고 이 배치는 그 호출부를 거치지 않는다.
- **실패 격리**: JAM! 호출은 별도 `try/catch`다. 던지면 그 유저의 메인 엔진 결과는 그대로 남고 `error`에 `JAM! 지표: <메시지>`가
  담긴다. 다른 유저 처리는 계속된다.
- **응답의 JAM! 몫**: 기존 필드(`earnedBadgeIds`·`earnedCount`·`pointsAwarded`와 합계 `affectedUserCount`·
  `totalBadgesIssued`·`totalPointsAwarded`)에는 JAM! 몫이 합쳐져 있고, 운영자가 새 JAM! 배지의 몫만 따로 볼 수 있도록
  유저별 `jamActionEarnedCount`·`jamActionPointsAwarded`와 합계 `jamActionAffectedUserCount`·`totalJamActionBadgesIssued`·
  `totalJamActionPointsAwarded`를 따로 둔다(대상이 0명일 때도 0으로 내려간다).
- **dry-run의 중복 계산**: dry-run은 insert가 없어 보유 목록이 바뀌지 않는다. 한 배지가 JAM! 지표 키를 둘 이상 가졌다면
  실제 실행에서는 첫 지표가 발급하고 둘째는 «이미 보유»로 넘어가므로, 재평가 배치는 같은 배지를 한 번만 센다.

**알려진 한계 (JAM! 재평가)**

1. **지표 계산 오류는 dry-run 숫자에서 조용히 빠질 수 있다.** `evaluateJamActionBadges`는 지표 계산 오류를 지표 단위로
   삼키므로(그 지표만 건너뛴다) 배치 응답의 `error`에 올라오지 않고 서버 로그로만 보인다. dry-run 숫자가 기대보다
   작으면 로그의 `[evaluateJamActionBadges] … 판정 실패`를 먼저 확인한다. 사용량 지표 가운데 팔로워·팔로잉·동기화 4종은
   값 계산·조회 오류가 `error`에 올라온다. 체크인 2종은 이 한계와 같이 오류가 삼켜진다(아래 「실패 격리와 오류 노출」).
2. **아직 열리지 않은 배지는 기본 dry-run에 들어가지 않는다.** `valid_from`이 미래인 배지는 후보 조회에서 빠진다.
   열기 전에 세려면 아래 「열릴 예정 배지 포함 미리보기」 옵션을 쓴다(기본 동작은 그대로 제외다).

#### 열릴 예정 배지 포함 미리보기 (티켓 20261001_2203, 상위 20260930_1450)

예약 공개되는 JAM! 배지는 공개 시각에 옛 기록으로 소급 지급되고 회수할 수 없다. 승인 때 「공개되면 약 N명에게 P포인트」를
셀 수 있도록 `valid_from`이 미래인 배지를 후보에 넣어 보는 **읽기 전용** 미리보기를 둔다.

```
POST /api/admin/badges/reevaluate-all
{ "includeUpcoming": true, "badgeIds": ["..."], "userIds": ["..."] }   // badgeIds·userIds는 선택
```

- **판정**: `evaluateJamActionBadges`의 5번째 인자 `candidateOptions`(`includeUpcoming`·`extraCandidates`·`badgeIds`)가 후보를
  넓힌다. `valid_from` 필터만 빼고 `valid_until` 필터는 그대로다. 보유 제외·등급형/레벨형 규칙은 기본 dry-run과 같다.
  `includeUpcoming`·`extraCandidates`를 `dryRun` 없이 켜면 **던진다** — 공개 전 배지가 실제로 발급되면 안 되기 때문이다.
- **진입점**: 라우트는 운영자 수동 확인용이다. 예약 등록 요약창은 서버 함수 `previewUpcomingJamBadges(supabase, { userIds,
  badgeIds?, candidateBadges? })`(`reevaluateCatalog.ts`)를 직접 부른다. `candidateBadges`는 DB에 아직 없는 배지 정의이고
  그 정의의 `point_reward`를 쓴다. `badgeIds`가 없으면 `valid_from`이 미래인 배지와 `candidateBadges`만 센다(이미 열린
  배지는 기본 dry-run의 몫). 있으면 그 배지들만 센다.
- **응답**: `targetUserCount`·`affectedUserCount`·`totalPoints`·`badges[]`(`badgeId`·`name`·`validFrom`·`userCount`·`points`)·
  `errors[]`(`userId`·`message`). 기본 재평가 응답과 모양이 다르다. 대상 500명 상한은 같다.
- **쓰기 없음**: `user_activity_badges` insert·`awardPoints`·`recordFeedEvent`를 부르지 않는다(JAM! 행동 지표 배지만 센다 —
  메인 엔진·사용량 지표 배지는 이 미리보기 범위 밖).
- **숫자는 «약»이다**: 미리보기 시점의 기록 기준이라 공개 시각까지 기록이 쌓이면 실제 지급 수가 늘 수 있다. 화면 문구에 「약」을 붙인다.
- **라우트가 400으로 돌려주는 요청**: `includeUpcoming`이 불리언이 아님, `includeUpcoming: true`와 `dryRun: false`를 함께 보냄,
  `badgeIds`를 `includeUpcoming: true` 없이 보냄. 일반 재평가는 배지를 좁히지 않으므로, 마지막 경우를 받아 주면 좁혀진다고 믿은
  `dryRun: false` 요청이 전체 카탈로그를 실제로 발급한다.

#### 사용량 지표 6종도 같은 배치에서 돌린다 (티켓 20261001_1022, 상위 20260930_1456)

사용량 지표 6종(팔로워 수·팔로잉 수·하루 동기화 횟수·연속 동기화 일수·체크인 카테고리 보유·체크인 목록 보유)도
`external` 조건이라 메인 엔진이 항상 fail 처리한다. 유저 루프는 메인 엔진 → JAM! 다음에
`reevaluateUsageMetricBadges(userId, supabase, { dryRun, silent: true, triggeredByPrefix: CATALOG_REEVALUATION_TRIGGER })`를
별도 `try/catch`로 한 번 더 부른다(`usageBadges.ts`). 이 함수는 카탈로그를 한 번만 조회하고, **후보 배지가 있는 지표만**
값을 계산한다(후보가 없으면 값 조회를 하지 않는다). 읽기만 하며 카운터를 올리지 않는다 —
`recordDailySyncAndEvaluate`는 부르지 않는다.

재평가에서 쓰는 값은 자연 발급과 다르다.

| 지표 | 재평가에서 쓰는 값 | 자연 발급 |
|---|---|---|
| `follower_count`·`following_count` | 지금 `user_follows` 개수(`follows/route.ts`와 같은 조회). 과거 값 기록이 없어 지금 값만 쓴다 | 같음 |
| `daily_sync_count` | `user_daily_sync_counts.count`의 **기록 중 최대값**(가장 많이 동기화한 하루) | 오늘 횟수 |
| `daily_sync_streak_days` | `user_daily_sync_counts.sync_date`로 계산한 **기록 중 가장 긴 연속 일수**(`calcLongestSyncStreakDays`, 오늘 동기화 여부 무관) | 오늘까지 이어진 현재 연속 |
| `checkin_category_count`·`checkin_badge_count` | `evaluateCheckinUsageBadges`가 스스로 계산하는 값 그대로(마지막 인자 `options`로 재평가 옵션을 받는다) | 같음 |

- **동기화 2종은 과거 기록 기준이다**(상위 20260930_1456 Q1 «기록이 있는 만큼 센다»와 같은 원칙). 자연 발급 기준(오늘)이면
  오늘 동기화하지 않은 유저는 대부분 0이 되어 소급하는 의미가 거의 없다. 동기화 기록(`user_daily_sync_counts`)은 유저당 한 번만
  읽어 두 지표가 나눠 쓰며, 조회 상한은 `fetchCurrentSyncStreakDays`와 같은 3,650행이다.
- **`triggered_by`**: `catalog_reevaluation:usage_metric:<지표 키>`(체크인 2종은 `catalog_reevaluation:checkin_category_count:<카테고리>`·
  `catalog_reevaluation:checkin_badge_count`). 자연 발급(`usage_metric:…`)과 구분된다.
- **실패 격리와 오류 노출**: 던지면 그 유저의 메인 엔진·JAM! 결과는 그대로 남고 `error`에 `사용량 지표: <메시지>`가 담긴다
  (JAM! 오류와 겹치면 ` / `로 잇는다). 지표 값 계산·조회 오류는 삼키지 않고 던진다 — 자연 발급 경로가 쓰는 «0으로 폴백»은
  배치에서는 «조건을 못 채운 유저»와 «조회에 실패한 유저»를 구분할 수 없게 만든다. 첫 오류에서 멈추며, 그때까지 이미 발급한
  배지는 응답에 그대로 남는다(`UsageReevaluationError.earned`). 다만 체크인 2종의 후보 조회·체크인 이력 조회는
  `evaluateCheckinUsageBadges`가 기존대로 오류를 삼키고 빈 결과를 돌려준다. 던지는 것은 값 계산·조회 오류에 한한다.
  발급 단계(`issueQualifyingBadges`)의 보유 배지 조회 오류와 중복(23505)이 아닌 insert 오류는 4종에서도 기존대로 로그만 남기고 건너뛴다.
- **응답의 사용량 몫**: 기존 필드에는 사용량 몫이 합쳐져 있고, 따로 볼 수 있도록 유저별 `usageMetricEarnedCount`·
  `usageMetricPointsAwarded`와 합계 `usageMetricAffectedUserCount`·`totalUsageMetricBadgesIssued`·`totalUsageMetricPointsAwarded`를
  둔다(대상이 0명일 때도 0으로 내려간다). JAM! 몫과 겹치지 않는다.
- **dry-run의 중복 계산**: 한 배지가 지표 키를 둘 이상 가졌거나 JAM! 키와 사용량 키를 함께 가졌다면 실제 실행에서는 첫 지표(JAM!이 먼저)가
  발급하고 나머지는 «이미 보유»로 넘어가므로, 재평가 배치는 같은 배지를 한 번만 센다(JAM!과 겹치면 JAM! 몫으로만 센다).
- **자연 발급 경로는 바뀌지 않는다**: `evaluateUsageBadges`·`recordDailySyncAndEvaluate`·`follows/route.ts`·`sync.ts`의 기준은 그대로다.

#### 부수효과 정책 — 피드·알림은 억제, 포인트는 정상 지급

| 부수효과 | 처리 | 근거 |
|---|---|---|
| 피드 기록(`recordFeedEvent`) | 억제 (`silent: true`) | 재평가로 유저당 수십 종이 한 번에 나올 수 있어, 그대로 실으면 「달리지도 않았는데 배지가 쏟아진다」가 피드·알림 폭발이 된다 |
| 포인트 지급(`awardPoints`) | **정상 지급** — `silent`와 무관하게 동작하는 기존 경로를 그대로 둔다 | 재평가로 뒤늦게 발견됐을 뿐 실제 활동 이력으로 정당하게 획득한 배지다. 자연 발급과 동일하게 보상하는 것이 맞다 |
| 챕터 점수 «배지 받기»(`awardBadgeReceiveScore`) | **세지 않음** — 호출부가 `triggeredBy`가 `catalog_reevaluation`(접두 형태 포함)이면 점수를 부르지 않는다 | 배지가 기존 유저에게 한꺼번에 수십 개씩 소급 발급되어 챕터가 한꺼번에 오르는 것을 막는다. 포인트는 정상 지급하는 위 행과 다르게 정했다(사용자 결정 3, 오픈 준비 때 다시 정할 수 있다. 티켓 20261019_1315) |
| 가입 앵커(`users.created_at`) 이후 이력만 대상 | 유지 (변경 없음) | `evaluateBadgesDetailed`가 이미 강제한다 — §5 |

#### `triggeredBy` — `strava_sync`와 구분

`user_activity_badges.triggered_by`·`engine_decision_log`에 남는 트리거 값으로
`catalog_reevaluation`(`CATALOG_REEVALUATION_TRIGGER`)을 새로 쓴다. 이 컬럼은 자유
텍스트라(CHECK 제약 없음) DB 마이그레이션 없이 값만 추가하면 된다.

#### `initial_sync_done`은 이 배치가 절대 건드리지 않는다 — `forceFirstSyncGate: false` + `skipInitialSyncFlagUpdate: true`

**게이트 리뷰 FAIL로 발견됐다(최초 구현 재작업, 2026-09-06).** `evaluateBadgesDetailed`를
아무 옵션 없이 호출하면, `initial_sync_done=false`인(=Strava를 한 번도 동기화한 적 없는)
유저가 이 배치에 걸리기만 해도 — **배지를 하나도 못 받아도** — "첫 동기화 완료" 상태로
조용히 전환된다(index.ts의 갱신 가드가 원래 `!userInitialSyncDone`만 봤기 때문). 실측:
프로덕션 12명 중 2명이 이 상태라 즉시 영향받는다. 파급: 그 유저가 나중에 진짜 처음 Strava를
연동하면 (1) 첫 싱크 게이트(신규 유저는 Lv.1/Common만 발급하는 온보딩 보호)가 적용되지
않고 (2) 진짜 첫 동기화 순간에 나가야 할 "첫 배지" 결산(`recordActivityRecap`)도 만들어지지
않는다.

**수정 1차(2026-09-06)**: `reevaluateUsersForCatalog`는 `evaluateBadgesDetailed`를 부를 때
항상 `overrideFirstSync: false`를 명시하고, `evaluateBadgesDetailed` 쪽 가드도
`!overrideFirstSync`(값 기준)에서 `overrideFirstSync === undefined`(호출 의도 기준)로
고쳤다.

**수정 2차(티켓 20260906_1928)**: 위 1차 수정은 여전히 값 하나(`overrideFirstSync`)로
"게이트 강제 여부"와 "`initial_sync_done` 갱신 여부"라는 서로 다른 두 계약을 표현했다 —
타입 선언만 봐서는 이 이중 의미가 드러나지 않아 다음 호출부가 추가되면 같은 함정에
다시 빠질 위험이 있었다. 그래서 파라미터를 이름으로 분리했다:
`forceFirstSyncGate?: boolean`(`isFirstSync = forceFirstSyncGate ?? !userInitialSyncDone`,
게이트 적용 여부만 담당)와 `skipInitialSyncFlagUpdate?: boolean`(`true`면
`initial_sync_done` 갱신 블록 자체를 건너뜀). 갱신 가드는
`!dryRun && !skipInitialSyncFlagUpdate && !userInitialSyncDone`으로 단순해져
"값 기준 vs 호출 의도 기준"이라는 미묘한 판정이 더 이상 필요 없다.
`reevaluateUsersForCatalog`는 **둘 다** 명시한다 — `forceFirstSyncGate: false`가
게이트를 강제 해제하고, `skipInitialSyncFlagUpdate: true`가 상태 갱신을 막는다
(예전엔 `overrideFirstSync: false` 하나가 이 두 효과를 동시에 냈다).

결과: 카탈로그 재평가는 (1) `initial_sync_done`을 절대 갱신하지 않고 (2) 첫 싱크 게이트도
강제로 해제되어 재평가로 나오는 배지가 등급 제한 없이 정상 발급되며 (3)
`recordActivityRecap`(진짜 첫 동기화 전용 "첫 배지" 결산)도 만들지 않는다 — 재평가는
진짜 첫 동기화가 아니므로 (1)(2)(3) 모두 의도한 동작이다. 실제 첫 동기화가 나중에
일어나면 그때(옵션 없이 호출되는 `strava_sync` 경로에서) 정상적으로 한 번 전환·결산된다.
`/api/admin/simulate`는 `firstSync=true`(첫 싱크 강제 시뮬레이션)일 때
`forceFirstSyncGate: true`와 `skipInitialSyncFlagUpdate: true`를 함께 넘긴다 — 게이트는
강제 적용해 테스트하되, `dryRun: false`(실제 적용)로 돌리더라도 유저의 실제 온보딩
상태는 절대 오염시키지 않는다.

#### 알려진 한계 — 반복형 배지의 회차 카운터는 이 경로로 오르지 않는다

`evaluateBadgesDetailed`는 반복형(§2.14)의 "새 회차" 판정을 **이번 호출에 넘긴 배치**
(`activities` 인자) 기준으로 가른다. 재평가는 `activities: []`로 호출하므로(=이미 저장된
이력 전체를 다시 본다) 이미 보유한 반복형 배지는 `newOccurrences`가 항상 비어 카운터가
오르지 않는다 — 미보유 반복형(발급 자체)과 등급형·레벨형은 영향 없다. 이 간극은 유저의
다음 실제 동기화에서 정상적으로 채워진다(회차 자체를 잃지 않는다, 반영 시점만 늦다).

### 2.18 숨김 배지·막힌 조건·교통수단 구간 (2026-10-18, 티켓 20261018_1815 3회, 운영 로직 10장·3장)

#### 숨김 배지(`badges.is_hidden`) — 받기 전에는 어느 응답에도 내려가지 않는다

- **발급은 그대로다.** 평가·발급 경로(`evaluateBadgesDetailed`, JAM! 행동 지표, 재평가)는 숨김 칸을 보지 않는다. 숨김 배지도 조건을 채우면 받는다.
- **받기 전에는 보이지 않는다.** 화면용 배지 목록을 만드는 서버 코드가 `lib/badge-engine/hiddenBadges.ts`의 `excludeHiddenUnearned`/`isHiddenUnearned` 한 곳으로 거른다. 거르는 위치:
  - 배지 트리 `/badges/tree`는 2026-10-19(티켓 20261018_1817 2회)에 제거했다. 화면이 없어졌으므로 이 위치는 더 걸러낼 곳이 없다.
  - 배지 상세 `/badges/[id]` — 조회 대상 유저가 받지 않았으면 없는 배지와 같은 404. 다른 배지의 선행 배지 목록에서도 뺀다.
- **배지함·프로필·피드·획득 연출은 받은 배지만 읽는다.** 이미 받은 숨김 배지는 다른 배지와 똑같이 보인다. 개수는 받은 배지 기준이라 받기 전 숨김 배지가 들어가지 않는다.
- **한계**: 숨김 배지가 다른 배지의 선행 조건이면 그 배지 상세의 선행 배지 목록에서도 같이 빠진다(엔진은 선행 조건을 계속 본다). 숨김 배지를 선행 조건으로 쓰는 카탈로그를 만들 때는 4-5·4-6에서 이 표시를 정한다. 미션 보상으로 지급하는 배지(`/missions`의 보상 표시)는 이번 범위가 아니다.
- 숨김 배지는 액티비티 배지만, 포인트 0, 등급은 Common 또는 없음이다(DB 제약, `02_DATA_MODEL.md` badges). 어드민 양식의 입력 칸은 4-5다.

#### 막힌 조건 — `route`·`daily_once_count`·`negative_split`는 pending을 유지한다

세 조건은 `evaluation: 'pending'`이라 fail-closed가 막고(§2.3-0), 이 조건이 든 배지는 발급되지 않는다. 이번 작업은 풀지 않는다(사용자 결정 4). 풀려면 활동 상세(스트림) 데이터가 필요해 별도 티켓이다. 55개 계열 중 이 조건이 꼭 필요한 배지는 4-5에서 걸러낸다. 개수 3개는 `condition-registry.test.ts`가 고정한다.

#### 교통수단 구간은 모든 조건의 판정에서 빠진다

- 구간은 동기화 때 한 번 뺀다(`strava/transitSegment.ts`). 뺀 값이 `strava_activities.normalized`에 저장되고, 배지·미션·JAM! 행동 지표·재평가는 모두 `getActivityHistory`(인정된 활동의 저장값)로 이력을 읽으므로 같은 값을 쓴다.
- 이번에 **최고 속도(`maxSpeedKmh`)도 같이 뺀다.** 전에는 거리·움직인 시간·평균 속도만 재산정해 `max_speed_kmh` 조건이 지하철 속도로 채워질 수 있었다. 이제 남은 구간의 평균 속도 최댓값을 상한으로 쓴다(원래 값보다 커지지 않는다). 구간을 뺀 활동에는 `transitExcludedSec`가 붙고, 확장 필드 백필(`mergeExtendedFields`)은 이 활동의 최고 속도를 Strava 원본으로 되돌리지 않는다.
- 소급하지 않는다. 이미 저장된 활동은 그대로다.
- 한계: 고도(`elevationGainM`·`maxElevationM`)·심박·파워·케이던스는 속도 스트림만으로 구간별로 나눌 수 없어 활동 전체 값 그대로다. 교통수단 구간이 이 값에 주는 영향은 이번에 고치지 않았다.

---

## 3. 아이템배지 드랍 엔진 (JAM 2.0 발급 §3.0 · 옛 v2 3레이어는 삭제됨)

> **현재 규칙은 §3.0이다.** 코드는 `src/lib/drop-engine/`의 `syncIssue.ts`(순수 판정)·`syncIssueRun.ts`(조회·지급·기록)·`lockAssignment.ts`·`issueFollowUp.ts`다.
> 아래 §3.1~§3.7은 **옛 드랍엔진 v2(3레이어, 2026-07-21 구현, 마이그레이션 034)의 설계 기록**이다. 그 코드(`index.ts`의 `tryItemDrop`·`selectBadge`, `layers.ts`, `context.ts`, `policy.ts`, `constants.ts`, `preview.ts`)와
> 어드민 «드랍 정책» 화면(`/admin/drop-policy`), 시뮬레이터의 «아이템 드랍» 구역, 화면 링크가 없던 시험 라우트(`/api/admin/test/simulate`)는 **2026-10-22(티켓 20261022_0938 1회)에 지웠다.**
> 옛 설정 표 `drop_policy`와 `user_drop_state`의 옛 열 7개는 옛 프로덕션 코드가 읽어서 DB에 남아 있고, `drop_policy`와 옛 열 7개는 **코드가 쓰지 않음. 정리 SQL 271·272 작성됨, 출시 뒤 실행 대기**다(0938 2회). 발급 경로가 쓰는 열은 `user_drop_state.common_streak`·`capsule_epic_miss`뿐이다. 어드민 삭제 가드가 조회하던 `last_drop_tribe_id`·`last_drop_book_id`는 0938 2회에서 가드 코드를 걷었다(`02_DATA_MODEL.md`).
> 옛 엔진의 파라미터 값(§3.1 등)은 초기 설계값이었고 지금은 어디에서도 읽지 않는다. 인접 그래프(`tribe_adjacency`)도 새 발급 경로는 읽지 않는다.
> 설계 방침(옛): **집중은 보이지 않는 가중치로만** — "활성 트라이브 N개 제한" 같은 명시 규칙은 유저가 인지하는 순간 상한·박탈로 읽히므로, 하드캡·트라이브 선택 UI 없이 드랍 분포가 자연스럽게 2~3개 트라이브에 수렴하게 한다.  
> 아이템배지·컬렉션·트라이브·인접 그래프의 단일 진실 원천: **`아이템북 레시피.xlsx`** (배지 목록 시트 + '트라이브 인접' 시트).

> **2026-10-17 (JAM 2.0, 티켓 20261017_1424): 동기화로 받는 아이템 배지는 아래 §3.0의 규칙으로 발급한다.** §3.1~§3.4(트라이브 고르기, 등급 보정 셋, 컬렉션 쪽 보정, 맥락 오버라이드)는 **동기화 경로에서 쓰이지 않았고**, 그 코드는 어드민 시뮬레이터와 시험 라우트가 쓰고 있어 한동안 남겨 두었다가 2026-10-22에 지웠다. 컬렉션 완성 분모를 계산하는 `buildBadgeIdsOfBook`만 `lib/itembook/completion-basis.ts`로 옮겼다. 앰비언트 드랍이 옛 `fetchDropStructure`와 같은 드랍 제외 조건을 거는 것은 §3.12에 있다.

### 3.0 JAM 2.0 동기화 발급 규칙 (2026-10-17, 티켓 20261017_1424·20261017_1425, 운영 로직 6.1~6.7절)

동기화(`strava/sync.ts`)가 **JAM 정산을 마친 뒤**, 정산한 **모든 활동**에 대해 발급한다. 최근 3건 상한은 없고, 첫 동기화는 정산이 최근 1건이라 발급도 1건이다. 개수·등급·후보 판정은 순수 모듈 `drop-engine/syncIssue.ts`, 조회·지급·기록은 서버 모듈 `drop-engine/syncIssueRun.ts`(`issueSyncItemBadges`)가 한다. 설정 값은 `jam_policy`의 발급 칸(`02_DATA_MODEL.md` §jam_policy)이고 조회 실패나 비정상 값은 운영 로직 6.7절의 기본값으로 대체한다.

| 단계 | 규칙 |
|---|---|
| 소속 트라이브 | `users.tribe_id`의 컬렉션에서만 발급한다. 트라이브가 바뀌면 그다음 동기화부터 새 트라이브 것이다. **`tribe_id`가 비어 있으면 아이템 배지만 건너뛴다**(JAM 정산 등 다른 보상은 정상, 건너뜀은 엔진 판정 로그 `drop_attempt`의 `outcome='no_tribe'`로 남는다). 온보딩 개편(묶음 6) 전까지 기존 유저는 모두 비어 있어, staging에서 받으려면 시험 계정의 `tribe_id`를 넣어야 한다 |
| 개수 | 활동마다 확정 `sync_item_guaranteed`개(등산은 `sync_item_guaranteed_hiking`개, 기본 1·2) + 보너스를 `sync_item_bonus_rolls`번(기본 2) 굴린다. 한 번마다 확률은 그 활동의 JAM ÷ `sync_item_bonus_jam_divisor`(기본 600), 상한 `sync_item_bonus_max_probability`(기본 25%). 확정 개수 0 설정은 드랍 없음이다. 등산 여부는 `jamActivityType === 'hiking'` |
| 등급 | `sync_rarity_*` 확률(기본 Common 84 / Rare 13 / Epic 2.5 / Mystic 0.5 %). 보정은 **하나**: `user_drop_state.common_streak`가 `common_streak_threshold`(기본 10) 이상이면 다음은 Rare 이상(상대 비율은 설정 확률의 비율). 챕터 오름 보상(§3.0-1)과 옛 캡슐(폐지)이 같은 칸을 합산해 쓴다 |
| 후보 | 소속 트라이브 컬렉션 · 그 등급 · 컬렉션과 배지가 활성이고 공개 기간 안 · 드랍 제외 아님 · 삭제되지 않음. **후보 전체에서 균등 무작위**(없는 것 먼저·컬렉션 비중·마지막 조각 보정 없음). 공개 기간이 끝난 배지는 발급하지 않는다 |
| 후보 없음 | 뽑힌 등급에 후보가 없으면 **한 등급씩 내려** 다시 뽑는다(후보가 있는 가장 높은 등급까지, 위로는 올라가지 않는다). 모든 등급이 비면 그 개체를 건너뛴다(`outcome='no_candidate'` 로그) |
| 계획 | 먼저 정산한 모든 활동의 개수·등급·후보를 굴려 **이번 동기화의 발급 목록 전체**를 만든다(후보 없는 개체는 목록에 넣지 않는다). 그 뒤 목록 전체와 빈칸(`max_slots - used_slots`)을 비교해 지급하거나 보류한다 |
| 지급 | 목록 전체가 빈칸 **이하**이면 `grant_inventory_item_locked` RPC(옛 `grant_inventory_item`을 부른 뒤 같은 트랜잭션에서 잠김 칸을 채운다, `p_obtained_by='drop'`, 잠김 인자 셋은 «잠김 배정» 줄)로 바로 지급한다. 동기화로 받은 배지의 기한은 **공개 종료일로 두지 않는다**(`p_expires_at` null). JAM 연계 포인트(`badge.point_reward`)·피드(`item_dropped`)·활동 결산(`item_badges`)은 옛 지급과 같다. 단 **잠긴 채 받은 개체는** 포인트를 주지 않고 피드에 올리지 않으며, 결산에는 이름·배지·등급 없이 `locked: true`로만 담는다(티켓 20261018_0051 2회, 운영 로직 7.3절) |
| 보류 | 목록 전체가 빈칸보다 **많으면 하나도 지급하지 않고 전부** `sync_pending_items`(status `pending`)에 넣는다(대상 활동·배지·실제 등급·뽑힌 등급·잠김 여부와 까닭·필요한 양, `outcome='pending'` 로그). 활동 하나가 빈칸 이하여도 합이 넘으면 전부 보류한다. 지급 도중 경합으로 `slot_full`이 나면 그 개체와 남은 개체(뒤 활동 포함)를 보류하고 이미 준 것은 그대로 둔다. 보류한 개체에는 포인트·피드·결산이 아직 없고, 고르기로 받은 뒤에 바로 지급과 같이 이어진다(고르기 API가 성공한 뒤 `point_reward`가 있으면 `awardPoints`, 피드 `item_dropped`, 결산 알림. 각 실패는 고르기 응답을 바꾸지 않는다) |
| 고르기 | 유저는 보류 가운데 **빈칸 수만큼 정확히**(`min(빈칸, 보류 수)`) 고른다. 덜 고르면 받을 수 있는 것을 잃고 더 고르면 칸이 모자라기 때문이다. 고른 것은 지급(`claimed`)하고 **고르지 않은 것은 받지 못하며 다시 받을 수 없다**(`discarded`, 되돌릴 수 없음). `resolve_sync_pending_items` 함수 한 번의 호출이 인벤토리 행을 잠그고 검증·지급·고르지 않음 처리·`item_issue_log` 기록을 한 트랜잭션으로 한다(같은 보류를 두 번 지급하지 않는다). API는 `GET·POST /api/strava/pending-items`다(`POST`의 `chosenIds`는 uuid 문자열의 중복 없는 배열, 길이 상한 500, 대상은 세션 유저뿐). 거절은 `wrong_count` 400, `invalid_selection` 400, `no_pending` 409, `inventory_not_found` 404다. 공개 기간이 끝나도 보류에서 받을 수 있다(운영 로직 6.5절). 이용 정지 중 받기 차단은 2-6이 이 API에 건다 |
| 보류 중 동기화 | 고르지 않은 보류가 있는 동안 동기화는 **가져오기·정산 없이** 막힌다. `POST /api/strava/sync`는 409(`code: 'sync_pending_items'`, `pendingCount`)로 알린다. 보류 개수를 읽지 못해도 동기화하지 않는다(새 보류가 쌓이면 한 번의 고르기가 그것까지 닫아 버린다). 정상 응답에는 기존 필드 그대로 이번에 새로 보류된 개수 `pendingItems`(없으면 0)가 더해진다 |
| 보정 카운터 | 목록 순서대로 받은 **실제 등급**이 Common이면 `common_streak` +1, 아니면 0으로 이어 센다(행이 없으면 만든다). 보류한 개체도 센다(받을 개체가 정해진 것이다). 후보가 없어 건너뛴 개체는 세지 않는다. 값을 읽지 못하면 이번 동기화에서는 쓰지 않는다 |
| 잠김 배정 | 계획 단계에서 개체마다 순수 함수 `drop-engine/lockAssignment.ts`의 `assignLock`(경로 `sync`)으로 정한다(티켓 20261018_0051, 운영 로직 7.2·7.4·7.5절). **무엇이 나올지 먼저 정하고 잠김을 정한다.** 잠김으로 만든 배지(`badges.always_locked`)는 늘 잠긴다(`badge_locked`, 난수 미사용). 그 밖에는 `jam_policy.locked_roll_probability`(기본 0.25)로 잠김(`rolled`)을 정한다(0은 절대, 1은 늘). 운영자가 지정하는 경로(`designated`)는 무작위로 잠그지 않는다. 여는 데 필요한 양은 배지의 `unlock_required`, 없으면 등급 최소값(`jam_policy.locked_min_*`, 기본 Common 30·Rare 60·Epic 120·Mystic 240)이고 **배정 때 개체에 고정**한다. 같은 함수를 챕터 오름 보상(§3.0-1)도 쓴다(`chapter/reward/roll.ts`가 경로 `capsule`과 같은 규칙으로 부른다. 옛 캡슐이 쓰던 경로 값이고 캡슐은 폐지됐다). 지급은 `grant_inventory_item_locked(p_locked, p_lock_reason, p_unlock_required)`, 보류는 `locked`·`lock_reason`·`unlock_required` 칸에 저장하고 고르기 RPC가 개체로 옮긴다. 잠긴 채 받은 개체는 포인트를 주지 않고 활동 피드(`item_dropped`)에도 올리지 않는다. 결산 알림은 «잠긴 아이템 배지를 받았어요»처럼 이름·그림·등급 없는 문구로 적는다(`d.lockedItem.notice`). 연 때는 열기 경로(`openLockedItem`)가 포인트 소식과 활동 피드(`item_dropped`)를 낸다. 피드는 동기화로 받은 개체만 올리고 챕터 오름 보상(경로 `chapter_reward`)과 옛 캡슐(경로 `capsule`)에서 나온 잠긴 개체는 올리지 않는다(티켓 20261026_1031, 사용자 결정 2026-10-26, 제외 경로 목록은 `chapter/reward/route.ts`의 `FEED_EXCLUDED_ISSUE_ROUTES`) |
| 발급 기록 | 줄 때마다(바로 지급하는 경우 발급기가, 보류에서 받는 경우 `resolve_sync_pending_items`가) `item_issue_log`에 한 줄: 경로 `sync`, 대상 활동(`strava_activities.id`), 배지, 등급(`rarity`), **처음 뽑힌 등급(`rolled_rarity`, 폴백을 운영이 보는 칸)**, 잠김 여부(지급·보류에 쓴 값과 같다), 일련번호, 개체 id. 기록 실패는 지급과 동기화를 막지 않는다 |
| 실패 | 활동 하나의 실패는 그 활동만 건너뛰고 `strava_sync_failures`에 `drop_attempt_failed`로 남긴다. 발급 단계 전체가 던져도 동기화는 계속된다 |

**처리 순서**: (보류 확인) → 활동 저장 → JAM 정산 → 아이템 배지 발급(계획 → 지급 또는 보류, 오래된 활동부터, 순차) → 미션 판정(아이템 수집 미션이 이번에 받은 개체를 보도록 발급 뒤에 돈다). 응답 `earnedBadgeIds`의 획득 순서(체크인 → 아이템 배지 → 액티비티 …)는 그대로이고 발급한 배지 id를 아이템 배지 자리에 끼워 넣는다. 발급은 `user_drop_state.last_activity_at`·`last_drop_tribe_id`·`daily_drop_count`를 더 이상 쓰지 않는다(옛 코드도 같은 행을 쓰므로 staging에서 섞일 수 있다).

**동기화 경로에서 없어진 규칙** (코드는 다른 호출처가 있어 남아 있다):
- 트라이브를 고르는 규칙 전부 — 온보딩 첫 3드랍 제한, 맥락 규칙(복귀·날씨·시간대·고도), 직전·이웃·탐험 규칙, 특수 트라이브(미스터리 헌터, 작심삼일 클럽)와 코드에 고정된 트라이브 UUID. 이미 가진 유저의 기록은 지우지 않는다
- 등급 보정 셋 — 쉬고 돌아온 날, 그 주의 첫 활동, 하루 4번째부터. 걷기 가중 0.4
- 컬렉션 쪽 보정 — 완성률 감쇠, 직전 컬렉션 감쇠, 없는 것 먼저, 마지막 조각 몰아주기
- 최근 3건 상한(`MAX_DROP_ACTIVITIES_PER_SYNC`) — 처리하는 활동 수에 상한을 두지 않는다
- 동기화로 받은 아이템 배지의 기한을 공개 종료일로 두는 규칙(`expires_at`)
- 섀도우밴 등급 상한은 동기화 발급에서 쓰이지 않았고(티켓 20261017_1426) 그 함수(`applyShadowBanCap`)도 지웠다(6-4 2회, 티켓 20261021_1250). 제재는 이용 정지 하나다

드랍 결정 3단계: **① 드랍 발생 → ② 트라이브 선택 → ③ 컬렉션·배지 선택** (옛 규칙 — 동기화 경로는 §3.0)

### 3.0-1 챕터 오름 보상 발급 규칙 (2026-11-27 캡슐 폐지 결정, 티켓 20261127_1731·1732, 운영 로직 5.2·5.4절)

JAM은 챕터를 올리는 경험치이고, 챕터가 오르면 마친 챕터의 아이템 배지를 받는다. 동기화와 같은 아이템 배지 발급 장치(후보 조회, 한 등급 내림, 잠김 배정)를 쓰지만 개수와 등급 확률이 다르다. 코드는 `src/lib/chapter/reward/`(`roll.ts` 순수 추첨, `draw.ts` 읽기와 추첨, `grant.ts` 지급 연결, `record.ts` 후속 처리, `stored.ts` 저장 모양, `policy.ts` 설정 읽기)이고, 지급 DB 함수는 `chapter_reward_issue`·`chapter_reward_claim`(마이그레이션 368), 발급 기록 경로는 `chapter_reward`다. 저장 구조는 `02_DATA_MODEL.md`에 있다(갱신은 티켓 20261127_1749).

| 항목 | 규칙 |
|---|---|
| 언제 | 챕터 K에 오르면 마친 챕터 K-1의 보상을 (유저, 마친 챕터)당 한 번 준다. 가입으로 챕터 1이 시작될 때는 보상이 없고, 한 번에 여러 챕터를 넘으면 마친 챕터마다 한 번씩 받는다. 오름 처리(`lib/chapter/rise.ts`)가 `grantRewardsForReachedChapters`를 부른다 |
| 개수 | 확률이 아니라 고정이다. 마친 챕터의 `chapter_definitions.reward_count`다(챕터 1~3은 3개, 4~6은 4개, 7~9는 5개). 보상이 없는 챕터(`reward_count`가 NULL)는 추첨하지 않는다 |
| 소속 트라이브 | `users.tribe_id`가 없으면 추첨하지 않고 기록 없이 건너뛴다(`no_tribe`). 다음 동기화 입구의 보충 지급이 다시 시도한다 |
| 수치 설정 | `chapter_reward_policy` 한 행(`id = 1`)의 `other_tribe_probability`(다른 트라이브의 것일 확률, 기본 20%)·`rarity_common`·`rarity_rare`·`rarity_epic`·`rarity_mystic`(기본 30/40/22/8%)·`pity_epic_threshold`(15). Common 연속 임계값과 잠김 확률은 `jam_policy`의 값을 쓴다. 읽지 못하거나 비정상이면 기본값으로 대체하지 않고 던져 다음 기회로 미룬다 |
| 추첨 순서 | `roll.ts`가 개체마다 ① 트라이브: 확률 `other_tribe_probability`로 다른 트라이브, 다른 트라이브는 후보 배지가 있는 나머지 트라이브 가운데 고르게 ② 등급(30/40/22/8) ③ 후보: 그 트라이브·등급의 활성이고 공개 기간 안인 아이템 배지 중 균등 무작위(동기화와 같은 `listIssueCandidates`·`pickWithRarityFallback`, 없으면 한 등급씩 내림) ④ 잠김: `assignLock`(경로 `capsule`과 같은 규칙)을 이 순서로 한다. 소속이 뽑혔는데 모든 등급에 후보가 없으면 후보 있는 다른 트라이브 가운데 고르게 하나를 골라 같은 처음 등급으로 한 번 다시 뽑고, 그래도 없으면 그 개체는 건너뛴다(`skipped`, 티켓 20261104_2125의 규칙을 옮김) |
| 보정 | 보정 1: `user_drop_state.capsule_epic_miss >= pity_epic_threshold`(15)이면 **첫 개체**를 Epic 이상으로 뽑는다(epic:mystic은 설정 비율). 이 칸은 이름이 옛 캡슐에서 온 그대로이고 챕터 오름 보상이 이어 쓴다. 마친 챕터가 최대 9번이라 새 유저는 닿기 어렵고, 기존 유저의 옛 값이 이어지는지는 미검증이다. 보정 2: `common_streak >= jam_policy.common_streak_threshold`(10)이면 Rare 이상으로 뽑는다(동기화와 합산하는 `common_streak`). 둘이 겹치면 보정 1을 따른다. Common 연속은 개체를 받을 때마다 **실제로 받은 등급**으로 이어 센다 |
| 지급과 기록 | 추첨은 지급 전에 하고, 결과를 `chapter_reward_grants`(`drawn_items`)에 저장한 채 DB 함수 `chapter_reward_issue`가 인벤토리 빈칸을 확인해 지급한다. 지급할 때 개체마다 `item_issue_log`(경로 `chapter_reward`)를 남긴다. 같은 (유저, 마친 챕터)를 다시 처리해도 두 번 주지 않고 다시 뽑지도 않는다 |
| 빈칸이 모자랄 때 | 지급하지 않고 **뽑은 결과를 대기 보상으로 저장**한다(상태 `pending`, 기한 없음, 다시 뽑지 않는다). 빈칸이 대기 개수 이상이 되면 `claimPendingChapterRewards`가 오래된 순으로 저장된 결과 그대로 자동 지급한다(부분 지급 없음, 별도 연출 없음). 대기 보상이 있는 동안 동기화와 서비스 활동 JAM이 멈춘다(운영 로직 5.2절 «대기 보상») |
| 이용 정지 | 지급하지 않는다. 이미 저장된 대기 보상은 그대로 남는다 |
| 후속 처리 | 지급이 확정된 뒤 개체마다 `recordIssuedRewards`(포인트)를 부른다. **잠긴 개체는 포인트를 주지 않고**, 보상으로 나온 아이템 배지는 활동 피드에 올리지 않는다(`skipFeed`, 7.3절). 후속 처리가 실패해도 지급은 되돌리지 않고 로그만 남긴다 |
| 보충 지급 | 지급 기록이 없는 «마친 챕터»를 `findMissingRewardChapters`가 찾아 다음 동기화 입구에서 지급한다: 이관이 올린 챕터(`chapter_jam_backfill.promoted_chapters`)와, 승급은 됐지만 오름 처리 전에 프로세스가 죽어 지급이 빠진 챕터. 옛 방식으로 이미 마친 챕터는 소급하지 않는다 |

#### 옛 캡슐 채우기와 열기 규칙 (폐지, 2026-10-18, 티켓 20261018_0052 1·2회, 운영 로직 5.2·5.4절의 옛 판)

> **캡슐은 2026-11-27 사용자 결정으로 폐지했다**(상위 티켓 20261127_1720). 새 구조는 위 표다. 아래는 폐지 전 규칙의 기록이고, `src/lib/capsule/` 코드와 `capsule_*` 표·열은 안정화 기간 뒤 제거 배포(단계 D)까지 남아 있어 이 사실을 지우지 않았다. 수치 비교용으로만 읽는다.

캡슐은 동기화와 같은 아이템 배지 발급 장치(후보 조회, 한 등급 내림, 잠김 배정)를 쓰지만 수치가 달랐다. 이 표는 채우기(1회)와 열기(2회, 추첨·보정·빈칸 검사·지급·기록)다. 저장 구조는 `02_DATA_MODEL.md` §9-4다.

| 항목 | 규칙 |
|---|---|
| 캡슐 하나 | 유저마다 하나이고 처음 필요할 때 만든다(`capsule_get_or_create`). 필요량은 만들 때의 챕터 양(`capsule_chapter_costs`: 90·100·110·120·135·150·165·180·200·220)으로 정해 **고정**한다. 챕터가 없는 유저는 `capsule_policy.pre_quest_fill_amount`(5), 챕터가 표의 마지막보다 높으면 마지막 양이다 |
| 채우기 | (마이그레이션 305에서 지웠다) `capsule_fill`. 기본값은 남은 양, 가진 JAM이 모자라면 가진 만큼 전부 채운다. 양을 줄여서 채울 수 있고 남은 양보다 많이는 채울 수 없다. `jam_apply(capsule_fill, 음수)` 한 줄과 캡슐 갱신이 한 트랜잭션이다. 채운 JAM은 되돌리지 않는다 |
| 거절 | 이미 가득 참(`already_full`) 400, 잘못된 양(`invalid_amount`) 400, 남은 양 초과(`exceeds_remaining`, 남은 양 포함) 400, 가진 JAM 없음(`insufficient_jam`) 409, 이용 정지 중 403(`user_suspended`) |
| 이용 정지 | 앱 코드가 `assertNotSuspended`로 RPC보다 먼저 막고, DB 함수가 한 번 더 막는다. 정지 여부를 읽지 못하면 채우지 않는다(500). 상태 조회(`GET /api/capsule`)는 정지 중에도 허용한다 |
| 열 수 있는지 | 응답의 `openable`은 다 채웠고(`filled >= required`) 인벤토리 빈칸이 나올 수 있는 최대 개수(`guaranteed_count + bonus_count`, 기본 2) 이상일 때만 참이다. 못 여는 까닭은 `not_full`이 먼저이고 그 다음이 `no_free_slots`이며, 응답에 지금 빈칸 `freeSlots`와 필요한 빈칸 `neededSlots`를 싣는다 |
| 수치 설정 | `capsule_policy` 한 행(`getCapsulePolicy`, 조회 실패·비정상 값은 기본값으로 대체). 추첨이 이 값을 읽는다. Common 연속 임계값과 잠김 확률은 `jam_policy`의 값을 쓴다 |
| 열기 순서 | `capsuleRoll.ts`(서버 모듈을 가져오지 않는 순수 추첨, 난수 주입)가 ① 개수: 확정 `guaranteed_count`(1)개에 확률 `bonus_probability`(20%)로 `bonus_count`(1)개 더 ② 트라이브(개체마다): 확률 `other_tribe_probability`(20%)로 다른 트라이브, 다른 트라이브는 나머지 트라이브 가운데 고르게(후보 배지가 있는 트라이브만 대상이다 — 컬렉션도 배지도 없는 비활성 트라이브가 뽑혀 개체가 비는 일을 막는다, 소속 트라이브는 후보가 없어도 남긴다, `tribesWithCandidates`, 티켓 20261021_1248). 소속이 뽑혔는데 모든 등급에 후보가 없으면 후보 있는 다른 트라이브 가운데 고르게 하나(난수 1번)를 골라 같은 처음 등급으로 한 번 다시 뽑는다(결과 개체의 `tribeId`는 실제 뽑은 트라이브, 그래도 없으면 `skipped`, 티켓 20261104_2125) ③ 등급(70/22/6/2) ④ 후보: 그 트라이브·등급의 활성이고 공개 기간 안인 아이템 배지 중 균등 무작위(동기화와 같은 `listIssueCandidates`·`pickWithRarityFallback`) ⑤ 잠김: `assignLock`(경로 `capsule`)을 이 순서로 한다 |
| 보정 | 보정 1: `user_drop_state.capsule_epic_miss >= pity_epic_threshold`(15)이면 **첫 개체**를 Epic 이상으로 뽑는다(epic:mystic은 설정 비율). 보정 2: `common_streak >= jam_policy.common_streak_threshold`(10)이면 Rare 이상으로 뽑는다(설정 비율). 둘이 겹치면 보정 1을 따른다. Common 연속은 같은 캡슐 안에서도 개체를 받을 때마다 **실제로 받은 등급**으로 이어 센다(동기화와 합산하는 `common_streak`). 후보가 없어 내려가 Common을 받아도 Common으로 센다 |
| 후보 없음 | 뽑힌 등급에 후보가 없으면 한 등급씩 내려간다(위로 올라가지 않는다). 모든 등급에 없는 개체는 건너뛰고 엔진 판정 로그(`drop_attempt`, `outcome: no_candidate`)를 남긴다. 나올 개체가 하나도 없으면 열지 않는다(500, 채운 JAM은 그대로) |
| 챕터가 없는 상태의 캡슐 | `chapter_no`가 null인 캡슐은 **나온 첫 개체**를 반드시 잠근 채(`lock_reason: rolled`, 여는 데 필요한 양 `capsule_policy.pre_quest_unlock_required` 5. 어드민에서 편집하지 않는 자리값이고 실제 비용은 304 트리거가 포인트 0으로 정한다)로 둔다. 잠김 난수를 쓰지 않는다. 이 보장은 «첫 캡슐»이 아니라 «챕터가 없는 동안의 모든 캡슐»에 걸려 있어, 첫 캡슐을 열 때 만들어지는 다음 캡슐도 챕터가 없으면 필요량 5와 확정 잠김으로 생긴다(챕터 1은 가입 완료 때 시작하므로 가입 즉시 챕터가 생겨 이 상태는 옛 유저나 시작이 실패한 유저에게만 남는다. 칸 이름 `pre_quest_*`는 그대로다. 첫 동기화가 이 캡슐을 자동으로 채워 연다) |
| 열기 | `openCapsule`(`open.ts`): 이용 정지 확인 → 캡슐 상태·빈칸 사전 확인(안 되면 추첨하지 않음) → 소속 트라이브(`users.tribe_id`, 없으면 `no_tribe`)·후보·카운터 조회(읽지 못하면 틀린 값으로 추첨하지 않고 던진다) → 추첨 → RPC `capsule_open` → 응답에 개체 정보를 채움 → 후속 처리. `capsule_open`이 한 트랜잭션으로 정지·가득 참·빈칸 확인, 개체 지급(`grant_inventory_item_locked`)과 발급 기록(`item_issue_log`, route `capsule`), 열기 기록(`capsule_opens`), 보정 카운터 갱신, 다음 캡슐 생성(그때의 챕터로 필요량 고정)을 한다. 같은 캡슐을 동시에 두 번 열어도 캡슐 행 잠금으로 한 번만 열린다. 열기가 확정되면 챕터 점수 «캡슐 열기»를 센다 |
| 빈칸 검사 | 빈칸이 나올 수 있는 최대 개수보다 적으면 열기를 거절하고(`insufficient_slots`) 채운 JAM은 그대로 남으며 다음 캡슐은 생기지 않는다. 앱이 추첨 전에 먼저 확인하고, DB 함수가 경쟁에 대비해 한 번 더 확인한다 |
| 후속 처리 | 열기가 확정된 뒤 개체마다 `recordIssuedRewards`(포인트·피드, 활동 없음)를 부른다. **잠긴 개체는 포인트를 주지 않고 피드에도 올리지 않는다**(7.3절). 캡슐에는 대상 활동이 없어 활동 결산 알림은 보내지 않는다. 후속 처리가 실패해도 열기는 되돌리지 않고 로그만 남긴다 |
| 열기 응답 | 열린 개체는 이름·그림·등급·일련번호, 잠긴 개체는 이름·그림·일련번호·`badgeId` 없이 `locked`·등급·`unlockRequired`만 싣는다. 다음 캡슐의 `required`·`filled`를 함께 싣는다 |
| 열기 거절 | 이용 정지 중 403(`user_suspended`), 다 채우지 못함(`not_full`)·빈칸 모자람(`insufficient_slots`, 응답에 `freeSlots`·`neededSlots`)·소속 트라이브 없음(`no_tribe`) 409, 그 밖의 오류(DB의 `invalid_items`·`inventory_not_found` 포함)는 500이고 내부 오류 원문은 싣지 않는다 |

### 3.0-2 JAM 2.0 잠긴 아이템 배지 채우기와 열기 규칙 (2026-10-18, 티켓 20261018_0053, 운영 로직 7.2절)

> 현재 사실(티켓 20261028_1737·1741): 열기는 JAM을 다 채우는 것이 아니라 **포인트를 내고** 한다. 화면은 채우기를 부르지 않는다. 채우기 API·함수는 U11(마이그레이션 305)에서 지웠고, `unlock_required`·`unlock_filled` 칸은 화면과 연결이 끊긴 채 남아 있다. 아래 표는 그 옛 규칙의 기록이고, 포인트로 여는 구조는 `02_DATA_MODEL.md` «잠긴 아이템 배지를 포인트로 여는 구조»가, 화면은 인벤토리 PRD 9장이 원천이다.

잠긴 개체의 채우기와 열기는 옛 캡슐(§3.0-1의 옛 규칙)과 같은 규칙이었다. 열기는 **획득이 아니고 새로 뽑지 않는다**(발급 엔진·드랍 정책·확률이 들어가지 않는다). 무엇이 나올지는 얻을 때 이미 정해져 있고 열기는 그것을 드러낸다.

| 항목 | 규칙 |
|---|---|
| 채우기 | (마이그레이션 305에서 지웠다) `locked_item_fill`. 판정은 `jam_fill_decide`(기본값 남은 양, 가진 JAM이 모자라면 가진 만큼, 줄인 양, 남은 양 초과 거부)이고 `capsule_fill`과 같은 규칙이다. 한 번에 개체 하나, 나눠 채울 수 있고 채운 JAM은 되돌리지 않는다. `jam_apply(locked_item_badge_fill, 음수)` 한 줄, 개체의 `unlock_filled` 갱신, 이력(`filled`) 한 줄이 한 트랜잭션이다 |
| 열기 | (마이그레이션 305에서 지웠다) `locked_item_open`. 다 채웠으면 같은 개체를 열린 상태로 바꾼다(`locked = false`, `unlocked_at` 기록, 일련번호 그대로). 이미 인벤토리 칸을 차지하므로 **빈칸이 필요 없다**(옛 캡슐·챕터 오름 보상의 지급과 다른 점). 개체 행 잠금으로 동시에 두 번 열어도 한 번만 열리고, 다시 잠기지 않는다. 열기가 확정되면 앱(`openLockedItem`)이 포인트 소식(받은 포인트가 0보다 클 때)과 활동 피드 `item_dropped`를 한 번씩 낸다. 피드는 출처가 동기화인 개체만 올린다 — 올리기 전에 발급 기록(`item_issue_log`)에서 개체 id로 가장 앞선 한 줄의 `route`를 읽어, `capsule`(옛 캡슐)이나 `chapter_reward`(챕터 오름 보상)이면 올리지 않고(운영 로직 15.3절, 후자는 `FEED_EXCLUDED_ISSUE_ROUTES`) `sync`이거나 발급 기록 행이 없으면 올리며 경로를 읽지 못하면 올리지 않는다. 포인트 소식은 출처와 무관하다(티켓 20261026_1031) |
| 필요한 양 | 배정 때 개체에 고정된 `unlock_required`다(§3.0 «잠김 배정»). 열 때 배지 값을 다시 읽지 않는다 |
| 포인트 | 배지의 `point_reward`는 열린 상태가 될 때 **연 유저에게 한 번만** 준다(`award_points`, 사유 `badge_point_reward`). `inventory_items.point_awarded_at`이 «이미 줬다» 기록이고 열기와 같은 트랜잭션에서 채운다. 잠긴 채 받은 개체는 연 때 주고, 열린 채 받은 개체는 받을 때 준다(`recordIssuedRewards`, 믹스 결과는 `followUpCombineResultPoints` — 티켓 20261019_1314 2회). 포인트 지급이 실패하면 열기 전체가 되돌려진다. DB 안에서 주므로 포인트 알림은 나가지 않는다 |
| 이용 정지 | 앱이 `assertNotSuspended`로 RPC보다 먼저 막고 DB 함수가 한 번 더 막는다(403 `user_suspended`). 채운 양은 그대로 남는다. 상태 조회는 정지 중에도 허용한다 |
| 이력 | `inventory_item_events`에 `filled`(그 번에 채운 양, 채운 뒤 누적)와 `unlocked`(준 포인트)를 남긴다. 잠긴 아이템 배지를 연 횟수(액티비티 배지 조건)는 `unlocked` 행을 센다 |
| 응답 | 열기 전에는 이름·그림·설명·컬렉션·트라이브·일련번호를 어떤 응답에도 싣지 않는다(조회·채우기·거절 응답). 열기 성공 응답에만 개체 정보를 싣는다 |
| 거절 | 이용 정지 403(`user_suspended`), `already_full`·`exceeds_remaining`·`invalid_amount` 400, `insufficient_jam`·`not_locked`·`not_full` 409, `item_not_found` 404 |

### 3.1 Layer 1 — 드랍 발생: 활동당 최소 1개 확정, 변동성은 희귀도로

> 정책: **활동 1건 = 아이템배지 최소 1개 확정.** 변동보상의 불확실성은 "나오느냐"가 아니라 "무엇이·얼마나 좋은 게·몇 개 나오느냐"에 둔다.

| 장치 | 값(초기) | 근거 |
|------|---------|------|
| 기본 드랍 | **활동당 1개 확정** | 모든 활동이 보상받음. 꽝의 실망 제거 |
| rarity 분포 | common 60 / rare 28 / epic 9 / mystic 3 (%) | 개수 고정 대신 희귀도가 매번의 서스펜스 담당 |
| Rare+ pity | 연속 5회 common → 6번째 rare 이상 확정 | 좋은 것의 가뭄 상한 |
| 보너스 드랍 | 15% 확률로 2개째 (60분+·고고도 활동은 30%) | "오늘은 2개!" 잭팟 + 노력↔보상 비례 |
| 일일 보정 | 당일 4번째 활동부터 확정 드랍 rarity를 common 90%로 하향 | 최소 1개 약속 유지하되 짧은 활동 반복(어뷰징) 기대값 억제 |
| 주간 첫 활동 | rare+ 확률 2배 | 주간 루프 재진입 트리거 |
| 복귀 보너스 | 7일+ 공백 후 복귀 활동은 **rare 이상 확정** | 이탈 위험이 가장 큰 복귀 순간을 보상 순간으로 |

- 첫싱크(온보딩) 드랍 확정은 기존대로 유지 ("10초 첫 보상").
- ~~섀도우밴은 rarity 상한으로 작동~~ — 옛 규칙이다. 동기화 경로는 티켓 20261017_1426에서 읽기를 끊었고 상한 함수·밴 모듈은 6-4 2회(티켓 20261021_1250)에서 지웠다.
- **인벤토리 슬롯 초과 시 드랍 불가** — "최소 1개"의 유일한 예외. 슬롯 정리를 유도하는 investment 장치.
  (믹스 보상 지급의 슬롯 부족 처리는 이와 다르다 — §3.5 "믹스(`Consume`) 판정" 참고: 드랍
  자체를 취소하는 대신 매칭은 성공 처리하고 결과 전부를 «받지 않은 결과»로 남긴다.)

### 3.2 Layer 2 — 트라이브 선택: 서사 모멘텀 (마르코프 가중 추첨)

유저별 `last_drop_world`(직전 드랍 트라이브) 기준:

| 버킷 | 확률 | 의미 |
|------|------|------|
| **모멘텀** — 직전 드랍과 같은 트라이브 | 50% | "이야기가 이어진다"는 감각의 핵심 |
| **인접** — 인접 그래프의 이웃 트라이브 | 25% | 반복 지루함 방지 + 크로스오버 서사 |
| **탐험** — 전체 랜덤 (최근 없던 트라이브 우선) | 15% | 신선함 주입. 탐험 드랍이 이어지면 모멘텀이 자연스럽게 이동 |
| **맥락 오버라이드** (조건 충족 시 최우선) | 10% | §3.4 — 활동 맥락과 정합하는 트라이브 강제 |

- 드랍의 ~75%가 직전 트라이브·이웃에 머물러 **명시적 제한 없이 집중 경험** 형성. 유저 체감은 "요즘 이 트라이브 파편이 자주 보이네" 정도가 전부여야 한다.
- 신규 유저 첫 3드랍: **작심삼일 클럽 + 주 활동종목 매핑 트라이브** (걷기→숲속의 갱단, 러닝→비트 마에스트로, 사이클→장비병 환자들, 등산/트레일→아스팔트 레인저). 이후 가중 추첨에 자연 합류.
- 컬렉션 완성 시 별도 선택·전환 절차 없음 — 완성은 축하 모먼트일 뿐, 드랍 흐름은 이어진다.
- **미스터리 헌터 예외**: epic·mystic 드랍 시에만 낮은 확률로 어느 유저에게나 등장하는 전역 스파이스 ("도시 괴담" 포지션).
- 인접 그래프: `아이템북 레시피.xlsx` **'트라이브 인접' 시트**가 원천 → DB `world_adjacency` 시드.

### 3.3 Layer 3 — 컬렉션·배지 선택: 완성 페이싱

```
컬렉션 가중치 = drop_weight × (1 − completion × 0.7) × (직전 드랍과 같은 북이면 0.5)
  completion = 유저의 해당 컬렉션 수집률 (0.0~1.0)
  완성(100%) 북은 ×0.3으로 풀 잔류 — 중복 드랍 허용
  완성 분모 = 소속 배지(`item`+`checkin`, 소프트 삭제 제외) − 드랍 제외(`drop_excluded`) 배지. 등록 배지가 전부 제외이면 등록 배지 전체 (§3.16)
```

- 0% 북 100% / 50% 북 65% / 마지막 1개 남은 북 ~38% → 새 북 진입은 쉽게, 막바지는 귀하게.
- **완성 북 계속 드랍**: 완성이 트라이브와의 "이별"이 되지 않게. 중복 배지는 조합·트레이드 등 후속 경제의 재료.
- **마지막 조각 규칙**: 북의 마지막 1개는 감쇠로 자연히 귀해짐(완성의 긴장감) → 단, 그 트라이브에서 5드랍 내 미획득 시 다음 드랍 확정 (좌절 상한). 드랍 시 UI에서 "○○ 컬렉션의 마지막 파편!" 강조 = 공유 가능한 milestone moment.
- 배지 선택: 북 내 **미보유 우선**, rarity 일치 배지 없으면 인접 rarity 폴백.

### 3.4 맥락 오버라이드 — 드랍을 '성취의 증거'로

활동 맥락이 트라이브와 정합하면 **60% 확률**로 해당 트라이브 강제. 보상이 활동의 증거(informational reward)가 되어 외적 보상의 내적 동기 침식(overjustification)을 방어한다.

| 활동 맥락 | 오버라이드 트라이브 | 예시 컬렉션 |
|-----------|-----------------|--------------|
| 강수·태풍 / 기온 ≤ -10°C·≥ 33°C | 아스팔트 레인저 | 폭우 속의 질주, 영하 15도의 호흡 |
| 새벽 (KST 05~07시) | 비트 마에스트로 / 셔터 마피아 | 새벽의 Lo-Fi, 새벽 물안개 몽환 |
| 밤 (KST 22~05시) | 낭만 미식가 / 숲속의 갱단 | 편의점 심야 만찬, 은밀한 밤의 무도회 |
| 고고도 상승 | 낭만 미식가 / 비트 마에스트로 | 업힐 끝의 단맛, 업힐의 하드락 |
| **7일+ 공백 복귀** (최우선) | **작심삼일 클럽** | 결계 '섬데이' 돌파 |
| 러너스 하이 (고강도 장시간) | 미스터리 헌터 (rare+ 한정) | 차원의 틈새 |

### 3.5 일련번호 무작위화 + 개체 정체성 모델 (2026-08-29 갱신, 티켓 20260829_2101)

- `inventory_items.serial_number`는 발급 시 **1~999,999 난수 + UNIQUE 충돌 시 재시도**
  (`assign_random_serial()` 트리거). 앰비언트(시스템) 드랍으로 발급된 개체는 50,001~999,999
  범위로 제한된다(`obtained_by='ambient_drop'`로 판별).
- **개체 정체성**: 일련번호는 개체(`InventoryItem`)가 발급되는 순간 1회 확정되고, 그 개체가
  소멸(`destroyed_at`)할 때까지 유지된다. **일련번호가 확정(Minting)되는 시점은 정확히
  둘뿐이다** — ①드랍엔진을 통한 직접 지급(활동 보상 등), ②앰비언트 드랍이 POI에 배치되는
  순간(`src/lib/ambient-drop`가 배치 시점에 선발급/pre-mint한다). **픽업은 둘 중 어디에도
  속하지 않는다** — `poi_drops`는 `source`가 `user`/`system` 무엇이든 항상 이미 발급된
  `inventory_items` row를 `inventory_item_id`로 참조하며, 픽업(`pickup_drop()` RPC)은
  그 개체의 소유자만 옮길 뿐 새 row를 만들지 않는다(일련번호 불변).
- 개체 파괴(믹스 소모 `Consume` / 미픽업 만료 `Expire`)는 소프트 삭제로 확정 —
  `inventory_items.destroyed_at`을 세우고, 번호는 `assign_random_serial()`의 유니크 체크
  (`destroyed_at IS NULL` 조건)에서 재사용 가능한 풀로 돌아간다. 같은 번호가 시간이 지나
  다른 개체에 재부여될 수 있으나, `custody_events`(아래 §3.5-1) 이력으로 항상 구분 가능하다.
- 유저 드랍은 기한 개념이 없다 — 회수 액션도, 만료도 없이 픽업될 때까지 무기한 대기한다
  (유저 드랍이든 시스템 드랍이든 `poi_drops.expires_at`을 채우지 않는다. 컬럼 정의는
  `docs/service/prd/02_DATA_MODEL.md`의 `poi_drops` 표).
- **믹스(`Consume`) 판정은 슬롯 기반 OR 매칭이다** (2026-09-17, 티켓 20260917_1427이
  2026-09-10 티켓 20260910_1408의 "정확 집합 일치" 구조를 대체 — 상세 정책은
  `docs/service/content/COMBINE_RECIPES.md`가 단일 출처):
  레시피는 `combination_recipe_slots`(슬롯 2~5개)로 구성되고, 슬롯 하나는 `badge_type`
  (item/activity/checkin 중 하나로 고정)과 `allowed_badge_ids`(같은 타입 배지 후보, OR)를
  가진다. **유저가 레시피를 먼저 선택**하고(전체 레시피 스캔은 하지 않음) 슬롯마다 후보 중
  배지 하나씩 채워 시도한다.
  ① 전체 슬롯이 충족되면(아이템 슬롯은 투입한 배지가 그 슬롯의 `allowed_badge_ids`에
  속함, 조건 슬롯은 `allowed_badge_ids` 중 하나를 보유) 레시피의 `reward_points`·
  `reward_badge_ids`를 **확률 없이 전부 확정 지급**한다. 보상 배지는 아이템 배지만
  지정할 수 있다(지급 경로가 `inventory_items` 개체 생성뿐이다).
  ② 슬롯 중 하나라도 미충족이면 배지를 전혀 지급하지 않고 `combine_policy.
  fail_reward_points`(기본 10) 고정 포인트만 준다. 어느 갈래든 아이템 슬롯에 대응된 개체는
  항상 소각되고 액티비티·체크인 슬롯은 소각되지 않으며, 실패는 `user_combine_fail_logs`에
  1건 적재된다. 비공개 레시피 개념(힌트만 노출)은 2026-09-17 스펙 아웃됐다 — 유저는 노출된
  목록에서 직접 선택하며, 목록에는 공개 시각(`combination_recipes.valid_from`)이 지난 레시피만
  나온다(비어 있으면 바로 공개). 공개 전 레시피로 시도하면 없는 레시피와 같이 재료 소각 전에
  `recipe_not_found`로 거절된다(티켓 20261001_1157). 운영자도 예외가 아니다(2026-11-10, 티켓 20261110_1030 —
  이전에는 운영자의 시험 믹스를 통과시켰다, 티켓 20261001_1159).
  **성공도 `user_combine_success_logs`에 1건 적재된다**(티켓 20261001_0631, 마이그레이션 200) —
  ①의 보상·포인트 지급이 끝난 뒤 `record_combine_success_with_id()` RPC(마이그레이션 254, 옛
  `record_combine_success()`(200)와 같은 동작에 방금 넣은 성공 행의 id를 함께 돌려준다. 챕터 점수
  «믹스 성공»의 원천 id, 티켓 20261019_1315 3회)를 한 번 부르며, 보상이 전부
  비어 재료만 소각된 빈손 성공도 성공 1건이다. RPC는 그 레시피의 **최초 성공자 표시**
  (`is_recipe_first`)를 같은 호출 안에서 원자적으로 정한다 — `(recipe_id) WHERE is_recipe_first`
  부분 유니크 인덱스가 레시피마다 최초 표시 1행만 허용하므로 두 유저가 동시에 같은 레시피를
  처음 성공해도 표시는 정확히 1행이다. 기록이 실패(RPC 오류·예외)해도 믹스 응답과 보상은
  그대로다(오류는 로그로만 남는다). 실패 로그의 `fail_reason` CHECK에는 코드가 기록하던
  `recipe_not_found`가 빠져 있어 저장이 조용히 실패했다 — 같은 마이그레이션에서 4값
  (`no_recipe_match`·`items_not_found`·`invalid_count`·`recipe_not_found`)으로 고쳤다
  (티켓 20261001_0636). 이 기록은 JAM! 행동 지표의 원천이다(위 ③ 참고).
- **인벤토리 슬롯 처리** (2026-09-12, 티켓 20260912_2101; 2026-10-18 티켓 20261018_0055가 바꿨다):
  재료 소각 직후 그 개수만큼 `inventory.used_slots`를 반환한다. 보상 배지(①의 `reward_badge_ids`)는
  `combine_grant_results` RPC **한 번**으로 지급한다(마이그레이션 236, 앱은 빈칸을 세지 않는다).
  빈칸이 결과 개수 이상이면 전부 **기한 없이**(`expires_at` NULL) 지급하고, 모자라면 일부만 주지
  않고 **전부 `combine_pending_results`에 «받지 않은 결과»로 남긴다**(재료는 이미 소모됐고
  `reward_points`는 슬롯과 무관하게 정상 지급). 예전의 «슬롯이 없는 보상 배지만 조용히 생략»과
  30일 기한은 없어졌다. 받지 않은 결과가 있으면 새 믹스는 소각 전에 `pending_results_exist`(409)로
  거절되고, 빈칸을 만든 뒤 `POST /api/combine/pending`(`combine_claim_pending`)으로 모두 받으면
  지급된다. 결과의 잠김은 레시피의 `reward_locked`와 배지의 `always_locked`가 정한다(믹스는 무작위로
  잠그지 않는다). 소각 앞에서 이용 정지(403 `user_suspended`)와 결과 배지의 공개 기간 종료
  (`badges.valid_until <= now` → `recipe_not_found`)도 거절한다. 상세는 `docs/service/prd/02_DATA_MODEL.md` §7.

#### 3.5-1 `custody_events` — 점유(custody) 이력 (어드민 조회용, 신규)

`InventoryItem` 한 개체에 점유 변화가 생길 때마다 쌓이는 append-only 이력. 8종 이벤트
(`Minted`/`UserDrop`/`Pickup`/`Expire`/`Slot`/`Unslot`/`Consume`/`Orphan`)가 아래 상태
전이 화살표와 1:1 대응한다. `from_user`/`to_user`/`actor`는 유저명을 스냅샷 값으로
저장한다(계정 탈퇴로 `public.users` row가 하드 삭제돼도 이름은 남아야 하므로, 라이브 FK
조인에만 의존하지 않는다).

```
Minted(발급 — ①직접지급 또는 ②앰비언트 배치 시점, 이때 serial 확정)
  ├─ ①직접지급 ──────────────────────────────▶ Held
  └─ ②앰비언트 배치 ─▶ AtPoi(소유자 없음)
                          ├─ 픽업(소유권 이전, serial 불변) ─▶ Held
                          └─ 기한 만료(미픽업)              ─▶ Destroyed

Held ─▶ Slotted ─▶ Held
Held ─▶ Consumed(믹스 재료 소모 — 성공/실패 무관 항상) ─▶ Destroyed
Held ─▶ Dropped(유저 배치 — 무기한, 회수·만료 없음) ─ 픽업(소유권 이전) ─▶ Held(새 소유자)
Held/Slotted ─▶ Orphaned(소유자 계정 탈퇴 — 유저 비노출, 어드민 전용)
```

계정 탈퇴 시 Orphan 이벤트 기록은 `BEFORE DELETE ON public.users`
DB 트리거(`log_orphan_custody_events()`)가 남긴다 — 삭제 경로에 관계없이 항상 실행되는 안전망이다.
관련 스키마: `supabase/migrations/108_item_identity_custody_model.sql`. 어드민 조회 화면은 별도 티켓(20260829_2139)에서 구현.

**앱이 계정을 지우는 경로는 달라졌다**(티켓 20261021_1249 1회, 마이그레이션 263): `deleteAccount`가 계정을 지우기 전에 준비 함수
`prepare_account_deletion`을 부른다. 이 함수는 소유 아이템(`destroyed_at IS NULL`)마다 같은 `Orphan` 이벤트를 **이름 없이** 남기고 `destroyed_at`을 채워
«없어짐» 처리하므로, 이 경로로 지운 유저의 아이템은 Orphaned(주인 없음)가 아니라 Destroyed로 끝난다. 이 경우 트리거는 이름을 새로 남기지 않는다.
이력의 이름 스냅샷도 비운다. 자세한 규칙은 [데이터 모델](../prd/02_DATA_MODEL.md)의 «계정 삭제» 절.

#### 3.5-2 표준 불변식 1: 원자적 소유권 이전 (2026-08-30 갱신, 티켓 20260830_0057)

`InventoryItem`의 점유(custody) 상태를 바꾸는 모든 RPC는 관련 행을
`SELECT ... FOR UPDATE`로 배타 락 건 뒤 상태를 재확인·전이하는 단일 트랜잭션이어야
한다(동시 요청 중 하나만 성공, 두 상태 컬럼이 서로 모순되는 중간 상태가 절대 커밋되지
않아야 함 — 티켓 20260829_2101). 현재 이 불변식을 따르는 RPC:

| RPC | 전이 | 락 순서 |
|---|---|---|
| `create_user_drop()` | Held → Dropped | `inventory` → `inventory_items` |
| `pickup_drop()` | Dropped/AtPoi → Held | `poi_drops` → `inventory_items` → `inventory` |
| `admin_destroy_orphaned_item()` | Orphaned → Destroyed | `inventory_items` |
| `admin_reassign_orphaned_item()` | Orphaned → Held(새 소유자) | `inventory_items` → `inventory` |
| `slot_item_into_book()` | Held → Slotted | `inventory` → `inventory_items` |
| `unslot_item_from_book()` | Slotted → Held | `user_item_book_slots` → `inventory` → `inventory_items` |
| `grant_inventory_item()` | (신규 발급) → Held | `inventory` → `inventory_items` |
| `release_inventory_slots()` | — (슬롯 카운터만 갱신, 상태 전이 없음) | `inventory` |

`slot_item_into_book()`/`unslot_item_from_book()`(마이그레이션
`111_item_slot_atomic_rpc.sql`)은 이 목록에서 가장 늦게 합류했다 — 기존
`api/itembooks/[id]/slot/route.ts`가 락 없는 순차 REST 호출로 구성돼 있어, 슬롯
장착과 드랍이 같은 아이템을 거의 동시에 대상으로 하면 `inventory_id`(드랍됨)와
`slotted_in`(장착됨)이 동시에 non-null인 모순 상태가 발생할 수 있었다(티켓
20260830_0055에서 발견, 20260830_0057에서 수정). 락 순서는 표에서 보듯 두 방향
모두 `inventory`를 `inventory_items`보다 먼저 잠그도록 다른 RPC들과 통일돼 있다 —
순서가 반대인 RPC 쌍이 있으면 같은 두 테이블을 동시에 노리는 요청끼리 AB-BA
데드락이 발생할 수 있기 때문이다.

**`grant_inventory_item()`/`release_inventory_slots()`(마이그레이션
`173_atomic_inventory_slot_grant.sql`, 티켓 20260914_1813)는 같은 규율을 `inventory.used_slots`
카운터로 확장한 것이다** — 옛 드랍엔진(`drop-engine/index.ts`, 2026-10-22에 지움)·미션 보상(`missions/rewards.ts`)·
아이템 조합 보상(`combine/index.ts`)이 각자 `used_slots`를 read-then-write(읽고 → 메모리에서
계산 → 절대값으로 덮어쓰기)하던 구조라, 두 지급 경로가 같은 유저에게 겹치면 슬롯 상한이 조용히
뚫리거나 카운터가 실제 상태와 어긋날 수 있는 타이밍 윈도우가 있었다. `grant_inventory_item()`은
"`inventory_items` INSERT + `used_slots` 증가"를, `release_inventory_slots()`(조합 소각 직후
칸 반환)는 "감소"만을 `inventory` 행 락 안에서 원자적으로 처리한다. 기존 `isInventoryFull()`
(`src/lib/inventory/slots.ts`)은 화면 단 사전 판정·루프 조기 종료 최적화용으로 그대로 유지되고,
이 두 RPC가 지급/소각 시점의 최종 확인을 맡는 역할 분리 구조다.

### 3.6 데이터 모델 (옛 v2 설계 기록)

> 발급 경로가 쓰는 열은 `common_streak`(동기화와 챕터 오름 보상이 합산)와 `capsule_epic_miss`(챕터 오름 보상의 Epic 보정. 이름은 옛 캡슐에서 온 그대로다)뿐이다. 아래 SQL의 나머지 옛 열은 **코드가 쓰지 않음. 정리 SQL 272 작성됨, 출시 뒤 실행 대기(0938 2회)**다. `last_drop_*` 두 열을 조회하던 어드민 삭제 가드는 0938 2회에서 코드를 걷었다(`02_DATA_MODEL.md`).

```sql
CREATE TABLE user_drop_state (
  user_id uuid PRIMARY KEY REFERENCES users(id),
  last_drop_world_id text,                          -- 직전 드랍 트라이브 (모멘텀 기준)
  last_drop_book_id uuid,                           -- 직전 드랍 컬렉션
  common_streak int NOT NULL DEFAULT 0,             -- 연속 common 카운터 (rare+ pity)
  last_piece_pity jsonb NOT NULL DEFAULT '{}',      -- {book_id: 카운터} 마지막 조각 pity
  daily_drop_count int NOT NULL DEFAULT 0,          -- 당일 드랍 수 (4번째부터 rarity 하향)
  daily_drop_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- worlds(id, name) + world_adjacency(world_id, adjacent_world_id)  ← xlsx '트라이브 인접' 시트 시드
-- item_books.world_id 추가 필요 ← xlsx '팩션' 시트의 트라이브 열이 원천
```

### 3.7 엔진 의사코드 (옛 `tryItemDrop` — 코드는 삭제됨, 티켓 20261022_0938)

```
tryItemDrop(userId, activity) → string[]   -- 드랍된 badge_id 목록 (20260823_007)
  state = user_drop_state 조회/초기화
  1. 드랍 개수: 기본 1개 확정 + 보너스 15% (60분+/고고도면 30%)로 2개째
  2. rarity 추첨 (개당):
     복귀(7일+) → rare+ 확정 / common_streak ≥ 5 → rare+ 확정
     / 주간 첫 활동 → rare+ 확률 2배 / 당일 4번째부터 → common 90%
     / 기본 60/28/9/3 → common이면 common_streak++, rare+면 리셋
  3. (옛 규칙) 섀도우밴 체크 — 없앴다. 티켓 20261017_1426에서 읽기를 끊고 6-4 2회(티켓 20261021_1250)에서 코드를 지웠다
  4. 트라이브 선택:
     a. 맥락 오버라이드 매칭 → 60% 확률로 해당 트라이브 확정
     b. 아니면 모멘텀 50 / 인접 25 / 탐험 15 (미발동 오버라이드분은 모멘텀 흡수)
  5. 컬렉션 선택: 가중치 = drop_weight × (1−completion×0.7) × (직전 북 0.5)
     완성 북은 ×0.3 잔류 / 마지막 조각 pity 도달 북 있으면 그 배지 확정
  6. 배지 선택: 미보유 우선, rarity 폴백 / 일련번호 난수 부여
  7. 인벤토리 삽입(슬롯 체크) + state 갱신 + 피드 이벤트
  8. 드랍된 badge_id 목록 반환 (획득 연출용 — 20260823_007)
```

> *(옛 `tryItemDrop` 시절의 기록이다. 그 함수는 2026-10-22에 지웠고, 새 발급기는 이번 동기화의 발급 목록 전체를 먼저 계획한 뒤 오래된 활동부터 순차로 지급한다 — §3.0.)*
>
> **불변식(2026-08-11, 티켓 20260811_009)**: `tryItemDrop`은 호출마다 `user_drop_state`를
> 새로 읽고 다시 저장하므로, 한 번의 싱크 배치에 활동 여러 건을 넘길 때는 반드시
> **시간순(오래된 → 최신)** 으로 처리해야 한다. 역순(최신 → 오래된)으로 처리하면 배치의
> 마지막 호출(=배치 내 가장 오래된 활동) 결과가 최종 저장돼 `last_activity_at`/
> `daily_drop_date`/`last_drop_world_id`가 실제 최신 활동을 반영하지 못한다.
>
> **⚠️ 반환값이 생겼다고 병렬화하면 이 불변식이 깨진다(2026-08-23, 티켓 20260823_007).**
> `tryItemDrop`이 `void`에서 `string[]`으로 바뀌면서 "결과를 모아야 하니 `Promise.all`로
> 한꺼번에" 라는 유혹이 생기지만, 병렬 호출은 각자 같은 `user_drop_state`를 읽고 서로를
> 덮어써 위 불변식을 정면으로 위반한다. **반드시 `for` 루프 안에서 순차 `await`** 해야 하며,
> 이 제약은 `src/lib/strava/sync.ts` 호출부에도 주석으로 남겨두었다.

### 3.7.1 획득 배지 상세 응답 (2026-08-23, 티켓 20260823_007)

배지 획득 연출(3D 캐러셀)을 위해 **엔진 4경로가 발급한 `badge_id`를 수집**하고,
`syncStravaActivities()` 종료 직전에 `badges` 테이블을 **1회** 조회해
`/api/strava/sync` 응답에 `earnedBadges[]`로 실어 보낸다.

| 경로 | 시그니처 변경 |
|---|---|
| 액티비티배지 | `evaluateBadges()` `number` → `string[]` |
| 아이템배지 | 옛 `tryItemDrop()` `void` → `string[]` (함수는 2026-10-22에 지움) |
| 체크인 배지 | `sync.ts`에서 발급분 수집 |
| 컬렉션·미션 보상 | `ItemBookCompletionResult.rewardBadgeIds` / `MissionCheckResult.awardedBadgeIds` |

응답 형태: `{ id, name, description, imageUrl, rarity, type }[]`
— 소프트 삭제(`deleted_at`) 배지 제외, `image_url` null은 `''`, 0개면 빈 배열.
**PostgREST는 `.in()` 조회 순서를 보장하지 않으므로 수집 순서대로 재정렬**한다(획득 순서 보존).

> **주의 — `badges` 카운터와 `earnedBadges.length`는 서로 다른 집합이다.**
> 기존 `badges` 카운터(`badgesEarned + poiBadgesEarned + rewardBadgesIssued`)에는
> **아이템 드랍 배지와 미션 보상 배지가 포함되지 않는다.** 반면 `earnedBadges`에는 들어간다.
> 반대로 중복 id 제거와 소프트 삭제 제외로 `earnedBadges`가 더 짧아질 수도 있다.
> 두 값을 같은 의미로 쓰면 안 된다.

### 3.7.2 어드민 시뮬레이터의 아이템 드랍 (삭제됨, 티켓 20261022_0938)

2026-10-01(티켓 20261001_1219)에 `previewItemDrop`(`preview.ts`)을 만들어 `/api/admin/simulate`의 아이템 드랍이 옛 엔진 판정을 따라가게 했다.
옛 엔진을 지우면서 미리 보기와 시뮬레이터의 «아이템 드랍» 구역, 응답 필드(`itemDrops`·`itemDropSkips`·`itemDropUnavailable`, `cappedRarity`)를 함께 지웠다.

- `/api/admin/simulate`는 **배지 판정(`badgesEarned`·`badgesMissed`)과 장소 매칭(`poisMatched`)만** 돌려준다. 아이템 배지를 굴리거나 인벤토리에 넣지 않는다.
  시뮬레이터 화면에 남는 구역은 확장 필드·배지 획득·장소 매칭·컬렉션 완성(항상 비어 있다)·미획득 배지다.
- 새 발급 경로(`syncIssue*.ts`)용 미리 보기는 만들지 않았다. 필요해지면 별도 티켓으로 만든다.

### 3.8 유지되는 v1 로직

활성 컬렉션 필터(`item_books.is_active`), 유효기간(valid_from/until), `isDroppableForActivity`(monthly_km 등 누적조건 배지 드랍 제외 가드), 인벤토리 슬롯, 피드 이벤트. (섀도우밴은 6-4 2회에서 지웠다.)

### 3.9 튜닝 파라미터 (런칭 후 조정 대상)

| 파라미터 | 초기값 | 튜닝 신호 |
|----------|--------|----------|
| 보너스 드랍률 | 15% (고강도 30%) | "2개 잭팟" 체감 빈도 — 잦으면 특별함 소멸 |
| rare+ pity 임계 | 연속 common 5회 | "좋은 게 안 나온다" 불만 시 ↓ |
| 일일 rarity 하향 시작 | 4번째 활동 | 다회 활동 반복으로 rare+ 기대값 상승 시 ↓ |
| 모멘텀/인접/탐험 | 50/25/15(+10) | "같은 것만 나온다" 피드백 시 모멘텀 ↓ |
| 완성 감쇠 계수 | 0.7 | 첫 북 완성까지 기대 드랍 12~18개 목표 |
| 완성 북 잔류 가중치 | 0.3 | 중복 드랍 과다 체감 시 ↓ |
| 마지막 조각 pity | 트라이브 내 5드랍 | 완성 직전 이탈률 관찰 |
| 오버라이드 발동률 | 60% | "우연 같은 필연" 체감 유지 |

### 3.10 성공 지표 & 윤리 기준

- **핵심 지표**: D7/D30 리텐션 (v2 코호트 vs v1), 첫 컬렉션 완성 도달률·소요일
- **서사 체감**: 연속 드랍의 동일/인접 트라이브 비율 (목표 70%+), 컬렉션 상세 방문율
- **페이싱**: 북 완성 소요 드랍 수 분포 (<8드랍 완성 비율 5% 미만), 마지막 조각 대기 중 이탈률
- **경고 신호**: 짧은 활동 반복 증가(metric gaming), 드랍 없으면 활동 안 하는 비율(motivation crowding) → 맥락 오버라이드 비중 강화로 보상의 정보성 회복
- **윤리**: 미접속 페널티 없음(복귀는 오히려 rare+ 확정) / 인지된 제한 없음(집중은 가중치로만) / 일일 하향이 자연 종료점 제공 / pity·확률 구조는 공개 가능한 수준으로 단순 유지

### 3.11 적용 로드맵

1. **Phase A (스키마)**: `item_books.world_id` + `worlds`/`world_adjacency` 시드(xlsx 원천) + `user_drop_state` + 일련번호 무작위화
2. **Phase B (빈도)**: Layer 1 교체 — 확정 1개 + 보너스 + rare+ pity + 복귀 보너스
3. **Phase C (서사)**: Layer 2·3 — 모멘텀·인접·완성 감쇠·마지막 조각
4. **Phase D (맥락)**: 맥락 오버라이드 — 배지엔진이 이미 쓰는 날씨·시간 데이터 연결

---

### 3.12 앰비언트(시스템) POI 드랍 — 3축(카테고리/등급비율/대상컬렉션) 배치 (재도입 2026-08-26)

> 유저 행동과 무관하게 시스템이 POI에 아이템배지를 직접 배치하는 판정. 2026-08-25에 한 차례
> 전면 제거됐다가([20260825_004](../../tickets/p1-high/20260825_004_Feature_앰비언트-드랍-기능-제거.md))
> 2026-08-26에 재설계 재도입됐다([20260826_009](../../tickets/p1-high/20260826_009_BadgeEngine_앰비언트-POI-드랍-재도입.md)).
> 코드: `src/lib/ambient-drop/`.

**제거 판단 경위 (오해 방지를 위해 유지)**: 제거 당시 `poi_drops`에 `source='system'` 행이
0건이었던 것은 기능 결함이 아니라 미들웨어가 `/api/cron/*`를 307로 가로채 cron 자체가
실행되지 않았기 때문이었다([20260825_003](../../tickets/p1-high/20260825_003_bug_미들웨어가-cron-요청을-차단.md)).
그럼에도 사용자가 관측과 무관하게 쓰지 않기로 결정했었고, 이후 드랍엔진 v2·컨텐츠·POI 체계가
성숙한 만큼 **옛 설계(전역 커버리지 목표치 모델, `ambient_drop_policy`)를 복원하지 않고
배치 실행형으로 새로 설계**했다.

**배치 모델 — 공유 오브젝트, 유저 드랍과 동일 테이블**: `poi_drops`에 `source='system'`,
`dropper_user_id`/`expires_at`은 NULL로 INSERT한다. 여러 유저가 같은 자리를 두고 경쟁하고
먼저 픽업한 사람이 획득하는 것은 유저 드랍과 동일 — `pickup_drop()` RPC를 그대로 재사용한다
(§3.13). **만료 메커니즘 없음** — 상시 존재를 전제로 하며, 특정 배지를 한시적으로만 노출하고
싶으면 `badges.valid_from`/`valid_until`을 쓴다.

**트리거 — 예약 배포 + 즉시 배포, 상호 배제** (2026-09-06 리뉴얼, [20260906_1206](../../tickets/p1-high/20260906_1206_BadgeEngine_앰비언트-드랍-배포시각-어드민설정.md)):
- **예약 배포**: 어드민이 밸런스 설정 «시스템 드랍» 구역에서 정한 시각(`ambient_drop_config.schedule_hour_kst`, **KST 정시 0~23**)에
  매일 1회 자동 배포한다. Vercel의 cron 표현식은 동적일 수 없으므로 `/api/cron/ambient-drop`은
  **매시 정각**(`"0 * * * *"`)에 호출되고, 핸들러가 지금이 설정 시각인지 판정해 아니면 즉시
  no-op으로 반환한다(`src/lib/ambient-drop/schedule.ts`). `auto_enabled`가 꺼져 있어도 no-op이다.
  - 매시 실행이므로 **하루 2회 배포를 원자적으로 막는다** — `last_auto_run_on`(KST 날짜)에 대한
    조건부 UPDATE 한 번(`claimAmbientDropAutoRun`)으로 오늘 몫을 선점한 **뒤에** 배치한다.
    조회 후 갱신 방식은 동시 호출에서 둘 다 통과하므로 쓰지 않는다.
  - 시각 단위는 **정시**다. 분 단위 가짜 정밀도를 만들지 않았다 — 필요해지면 cron 표현식
    (`0,30 * * * *`)과 UI만 바꾸면 된다.
  - 과거에는 18:00 UTC 코드 상수로 고정돼 있었다. 근거였던 "Vercel Hobby 플랜은 일 1회 초과
    cron을 배포 시점에 거부"(인시던트 20260723_004)는 **Pro 플랜 전환으로 더 이상 성립하지
    않는다**. 마이그레이션 137의 `schedule_hour_kst` 기본값 3(KST 03:00)은 그 구 동작
    (18:00 UTC)을 그대로 승계한 값이다.
- **즉시 배포**: 어드민 `/admin/ambient-drop`의 「지금 배포」 버튼(`POST /api/admin/ambient-drop/deploy`).
  저장된 설정값으로 그 자리에서 1회 배포한다.
- 두 갈래는 **같은 설정값**(3축 + `batch_size` + `max_active_per_poi`)을 쓴다.
  설정은 하나이고 실행 시점만 다르다. 날짜 예약 배포(아래)는 이 설정을 쓰지 않는다 — 등급 비율과
  지점당 한도만 읽기 전용으로 빌려 쓴다.
- 상호 배제: `auto_enabled=true`일 때, **설정된 배포 시각** 전후 `exclusion_window_minutes`분
  (밸런스 설정 «시스템 드랍» 구역의 값, 0~180분 정수) 동안은 즉시 배포를 거부한다(409) — 레이스 컨디션 방지 목적. 이 창 밖에서는
  자유롭게 즉시 배포 가능. 서버(API) 레벨에서 강제하고, 어드민 화면 버튼 비활성화는 UX 편의일 뿐.
- **지정 배포**(20261001_2053): 같은 `POST /api/admin/ambient-drop/deploy`에 본문(날짜 예약 등록과 같은 모양, `scheduled_at`은
  없거나 `"now"`, 다른 값은 400)을 실으면 지정한 지점·아이템으로 한 번만 놓는다. 어드민 「날짜 예약」 폼에서 시각 대신 「지금」을 고르고, 「확인하기」를 거친 뒤
  확인 대화상자에서 승인하면 호출된다. 저장 행을 만들지 않고 `ambient_drop_config`는 읽기만 하며(등급 분포·지점당 한도), 저장된 설정으로 도는
  매일 배포와 지점·아이템이 달라 위 상호 배제 창을 적용하지 않는다. 응답은 `{ outcome }`이고 이력에는 `[수동]`으로 남는다. 본문이 없거나 빈
  객체인 호출은 위 설정 배포 그대로다. 미리 확인은 본문에 `scheduled_at: "now"`가 명시될 때만 「지금」을 받는다(시각이 빠진 요청은 400).

**날짜 예약 배포 (O6, 티켓 [20260930_1457](../../tickets/p1-high/20260930_1457_Service_앰비언트-드랍-지점-날짜-예약-아이템-지정-O6.md) · 저장소와 실행 [20261001_2051](../../tickets/p1-high/20261001_2051_Service_앰비언트-드랍-예약-1-저장소와-실행.md))**:
정기 배포·즉시 배포와 별개로, 날짜(KST 정시)·지점·아이템을 정해 두면 그 시각에 한 번 놓는 예약이다.
코드는 `src/lib/ambient-drop/`의 `scheduleSpec.ts`(입력 검증·상태)·`scheduleTargets.ts`(대상 읽기)·`schedulePlan.ts`(배치 계획)·
`scheduleStore.ts`(서버 함수)·`scheduleRun.ts`(실행기)·`placement.ts`(자리 분산과 놓기, 정기 배포와 공용)이고,
저장소는 `ambient_drop_schedules`(마이그레이션 209, [02_DATA_MODEL.md](../prd/02_DATA_MODEL.md))다.

- **설정을 쓰지 않는다.** 예약은 등록·시각 수정·취소·실행 어느 단계에서도 `ambient_drop_config`에 쓰지 않는다. 정기 배포는 예약이
  있어도 그대로 돌고 예약은 그 위에 더해진다(예약에는 상호 배제 창을 적용하지 않는다). 예약은 등급 비율(`rarity_*`, 컬렉션 선택일 때만)과
  지점당 한도(`max_active_per_poi`, 지점 종류+개수일 때만)를 읽기만 한다.
- **지점 × 아이템 2×2 모드.** 예약 하나는 지점 방식 하나와 아이템 방식 하나를 고른다. 한 예약 안에서 섞지 않는다.

| | 아이템 직접 선택(`badge_ids`) | 컬렉션 선택(`collection_ids`) |
|---|---|---|
| **지점 직접 선택**(`poi_ids` + 지점당 `per_poi_count`) | 지정한 지점마다 개수만큼 놓는다. 섞은 아이템 풀을 돌려가며 배정해 고르게 놓는다 | 지정한 지점마다 개수만큼 놓는다. 노출 중 컬렉션의 아이템을 정기 배포와 같은 등급 가중 추첨·폴백으로 고른다 |
| **지점 종류+총 개수**(`poi_category` + `total_count`) | 정기 배포와 같은 분산(활성 드랍 0인 지점 우선, `max_active_per_poi` 미만 지점)으로 총 개수만큼 자리를 정하고 아이템 풀을 돌려가며 놓는다 | 같은 분산에 등급 가중 추첨·폴백 |

- **겹침 규칙.** 지점 직접 선택은 그 지점에 활성 시스템 드랍이 이미 있어도 한도 없이 겹쳐 놓고, 겹친 지점 수를 결과에 남긴다
  (사용자 결정 Q3, 2026-10-01). 지점 종류+개수는 `max_active_per_poi`로 흩어 놓고 자리가 모자라면 있는 만큼만 놓는다.
- **노출 판정을 두 번 한다(fail-closed).** 대상은 활성 지점, `type='item'`·삭제되지 않음·컬렉션 소속·`valid_from <= 기준 <= valid_until`인
  아이템 배지, 노출 중 컬렉션(`isItemBookDroppable`, [02_DATA_MODEL.md](../prd/02_DATA_MODEL.md) «컬렉션 노출 판정»)이고,
  아이템과 소속 컬렉션이 드랍 제외(`drop_excluded`)가 아니어야 한다(아래 «드랍 제외»).
  **등록·시각 수정** 때는 「예정 시각」 기준으로 미리 돌려, 걸린 대상이 하나라도 있으면 400으로 거절한다(지금은 공개 전이지만 예정 시각에
  공개되는 컬렉션은 통과하고, 예정 시각에 기간이 끝난 컬렉션은 걸린다). **실행** 때는 실행 시각 기준으로 다시 돌려, 걸린 대상은
  놓지 않고 사유(`excluded`)를 결과에 남긴다. 대상 조회가 실패하면 놓지 않는다. 두 시점이 같은 함수(`loadScheduleTargets`)를 쓴다.
- **상태.** `stalled`는 DB 상태가 아니라 `running`이 30분(임시값) 넘게 남았을 때 읽는 쪽이 파생한다(`ambientDropScheduleState`).

| 상태 | 뜻 |
|---|---|
| `scheduled` | 대기. 공개(실행) 전에는 취소·시각 수정이 된다. 예정 시각 + 3시간이 지나 놓침으로 읽히면 cron 표시 전이라도 시각 수정은 409다(취소는 된다) |
| `running` | cron이 선점해 실행 중 |
| `done` | 하나 이상 놓았다(일부만 실패했으면 결과의 실패 수에 남는다) |
| `skipped` | 실행 때 놓을 대상이 없었다(사유가 결과에 남는다) |
| `failed` | 전부 실패했거나 대상 조회·실행 중 오류가 났다 |
| `missed` | 예정 시각 + 3시간(임시값)을 넘겨 놓쳤다. 놓지 않는다 |
| `canceled` | 공개 전에 취소했다 |

- **실행은 한 번, 재시도 없음.** 매시 cron(`/api/cron/ambient-drop`)이 `auto_enabled`·배포 시각과 무관하게, 정기 배포 판정보다 먼저
  도래한 예약을 처리한다. `status='scheduled'` 조건부 UPDATE로 한 건씩 선점(`running`)하므로 같은 예약을 둘이 실행하지 않는다.
  취소·시각 수정도 같은 조건부 UPDATE라 선점과 겹치면 한쪽만 이긴다. 실행 중·실행 뒤의 취소는 409다. 예약 하나의 오류는
  그 예약만 `failed`로 하고 다음 예약과 정기 배포를 막지 않는다. 한 호출의 시간 예산(40초, 임시값)을 넘기면 남은 예약은
  다음 정시로 넘기고, 예정 시각에서 3시간을 넘기면 `missed`다. 라우트 `maxDuration`은 60초다.
- **1건 총 100개 상한**(임시값). 지점 직접은 지점 수 × 지점당 개수, 종류+개수는 총 개수다. 위반은 400이다.
- **놓은 뒤 내리지 않는다**(사용자 결정 Q5, 2026-10-01). 예약은 `done`에서 끝나고 종료 상태가 없으며, 안 주워진 드랍은 위 «만료 메커니즘 없음»대로
  남는다. 회수 기능은 필요해지면 후속 티켓으로 한다.
- **이력.** 실행 결과는 `engine_decision_log`(`engine='drop'`, `event='ambient_batch_result'`)에 `trigger: 'scheduled'`와 `scheduleId`로 남고
  (정기 배포는 `cron`·`manual`), 예약 행의 `result`에 요약(요청 수·놓은 수·실패 수·건너뜀 사유·제외 목록·겹친 지점 수·놓은 drop id)이 남는다.
  뜻이 같은 스킵 사유는 `AmbientDropSkipReason`을 그대로 쓴다. 어드민 이력에서 `scheduled`는 「예약」, `cron`은 「자동」, `manual`은 「수동」으로 보인다.
- **어드민 화면**(20261001_2052·2154). `/admin/ambient-drop`의 「즉시 배포」 뒤·「최근 실행 이력」 앞에 「날짜 예약」 구역이 있다. 폼의 시각 칸은 「날짜 지정」/「지금」 탭이다(「지금」은 위 지정 배포). 폼은 지점(직접 선택 /
  종류+개수) × 놓을 것(아이템 직접 선택 / 컬렉션 선택) 2×2이고, 「확인하기」는 예정 시각 기준으로 쓰기 없이 점검해 지점 직접 모드의 겹침 N곳과 놓을 수 없는
  대상(`problem`)을 알린다. 입력이 바뀌면 다시 확인해야 등록할 수 있다. 목록은 최근 50건이고 상태 라벨은 8개(예약됨·실행 중·멈춤·완료·건너뜀·실패·취소·놓침)다.
  결과는 오류 원문 대신 사유 문장으로 보인다. 버튼은 취소가 DB 상태 `scheduled`일 때, 시각 수정이 파생 상태도 `scheduled`일 때만 열린다(놓침 예약은
  취소만). API는 `GET·POST /api/admin/ambient-drop/schedules`, `POST …/schedules/preview`, `PATCH·DELETE …/schedules/[id]` 세 경로이고 DELETE는 취소이며 행은
  `canceled`로 남는다. 종류+개수 모드의 미리 확인 지점 수는 지점당 한도(`max_active_per_poi`) 미만인 지점만 센다.

**배포 옵션 — 3축, 축별 명시/무작위** (`ambient_drop_config` 싱글톤):

| 축 | 명시 모드 | 무작위 모드 |
|---|---|---|
| 카테고리 | `poi_categories`(14종, 2026-09-07 재정리 이후) 중 하나, 또는 `category_slug=NULL`로 "전체" | 실행 시점에 카테고리 하나를 무작위로 선택 |
| 등급(rarity) 비율 | `rarity_common/rare/epic/mystic`(합=1, 밸런스 설정 화면은 퍼센트 합 100)로 가중 추첨 | 실행 시점에 4개 등급 비율 자체를 무작위로 생성해 그 실행 전체에 적용 |
| 대상 컬렉션(`item_books`) | 단독 또는 멀티 선택(`collection_ids`), 빈 배열은 "전체 컬렉션" | 실행 시점에 노출 중 컬렉션 1개를 무작위로 선택 |

**설정값 편집 위치** (티켓 20261022_1134 3회, 운영 로직 19.1절): 설정 열 가운데 **숫자 8열**(`schedule_hour_kst`·`exclusion_window_minutes`·`batch_size`·`max_active_per_poi`·`rarity_common/rare/epic/mystic`)은
어드민 «밸런스 설정»(`/admin/balance#ambient`)의 «시스템 드랍» 구역이 바꾼다(`updated_at` 조건 갱신, 바뀐 열만 쓰고 변경 이력을 남긴다). 등급 비율은 그 화면에서 퍼센트(소수 첫째 자리, 합 100)로 보이고 저장할 때 0~1(`NUMERIC(4,3)`, 합 1)로 바꾼다.
스위치(`auto_enabled`)와 세 축 고르기(`category_mode`·`category_slug`·`rarity_mode`·`collection_mode`·`collection_ids`), 「지금 배포」, 날짜 예약, 실행 이력은 `/admin/ambient-drop`에 그대로 있고, 그 화면의 저장(`PUT /api/admin/ambient-drop/config`)은
이 **여섯 열만** 쓴다 — 숫자 8열을 `current`로 다시 쓰면 밸런스 설정이 방금 바꾼 값을 되돌릴 수 있기 때문이다. `rarity_mode`를 explicit으로 저장할 때만 저장된 등급 비율 합이 1인지 검사한다. `last_auto_run_on`은 시스템 전용이다.

세 축은 각자의 모드(명시/무작위)만 따른다. «전체 무작위» 메타 옵션은 없어졌다(티켓 20261018_1813, 사용자 결정 2026-10-18).
엔진(`runAmbientDropBatch`·날짜 예약의 `runAmbientDropSpec`)은 `ambient_drop_config.all_random`을 읽지 않고, 어드민 폼에도 스위치가 없으며 저장 라우트는
본문의 `all_random`을 받지도 저장 값에 싣지도 않는다(설정 타입에서도 뺐다, 티켓 20261022_0938 1회). 옛 프로덕션 코드가 읽는 칸이라 DB 칸과 값은 그대로 두었고(`true`로 남아 있어도 새 엔진은 무시한다), **코드가 쓰지 않음. 정리 SQL 274 작성됨, 출시 뒤 실행 대기(0938 2회)**다.
공개 중인 컬렉션 전체에서 고르되 양·주기·장소당 상한·등급 비율은 어드민 설정을 따른다는 운영 로직 9.4절의 뜻이다.

**잠긴 채 놓기** (티켓 20261018_1813, 운영 로직 7.2·9.4절): 놓기 직전(`placeAmbientDrops`, `src/lib/ambient-drop/placeAmbientDrops.ts`)에 후보 배지의
`badges.always_locked`를 읽는다. «잠김으로 만듦»인 배지만 `mint_and_place_ambient_drop_locked`(마이그레이션 240, 까닭 `badge_locked`)로 잠긴 개체로 놓고,
아니면 옛 `mint_and_place_ambient_drop`(108)으로 열린 채 놓는다. 여는 데 필요한 양은 배지의 `unlock_required`, 값이 없으면 등급 최소값(`jam_policy.locked_min_*`)이고
놓을 때 고정한다 — 동기화·챕터 오름 보상(옛 캡슐 포함)의 잠김 배정(`lib/drop-engine/lockAssignment.ts`)과 같은 규칙이다. 무작위로 잠그지는 않는다. 배지를 읽지 못하면 그 묶음을 전부 실패로 세고
열린 채 놓지 않는다. 값도 등급도 없어 필요한 양을 못 정하는 잠긴 배지는 건너뛴다. 정기 배포와 날짜 예약(행사 지정)이 같은 함수를 쓴다.
공개 기간이 끝난 배지·`drop_excluded` 배지·꺼진 컬렉션·꺼진 장소는 후보에서 빠지는 현재 동작 그대로다.

**대상 컬렉션 축은 노출 중 컬렉션에만 드랍한다** (티켓 [20260930_1516](../../tickets/p1-high/20260930_1516_Service_컬렉션-노출-판정을-모든-화면과-드랍-경로에서-같게.md)):
공개 전(비활성·시작 전)이거나 기간이 끝난 컬렉션, 드랍 제외(`item_books.drop_excluded`) 컬렉션에는 드랍하지 않는다. 「노출 중」의 정의는
[02_DATA_MODEL.md](../prd/02_DATA_MODEL.md) `item_books` 절의 «컬렉션 노출 판정»이 단일 원천이고, 코드는
`src/lib/itembook/visibility.ts`의 `applyDroppableItemBookFilter`다. 축 3은 노출 중 컬렉션 id를 한 번 읽어
정하며, 결정 로직은 순수 함수 `resolveAmbientTargetCollections`(`src/lib/ambient-drop/collectionTarget.ts`)다.

| 모드 | 대상 | 노출 중 컬렉션이 없을 때 |
|---|---|---|
| 무작위 | 노출 중이고 드랍 제외가 아닌 컬렉션 중 하나 | 건너뜀(`no_eligible_collection`) |
| 명시 — 컬렉션 지정 | 설정한 `collection_ids` 가운데 노출 중이고 드랍 제외가 아닌 것만. 빠진 것은 `excludedCollectionIds`로 결과와 로그에 남는다 | 지정한 것이 하나도 남지 않으면 건너뜀 |
| 명시 — 「전체」(빈 배열) | `effectiveCollectionIds`는 빈 배열로 두되 후보 배지를 노출 중이고 드랍 제외가 아닌 컬렉션의 배지로 좁힌다 | 모든 컬렉션으로 넓어지지 않고 건너뜀 |

노출 중 컬렉션 조회가 실패해도 같은 방식으로 건너뛴다(오류는 `console.error`와 로그의 `error`에 남는다).
어드민 「아이템 얻을 길」(`GET /api/admin/item-paths`, `lib/admin/itemPaths/compute.ts`)이 같은 노출 판정(`isItemBookDroppable`)을 쓴다 — 운영툴 PRD §11.11.

**드랍 제외는 활동 드랍과 앰비언트 드랍(정기·무작위·지정 예약·지금 배포) 모두에 적용된다** (티켓
[20261005_1957](../../tickets/p2-normal/20261005_1957_Feature_앰비언트-드랍이-드랍-제외-컬렉션과-아이템을-거르지-않는다.md), 사용자 결정 2026-10-06):
드랍 제외는 「드랍 후보에서만 뺀다」는 표시라, 활동 드랍(`syncIssue.ts`, 옛 `fetchDropStructure`와 같은 조건)과 같은 조건으로 앰비언트 드랍의 컬렉션·아이템 조회에도 건다
(`item_books.drop_excluded = false`, `badges.drop_excluded = false`). 조건은 노출 판정(`applyDroppableItemBookFilter`)에 넣지 않고 앰비언트의 두 조회
(`index.ts`·`scheduleTargets.ts`)에서 더한다 — 그 필터는 완성 판정(`checker.ts`)·완성 가능 소식(`completable.ts`)도 쓰는데, 완성 쪽의 드랍 제외 취급은 분모에서 빼는 것이라 다르기 때문이다(§3.16).
지정 예약·지금 배포에서 드랍 제외 아이템·컬렉션을 지정하면 등록 판정이 `badge_drop_excluded`(「드랍 제외 아이템」)·`collection_drop_excluded`(「드랍 제외 컬렉션」) 사유로 막고,
컬렉션 지정 모드의 후보 풀에서는 드랍 제외 아이템이 조용히 빠진다. 특별히 놓으려면 운영자가 드랍 제외 표시를 먼저 끈다. 어드민이 보여 주는 아이템의 얻을 길(`lib/admin/itemPaths/compute.ts`)의
드랍 길 판정도 같은 기준이다. 이미 놓인 시스템 드랍은 소급 회수하지 않는다.

**배치 실행 로직** (`runAmbientDropBatch`, `src/lib/ambient-drop/index.ts`):
1. 3축을 확정한다(카테고리 슬러그, 등급 분포, 대상 컬렉션 id 목록). 대상 컬렉션이 정해지지 않으면(`no_eligible_collection`) POI를 조회하기 전에 결과를 기록하고 끝낸다.
2. 대상 카테고리의 POI 전체를 조회하고, `max_active_per_poi` 미만인 POI만 후보로 남긴다.
3. `type='item' AND deleted_at IS NULL AND drop_excluded = false AND item_book_id IS NOT NULL`(+ 컬렉션 필터, + 유효기간
   `valid_from/valid_until`)로 후보 배지를 rarity별로 분류한다. **컬렉션 소속이 없는 아이템배지는
   대상에서 제외된다** — 이 축이 "컬렉션 채우기"를 돕는 것이 목적이기 때문.
4. `batch_size`회 반복 — 활성 드랍이 0개인 POI를 우선 골라 분산 배치하고(발견 경험 분산, 구
   엔진과 동일 원칙), 등급 분포로 가중 추첨한 뒤 그 등급에 후보가 없으면
   `common → rare → epic → mystic` 순서로 폴백한다(현재 카탈로그가 common뿐이라 사실상
   발동하지 않음 — 티켓 §5).
5. 결과를 `engine_decision_log`(`engine='drop'`, `event='ambient_batch_result'`)에 남긴다 —
   자동/수동 모두 동일하게 기록되어 어드민 화면에서 최근 실행 이력으로 조회 가능하다.

**스킵 사유(`AmbientDropSkipReason`)**: `auto_disabled`(자동 실행 OFF로 no-op) ·
`no_eligible_collection`(노출 중이고 드랍 제외가 아닌 대상 컬렉션이 없음) ·
`no_eligible_poi`(대상 카테고리에 배치 가능한 POI 없음) · `no_candidate_badges`(조건에 맞는
후보 배지 없음) · `insert_failed`(배지는 뽑았으나 `poi_drops` INSERT 자체가 실패) —
`engine_decision_log`에 그대로 기록되어 실행 이력에서 원인을 구분할 수 있다.

**PostgREST 1000행 상한 대응**: POI·배지 전체 스캔이 컬렉션 완성 판정 버그(티켓 20260825_029)와
같은 클래스의 상한 문제에 걸릴 수 있어(POI 수천 건, 배지 수천 건), `fetchAllRows`로
`.range()` 페이지네이션한다 — "전체 카테고리"/"전체 컬렉션" 모드에서 조용히 일부만 조회되는
사고를 방지한다.

**교차채널 자동 밸런싱은 범위 밖**: 유저별 컬렉션 보유 현황·아이템배지 발행 현황 등을 근거로
앰비언트 채널과 액티비티 드랍엔진 채널의 희귀도 분포를 자동 조정하는 시스템은 만들지 않았다.
지금은 어드민이 수동 설정한 축 값을 그대로 실행할 뿐이다(향후 계획).

**살아있는 레거시(변경 없이 재사용)**:
- `poi_drops.source` 컬럼 — `assign_random_serial()` 트리거(044)와 `poi_drops_source_consistency`
  CHECK가 참조한다. 제거 기간(2026-08-25~26)에는 전 행이 `'user'`였다.
- `assign_random_serial()`의 50,001~999,999 분기 — `source='system'`일 때만 발동. 재도입으로
  다시 실제로 발동한다(제거 기간에는 항상 거짓이었음).
- `pickup_drop()` RPC — 이번 재도입에서 한 줄도 수정하지 않았다.

**구 `ambient_drop_policy`(마이그레이션 044 생성, 100에서 DROP)와의 차이**: 구 모델은 "활성 POI
수 × 커버리지 비율 → 부족분 보충"이라는 전역 상시 커버리지 목표치 모델이었다. 신규
`ambient_drop_config`(마이그레이션 104)는 실행마다 3축을 골라 `batch_size`개를 그때그때
배치하는 배치 실행형이며, 커버리지 계산이 없다. 구 모델의 마지막 운영값(common 86% /
rare 12% / epic 2%, 커버리지 0.15, POI당 최대 1개, 보충 배치 30개, 최종 수정 2026-07-23)은
`batch_size`/`max_active_per_poi`의 초기값 후보로만 참고했다.

### 3.13 유저 드랍/픽업 운영 정책 (PRD 04_PROJECT_SPEC.md에서 이관, 2026-08-06)

> 4카테고리 문서 체계 재정리 시, `docs/service/prd/04_PROJECT_SPEC.md`의 "핵심 비즈니스 규칙"에 있던 드랍/픽업 판정 로직 4개 항목을 이 문서로 이관했다.

- **드랍/픽업은 Supabase RPC로 처리**: 원자 트랜잭션 필요 — API Route에서 직접 두 테이블 업데이트 금지.
- **자기 드랍 픽업 허용**: 2026-07-10 정책 변경. `dropper_user_id` = 현재 유저 필터링 로직 제거.
- **T2 POI 드랍 반경**: 500m (T1과 동일). `DROP_RADIUS_METERS` 상수로 관리.
- **일련번호 형식**: `serial_prefix`(4자리 대문자) + `serial_number`(6자리 zero-pad). 예: `ABCD000042`. (§3.5의 일련번호 무작위화는 이 형식 위에서 채번 순서만 난수화하는 것으로, 형식 자체는 유지된다.)
- **배지 소프트 삭제 시 미픽업 드랍 즉시 무효화** (2026-08-26/27, 티켓 20260826_016·20260827_004):
  배지가 소프트 삭제(`badges.deleted_at`)되면, 그 배지를 가리키는 아직 안 주워진(`picked_up_at
  IS NULL`) `poi_drops`를 `is_available=false`로 즉시 무효화한다. 이미 픽업된 드랍은 이력
  보존을 위해 건드리지 않는다. 단일 배지 삭제(`api/admin/badges/[id]/route.ts`)와 컬렉션
  비활성화로 인한 연쇄 삭제(`lib/admin/itembook-deactivation.ts`)가 공유 함수
  (`lib/admin/poi-drops.ts`의 `invalidateUnclaimedDrops`)로 동일하게 동작한다. 다른 경로
  (수동 DB 조작 등)로 소프트 삭제된 경우를 위한 안전망으로 `api/cron/poi-cleanup`이 매일
  00:00 UTC에 같은 조건을 재확인해 소각한다.

### 3.14 체크인 배지 타입(`type='checkin'`) — 실데이터 일괄 생성 (2026-07-27)

> 타입 식별자는 2026-08-26(티켓 20260826_004)에 `'poi'` → `'checkin'`으로 개명됐다.
> 아래 본문의 `type='checkin'`은 개명 후 기준이다. 지점 테이블 `poi`는 그대로다.

Phase 16에서 스키마만 추가됐던 `type='checkin'` 배지에 실제 데이터를 채웠다. `poi_categories`의 `transit`(대중교통, 973개), `mountain`(산, 847개) 카테고리 POI 전체(총 1,820개)에 대해 **POI 1개 = 배지 1개**로 1:1 생성했다.

> 2026-08-24 기준 현황: `train_subway`(기차/지하철) 929개, `mountain`(산) 847개는 POI와 배지가
> 1:1로 완전히 일치한다. `transit`(대중교통)에 남은 69개는 출구·노선별 중복·정류장이라 22개만
> 배지가 연결돼 있다.
>
> **2026-09-07([[20260907_1243]]) `transit` 카테고리 자체가 삭제됨** — 그 시점 실측상
> 활성 POI는 16개로 더 줄어 있었고(자동수집 산출은 거의 없이 대부분 방치성 중복이었음),
> 삭제 전 `user_checkin_badge_earns`·드랍·차단·조회 이력을 전수 조회해 연결된 유저 활동이
> 0건임을 확인한 뒤 진행했다. 위에서 이 22개(또는 그 이후 변동분)에 연결됐던 체크인 배지는
> `poi.linked_badge_id` 쪽 트리거 지점이 사라져 이제 실물 체크인으로는 획득할 수 없다 —
> 배지 레코드 자체(`badges` 테이블)는 삭제되지 않았으므로 필요하면 어드민에서 다른 POI에
> 재연결 가능. 삭제 전 스냅샷은 `poi_backup_144`(마이그레이션 144, DB 테이블)에 보관돼 있다.

- **이름**: 배지 이름 = POI 이름 그대로 사용 (동명 POI가 46그룹 존재 — 위치가 다르므로 각각 별도 배지로 생성, 이름 중복 허용).
- **설명**: 자동 생성. mountain → `"{POI명}을(를) 올랐습니다"`, transit → `"{POI명}을(를) 지나갔습니다"` (한글 받침 유무로 을/를 자동 판별).
- **아이콘**: 1,820개 전부 동일 아이콘 사용 — `public/badges/poi/anyway_star.png` (별 모양 "ANYWAY" 로고, 사용자 제공).
- **등급**: 전부 `rarity='common'`.
- **연결**: `poi.linked_badge_id`에 신규 생성된 배지 id를 1:1로 세팅 (다대일 연결 UI는 어드민 `/admin/badges/[id]/poi-links`에서 계속 지원되며, 이번 일괄 생성과는 별개로 이후 개별 POI를 재연결할 수도 있음).
- **반복 획득**: 기존 설계대로 `user_checkin_badge_earns`에 매 통과마다 새 행 적재 (평생 1회 제약 없음).
  **[[20260826_001]]부터 반복 획득(2회차 이상)도 피드·알림에 노출된다** (기존에는 최초 획득만
  피드에 기록되고 반복 획득은 알림에만 고정 문구로 떴다). 문구는 [[20260826_004]]에서
  피드 `'체크인 했어요'` / `'{N}번째 체크인 했어요'`, 알림 `'{지점}에서 {N}번째 체크인 했어요'`로 통일됐다.
  상세 문구·N 산정 기준(badge_id 단위)·묶음 알림 합성 규칙은 `docs/service/prd/notification/PRD.md` §3 참조.
- **재현용 SQL**: `supabase/seed_poi_badges_20260727.sql` (INSERT/UPDATE 전량 기록, service_role 키로 직접 실행됨).

> **2026-09-12 추가([[20260912_1025]])**: `michelin`(미쉐린 가이드 서울 스타 레스토랑, 42곳)도
> 동일 패턴으로 편입됐다 — 이름·설명 자동생성("{POI명}에서 식사했습니다")·`rarity='common'`은
> 동일하고, 지점 카테고리 태깅(`badges.category`, 마이그레이션 113)만 `'michelin'`으로 새로
> 붙는다. 재현용 SQL은 `supabase/migrations/164_michelin_checkin_badges.sql`(실행 완료,
> 42/42/42 확인). **커스텀 배지 이미지 42개도 생성 완료**됐다 — Figma(fileKey
> `UXcBEgFagmO5ARwH5F0mMW`, node `15:127`, 텍스트 레이어 `15:113` 'POI') 디자인을 배경
> SVG로 조립해 `jam-web/scripts/badge-image-gen/configs/michelin-poi-badge.config.js`를 신규
> 작성하고 `generate.js`로 42개를 렌더링했다(다른 POI 배지와 달리 지하철역·산과 동일하게
> 배지별로 서로 다른 이미지를 쓰는 방식). 이미지가 프로덕션(`j-a-m.app`)에 배포된 것을
> 확인한 뒤 `supabase/seed/update_michelin-poi-badge_images.sql`로 `image_url`을
> 42/42 갱신했고, POI 42곳의 활성화(`is_active=true`)도
> `supabase/migrations/165_michelin_poi_activate.sql` 실행으로 완료했다.

**POI 매칭 반경 — 카테고리별 기준값 (2026-09-12 기준)**

`src/lib/poi/radius-policy.ts`의 `EXACT_MATCH_RADIUS_BY_CATEGORY`가 최종값을 강제한다
(호출부가 다른 값을 넘겨도 덮어쓴다).

| 카테고리 | 기본 반경 |
|---|---|
| `mountain` (산) | **150m** ← 2026-08-11 50m에서 상향 |
| `train_subway` (기차/지하철) | **50m** ← 2026-08-24 `transit`에서 분리, 같은 값 유지 |
| `michelin` (미슐랭) | **50m** ← 2026-09-12 신설, 매장 단위 좌표라 지하철역과 동일 |
| 기타 카테고리 | POI별 개별 설정 (기본 500m) |

> `transit`(대중교통) 행은 2026-09-07([[20260907_1243]]) 카테고리 자체가 삭제되며 함께
> 제거됨(`radius-policy.ts`의 해당 항목도 코드에서 삭제) — 더 이상 존재하지 않는다.

> **분리 배경(2026-08-24, [[20260824_023]])**: `transit`에 지하철·기차역과 버스정류장·출구·
> 자전거대여소가 섞여 있어, 역에만 JAM METRO 디자인 배지를 적용하기 위해 이름이 '역'으로
> 끝나는 929개를 `train_subway`로 분리했다(tier 1 = 역 929개 / tier 2 = 그 외 69개로 경계가
> 정확히 일치). **새 카테고리를 만들 때 이 표에 반경을 등록하지 않으면 기본값 500m가 적용되어
> 2026-08-11 오탐 인시던트가 재발한다.**

> **상향 배경**: 산 정상부는 GPS drift가 크고 단일 좌표(정상)로만 표현되어 루트가 정상 인근을 지나도 50m 반경 안에 들어오지 않는 경우가 많았음. 2026-08-11에 `mountain` 카테고리 847개 POI(`radius_meters=50`)를 150m로 일괄 업데이트. 나머지 6개(이미 500m)는 그대로 유지.

### 3.15 종목별 드랍 가중치 — 걷기 계수 0.4 (2026-08-08, 옛 드랍엔진 v2의 규칙 — 코드 삭제됨)

> 아래는 옛 엔진의 기록이다. `constants.ts`·`rollBonusDrop`·`getActivityDropWeight`는 2026-10-22(티켓 20261022_0938)에 지웠고, JAM 2.0 발급은 걷기 가중을 쓰지 않는다(§3.0 「동기화 경로에서 없어진 규칙」).

> 배경: 걷기는 다른 종목 대비 MET(운동강도)가 낮아 활동당 아이템 드랍 기대값을 낮출 필요가 있어 도입. 상세: `docs/tickets/p2-normal/20260808_001_Content_걷기배지체계-v4-전면개편.md`.

옛 `lib/drop-engine/constants.ts`(2026-10-22에 지움)에 `ACTIVITY_TYPE_DROP_WEIGHT`(walking: 0.4) + `DEFAULT_ACTIVITY_DROP_WEIGHT`(그 외 1.0) 추가. `getActivityDropWeight(act)`는 걷기이면서 축1 게이트(§2.10)를 통과한 활동에만 0.4를 반환.

- **확정 1개 드랍(§3.1)에는 가중치 미적용** — "활동 1건 = 최소 1개 확정" 원칙은 걷기에도 그대로 유지. 가중치는 `rollBonusDrop(policy, intense, rand, activityWeight=1.0)`의 4번째 파라미터로만 적용되어 **보너스(2번째) 드랍 확률**만 낮춘다. `dropCount = 1 + (rollBonusDrop(...) ? 1 : 0)`에서 `1`은 가중치 무관.
- `activityWeight` 기본값 1.0으로 기존 호출부(걷기 외 종목) 하위호환 유지.
- **DB 스키마 변경 수반**: `user_drop_state.common_streak`(rare+ pity 카운터, §3.6)가 걷기 활동으로 인해 0.4 같은 소수 단위로 증가하게 되어, 기존 INTEGER 컬럼에서는 매 upsert마다 반올림(0.4→0)되어 걷기의 pity 기여가 사라지는 문제가 있었다. `076_walking_badges_v4.sql`과 별도로 `077_common_streak_numeric.sql`에서 `NUMERIC(8,2)`로 확장(TS 타입 `number`는 변경 불필요).

### 3.16 아이템북 완성 판정 — 하나의 규칙 (2026-08-25 티켓 20260825_025, 2026-10-17 통일 티켓 20261016_2340 2회)

> 20260825_025의 「삭제 배지도 분모에 고정」 정책은 2026-10-17 통일(티켓 20261016_2340 2회, 사용자 승인)로 **뒤집혔다.**
> 통일 기준은 실제로 완성 기록을 남기는 DB 함수(`slot_item_into_book` 179, `slot_item_into_book_tiered` 222)다.

**통일 규칙** — 판정은 `jam-web/src/lib/itembook/completion-basis.ts`의 `computeBookCompletion` 한 곳이 정한다.

- **분모 배지**: 컬렉션 소속 배지 중 **소프트 삭제(`deleted_at`)가 아닌** 배지, 종류는 `item`+`checkin`(`COMPLETION_BADGE_TYPES`)이다.
  삭제된 배지는 분모와 분자 어디에도 들지 않는다. 그 배지를 갖지 못한 유저가 컬렉션을 영구히 완성하지 못하는 일이 없어진다.
- **드랍 제외 배지는 분모에서 뺀다**: 소속 배지에서 `drop_excluded = true`를 뺀 id 집합이다(`buildBadgeIdsOfBook` 재사용 —
  드랍 엔진은 이 분모 함수만 공유하고 드랍 선정 로직은 따로다). 제외 배지를 장착해도 분자에 세지 않아 조기 완성되지 않는다.
- **예외 — 등록 배지가 전부 드랍 제외**: 제외를 뺀 분모가 0이 되는 컬렉션(등록 배지는 1개 이상)은 등록 배지 전체(소프트 삭제 제외)를
  분모로 센다. 등록 배지가 0개인 컬렉션은 완성이 아니다.
- **분자는 컬렉션별**이다: 그 컬렉션의 슬롯(`user_item_book_slots`)과 그 컬렉션 소속 체크인 배지의 획득 이력만 센다. 배지의 컬렉션이 장착 뒤에
  바뀌어도 다른 컬렉션 분자에 들지 않는다. 집합은 `buildFilledByBook`이 만들고 `filledByBook` 옵션으로 넘긴다. 분자는 분모와의 교집합 크기다.
- **`tier_mode` 컬렉션**(`item_books.tier_mode`)은 등급(`rarity`)마다 따로 센다: 분모는 그 등급의 «이름 수», 분자는 그 등급에서 채운 «이름 수»이고
  그 등급이 전부 드랍 제외이면 제외 없이 센다(222와 같음). 컬렉션 등급은 저장하지 않고 채운 배지의 등급에서 읽는다.
- **완성 표시**(화면·API): 옛 완성 기록(`user_item_book_completions`)이 있거나 계산상 완성이면 완성이다(`isBookCompleted`). 장착을 풀어도
  기록이 남으므로 기록이 있으면 완성으로 본다.
- **소비처**: 보정(`checker.ts`), 완성 가능 소식(`completable.ts`), 화면 3곳(`badges/page.tsx`, `collections/[id]/page.tsx`,
  `[username]/collections/page.tsx`), API 2곳(`api/itembooks/route.ts`, `api/users/[username]/itembooks/route.ts`),
  투데이(`today/status.ts`·`exposure.ts`·`cards.ts`), 알림 배치(`notifications/batch/collections.ts`)가 모두 이 함수를 부른다.
  모듈 밖에서 분모·분자를 직접 세지 않음은 `__tests__/completion-single-source.test.ts`가 검색으로 고정하고, 코드와 DB 함수의 결과 일치는
  같은 사례표(`__tests__/fixtures/completion-parity-cases.json`, `supabase/tests/222_completion_parity.test.sql`)로 고정한다.
- **이력 유지 원칙(§2.8/§3.7.1, 20260823_004)과의 구분**: 004는 유저 개별 이력(이미 보유한 것)을 삭제 필터로 재해석해 유실시키지 않는다는
  원칙이고, 이 절은 컬렉션 완성 기준선의 규칙이다. 이미 남은 완성 기록은 지우지 않는다.
- **영향 실측(2026-10-17, 공용 DB 읽기 전용)**: 이 규칙으로 바꿔도 완성 여부가 달라지는 유저는 없었다(기존 장착 96건 중 분모를 다 채운 곳은 이미
  완성 기록이 있는 2곳뿐, 컬렉션에 속한 체크인 배지 0개).

#### 3.16-1 완성 판정 두 경로의 분모·분자 기준 비교 (2026-09-26, 티켓 20260924_0937)

완성 판정은 장착 순간의 RPC(`slot_item_into_book`, mig/179)와 동기화 때 도는 보정 함수(`checkItemBookCompletion`,
`lib/itembook/checker.ts`) 두 경로가 있다. 분자는 두 경로 모두 **그 컬렉션에 장착된 슬롯의 배지**만 센다. 표시 쪽 `findCompletableItemBooks`(`lib/itembook/completable.ts`)도
같은 기준으로 센다.

| 항목 | 장착 RPC (mig/179) | 보정 함수 (`checker.ts`) |
|---|---|---|
| 분모 | `item_book_id = 대상 북`, 소프트 삭제 제외, `drop_excluded = false` (0개면 제외 무관 전체) | 북 소속 `item`·`checkin` 배지, 소프트 삭제 제외, `drop_excluded` 제외 (0개면 등록 배지 전체) — 2026-10-17 통일 |
| 분자 | `s.item_book_id = 대상 북` 슬롯 중 `b.item_book_id = 대상 북`인 배지 (중복 제거) | 북별 채운 집합(`filledByBook`)과 분모의 교집합. 슬롯은 `s.item_book_id`의 북에만, checkin 획득 이력은 배지가 속한 북에만 넣는다 |
| 배지 컬렉션이 A→B로 바뀐 뒤 | A에 장착된 X는 B 분자에 들지 않는다 | 같음 (이 티켓 이전에는 X가 B 분자에 들어 B가 잘못 완성될 수 있었다) |
| checkin 배지 | 슬롯 대상 아님 | 획득 이력이 1회 이상이면 채움 |
| 완성 기록 | 최초 삽입 때만 JAM 포인트 지급. 보상 배지는 주지 않는다(장착 라우트가 응답 뒤 `runSlotRewardIssue`로 발급) | 새 완성은 기록만 upsert하고, 완성 기록이 이미 있는 컬렉션도 보상 배지가 없으면 `issueItemBookRewardBadges`로 따라잡아 발급한다. JAM 포인트는 주지 않는다. 보상 배지를 새로 넣을 때만 그 배지의 `point_reward`를 `badge_point_reward`로 준다(이미 보유·23505는 없음, 티켓 20261019_1314 2회) |
| 소프트 삭제 배지 | 분모·분자에서 제외 | 분모·분자에서 제외 (2026-10-17 통일, 티켓 20261016_2340 2회가 티켓 20260921_1114를 닫는다) |

`computeBookCompletion`의 `filledByBook` 옵션이 북별 분자 계산을 맡는다. 북별 집합은 순수 함수 `buildFilledByBook`
(`lib/itembook/filled-by-book.ts`)이 만든다(티켓 20260926_1344). 2026-10-17 통일(티켓 20261016_2340 2회-나)로 화면·API·투데이·알림 배치의
호출부도 모두 `filledByBook`을 넘기고, `filledBadgeIds` 하나를 모든 북에 공통으로 쓰는 방식은 호출부에서 없앴다(옵션이 없을 때의 기본 동작만 남아 있다).
`completable.ts`의 잔여 칸 계산(`remaining`)도 그 북의 집합을 기준으로 한다.

### 3.17 POI 활성화 상태(`poi.is_active`)와 판정 로직 연동 (2026-08-30, 티켓 20260830_1620)

> `poi.is_active`는 20260830_1619에서 어드민 전용 노출 토글로 먼저 추가됐고, 이 티켓에서
> 실제 드랍·체크인·매칭 로직에 연동됐다.

- **`false`로 꺼진(운영 종료) POI는 "앞으로의" 신규 판정에서만 제외된다** — 이미 발급된 배지,
  이미 놓인 드랍(유저 드랍·앰비언트 드랍 모두)에는 소급 적용하지 않는다.
- **필터가 적용되는 지점**:
  - `src/lib/poi/matcher.ts`(`matchPoisForActivity`) — 체크인 배지 판정의 유일한 매칭 경로
    (§3.14). 스트라바 싱크는 신규 활동만 재처리하므로 과거 이력에는 영향 없음.
  - `src/app/api/drops/route.ts` GET — 지도·목록 T1 POI 노출, POST — 드랍 생성 시 서버측
    재검증(캐시된 poi_id로 요청해도 `poi_not_found`로 거부).
  - `src/app/api/checkin-badges/route.ts` — 지도의 체크인 배지 마커 노출.
  - `src/lib/ambient-drop/index.ts`(`runAmbientDropBatch`) — 시스템이 새로 배치할 후보 POI.
- **필터를 적용하지 않은 지점(의도적)**:
  - `src/app/api/drops/[dropId]/pickup/route.ts` — **이미 놓인 드랍의 픽업은 "신규 판정"이
    아니라 기존 거래를 완결하는 행위**라 그대로 허용한다. POI가 나중에 비활성화돼도 그 전에
    놓인 드랍이 영구히 못 줍는 상태로 묶이지 않게 하기 위함.
  - `src/lib/notifications/batch/dropSpot.ts`(#18 드랍 지점 알림) — 기존 활성 드랍(`is_available`)
    을 대상으로 하는 열람 알림이라 픽업 정책과 동일하게 유지.
  - `src/app/(main)/badges/page.tsx` 체크인 탭 — 유저가 **이미 획득한** 체크인 배지만 표시하는
    이력 화면이라 무관.
  - `src/app/(main)/badges/[id]/page.tsx`의 **획득 이력**(`earned.poi`/`checkinEarns[i].poi`)도
    이력이라 무관. 단, 같은 파일에서 **미획득** 체크인 배지의 "여기로 가보세요" 안내(`PoiMapButton`)용
    `linked_badge_id` 조회는 필터를 적용한다(운영 종료 지점을 안내하면 안 되므로).
- **유저 노출 정책(지도/목록)**: 완전히 숨김으로 결정. "운영 종료" 배지 표시 등 대안은 채택하지
  않았다 — 스펙 미정 상태에서 가장 단순하고 사고 위험이 적은 기본안을 택함(추후 변경 가능).

### 3.18 유효기간(`valid_from`/`valid_until`)은 배지 활성/비활성 조건 (2026-09-12, 티켓 20260912_1121)

- **정의**: `badges.valid_from`/`valid_until`은 "이 배지가 지금 활성 상태인가"를 판정하는
  조건이다. `NULL`은 해당 방향으로 제한 없음을 의미한다(예: `valid_from`이 NULL이면
  시작 시점 제한 없음).
- **적용 지점 (병렬 필터, 동일 패턴)**:
  - **발급 자격 심사**: `src/lib/badge-engine/index.ts`(활동 배지 후보 조회),
    `src/lib/badge-engine/usageBadges.ts`(사용량 배지 후보 조회) — `deleted_at IS NULL`과
    함께 `.or('valid_from.is.null,valid_from.lte.${now}')` /
    `.or('valid_until.is.null,valid_until.gte.${now}')`로 필터링해 유효기간 밖의 배지는
    발급 후보에서 제외한다. (기존부터 구현되어 있던 로직 — 이번 티켓에서 "활성/비활성 조건"
    이라는 의미로 재정의만 함.)
  - **체크인 배지 지도 마커 노출**: `src/app/api/checkin-badges/route.ts` — 마커로 보여줄
    배지 조회 쿼리에 동일한 유효기간 필터를 추가해, 유효기간이 지난 체크인 배지는 마커에서
    사라진다.
  - **POI 매칭 발급 경로** (티켓 20260930_0015): 체크인 배지는 배지 엔진이 아니라 POI 매칭으로
    발급되므로 위 두 지점과 별개로 공개 기간을 건다. 판정은 한 함수
    `isActivityWithinBadgeWindow`(`src/lib/poi/checkin-window.ts`)가 맡고, 두 곳이 같이 쓴다.
    20260912_1121 시점에는 이 경로에 기간 필터가 없어 기간 밖에도 발급됐다.
    - **동기화**: `src/lib/strava/sync.ts`의 POI 연결 배지 조회(`valid_from`·`valid_until`을 함께
      읽는다) — 체크인 최초 획득과 반복 획득 모두 `record_checkin_earn` 앞에서 기간 밖이면
      건너뛴다(티켓 20261018_1814).
    - **어드민 시뮬레이터**: `src/app/api/admin/simulate/route.ts`의 POI 연결 배지 조회 — 기간 밖
      배지는 획득 예정(`badgesEarned`)에 넣지 않고 `dryRun=false`여도 기록하지 않는다.
      체크인이 아닌 타입의 POI 연결 배지는 동기화와 같이 건너뛴다(획득 예정에 넣지 않고 어떤 표에도
      기록하지 않는다. 장소 매칭 `poisMatched`는 그대로 보인다. 티켓 20261026_1053).
    - **기준 시각은 «지금»이 아니라 활동 시작 시각**이다(위 두 지점과 다르다). 기간 안에 달린
      활동은 기간이 끝난 뒤 동기화해도 인정되고, 경계 시각은 기간에 포함한다. 시뮬레이터는
      가상 활동의 시작 시각(반복 횟수를 줘도 입력한 시작 시각)을 쓴다.
- **`show_on_map`(§3.17에서 언급, 마이그레이션 166, 티켓 20260912_1053)과의 관계 — 병행(AND)
  조건, 대체 아님**: 체크인 배지 지도 마커는 `show_on_map=true` **AND** 유효기간 내일 때만
  노출된다. `show_on_map`은 "유효기간과 무관하게 관리자가 임의로 마커 노출을 껐다 켰다"하는
  별도 용도(운영 목적의 수동 스위치)로 설계되었으므로, 유효기간이 이를 대체하지 않는다.
  - 유효기간이 지남 → 마커 숨김 (show_on_map 값과 무관)
  - `show_on_map=false` → 마커 숨김 (유효기간과 무관)
  - 유효기간 내 AND `show_on_map=true` → 마커 노출
- **영향 범위**: 마이페이지 배지 이력(이미 획득한 배지 표시)에는 적용하지 않는다. 이미 받은 배지에는
  기한이 없고, 공개 기간은 «새로 받을 수 있는 기간»이다. 그래서 위 적용 지점 전부에 걸린다: 발급 자격 심사
  (활동 배지·사용량 배지 후보 조회), 체크인 배지의 POI 매칭 발급(동기화와 어드민 시뮬레이터), 체크인 배지
  지도 마커 노출. (티켓 20261026_1054: 예전에는 «지도 마커 노출 로직에만 적용되는 조건»이라고 적혀 있었으나
  POI 매칭 발급 경로에도 기간이 걸리게 되어(티켓 20260930_0015) 같은 절의 적용 지점과 어긋나 있었다.)

## 4. 두 엔진의 게이미피케이션 역할 분담

```
          장기 (mastery)                    단기 (session reward)
  ┌─────────────────────────┐      ┌─────────────────────────────┐
  │ 액티비티배지              │      │ 아이템배지                    │
  │ - 조건 공개, 목표 지향     │      │ - 무엇이 나올지 모름, 서프라이즈 │
  │ - 티어 성장 = 실력 성장    │      │ - 트라이브 서사 몰입 + 수집       │
  │ - 발급 = 성취의 인증       │      │ - 컬렉션 완성 = 중기 목표      │
  └─────────────────────────┘      └─────────────────────────────┘
         "내가 해냈다"                     "오늘은 뭐가 나왔지?"
```

- 액티비티배지의 홍수 방지·첫싱크 게이트 = **성취 인플레이션 방지**.
- 아이템배지의 확정 1개 + 변동 희귀도 = **모든 활동에 대한 인정 + 기대감**.
- 두 엔진 모두 활동 자체의 내적 가치를 침식하지 않도록 설계 (informational reward 원칙).

---

## 5. 운영 문서·코드 맵

```
[운영 문서 — 단일 진실 원천]
docs/service/badge-engine/BADGE_ENGINE_UNIFIED.md ← 이 문서. 발급·드랍 로직 전체
docs/service/content/ACTIVITY_BADGES.md          액티비티배지 115종 전체 목록·조건·설명
docs/service/content/ITEMBOOKS.xlsx              아이템배지 ~900종 목록 + '트라이브 인접' 시트
docs/service/content/COMBINE_RECIPES.md          믹스 판정 정책 · 레시피 카탈로그 현황
docs/service/content/TRIBES.md                  트라이브 10종 개요·컬렉션 매핑·인접 그래프
docs/service/content/POI.md                      지점(POI) 컨텐츠 (스텁)

[코드]
src/lib/badge-engine/index.ts             액티비티배지 엔진 (구현)
src/lib/badge-engine/activityFilters.ts   요일·시간대·주경계 등 순수 필터 헬퍼 — §2.13
                                          + 휴식(활동 공백) 판정 evaluateRestConditions() — §2.16
src/lib/badge-engine/badgeKind.ts         배지 종류 3분기(등급형·레벨형·반복형) — §2.14
src/lib/badge-engine/crossGate.ts         2단 교차 게이트 판정 — §2.15
src/lib/badge-engine/conditionRegistry.ts 조건 필드 메타 단일 출처 + fail-closed — §2.3-0
src/lib/badge-engine/repeatOccurrences.ts 회차 계산(CONSUMED_REPEAT_KEYS) + 기간 단위 회차
                                          판정(isPeriodDrivenRepeatCondition) — §2.14
src/lib/badge-engine/conditionAxes.ts     조건 축 분류(PER_ACTIVITY_KEYS 등) 단일 출처 — §2.13-1
src/lib/badge-engine/badgeProgress.ts     진행 계산 계층(표시 전용, 발급 판정과 분리) — §2.13
src/lib/badge-engine/metricLabels.ts      배지 지표 라벨·단위 배치 조회 — §2.13
src/lib/badge-engine/reevaluateCatalog.ts 카탈로그 시딩 후 일괄 재평가 조립(메인 엔진 + JAM! 행동 지표 + 사용량 지표 6종) — §2.17
src/app/api/admin/badges/reevaluate-all/route.ts  위 재평가 어드민 라우트 — §2.17
src/lib/drop-engine/syncIssue*.ts           아이템 배지 발급(JAM 2.0) — §3.0. 옛 index.ts(v1·v2 엔진)는 2026-10-22에 지움
src/lib/ambient-drop/                     앰비언트(시스템) POI 드랍 엔진 — §3.12
src/lib/strava/sync.ts                    싱크 파이프라인 (두 엔진 호출). 계열 진행 스냅샷 갱신은 2026-10-22에 지움 — §2.13
src/lib/abusing/                          어뷰징 정책·GPS 조작 감지·장소 블록·로그 (공용). 옛 섀도우밴 모듈은 6-4 2회에서 지움
supabase/migrations/033_reseed_activity_badges_v3.sql   액티비티배지 시드
supabase/migrations/044_ambient_poi_drop.sql            앰비언트 드랍 최초 스키마 — §3.12
supabase/migrations/100_remove_ambient_drop.sql         앰비언트 드랍 제거(2026-08-25) — §3.12
supabase/migrations/104_ambient_drop_reintroduce.sql    앰비언트 드랍 재도입(2026-08-26) — §3.12
supabase/migrations/137_ambient_drop_schedule_hour.sql  예약 배포 시각 어드민 설정(2026-09-06) — §3.12
supabase/migrations/137_ambient_drop_schedule_hour.sql  예약 배포 시각(KST) 어드민 설정 — §3.12
supabase/migrations/209_ambient_drop_schedules.sql       앰비언트 드랍 날짜 예약 저장소(2026-10-01) — §3.12
supabase/migrations/076_walking_badges_v4.sql           걷기 신규 배지 32종 — §2.10
supabase/migrations/077_common_streak_numeric.sql       common_streak NUMERIC 확장 — §3.15
supabase/migrations/128_user_family_progress_consistency_trigger.sql   진행 스냅샷 테이블(코드가 쓰지 않음. 정리 SQL 273 작성됨, 출시 뒤 실행 대기) + 계열 정합성 트리거 — §2.13
supabase/migrations/140_condition_keys_v5_extension.sql  조건 키 3종 CHECK 개방(누적 이동시간·월간 횟수·개인기록 지표) — §2.3
supabase/migrations/141_backfill_cadence_normalization.sql  케이던스 ×2 재정규화 백필(러닝·트레일러닝) — §2.1-1
```
