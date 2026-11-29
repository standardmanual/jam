---
id: "20261129_2120"
category: Infra
priority: P2
status: CLOSED
created: 2026-11-29
closed: 2026-11-29
---

# [Infra] 로컬 staging의 verify 세 단계 실패(spacing·token-refs·lint 여유 0)를 고친다

## 핵심 요약

- 요구사항: 변경 전 `staging`에서도 `NODE_OPTIONS=--max-old-space-size=8192 scripts/verify.sh`가 spacing·token-refs·lint 세 단계에서 실패한다. 원인을 찾아 `scripts/verify.sh`가 전 단계 통과하게 한다. 사용자 노출 문구와 새 DS 토큰·컴포넌트는 바꾸지 않는다. `--max-warnings` 상한은 올리지 않는다.
- 구현 계획: ① spacing은 `profile/edit/page.tsx` 261줄의 실제 `gap-8`에 `spacing-allow` 사유를 단다. ② token-refs는 검사기가 CSS 속성 선택자 문자열 `[style*="background:var(--jam-"]`을 토큰 참조로 읽는 오탐이라 `scripts/check-token-refs.mjs`가 `[style*="…"]` 선택자를 걷고 읽게 하고 시험을 더한다. ③ lint는 미사용 변수·import를 지워 경고를 줄인다(상한 26 유지).
- 관련 파일: `jam-web/src/app/(main)/profile/edit/page.tsx`(261줄), `scripts/check-token-refs.mjs`(`findUndefinedTokens`), `scripts/check-token-refs.test.mjs`(있으면), lint 경고 파일 26곳(아래 목록).

## 배경 / 문제 정의

- 2026-11-29 알림 JAM 작업 머지 때 전체 verify에서 세 단계가 변경 전 staging에서도 똑같이 실패함을 확인했다.
- spacing: 의뢰 시점에는 261줄이 JSX 주석이라는 추정이었으나 확인 결과 261줄은 `<div className="flex-1 flex flex-col px-4 pt-4 pb-6 gap-8">`, 즉 실제 클래스다. 티켓 20261129_1853(커밋 `4221e0a9f`)이 구획 사이 간격을 사용자 지시로 32px(`gap-8`)로 정했고, 검사기 규칙 2(32px 이상 Tailwind 단계는 역할 토큰 클래스를 쓴다)에 걸린다. 검사기 오탐이 아니다.
- token-refs: 커밋 `562067f6f`(티켓 20261129_1406)가 `page-base.css`에 넣은 선택자 `[style*="background:var(--jam-"]`의 `var(--jam-`가 이름 뒤에 `,`·`)`가 오지 않는 접두 문자열이라 미정의 토큰 `--jam-`으로 읽힌다. 토큰 정의는 문제가 없고 검사기의 오탐이다.
- lint: 경고 26건으로 상한 26에 정확히 걸려 있다(여유 0). 이전 이력은 티켓 20261126_2350·2358(`eslint-config-next` 판 상향을 경고 32건 때문에 보류, 2358은 OPEN).

## 상세 요구사항

### 서비스/코드베이스 관점

- spacing: 화면 간격은 그대로 32px다(사용자 지시). 새 역할 토큰은 만들지 않는다(DS 토큰 변경 금지). 줄 끝에 `spacing-allow: <사유>` 주석을 단다.
- token-refs: 선택자 문자열만 걷고, 인라인 style·CSS 선언의 실제 `var(--x)` 참조 검사는 그대로 유지한다. 실제 미정의 토큰은 계속 잡아야 한다.
- lint: 쓰지 않는 변수·import·타입만 지운다. 동작이 있는 코드(부작용, 구조 분해 나머지 제외 목적의 변수 등)는 건드리지 않고 남긴다. `--max-warnings`는 26에서 올리지 않고, 줄인 건수만큼 낮추는 것은 가능하나 이번 범위에서 상한 하향은 하지 않는다(여유 확보가 목적).

## 완료 조건

- `node scripts/check-spacing.mjs`와 `node scripts/check-token-refs.mjs`가 0으로 끝난다.
- `cd jam-web && npm run lint:ci`가 경고 20건 이하로 통과한다(상한 26 대비 여유 6 이상).
- `NODE_OPTIONS=--max-old-space-size=8192 scripts/verify.sh`가 전 단계 통과한다.
- 검사기 오탐 수정에는 시험이 붙는다(선택자 속 `var(--jam-`은 통과, 실제 미정의 토큰은 실패).

---
## 완료 기록

### 구현 내용 요약

- spacing: `profile/edit/page.tsx` 261줄은 주석이 아니라 실제 `gap-8`(32px)이었다. 검사기 오탐이 아니라 티켓 20261129_1853의 구획 간격 결정이 규칙 2에 걸린 것이다. 화면 간격은 그대로 두고 같은 줄에 `spacing-allow` 사유를 달았다(32px 역할 토큰이 없고 DS 토큰은 새로 만들지 않는다).
- token-refs: 검사기 오탐이다. `page-base.css`의 속성 선택자 문자열 `[style*="background:var(--jam-"]`가 미정의 토큰 `--jam-`으로 읽혔다. `findUndefinedTokens`가 `[style*="…"]` 선택자를 걷고 읽게 고쳤고 시험 두 건(선택자 속 접두는 통과, 같은 규칙 안의 실제 미정의 참조는 실패)을 더했다. `design-system/tokens`는 건드리지 않아 UI 승인 관문 대상이 아니다.
- lint: 경고 26건을 14건으로 줄였다(`--max-warnings 26` 유지, 여유 12). 쓰지 않는 import(`React` 3곳, `AmbientDropConfig`, `TIME_BANDS`, `COLLECTION_BURST_BADGE_LIMIT`), 쓰지 않는 변수(`onDark`, `fontFamily`, `easeValue`, `tribe_name`)와 호출처 없는 시험 보조 함수 `card`를 지웠다. `StravaSplit`은 응답 구조 설명을 남기려고 `export`로 바꿨다.

### 변경된 파일
```
scripts/check-token-refs.mjs
scripts/check-token-refs.test.mjs
jam-web/src/app/(main)/profile/edit/page.tsx
jam-web/design-system/foundations/Colors.stories.tsx
jam-web/design-system/foundations/Fonts.stories.tsx
jam-web/design-system/foundations/Motion.stories.tsx
jam-web/scripts/recraft/build-collection-artifacts.js
jam-web/src/app/(main)/missions/[id]/MissionDetailClient.test.tsx
jam-web/src/components/ui/AvatarPickButton.stories.tsx
jam-web/src/components/ui/IconButton.stories.tsx
jam-web/src/components/ui/TopNavBar.stories.tsx
jam-web/src/lib/ambient-drop/index.ts
jam-web/src/lib/badge-engine/activityFilters.ts
jam-web/src/lib/today/cards.ts
jam-web/src/types/strava.ts
```

### 테스트 결과
- [x] `NODE_OPTIONS=--max-old-space-size=8192 scripts/verify.sh` 20단계 전부 통과
- [x] `node scripts/check-token-refs.test.mjs` 통과, `check-spacing`·`check-token-refs` 단독 실행 통과
- [x] `npm run lint:ci` 경고 14건(상한 26)

### 주요 의사결정 / 핵심 메모
- 의뢰서는 261줄을 JSX 주석으로 추정했으나 실제 클래스였다. 검사기 쪽(주석 제외)은 이미 주석을 걷고 있어 고칠 곳이 없었고, 줄 쪽에 `spacing-allow`를 다는 쪽이 맞았다. 32px 구획 간격 자체를 24px로 줄이는 안은 사용자 지시(화면 변화)를 바꾸므로 택하지 않았다.
- 남은 경고 14건은 밑줄(`_url`·`_args` 등) 접두 의도적 미사용 인자 12건과 `<img>` 2건이다. 밑줄 접두 인자를 무시하도록 eslint 설정(`argsIgnorePattern`)을 바꾸면 경고가 더 줄지만 규칙을 완화하는 변경이라 이번 범위에서 하지 않았다. `m`(`jam2-token-migrate.mjs` 277줄)도 남겼다.
- 경로: 파일이 많으나 모두 미사용 제거와 검사기 오탐 수정이라 서브에이전트(아현·민지) 호출 없이 카리나가 직접 구현했고, 게이트는 전체 verify로 대신했다.
- 티켓 20261126_2358(eslint-config-next 판 상향, OPEN)은 그대로 둔다. 이번 정리로 그 티켓의 경고 일부가 줄었으나 판 상향 때 경고는 다시 측정해야 한다.

### 잔여 이슈
- 로컬 staging push는 사용자 요청 때 한다(`[배포]` 표식 규칙 포함).
