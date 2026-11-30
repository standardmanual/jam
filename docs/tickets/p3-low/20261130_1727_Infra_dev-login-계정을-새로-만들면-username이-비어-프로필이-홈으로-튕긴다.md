---
id: "20261130_1727"
category: Infra
priority: P3
status: CLOSED
created: 2026-11-30
closed: 2026-11-30
---

# [Infra] dev-login 계정을 새로 만들면 username이 비어 프로필이 홈으로 튕긴다

## 핵심 요약

- 요구사항: `/api/dev-login`이 로그인 처리 중에 고정 테스트 계정(`DEV_LOGIN_USER_ID`)의 `users.username`이 비어 있을 때만 시드 값 `dev.tester`로 채운다. 이미 값이 있으면 건드리지 않고, 실패해도 로그인을 막지 않는다(`ensureDevLoginTribe`와 같은 방식).
- 구현 계획: 아래 「구현 계획」의 파일 5개. 새 함수 `ensureDevLoginUsername`을 만들고 라우트에서 `ensureDevLoginTribe` 바로 뒤에 부른다.
- 관련 파일:
  - `jam-web/src/lib/env/test-accounts.ts` — `DEV_LOGIN_USER_EMAIL` 상수(27행) 아래에 `DEV_LOGIN_USERNAME` 추가, `TEST_ACCOUNT_USER_IDS` 주석(35행)의 낡은 username 표기 수정
  - `jam-web/src/lib/env/dev-login-username.ts` — 신규
  - `jam-web/src/lib/env/__tests__/dev-login-username.test.ts` — 신규
  - `jam-web/src/app/api/dev-login/route.ts` — 4) `ensureDevLoginTribe` 호출(78행 부근) 바로 뒤
  - `jam-web/src/app/api/dev-login/__tests__/route.test.ts` — `vi.mock('@/lib/tribe/dev-login-tribe', …)`(54행 부근) 옆에 새 모듈 mock 추가
  - 참고(수정 안 함): `jam-web/src/lib/tribe/dev-login-tribe.ts`(따라 할 구조), `jam-web/supabase/seed_dev_test_user.sql`(시드 username `dev.tester`), `jam-web/src/app/(main)/profile/page.tsx`(username 없으면 `/onboarding`으로 보냄)

## 배경 / 문제 정의

2026-11-30에 테스트 유저를 삭제하면서 dev-tester도 지워졌다. 이후 staging 접속 때 `/api/dev-login`이 계정을 다시 만들었고, `ensureDevLoginTribe`(티켓 20261021_1247)가 트라이브만 채워 username은 NULL로 남았다.

그 결과 `/profile` → (username 없음) `/onboarding` → (트라이브 있음) `/`로 넘어가 프로필 화면에 닿지 못했다. 프로필에 있는 로그아웃 버튼을 누를 수 없어, staging에서 god 계정으로 바꿔 로그인할 수 없었다.

데이터는 `jam-web/supabase/migrations/seed_dev_tester_username_restore_20261130.sql`(커밋 ee9dd9758)로 이미 보정했다. 이 티켓은 계정이 다시 만들어져도 같은 일이 생기지 않게 코드를 고친다.

## 상세 요구사항

### 서비스/코드베이스 관점
- `users.username`이 NULL일 때만 채운다. 쓰기에 `.is('username', null)` 조건을 함께 건다(읽은 뒤 다른 곳에서 채워졌으면 덮어쓰지 않는다).
- 값은 `DEV_LOGIN_USERNAME`(`'dev.tester'`) 상수 하나를 쓴다. 시드 SQL과 같은 값이다.
- 읽기 실패, 행 없음, 쓰기 실패(다른 계정이 같은 username을 써서 유일성 위반 포함)는 로그만 남기고 던지지 않는다. 로그인은 계속한다.
- 라우트의 환경 게이트(`isStagingOrDevEnv`) 안에서만 불린다. 프로덕션은 기존대로 404다.
- 어드민 권한(`is_admin`)·트라이브 지정 로직은 바꾸지 않는다.

## 구현 계획

1. `test-accounts.ts`: `export const DEV_LOGIN_USERNAME = 'dev.tester'` 추가(주석에 시드 SQL과 같은 값이라고 적는다). `TEST_ACCOUNT_USER_IDS` 첫 항목 주석의 "username 3332" 표기를 현재 값(`dev.tester`)으로 고친다.
2. `dev-login-username.ts`(신규): `ensureDevLoginUsername(supabase, userId): Promise<'kept' | 'assigned' | 'skipped'>`. `dev-login-tribe.ts`의 구조(읽기 → 이미 있으면 `kept` → `.update({ username }).eq('id', userId).is('username', null)` → 오류면 `skipped`, 전체 try/catch)를 따른다. 로그 접두사는 `[JAM!][dev-login]`.
3. `dev-login-username.test.ts`(신규): `kept`(이미 있음, update 호출 없음), `assigned`(NULL → update에 `dev.tester`와 `is('username', null)` 조건), `skipped`(읽기 오류·행 없음·쓰기 오류) 경우를 검사한다.
4. `route.ts`: 4) 트라이브 지정 바로 뒤에 `await ensureDevLoginUsername(serviceClient, DEV_USER_ID)`를 부르고, 4)와 같은 형식의 주석을 단다.
5. `route.test.ts`: 새 모듈을 mock하고, 로그인 성공 경로에서 `DEV_LOGIN_USER_ID`로 호출되는지 확인한다.

예상 규모: 파일 5개, 추가+삭제 약 110줄(신규 테스트 포함).

## 완료 조건

- dev-login 테스트 계정의 username이 NULL이면 `/api/dev-login` 처리 뒤 `dev.tester`가 된다. 재현: `dev-login-username.test.ts`의 `assigned` 경우.
- username이 이미 있으면 update를 부르지 않는다. 재현: 같은 테스트의 `kept` 경우.
- 읽기·쓰기가 실패해도 함수가 던지지 않고 `skipped`를 돌려주며, 라우트는 `/`로 리다이렉트한다. 재현: 테스트의 `skipped` 경우와 `route.test.ts`.
- `route.test.ts`에서 로그인 성공 경로가 `ensureDevLoginUsername`을 `DEV_LOGIN_USER_ID`로 부른다.
- `scripts/verify.sh` 통과.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약
`/api/dev-login`이 고정 테스트 계정의 `users.username`이 NULL일 때만 시드 값 `dev.tester`로 채운다. 새 함수 `ensureDevLoginUsername`은 `kept`(이미 값 있음) · `assigned`(채움) · `skipped`(읽기·쓰기 실패, 행 없음, 예외)를 돌려주고 던지지 않는다. 쓰기에는 `.is('username', null)` 조건을 함께 건다. 라우트에서 `ensureDevLoginTribe` 바로 뒤에 부르며, 환경 게이트 안쪽이라 프로덕션은 기존대로 404다.

### 변경된 파일
```
jam-web/src/lib/env/test-accounts.ts (DEV_LOGIN_USERNAME 추가, 주석 수정)
jam-web/src/lib/env/dev-login-username.ts (신규)
jam-web/src/lib/env/__tests__/dev-login-username.test.ts (신규, 6건)
jam-web/src/app/api/dev-login/route.ts
jam-web/src/app/api/dev-login/__tests__/route.test.ts (2건 추가)
```

### 테스트 결과
- [x] 민지 게이트 PASS(대상 테스트 19건 통과)
- [x] 카리나가 머지 전 설치본에서 `scripts/verify.sh` 전 단계 통과(종료코드 0)
- [ ] 실제 staging 화면 확인은 push 전이라 하지 못했다

### 배포 정보
- 배포일: 미배포(로컬 staging까지만 머지, push 안 함)
- 환경: staging
- 커밋: `ef2630277`(구현), `f10bb9edd`(머지)

### 실행 지표

| 실행 | 에이전트 | 전체 토큰 | 출력 토큰(아현 / 게이트) | 소요 | 도구 호출 |
|---|---|---|---|---|---|
| 1회차 | 2(아현·민지) | 83,406 | 13,644 / 2,258 | 15분 26초 | 34 |
| 합계 | 2 | 83,406 | 13,644 / 2,258 | 15분 26초 | 34 |

### 주요 의사결정 / 핵심 메모
- 데이터 보정은 메인 세션이 먼저 했다(커밋 ee9dd9758). 이 티켓은 재발 방지 코드만 다룬다.
- 1단계 규모 사전 판정: 파일 5개·약 110줄로 `plan_only` 기준(100줄 이상)에 걸려, 구현 계획을 파일 단위로 적고 계획 반환 면제로 진행한다.

- 게이트의 범위 밖 발견물은 티켓 `20261130_1743`(주석의 관측값 덮어쓰기), `20261130_1744`(빈 문자열 username)로 남겼다.

### 잔여 이슈
- staging push 뒤 실제 화면에서 `/profile` 진입과 로그아웃을 확인한다(사용자가 push를 요청할 때).
