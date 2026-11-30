-- staging 자동 로그인 계정(dev-tester)의 username을 시드 값 `dev.tester`로 되돌린다.
-- 2026-11-30 메인 세션이 실행했다. 기록용 파일이다.
--
-- 배경: 2026-11-30 테스트 유저 삭제로 dev-tester가 지워진 뒤 `/api/dev-login`이 계정을 다시 만들었다.
-- 다시 만든 행은 `ensureDevLoginTribe`가 트라이브만 채우고 username은 비어 있었다.
-- 그래서 `/profile` → (username 없음) `/onboarding` → (트라이브 있음) 홈으로 넘어가,
-- 프로필 화면의 로그아웃 버튼에 닿을 수 없었다.
--
-- 값은 `jam-web/supabase/seed_dev_test_user.sql`의 username과 같다.
-- 실행 전 확인: `dev.tester`를 쓰는 다른 계정 0행, 대상 행 username NULL.
--
-- 되돌림:
--   update public.users set username = null
--   where id = '00000000-0000-0000-0000-000000000001' and username = 'dev.tester';

update public.users
set username = 'dev.tester'
where id = '00000000-0000-0000-0000-000000000001'
  and username is null;
