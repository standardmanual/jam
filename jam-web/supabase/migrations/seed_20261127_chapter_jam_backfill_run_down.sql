-- seed_20261127_chapter_jam_backfill_run_down.sql
-- seed_20261127_chapter_jam_backfill_run.sql(기존 유저 챕터 진행값 이관)의 되돌림 (티켓 20261127_1750, C1b)
--
-- 적용 대상: Supabase는 staging·프로덕션 공용 단일 DB라 실행 즉시 프로덕션에 반영된다.
-- 이 파일은 이관 직후에만 쓴다. 이관 뒤 유저가 새로 잼을 받았다면 그 진행값도 이관 전 값으로 돌아간다.
-- 순서를 지킨다. 백업 표(chapter_jam_backfill)를 먼저 비우면 복원 근거가 사라진다.
--   1) user_chapters를 이관 전 값으로 복원한다(updated_at은 복원하지 않는다).
--   2) 이관이 새로 올린 챕터를 chapter_ups에서 지운다.
--   3) 이관이 심은 멱등 키를 chapter_jam_events에서 지운다.
--   4) 백업 표를 비운다.
-- 이관이 올린 챕터에 이미 챕터 보상 지급 기록(chapter_reward_grants)이 있으면 자동으로 되돌리지 않고 멈춘다.
-- 지급한 보상은 SQL로 거두지 않기 때문이다. 이때는 메인 세션이 사용자와 처리 방법을 정한다.
-- 한 트랜잭션이라 중간에 실패하면 전부 취소된다. 이미 비어 있으면 아무것도 바꾸지 않는다(멱등).

BEGIN;

DO $$
DECLARE
  v_blocked INTEGER;
BEGIN
  SELECT count(*) INTO v_blocked
    FROM public.chapter_jam_backfill b
    CROSS JOIN LATERAL unnest(b.promoted_chapters) AS p(chapter_no)
    JOIN public.chapter_reward_grants g
      ON g.user_id = b.user_id AND g.chapter_no = p.chapter_no;

  IF v_blocked > 0 THEN
    RAISE EXCEPTION '이관이 올린 챕터에 보상 지급 기록이 %건 있어 자동으로 되돌리지 않습니다.', v_blocked;
  END IF;
END;
$$;

-- 1) user_chapters 복원
UPDATE public.user_chapters uc
   SET chapter_no = b.before_chapter_no,
       chapter_jam = b.before_chapter_jam,
       capsule_full_count = b.before_capsule_full_count
  FROM public.chapter_jam_backfill b
 WHERE b.user_id = uc.user_id;

-- 2) 이관이 새로 올린 챕터 기록 삭제
DELETE FROM public.chapter_ups cu
 USING public.chapter_jam_backfill b
 CROSS JOIN LATERAL unnest(b.promoted_chapters) AS p(chapter_no)
 WHERE cu.user_id = b.user_id
   AND cu.chapter_no = p.chapter_no;

-- 3) 이관이 심은 멱등 키 삭제
DELETE FROM public.chapter_jam_events e
 USING public.chapter_jam_backfill b
 WHERE e.user_id = b.user_id
   AND e.event_key = ANY (b.seeded_event_keys);

-- 4) 백업 표 비우기(마지막)
DELETE FROM public.chapter_jam_backfill;

COMMIT;
