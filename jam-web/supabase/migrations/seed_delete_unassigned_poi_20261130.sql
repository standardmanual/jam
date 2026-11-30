-- 티켓 20261130_1354: 어드민 > 체크인 > 체크인 장소의 «미분류(거부됨)» 카테고리(`poi.category = 'unassigned'`) 30곳 삭제
--
-- 배경: 검토 큐에서 거부된 장소는 `unassigned` 카테고리로 옮겨져 지도에서 숨겨진 채 남는다(마이그레이션 143).
-- 2026-11-30 사용자 지시("어드민 > 체크인 > 체크인 장소중 미분류 카테고리의 30곳을 모두 삭제해")로 그 30곳을 지운다.
--
-- 실행 전 측정(2026-11-30, jam-prod): 대상 30곳(카테고리 라벨 «미분류»로 잡아도 30곳으로 같다).
-- 이 장소를 참조하는 행의 수와 삭제 동작:
--   user_activity_badges.triggered_by_poi_id  0건 (NO ACTION — 있으면 삭제가 막힌다)
--   user_checkin_badge_earns.poi_id           0건 (CASCADE)  → 유저가 받은 체크인 배지는 영향이 없다
--   poi_blocks.poi_id                         0건 (CASCADE)
--   poi_drops.poi_id                         37건 (CASCADE)  → 전부 만료·종료된 옛 드랍(2026-08-28~09-07, is_available=false). 5건은 줍기 완료 기록이다
--   poi_views.poi_id                          3건 (CASCADE)
--   custody_events.poi_id                    36건 (SET NULL) → 이력 행은 남고 장소 칸만 비게 된다
--   inventory_items.drop_id                   1건 (NO ACTION — 드라이런에서 삭제가 막혀 드러남) → 이미 파기된(destroyed_at) 아이템 1건이고
--     인벤토리·슬롯에 속하지 않는다. 지우기 전에 이 행의 drop_id만 NULL로 비운다(drop_id는 NULL 허용). 아이템 행은 지우지 않는다.
-- 드랍이 가리키던 인벤토리 아이템 행은 지우지 않는다(드랍 행만 사라진다).
--
-- 백업: 지우기 전 원본 행을 아래 표 4개에 그대로 남긴다(RLS 켜서 외부 접근 차단).
--   poi_unassigned_backup_20261130, poi_drops_unassigned_backup_20261130,
--   poi_views_unassigned_backup_20261130, custody_events_poi_unassigned_backup_20261130(id, poi_id),
--   inventory_items_drop_unassigned_backup_20261130(id, drop_id)
--
-- 실행 가드: 대상이 정확히 30곳일 때만 지운다(아니면 예외로 멈춰 아무것도 지우지 않는다).
-- staging·프로덕션 공용 단일 DB라 즉시 양쪽에 반영된다. 오케스트레이터가 Supabase(jam-prod, project_id ceehnkzdbecxwzxrhhns)에 직접 실행했다.

BEGIN;

CREATE TABLE IF NOT EXISTS public.poi_unassigned_backup_20261130 AS
  SELECT * FROM public.poi WHERE category = 'unassigned';

CREATE TABLE IF NOT EXISTS public.poi_drops_unassigned_backup_20261130 AS
  SELECT * FROM public.poi_drops WHERE poi_id IN (SELECT id FROM public.poi WHERE category = 'unassigned');

CREATE TABLE IF NOT EXISTS public.poi_views_unassigned_backup_20261130 AS
  SELECT * FROM public.poi_views WHERE poi_id IN (SELECT id FROM public.poi WHERE category = 'unassigned');

CREATE TABLE IF NOT EXISTS public.custody_events_poi_unassigned_backup_20261130 AS
  SELECT id, poi_id FROM public.custody_events WHERE poi_id IN (SELECT id FROM public.poi WHERE category = 'unassigned');

CREATE TABLE IF NOT EXISTS public.inventory_items_drop_unassigned_backup_20261130 AS
  SELECT id, drop_id FROM public.inventory_items
  WHERE drop_id IN (SELECT id FROM public.poi_drops WHERE poi_id IN (SELECT id FROM public.poi WHERE category = 'unassigned'));

ALTER TABLE public.inventory_items_drop_unassigned_backup_20261130 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poi_unassigned_backup_20261130 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poi_drops_unassigned_backup_20261130 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poi_views_unassigned_backup_20261130 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custody_events_poi_unassigned_backup_20261130 ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  n integer;
  deleted integer;
BEGIN
  SELECT count(*) INTO n FROM public.poi WHERE category = 'unassigned';
  IF n <> 30 THEN
    RAISE EXCEPTION '삭제 대상이 30곳이 아닙니다(현재 % 곳). 아무것도 지우지 않고 멈춥니다.', n;
  END IF;

  UPDATE public.inventory_items SET drop_id = NULL
  WHERE drop_id IN (SELECT id FROM public.poi_drops WHERE poi_id IN (SELECT id FROM public.poi WHERE category = 'unassigned'));
  GET DIAGNOSTICS deleted = ROW_COUNT;
  IF deleted <> 1 THEN
    RAISE EXCEPTION '드랍 참조를 비운 아이템이 1건이 아닙니다(% 건). 되돌립니다.', deleted;
  END IF;

  DELETE FROM public.poi WHERE category = 'unassigned';
  GET DIAGNOSTICS deleted = ROW_COUNT;
  IF deleted <> 30 THEN
    RAISE EXCEPTION '지운 장소가 30곳이 아닙니다(% 곳). 되돌립니다.', deleted;
  END IF;
END $$;

COMMIT;

-- ── 검증 쿼리 ─────────────────────────────────────────────────────────────
-- SELECT count(*) FROM public.poi WHERE category = 'unassigned';                                  -- 0
-- SELECT count(*) FROM public.poi_unassigned_backup_20261130;                                     -- 30
-- SELECT count(*) FROM public.poi_drops_unassigned_backup_20261130;                               -- 37
-- SELECT count(*) FROM public.poi_views_unassigned_backup_20261130;                               -- 3
-- SELECT count(*) FROM public.custody_events_poi_unassigned_backup_20261130 b
--   JOIN public.custody_events c ON c.id = b.id WHERE c.poi_id IS NULL;                           -- 36

-- ↩️ 롤백 (백업 표에서 그대로 복원. 순서: 장소 → 드랍 → 조회 → 이력 장소 칸)
--    INSERT INTO public.poi SELECT * FROM public.poi_unassigned_backup_20261130;
--    INSERT INTO public.poi_drops SELECT * FROM public.poi_drops_unassigned_backup_20261130;
--    INSERT INTO public.poi_views SELECT * FROM public.poi_views_unassigned_backup_20261130;
--    UPDATE public.custody_events c SET poi_id = b.poi_id
--      FROM public.custody_events_poi_unassigned_backup_20261130 b WHERE c.id = b.id;
--    UPDATE public.inventory_items i SET drop_id = b.drop_id
--      FROM public.inventory_items_drop_unassigned_backup_20261130 b WHERE i.id = b.id;
--    (복원 확인 뒤 백업 표 5개는 DROP TABLE로 정리한다)
