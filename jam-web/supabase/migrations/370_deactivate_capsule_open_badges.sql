-- 370_deactivate_capsule_open_badges.sql
-- «캡슐 연 횟수»를 조건으로 하는 J8-1 «봉투 속 한 장» 계열 배지 5종을 비활성화한다 (티켓 20261127_1744 C11b, 상위 20261127_1720)
--
-- ✅ 2026-11-28 22:00(KST) 사용자 지시로 전환 배포 전에 실행했다(메인 세션). 아래 «🚨» 안내는 실행 전 판단 근거로 남긴다.
-- 🚨 (실행 전 안내) 전환 배포 때 메인 세션이 실행한다. 지금 실행하지 않는다.
--    DB는 staging·프로덕션 공용 단일 DB라 실행하는 순간 프로덕션에 반영된다. 캡슐이 폐지되기 전에는
--    이 배지의 조건(캡슐 연 횟수)이 아직 쌓이므로, 전환 배포와 같은 배포 창에서 실행해 신규 발급과 노출을 함께 막는다.
--    실행 순서는 `docs/plan/jam2/12 JAM 2.0 오픈 전후 적용 순서.md` 6.1절의 «J8-1 비활성화(370)» 한 줄이다.
--
-- 비활성화 방식: 어드민 «비활성화»와 같은 소프트 삭제 `deleted_at = now()`다
--   (`app/api/admin/badges/[id]/route.ts` PATCH `active:false`, 가역). 행은 지우지 않는다.
--   신규 발급과 노출만 막고, 이미 받은 이력(`user_activity_badges`)은 건드리지 않는다
--   (`BADGE_ENGINE_UNIFIED.md` «소프트 삭제와 보유 이력의 관계»).
--
-- 대상(2026-11-28 읽기 전용 실측): `type = 'activity'`, `family_key = 'jam:J8-1'`(이름 «봉투 속 한 장», level 1~5,
--   조건 `capsule_open_count` 5·20·50·100·200회) 5행. 모두 `deleted_at IS NULL`, `is_hidden = false`.
--   보유자는 `user_activity_badges` 기준 1단계 1명, 2~5단계 0명. 이 조건을 쓰는 미션은 0개라 미션 SQL은 없다.
--
-- 이 SQL은 `badges.deleted_at`만 바꾼다. 다른 표·열·계열은 바꾸지 않는다.
-- 다시 실행해도 안전하다(이미 비활성인 행은 `deleted_at IS NULL` 조건에 걸리지 않아 원래 비활성화 시각을 덮어쓰지 않는다).
--
-- 적용 전 확인 쿼리(읽기 전용 SELECT):
--   SELECT count(*) AS targets
--     FROM public.badges
--    WHERE type = 'activity' AND family_key = 'jam:J8-1'
--      AND condition_json ? 'capsule_open_count' AND deleted_at IS NULL;                                -- 5
--   SELECT count(*) AS holder_rows
--     FROM public.user_activity_badges uab
--     JOIN public.badges b ON b.id = uab.badge_id
--    WHERE b.type = 'activity' AND b.family_key = 'jam:J8-1'
--      AND b.condition_json ? 'capsule_open_count';                                                      -- 적용 전 값을 적어 둔다(2026-11-28 실측: 1명분)
--   SELECT count(*) AS mission_refs
--     FROM public.missions
--    WHERE condition_json::text LIKE '%"capsule_open_count"%';                                           -- 0 (중첩 조건도 잡으려고 글자로 찾는다)
--
-- 적용 후 확인 쿼리(읽기 전용 SELECT):
--   SELECT count(*) FROM public.badges
--    WHERE type = 'activity' AND family_key = 'jam:J8-1'
--      AND condition_json ? 'capsule_open_count';                                                        -- 5 (행 수 그대로, 삭제 0)
--   SELECT count(*) FROM public.badges
--    WHERE type = 'activity' AND family_key = 'jam:J8-1'
--      AND condition_json ? 'capsule_open_count' AND deleted_at IS NOT NULL;                             -- 5
--   holder_rows 쿼리를 다시 실행 → 적용 전과 같은 값(보유 이력 유지)

UPDATE public.badges
   SET deleted_at = now()
 WHERE type = 'activity'
   AND family_key = 'jam:J8-1'
   AND condition_json ? 'capsule_open_count'
   AND deleted_at IS NULL;

-- 되돌림 SQL
-- 짝 파일 `370_deactivate_capsule_open_badges_down.sql`을 쓴다. 같은 5행의 `deleted_at`을 NULL로 되돌린다.
