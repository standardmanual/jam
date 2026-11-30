-- 374_post_release_cleanup_backup.sql
-- 출시 직후 정리 SQL(272·266·267·268·269·271·273·274)이 지우는 값을 실행 직전에 한 표로 백업한다 (2026-11-30, JAM 2.0 출시 당일)
--
-- 왜 필요한가: 272·269·271·274의 되돌림 SQL은 2026-10-22에 읽은 값을 적어 두었다. 2026-11-30 실행 직전에 다시 읽으니 값이 달라져 있었다
--   (user_drop_state 4행 → 1행이고 값도 다름, user_family_progress 600행 → 180행). 적힌 값으로는 복원할 수 없으므로, 지우기 직전 값을 이 표에 담는다.
--   되돌릴 때는 각 파일의 되돌림 SQL로 구조를 다시 만든 뒤, 값은 그 파일에 적힌 VALUES 대신 이 표의 payload에서 채운다(아래 «복원 예시»).
-- 하는 일: 백업 표 post_release_cleanup_backup_20261130을 만들고 RLS를 켠 뒤 anon·authenticated 권한을 회수한다(373과 같은 이유). 원본 표의 행과 칸은 바꾸지 않는다.
-- 실행 순서: 정리 SQL보다 먼저, 같은 배포 창에서 실행한다. 정리 SQL을 한 파일이라도 실행한 뒤에는 그 파일이 지운 값이 이미 없으므로 다시 실행하지 않는다.
-- 공용 DB 영향: 새 표 하나가 생길 뿐이다. 서비스 코드는 이 표를 읽지 않는다.
--
-- 담는 것(source 값 → payload):
--   user_drop_state            행마다 user_id와 272가 지우는 열 7개
--   abusing_policy             행마다 id와 269가 지우는 배율 열 8개
--   drop_policy                271이 지우는 표의 행 전체
--   user_family_progress       273이 지우는 표의 행 전체
--   user_shadow_bans           268이 지우는 표의 행 전체(2026-11-30 0행)
--   ambient_drop_config        행마다 id와 274가 지우는 all_random
--   function:record_combine_success   267이 지우는 함수의 정의(pg_get_functiondef)와 권한(proacl)
--
-- 적용 뒤 확인(읽기 전용 SELECT):
--   SELECT source, count(*) FROM public.post_release_cleanup_backup_20261130 GROUP BY source ORDER BY source;   -- 원본 행 수와 같다(가드가 확인한다)
--
-- 복원 예시(272를 되돌린 뒤 값 채우기. 272 되돌림의 ALTER TABLE ADD COLUMN을 먼저 실행하고, 그 파일의 UPDATE 대신 이것을 쓴다):
--   UPDATE public.user_drop_state s
--      SET last_drop_tribe_id = (b.payload->>'last_drop_tribe_id')::uuid,
--          last_drop_book_id  = (b.payload->>'last_drop_book_id')::uuid,
--          last_piece_pity    = b.payload->'last_piece_pity',
--          daily_drop_count   = (b.payload->>'daily_drop_count')::int,
--          daily_drop_date    = (b.payload->>'daily_drop_date')::date,
--          total_drops        = (b.payload->>'total_drops')::int,
--          last_activity_at   = (b.payload->>'last_activity_at')::timestamptz
--     FROM public.post_release_cleanup_backup_20261130 b
--    WHERE b.source = 'user_drop_state' AND b.row_key = s.user_id::text;
--   표 전체를 지운 파일(271·273·268)은 되돌림의 CREATE TABLE 뒤에
--   INSERT INTO public.<표> SELECT (jsonb_populate_record(NULL::public.<표>, payload)).* FROM public.post_release_cleanup_backup_20261130 WHERE source = '<표>';

BEGIN;

CREATE TABLE IF NOT EXISTS public.post_release_cleanup_backup_20261130 (
  source       text        NOT NULL,
  row_key      text        NOT NULL,
  payload      jsonb       NOT NULL,
  backed_up_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source, row_key)
);
ALTER TABLE public.post_release_cleanup_backup_20261130 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.post_release_cleanup_backup_20261130 FROM anon, authenticated;
COMMENT ON TABLE public.post_release_cleanup_backup_20261130 IS
  '출시 직후 정리 SQL(266~274)이 지운 값의 실행 직전 백업(마이그레이션 374, 2026-11-30). 되돌림 때 값의 원천이다. 지우는 시점은 4단계 정리(출시 약 4주 뒤)에서 정한다. 서버(service role)만 읽고 쓴다.';

DO $guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.post_release_cleanup_backup_20261130) THEN
    RAISE EXCEPTION '374: 백업 표에 이미 행이 있습니다. 이전 실행의 백업을 덮어쓰지 않고 멈춥니다.';
  END IF;
END
$guard$;

INSERT INTO public.post_release_cleanup_backup_20261130 (source, row_key, payload)
SELECT 'user_drop_state', s.user_id::text,
       jsonb_build_object('user_id', s.user_id, 'last_drop_tribe_id', s.last_drop_tribe_id, 'last_drop_book_id', s.last_drop_book_id,
                          'last_piece_pity', s.last_piece_pity, 'daily_drop_count', s.daily_drop_count, 'daily_drop_date', s.daily_drop_date,
                          'total_drops', s.total_drops, 'last_activity_at', s.last_activity_at)
  FROM public.user_drop_state s;

INSERT INTO public.post_release_cleanup_backup_20261130 (source, row_key, payload)
SELECT 'abusing_policy', a.id::text,
       jsonb_build_object('id', a.id, 'soft_common_rate', a.soft_common_rate, 'soft_rare_rate', a.soft_rare_rate, 'soft_epic_rate', a.soft_epic_rate,
                          'soft_mystic_rate', a.soft_mystic_rate, 'hard_common_rate', a.hard_common_rate, 'hard_rare_rate', a.hard_rare_rate,
                          'hard_epic_rate', a.hard_epic_rate, 'hard_mystic_rate', a.hard_mystic_rate)
  FROM public.abusing_policy a;

INSERT INTO public.post_release_cleanup_backup_20261130 (source, row_key, payload)
SELECT 'drop_policy', d.id::text, to_jsonb(d) FROM public.drop_policy d;

INSERT INTO public.post_release_cleanup_backup_20261130 (source, row_key, payload)
SELECT 'user_family_progress', concat_ws('|', f.user_id, f.activity_type, f.family_name), to_jsonb(f) FROM public.user_family_progress f;

INSERT INTO public.post_release_cleanup_backup_20261130 (source, row_key, payload)
SELECT 'user_shadow_bans', b.id::text, to_jsonb(b) FROM public.user_shadow_bans b;

INSERT INTO public.post_release_cleanup_backup_20261130 (source, row_key, payload)
SELECT 'ambient_drop_config', c.id::text, jsonb_build_object('id', c.id, 'all_random', c.all_random) FROM public.ambient_drop_config c;

INSERT INTO public.post_release_cleanup_backup_20261130 (source, row_key, payload)
SELECT 'function:record_combine_success', p.oid::regprocedure::text,
       jsonb_build_object('definition', pg_get_functiondef(p.oid), 'acl', p.proacl::text)
  FROM pg_proc p
 WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'record_combine_success';

DO $check$
DECLARE v_bad text;
BEGIN
  SELECT string_agg(x.source || ' 원본 ' || x.live || ' / 백업 ' || x.saved, ', ') INTO v_bad
    FROM (
      SELECT s.source, s.live,
             (SELECT count(*) FROM public.post_release_cleanup_backup_20261130 b WHERE b.source = s.source) AS saved
        FROM (VALUES
          ('user_drop_state',                 (SELECT count(*) FROM public.user_drop_state)),
          ('abusing_policy',                  (SELECT count(*) FROM public.abusing_policy)),
          ('drop_policy',                     (SELECT count(*) FROM public.drop_policy)),
          ('user_family_progress',            (SELECT count(*) FROM public.user_family_progress)),
          ('user_shadow_bans',                (SELECT count(*) FROM public.user_shadow_bans)),
          ('ambient_drop_config',             (SELECT count(*) FROM public.ambient_drop_config)),
          ('function:record_combine_success', (SELECT count(*) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'record_combine_success'))
        ) AS s(source, live)
    ) x
   WHERE x.live <> x.saved;
  IF v_bad IS NOT NULL THEN
    RAISE EXCEPTION '374: 백업 행 수가 원본과 다릅니다: %', v_bad;
  END IF;
  IF has_table_privilege('anon', 'public.post_release_cleanup_backup_20261130', 'SELECT')
     OR has_table_privilege('authenticated', 'public.post_release_cleanup_backup_20261130', 'SELECT') THEN
    RAISE EXCEPTION '374: 백업 표가 anon·authenticated에게 읽힙니다.';
  END IF;
END
$check$;

COMMIT;

-- 되돌림 SQL (정리 SQL을 모두 되돌려 값을 채운 뒤에만 지운다. 그 전에 지우면 지운 값을 복원할 원천이 사라진다)
--   DROP TABLE IF EXISTS public.post_release_cleanup_backup_20261130;
