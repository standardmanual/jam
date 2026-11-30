---
id: "20261130_1325"
category: Infra
priority: P3
status: CLOSED
created: 2026-11-30
---

# [Infra] 동결된 10번 운영 로직 문서를 가리키는 현재 문서·코드 참조를 SERVICE_OPERATIONS.md로 옮긴다

> 범위 밖 발견물(2026-11-30, 출시 직후 정리에서 `SERVICE_OPERATIONS.md`를 10번 문서로 덮어쓴 뒤).

## 핵심 요약

- 요구사항: `docs/plan/jam2/10 JAM 2.0 서비스 운영 로직.md`는 2026-11-30에 동결됐고, 같은 장·절 번호로 `docs/service/SERVICE_OPERATIONS.md`에 옮겼다. 지금 서비스의 사실을 가리키는 참조는 새 문서를 가리키게 바꾼다. 기획 폴더(`docs/plan/`)와 티켓·리포트의 지난 기록은 고치지 않는다.
- 구현 계획: `git grep -l "10 JAM 2.0 서비스 운영 로직" -- ':!docs/plan' ':!docs/tickets' ':!docs/operations' ':!docs/archive'`로 대상을 뽑아, 절 번호는 그대로 두고 경로만 바꾼다.
- 관련 파일(2026-11-30 기준): `.claude/agents/jam-marketer.md`, `.claude/agents/jam-pm.md`, `.claude/skills/jam-story/references/marketer-ops-bundle.md`, `docs/service/legal/TERMS_OF_SERVICE.md`, `docs/service/prd/chapter/PRD.md`, `docs/service/prd/content-automation/PRD.md`, `docs/service/prd/probability/PRD.md`, `jam-web/src/lib/admin/policyDashboard/policiesData.ts`, `jam-web/src/lib/badge-engine/timeBands.ts`

## 배경 / 문제 정의

- 두 문서가 같은 내용을 담고 있어, 참조가 동결본을 가리키면 이후 갱신이 반영되지 않은 쪽을 읽게 된다(`CLAUDE.md` 규칙 5의 중복).

## 완료 조건

- 위 대상 파일이 `SERVICE_OPERATIONS.md`를 가리키고 `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약
- 지금 서비스의 사실을 가리키는 8곳의 경로를 `docs/service/SERVICE_OPERATIONS.md`로 바꿨다(카리나, 2026-11-30). 절 번호는 두 문서가 같아 그대로 두었다.
  - 에이전트·스킬: `.claude/agents/jam-marketer.md`, `.claude/agents/jam-pm.md`, `.claude/skills/jam-story/references/marketer-ops-bundle.md`
  - PRD: `docs/service/prd/chapter/PRD.md`, `docs/service/prd/content-automation/PRD.md`(링크), `docs/service/prd/probability/PRD.md`
  - 코드 주석: `jam-web/src/lib/admin/policyDashboard/policiesData.ts` 4줄, `jam-web/src/lib/badge-engine/timeBands.ts` 4줄
- `docs/service/legal/TERMS_OF_SERVICE.md` 13줄은 «2026-10-22 기준 10번 문서를 근거로 했다»는 지난 사실이라 고치지 않았다.
- `scripts/verify.sh` 전 항목 통과.


### 잔여 이슈
