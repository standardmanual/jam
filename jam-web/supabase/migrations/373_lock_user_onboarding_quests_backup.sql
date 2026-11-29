-- 373_lock_user_onboarding_quests_backup.sql
-- 343이 만든 백업 표 user_onboarding_quests_backup_20261115를 서버 전용으로 잠근다 (JAM 2.0 오픈 승격 전 보안 점검 발견물, 2026-11-30)
--
-- 원인: 343은 이 표를 `CREATE TABLE ... AS SELECT *`로 만들고 RLS를 켜지 않았다. 다른 백업 표(275·282·289·290 등)는 모두 RLS를 켜고 권한을 회수한다.
--   2026-11-30 읽기: relrowsecurity = false, anon·authenticated 모두 SELECT 가능, 2행(유저 id와 퀘스트 진행 기록). PostgREST로 누구나 읽을 수 있었다.
-- 하는 일: RLS를 켜고(정책 없음) anon·authenticated의 모든 권한을 회수한다. 표의 행과 칸은 바꾸지 않는다. 서버(service role)는 RLS를 우회하므로 되돌림 경로(343_down)는 그대로 동작한다.
-- 공용 DB 영향: 서비스 코드는 이 표를 읽지 않는다(백업 전용). 적용하는 순간 staging·프로덕션 클라이언트에서 이 표가 보이지 않게 된다.
--
-- 적용 전 확인(읽기 전용):
--   SELECT c.relrowsecurity, has_table_privilege('anon', c.oid, 'SELECT'), has_table_privilege('authenticated', c.oid, 'SELECT')
--     FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
--    WHERE n.nspname = 'public' AND c.relname = 'user_onboarding_quests_backup_20261115';   -- false, true, true
-- 적용 뒤 확인: 같은 쿼리가 true, false, false

BEGIN;

ALTER TABLE public.user_onboarding_quests_backup_20261115 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_onboarding_quests_backup_20261115 FROM anon, authenticated;

DO $check$
DECLARE v_rls boolean; v_anon boolean; v_auth boolean;
BEGIN
  SELECT c.relrowsecurity,
         has_table_privilege('anon', c.oid, 'SELECT'),
         has_table_privilege('authenticated', c.oid, 'SELECT')
    INTO v_rls, v_anon, v_auth
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relname = 'user_onboarding_quests_backup_20261115';
  IF v_rls IS DISTINCT FROM true OR v_anon OR v_auth THEN
    RAISE EXCEPTION '373: 잠금 확인 실패 (RLS %, anon 읽기 %, authenticated 읽기 %)', v_rls, v_anon, v_auth;
  END IF;
END
$check$;

COMMIT;

-- 되돌림 SQL (다시 공개 상태로 돌린다. 보안상 권하지 않는다)
--   ALTER TABLE public.user_onboarding_quests_backup_20261115 DISABLE ROW LEVEL SECURITY;
--   GRANT ALL ON public.user_onboarding_quests_backup_20261115 TO anon, authenticated;
