-- 371_deactivate_capsule_curation_card_down.sql
-- 371이 끈 큐레이션 카드 «가득 찬 캡슐에서 나온 것들» 1행을 다시 켠다 (티켓 20261127_1746 C13)
--
-- 주의: 코드가 옛 태그(`capsule_full`·`capsule_nearly_full`)를 더는 만들지 않으므로, 다시 켜도 이 카드는 노출되지 않는다.
--   코드를 되돌리는 경우에만 함께 쓴다.
-- 한계: `is_active`에 «371이 껐다»는 표식이 없어, 371 적용 뒤 사람이 따로 끈 경우와 구분할 수 없다.
--   실측(2026-11-28)으로 이 카드는 켜져 있었으므로 켜는 것이 371 이전 상태와 같다.
-- 다시 실행해도 안전하다(이미 켜진 행은 `is_active = false` 조건에 걸리지 않는다).
-- 되돌린 뒤 확인(읽기 전용): `SELECT is_active FROM public.today_cards WHERE id = '33f97f0d-ab4f-4171-aa90-c76988f1a023';` → true

UPDATE public.today_cards
   SET is_active = true
 WHERE id = '33f97f0d-ab4f-4171-aa90-c76988f1a023'
   AND title = '가득 찬 캡슐에서 나온 것들'
   AND is_active = false;
