-- 371_deactivate_capsule_curation_card.sql
-- 없앤 노출 태그를 쓰던 큐레이션 카드 «가득 찬 캡슐에서 나온 것들» 1행을 비활성화한다 (티켓 20261127_1746 C13, 상위 20261127_1720)
--
-- ✅ 2026-11-28 사용자 지시로 코드 머지 직후 실행했다(메인 세션). 활성 카드 126 → 125장.
-- 🚨 (실행 전 안내) 사용자 지시로 코드 머지 직후 실행한다(메인 세션).
--    DB는 staging·프로덕션 공용 단일 DB라 실행하는 순간 프로덕션에 반영된다.
--    실행 순서는 `docs/plan/jam2/12 JAM 2.0 오픈 전후 적용 순서.md` 6.1절의 «캡슐 큐레이션 카드 비활성화(371)» 한 줄이다.
--
-- 배경: 코드가 노출 태그 `capsule_full`·`capsule_nearly_full`·`jam_plenty`·`jam_low`를 더는 만들지 않는다(티켓 20261127_1746).
--   2026-11-28 읽기 전용 실측으로 `today_cards` 130행 중 이 태그를 쓰는 행은 아래 1행뿐이다
--   (`exposure_tags = {capsule_full, capsule_nearly_full}`, 활성). 태그가 사라지면 이 카드는 아무에게도 노출되지 않으므로 비활성화한다.
--   `exposure_tags`에 값 목록 CHECK는 없다.
--
-- 방식: `is_active = false`만 바꾼다. 행은 지우지 않는다(어드민 «비활성화»와 같다, 가역).
--   카드 아이디와 제목을 함께 조건으로 걸어 다른 행을 건드리지 않는다.
-- 다시 실행해도 안전하다(이미 비활성인 행은 `is_active = true` 조건에 걸리지 않는다).
--
-- 적용 전 확인 쿼리(읽기 전용 SELECT):
--   SELECT id, title, is_active, exposure_tags
--     FROM public.today_cards
--    WHERE id = '33f97f0d-ab4f-4171-aa90-c76988f1a023';                                 -- 1행, 제목 «가득 찬 캡슐에서 나온 것들», is_active = true
--   SELECT count(*) AS cards_using_removed_tags
--     FROM public.today_cards
--    WHERE exposure_tags && ARRAY['capsule_full','capsule_nearly_full','jam_plenty','jam_low']::text[]
--      AND is_active = true;                                                           -- 1 (위 카드)
--
-- 적용 후 확인 쿼리(읽기 전용 SELECT):
--   SELECT is_active FROM public.today_cards
--    WHERE id = '33f97f0d-ab4f-4171-aa90-c76988f1a023';                                 -- false (행 수는 그대로 1)
--   SELECT count(*) FROM public.today_cards
--    WHERE exposure_tags && ARRAY['capsule_full','capsule_nearly_full','jam_plenty','jam_low']::text[]
--      AND is_active = true;                                                           -- 0

UPDATE public.today_cards
   SET is_active = false
 WHERE id = '33f97f0d-ab4f-4171-aa90-c76988f1a023'
   AND title = '가득 찬 캡슐에서 나온 것들'
   AND is_active = true;

-- 되돌림 SQL
-- 짝 파일 `371_deactivate_capsule_curation_card_down.sql`을 쓴다. 같은 1행의 `is_active`를 true로 되돌린다.
