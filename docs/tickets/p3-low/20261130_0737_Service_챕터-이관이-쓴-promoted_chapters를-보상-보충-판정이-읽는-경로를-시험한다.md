---
id: "20261130_0737"
category: Service
priority: P3
status: OPEN
created: 2026-11-30
---

# [Service] seed_20261127_chapter_jam_backfill_run.sql이 쓴 promoted_chapters를 findMissingRewardChapters가 읽는데, 실제 이관 결과 꼴로 시험한 적이 없다

> 범위 밖 발견물(2026-11-30, JAM 2.0 오픈 승격 `/jam-ship` 5단계 병렬 점검).

## 핵심 요약

- 요구사항: 이관 결과 행 꼴을 그대로 넣어 보충 판정이 맞는지 확인한다.
- 구현 계획: grant.test.ts에 이관 결과 꼴의 fixture를 더한다.
- 관련 파일: `jam-web/src/lib/chapter/reward/__tests__/grant.test.ts` 416~453줄, `jam-web/supabase/migrations/seed_20261127_chapter_jam_backfill_run.sql`

## 배경 / 문제 정의

- 테스트 공백 점검(민지 모드 ③, 2026-11-30, 참고·확신 낮음). 2026-11-30 이관 대조에서 이관이 올린 챕터는 0이라 지금 실제 영향은 없다.

## 완료 조건

- 위 요구사항이 충족되고 `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약


### 잔여 이슈
