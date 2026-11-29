---
id: "20261130_0727"
category: Infra
priority: P1
status: CLOSED
created: 2026-11-30
closed: 2026-11-30
---

# [Infra] 343 백업 표가 RLS 없이 anon·authenticated에 읽기·쓰기 권한까지 열려 있던 것을 373으로 잠근다

> 범위 밖 발견물(2026-11-30, JAM 2.0 오픈 승격 `/jam-ship` 5단계 병렬 점검).

## 핵심 요약

- 요구사항: 백업 표 `user_onboarding_quests_backup_20261115`를 서버 전용으로 잠근다.
- 구현 계획: 마이그레이션 373(RLS 켜기, anon·authenticated 권한 회수, 사후 가드).
- 관련 파일: `jam-web/supabase/migrations/343_drop_user_onboarding_quests.sql` 19줄(CREATE TABLE AS), `jam-web/supabase/migrations/373_lock_user_onboarding_quests_backup.sql`

## 배경 / 문제 정의

- JAM 2.0 오픈 승격 전 보안 점검(민지 모드 ②, 2026-11-30)이 찾았다. 2026-11-30 읽기: RLS 꺼짐, anon·authenticated에 SELECT·INSERT·UPDATE·DELETE·TRUNCATE·REFERENCES·TRIGGER 권한, 2행(유저 id와 퀘스트 진행 기록).

## 완료 조건

- 위 요구사항이 충족되고 `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약
- 373을 롤백 실측(DB 불변 확인) 뒤 공용 DB에 적용했다(2026-11-30). 적용 뒤 권한은 postgres·service_role만 남았다.
- 같은 날 public 스키마에서 RLS가 꺼진 표를 다시 조회해 0개임을 확인했다.
- 실행 지표: 카리나 직접 처리(서브에이전트 없음).

### 잔여 이슈
