-- seed_20261127_chapter_jam_backfill_run.sql
-- 기존 유저의 이번 챕터 진행값을 원장 기준으로 이관한다 (티켓 20261127_1750, C1b)
--
-- 적용 대상: Supabase는 staging·프로덕션 공용 단일 DB라 실행 즉시 프로덕션에 반영된다.
-- 이 파일은 «쓰기 모드»라서 아래 조건을 모두 채운 뒤에만 메인 세션이 실행한다. 조건 없이 실행하지 않는다.
--   1. 대조 모드(`SELECT public.chapter_jam_backfill_chunk(200, FALSE);`)로 만든 대조표를 사용자에게 보고하고 진행 확인을 받았다.
--   2. 동기화가 멈춘 배포 창이다(이관 계산과 새 잼 적립이 겹치면 같은 잼이 두 번 쌓일 수 있다).
--   3. 되돌림 SQL(seed_20261127_chapter_jam_backfill_run_down.sql)을 롤백 트랜잭션으로 실측해 사용자에게 보고했다.
-- 실행 순서와 확인 항목은 docs/plan/jam2/12 JAM 2.0 오픈 전후 적용 순서.md 6.1.1절이 정본이다.
--
-- 함수는 367_chapter_jam_backfill_prepare.sql에 있다. 이미 이관한 유저는 대상에서 빠지므로 다시 실행해도 같은 결과다(멱등).
-- 이 파일은 chapter_jam_backfill_chunk(200, TRUE)를 remaining이 0이 될 때까지 반복해 부른다.
-- 반복 횟수 상한을 두어 함수가 진전 없이 같은 값을 돌려줘도 끝나게 한다.

DO $$
DECLARE
  v_result JSONB;
  v_round INTEGER := 0;
BEGIN
  LOOP
    v_round := v_round + 1;
    IF v_round > 50 THEN
      RAISE EXCEPTION '이관 반복이 50회를 넘었습니다. remaining이 줄지 않는지 확인하세요.';
    END IF;

    v_result := public.chapter_jam_backfill_chunk(200, TRUE);

    IF v_result IS NULL OR COALESCE((v_result ->> 'ok')::BOOLEAN, FALSE) IS NOT TRUE THEN
      RAISE EXCEPTION '이관 함수가 오류를 돌려줬습니다: %', v_result;
    END IF;

    RAISE NOTICE '이관 %회차: 처리 %명, 남은 %명, 챕터 하향 %명',
      v_round, v_result ->> 'processed', v_result ->> 'remaining', v_result ->> 'downgraded';

    -- 챕터 하향은 설계상 0이다. 0이 아니면 이 트랜잭션을 되돌리고 멈춘다.
    IF COALESCE((v_result ->> 'downgraded')::INTEGER, 0) > 0 THEN
      RAISE EXCEPTION '챕터가 내려가는 유저가 있어 이관을 멈춥니다: %', v_result;
    END IF;

    EXIT WHEN COALESCE((v_result ->> 'remaining')::INTEGER, 0) = 0;
  END LOOP;
END;
$$;

-- 실행 직후 읽기 전용 확인용 요약(이관한 유저 수, 올린 챕터 수, 심은 멱등 키 수)
SELECT count(*) AS migrated_users,
       COALESCE(sum(cardinality(promoted_chapters)), 0) AS promoted_chapter_count,
       COALESCE(sum(cardinality(seeded_event_keys)), 0) AS seeded_event_key_count
  FROM public.chapter_jam_backfill;
