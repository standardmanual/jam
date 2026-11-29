---
id: "20261130_0736"
category: Service
priority: P3
status: OPEN
created: 2026-11-30
---

# [Service] 같은 유저가 탈퇴를 두 번 누르는 경우와 prepare_account_deletion(263)의 실제 SQL(보관 표 복사)이 시험 밖에 있다

> 범위 밖 발견물(2026-11-30, JAM 2.0 오픈 승격 `/jam-ship` 5단계 병렬 점검).

## 핵심 요약

- 요구사항: 탈퇴 중복 호출이 안전한지, 263이 보관 표에 정확히 복사하는지 확인한다.
- 구현 계획: 라우트 시험에 중복 호출을 더하고 263을 롤백 트랜잭션으로 실측하는 절차를 남긴다.
- 관련 파일: `jam-web/src/app/api/account/delete/__tests__/route.test.ts`, `jam-web/src/lib/account/__tests__/retention.test.ts`, `jam-web/supabase/migrations/263_prepare_account_deletion.sql`

## 배경 / 문제 정의

- 테스트 공백 점검(민지 모드 ③, 2026-11-30, 참고·확신 보통). 실패 분기(어드민 거절, 정지 유저, 준비 RPC 실패, 아바타·Strava 해제 실패)는 시험이 있다.

## 완료 조건

- 위 요구사항이 충족되고 `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약


### 잔여 이슈
