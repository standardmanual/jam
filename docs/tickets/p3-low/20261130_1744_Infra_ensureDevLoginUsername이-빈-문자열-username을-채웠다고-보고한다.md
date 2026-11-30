---
id: "20261130_1744"
category: Infra
priority: P3
status: OPEN
created: 2026-11-30
parent: "20261130_1727"
---

# [Infra] ensureDevLoginUsername이 빈 문자열 username을 채웠다고 보고한다

## 핵심 요약

- 요구사항: username이 빈 문자열인 행에서 `ensureDevLoginUsername`의 반환값과 실제 동작이 어긋나지 않게 한다.
- 구현 계획: (a) 읽기 판정을 «NULL일 때만 채움»으로 맞춰 빈 문자열은 `kept`로 보거나, (b) 쓰기 조건을 빈 문자열까지 포함하도록 넓힌다. 어느 쪽이 맞는지는 빈 문자열 username이 실제로 생길 수 있는지 확인한 뒤 정한다.
- 관련 파일: `jam-web/src/lib/env/dev-login-username.ts` 36~46행(읽기 판정과 `.is('username', null)` 쓰기), `jam-web/src/lib/env/__tests__/dev-login-username.test.ts`

## 배경 / 문제 정의

티켓 20261130_1727(민지 게이트의 범위 밖 발견물, 참고·확신도 보통)에서 나왔다. 읽을 때는 빈 문자열을 «채울 대상»으로 보지만 쓸 때는 `IS NULL` 조건이라 실제 행은 바뀌지 않는다. 그 결과 `assigned`를 돌려주면서 값은 그대로다. 구현 요약에는 이 동작이 적혀 있다. 현재 `/profile`의 판정(`if (username)`)은 빈 문자열도 «없음»으로 보므로, 빈 문자열 행이 생기면 같은 튕김이 다시 난다.

## 완료 조건

- username이 빈 문자열인 행에서 반환값과 실제 DB 상태가 일치한다. 재현: `dev-login-username.test.ts`에 빈 문자열 경우를 추가한다.
- `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약

### 변경된 파일
```
-
```

### 잔여 이슈
-
