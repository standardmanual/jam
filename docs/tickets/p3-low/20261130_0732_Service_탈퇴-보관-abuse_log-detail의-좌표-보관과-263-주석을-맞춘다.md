---
id: "20261130_0732"
category: Service
priority: P3
status: OPEN
created: 2026-11-30
---

# [Service] prepare_account_deletion(263)이 보관하는 abuse_log의 detail에 탐지 시점 좌표가 들어 있어 «좌표는 담지 않는다»는 주석과 다르게 읽힌다

> 범위 밖 발견물(2026-11-30, JAM 2.0 오픈 승격 `/jam-ship` 5단계 병렬 점검).

## 핵심 요약

- 요구사항: 보관 대상 abuse_log의 좌표 처리 방침을 정하고 SQL·주석·방침 문서를 맞춘다.
- 구현 계획: 좌표를 빼고 보관할지, 보관 근거를 방침에 적을지 사용자와 정한다.
- 관련 파일: `jam-web/supabase/migrations/263_prepare_account_deletion.sql` 22줄 주석과 abuse_log 복사 부분, `docs/service/legal/` 개인정보처리방침 원고

## 배경 / 문제 정의

- 보안 점검(민지 모드 ②, 2026-11-30, 참고·확신 높음). 보관 표는 RLS가 켜져 있고 anon·authenticated 권한이 회수돼 있다(262 41~44줄). 연결 끊기 파기 범위는 티켓 `20261022_0500`, 약관 조항 충돌은 `20260929_1303`이 맡는다.

## 완료 조건

- 위 요구사항이 충족되고 `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약


### 잔여 이슈
