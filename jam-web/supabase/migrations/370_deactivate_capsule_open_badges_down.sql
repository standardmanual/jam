-- 370_deactivate_capsule_open_badges_down.sql
-- 370이 끈 J8-1 «봉투 속 한 장» 계열 5종을 다시 켠다 (티켓 20261127_1744 C11b)
--
-- `family_key = 'jam:J8-1'`이고 조건이 `capsule_open_count`인 행의 `deleted_at`을 NULL로 되돌린다.
-- 어드민 «활성화»(PATCH `active:true`)와 같은 결과다. 보유 이력(`user_activity_badges`)은 370도 건드리지 않았으므로 여기서도 건드리지 않는다.
--
-- 한계: `deleted_at`에 «이 SQL이 만든 시각»이라는 표식이 없어, 370 적용 뒤에 사람이 어드민에서 이 계열을 따로 끈 경우와 구분할 수 없다.
--   실측(2026-11-28)으로 5행이 모두 켜져 있었으므로 이 5행을 전부 켜는 것이 370 이전 상태와 같다.
--   370을 적용한 뒤 시간이 지나 되돌릴 때는 먼저 아래 읽기 쿼리로 `deleted_at` 시각이 5행 모두 같은 때(370 실행 시각)인지 본다.
--     SELECT level, deleted_at FROM public.badges
--      WHERE type = 'activity' AND family_key = 'jam:J8-1' AND condition_json ? 'capsule_open_count' ORDER BY level;
--
-- 다시 실행해도 안전하다(이미 켜진 행은 `deleted_at IS NOT NULL` 조건에 걸리지 않는다).
-- 되돌린 뒤 확인(읽기 전용): `deleted_at IS NULL`인 대상 행이 5.

UPDATE public.badges
   SET deleted_at = NULL
 WHERE type = 'activity'
   AND family_key = 'jam:J8-1'
   AND condition_json ? 'capsule_open_count'
   AND deleted_at IS NOT NULL;
