-- seed 가상 계정 3개(jiwon.kim, minjun.park, sora.lee)의 auth.users 토큰 칸 NULL을 빈 문자열로 바꿔 어드민 삭제가 되게 한다
-- 사용자 결정 2026-11-30: 사용자 본인 계정(god)만 남기고 테스트 유저를 모두 삭제한다(12번 문서 4절 9번·11절).
--
-- 원인(2026-11-29 16:37 UTC 인증 로그): 어드민 삭제의 auth.admin.deleteUser가 세 계정에서 500으로 실패했다.
--   "error finding user: sql: Scan error on column index 3, name "confirmation_token": converting NULL to string is unsupported"
--   seed로 auth.users에 직접 넣은 행이라 인증 서버가 문자열로 읽는 칸(confirmation_token, recovery_token,
--   email_change_token_new, email_change)이 NULL이다. 같은 seed 계열의 dev-tester(…0001)는 정상 삭제됐다.
--
-- 하는 일: 세 계정의 위 네 칸 가운데 NULL인 칸만 ''로 바꾼다. 다른 칸·다른 계정은 건드리지 않는다.
-- 삭제 자체는 이 파일이 하지 않는다. 사용자가 어드민 유저 화면에서 다시 삭제한다(deleteAccount 경로).
--
-- 실행 전 확인(2026-11-30 읽기): 세 행 모두 네 칸이 NULL, email_change_token_current·phone_change·phone_change_token·reauthentication_token은 NULL 아님.
--   SELECT id, confirmation_token IS NULL, recovery_token IS NULL, email_change_token_new IS NULL, email_change IS NULL
--     FROM auth.users WHERE id IN ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004');

BEGIN;

UPDATE auth.users
   SET confirmation_token     = COALESCE(confirmation_token, ''),
       recovery_token         = COALESCE(recovery_token, ''),
       email_change_token_new = COALESCE(email_change_token_new, ''),
       email_change           = COALESCE(email_change, '')
 WHERE id IN ('00000000-0000-0000-0000-000000000002',
              '00000000-0000-0000-0000-000000000003',
              '00000000-0000-0000-0000-000000000004')
   AND email LIKE '%@jam.local';

DO $check$
DECLARE v_left int;
BEGIN
  SELECT count(*) INTO v_left FROM auth.users
   WHERE id IN ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004')
     AND (confirmation_token IS NULL OR recovery_token IS NULL OR email_change_token_new IS NULL OR email_change IS NULL);
  IF v_left <> 0 THEN
    RAISE EXCEPTION 'NULL 토큰 칸이 %행 남았다. 전체를 되돌린다', v_left;
  END IF;
END
$check$;

COMMIT;

-- 되돌림 SQL (계정을 지우기 전에만 의미가 있다. 지운 뒤에는 행이 없다)
--   UPDATE auth.users
--      SET confirmation_token = NULL, recovery_token = NULL, email_change_token_new = NULL, email_change = NULL
--    WHERE id IN ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004');
