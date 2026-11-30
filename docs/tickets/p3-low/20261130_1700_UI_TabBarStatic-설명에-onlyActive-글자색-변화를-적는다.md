---
id: "20261130_1700"
category: UI
priority: P3
status: OPEN
created: 2026-11-30
parent: "20261130_1518"
---

# [UI] TabBarStatic 설명에 onlyActive 글자색 변화를 적는다

## 핵심 요약

- 요구사항: `TabBarStatic`의 JSDoc(정본 `jam-web/src/components/ui/TabBar.tsx` 약 96행)에 «`onlyActive`가 켜지면 켜진 칸의 아이콘·이름표가 바탕 위 글자색(`--foreground-on-page`)으로 바뀐다»는 설명을 더한다.
- 구현 계획: JSDoc 한 줄 추가. 동작 변경 없음.
- 관련 파일: `jam-web/src/components/ui/TabBar.tsx` 약 96행 `TabBarStatic` 위 주석.

## 배경 / 문제 정의

티켓 20261130_1518의 게이트 재실행(민지)에서 나온 범위 밖 발견물이다(`[참고]`, 확신도 보통). 글자색 변화는 스토리 주석과 인라인 주석에만 있고 컴포넌트 설명에는 없다. 판정에는 영향이 없었다.

## 상세 요구사항

### 서비스/코드베이스 관점
- 주석만 고친다.

## 구현 계획

`TabBarStatic` JSDoc의 `onlyActive` 설명 문장 뒤에 글자색 변화 한 문장을 더한다.

## 완료 조건

- `TabBar.tsx`의 `TabBarStatic` JSDoc에 `onlyActive`일 때 켜진 칸의 글자색이 `--foreground-on-page`로 바뀐다는 문장이 있다.
- 코드 동작(diff의 주석 외 줄)이 바뀌지 않는다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약

### 변경된 파일
```
-
```

### 테스트 결과
- [ ] 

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

### 잔여 이슈
-
