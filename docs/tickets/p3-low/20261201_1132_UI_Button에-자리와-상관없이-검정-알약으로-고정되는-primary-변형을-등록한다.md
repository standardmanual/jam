---
id: "20261201_1132"
category: UI
priority: P3
status: OPEN
created: 2026-12-01
---

# [UI] Button에 자리와 상관없이 검정 알약으로 고정되는 primary 변형을 등록한다

## 핵심 요약

- 요구사항: 유저 검색창(티켓 20261201_1120)에서 어두운 면 위 «검색» 버튼을 검정 알약으로 지키려고 쓴 `data-light-surface` 감싸기를 디자인 시스템에 정식 변형으로 등록한다(사용자 지시 2026-12-01 «어두운 버튼을 적용한걸 DS에 등록해»). 정본 `Button`에 «놓인 자리(바탕·면)와 상관없이 검정 알약(--background-inverse 계열 면 + --snow 글자)»인 primary 변형을 더하고, `UserSearchBar`는 감싸기 대신 그 변형을 쓴다.
- 구현 계획: 변형 이름·방식(새 `surface` 값 또는 새 `variant`)은 채원① 판정을 따른다. `Button.tsx`의 `ButtonSurface`·`primaryColorClasses`(72행) 또는 `colorClasses`(62행)에 더하고, `Button.stories.tsx`에 스토리, `docs/service/prd/ui-components/README.md` 22행(바탕·면 규칙과 `variant="dim"` 설명 옆)에 쓰임새를 적는다. `UserSearchBar.tsx`의 `<span data-light-surface className="contents">`를 지우고 새 변형을 쓴다.
- 관련 파일: `jam-web/src/components/ui/Button.tsx`(타입 38행, 색 표 62~90행, 문서 주석 1~35행), `jam-web/src/components/ui/Button.stories.tsx`, `jam-web/src/components/ui/screenButtons.test.tsx`, `jam-web/src/app/(main)/UserSearchBar.tsx`(«검색» 버튼 감싸기), `jam-web/src/app/(main)/UserSearchBar.test.tsx` 39~41행, `docs/service/prd/ui-components/README.md` 22행, `jam-web/design-system/tokens/page-base.css`(바탕·면 규칙, 참고).

## 배경 / 문제 정의

서비스 규칙(티켓 20261129_1513)상 primary 알약(`Button` main·sub)은 `--action` 쌍이라 서비스 바탕 위는 흰 알약, 면 위는 검정 알약이 자동으로 정해진다. 유저 검색창 면을 바탕보다 조금 밝은 회색(`--surface-on-inverse`)으로 바꾸자 이 면이 «바탕» 쪽으로 판정되어 버튼이 흰 알약이 됐다. 사용자는 시안 가운데 검정 알약 유지(안 A)를 골랐고, 지금은 호출부에서 `data-light-surface` 표식으로 감싸 검정을 지킨다. 표식은 «밝은 면» 뜻이라 쓰임새와 맞지 않고, 같은 요구가 다시 나오면 호출부마다 반복된다.

비슷한 선례로 자리와 상관없이 같은 모양인 보조 알약 `variant="dim"`(`--btn-dark` #404040 + 흰 글자, 티켓 20261129_1850)이 있다.

## 상세 요구사항

### 서비스/코드베이스 관점
- 새 변형은 자리와 상관없이 검정 알약이다: 면 `--background-inverse`(#171717), 글자 `--snow`. 새 토큰은 만들지 않는다(기존 토큰 조합).
- 기존 `main`·`sub`·`dark`와 다른 variant의 모양은 바뀌지 않는다.
- 컬러 티켓 안쪽 구간처럼 버튼 색을 덮는 규칙이 있으면 새 변형이 어떻게 보일지 확인하고, `dim`처럼 건너뛰어야 하면 같은 방식으로 처리한다.
- `UserSearchBar` 겉모양은 지금과 같다(어두운 회색 면 위 검정 알약 «검색»).

### UI/UX 관점
- 쓰임새: 바탕보다 조금 밝은 어두운 면(예: `--surface-on-inverse` 입력칸) 안에서 주 행동을 검정 알약으로 보여야 할 때.
- 스토리: 서비스 바탕 위·흰 면 위·어두운 회색 면 위에서 모두 검정 알약임을 보여 준다.

## 구현 계획

규모: 바뀌는 파일 8개, 100줄 미만(아현 계획 반환 2026-12-01). `plan_only` 파일 수 기준을 넘는다. 면제 사유는 「주요 의사결정」.

| # | 파일 | 내용 |
|---|---|---|
| 1 | `jam-web/src/components/ui/Button.tsx` | `ButtonVariant`에 `'inverse'`, `colorClasses`에 `'text-snow bg-background-inverse border-transparent'`, `shapeClasses`에 `pillShape`, 머리 주석 variant 목록에 `inverse` 줄 |
| 2 | `jam-web/src/components/ui/Button.stories.tsx` | `Inverse` 스토리: 서비스 바탕·흰 면·`--surface-on-inverse` 면 세 자리, loading·disabled 컷 |
| 3 | `jam-web/src/app/(main)/UserSearchBar.tsx` | `data-light-surface` 감싸기와 주석 삭제, «검색»을 `variant="inverse" size="xs"`로(`surface="sub"` 삭제) |
| 4 | `jam-web/src/app/(main)/UserSearchBar.test.tsx` 39~41행 | 감싸기 단언을 `inverse` 단언으로 |
| 5 | `jam-web/src/components/ui/__tests__/buttonVariantPairs.test.tsx` | `PairVariant`·쌍 표(46행 부근)에 `inverse`, `dim` 건너뛰기 시험(81행)과 같은 시험 |
| 6 | `jam-web/src/app/(main)/badges/[id]/BadgeTicket.module.css` 64행 | `button:not(...)` 선택자에 `:not(.bg-background-inverse)` |
| 7 | `jam-web/src/app/(main)/badges/[id]/__tests__/slotCircleOnTicket.test.tsx` | 6번 제외 시험(위치는 구현 때 확정) |
| 8 | `docs/service/prd/ui-components/README.md` 22행 | `inverse` 쓰임새, «서비스 바탕 위 주 행동은 `main`(흰 알약)», `data-light-surface` 안내 |

## 완료 조건

- 정본 `Button`에 자리와 상관없이 검정 알약인 primary 변형이 있고, 스토리와 `ui-components/README.md`에 쓰임새가 적혀 있다.
- `UserSearchBar`에 `data-light-surface` 감싸기가 없고 새 변형을 쓰며, 미리보기에서 겉모양이 바뀌지 않는다.
- 기존 Button 변형의 클래스·모양이 바뀌지 않는다(기존 시험 통과).
- `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약

### 변경된 파일
```
-
```

### 테스트 결과
- [ ] 

### UX Writing 검증 *(사용자 노출 텍스트가 있을 경우 필수)*
**가이드:** `docs/service/writing/UX_WRITING_GUIDELINE.md` 참조

- [ ] 용어 일관성: 고정 용어만 사용 (획득·드랍·픽업·체크인·포인트 등)
- [ ] 톤앤매너: 상황에 맞는 톤 (배지=신남, 거래=단호, 오류=전문)
- [ ] 에러 메시지: [현상] → [원인] → [해결책] 3단계 구조
- [ ] 문장 규칙: 해요체, 간결함, 마침표 위치 정확
- [ ] 표기 규칙: 날짜/시간/금액/기간 직관적 형식

### 배포 정보
- 배포일: 
- 환경: production
- 커밋: 

### 실행 지표
> Workflow 완료 알림 `<usage>`(전체 토큰·소요·에이전트 수·도구 호출)와 결과의 `tokenUsage`
> (출력 토큰)로 채운다. 재작업이 있으면 실행 행을 추가한다(사유는 「주요 의사결정」에 적는다).
> `scripts/ticket-metrics.mjs`가 이 고정 헤더로 티켓을 찾아 집계하므로 헤더는 글자 단위로
> 그대로 쓴다.

| 실행 | 에이전트 | 전체 토큰 | 출력 토큰(아현 / 게이트) | 소요 | 도구 호출 |
|---|---|---|---|---|---|
|  |  |  |  |  |  |
| 합계 |  |  |  |  |  |

### 주요 의사결정 / 핵심 메모

- 사용자 승인: 2026-12-01 — 정본 Button에 자리와 상관없이 검정 알약으로 고정되는 primary 변형 추가(«어두운 버튼을 적용한걸 DS에 등록해»)
- 사용자 승인: 2026-12-01 — 변형 이름 `variant="inverse"`(채원 제안 `ink`·`inverse`·`fixedDark` 가운데 사용자 선택). 채원① 판정: 정본 변형 추가, `surface`가 아니라 `variant`(선례 `dim`), 면 `--background-inverse` + 글자 `--snow`, `BadgeTicket.module.css` 잉크색 글자 규칙에서 제외
- 계획 반환 면제: 1차 실행에서 아현이 파일 8개로 `plan_only`를 반환했다. 사용자가 2026-12-01 «한 번에 진행»으로 결정했다(쪼개지 않음). 변형 하나를 더하는 작업이고 100줄 미만이다. 카리나가 티켓을 만들 때 시험·문서·CSS 안전장치 파일을 세지 않아 규모 사전 판정이 빗나갔다.

### 잔여 이슈
-
