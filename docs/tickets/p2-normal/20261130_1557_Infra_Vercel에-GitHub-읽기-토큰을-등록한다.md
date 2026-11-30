---
id: "20261130_1557"
category: Infra
priority: P2
status: CLOSED
created: 2026-11-30
closed: 2026-11-30
---

# [Infra] 프로덕션·staging Vercel 환경에 `GITHUB_READ_TOKEN`을 등록한다

## 핵심 요약

- 요구사항: 사용자가 저장소 읽기 전용 GitHub 토큰(fine-grained, `standardmanual/jam` Contents·Deployments 읽기)을 만들어 Vercel `jam`·`jam-stage` 프로젝트의 Production 환경변수 `GITHUB_READ_TOKEN`으로 넣는다. 토큰 값은 사용자가 직접 넣는다(에이전트는 다루지 않는다).
- 구현 계획: 완료 조건을 채우는 최소 변경으로 한다.
- 관련 파일: Vercel 프로젝트 `jam`·`jam-stage` 환경변수, `jam-web/src/lib/admin/devBoard/github.ts` `getDefaultGithubReader`

## 배경 / 문제 정의

2026-11-30 /jam-ship 3단계 환경변수 대조에서 두 프로젝트 모두 `GITHUB_READ_TOKEN`이 없는 것을 확인했다. 티켓 20261130_1428로 상황판이 조회마다 GitHub을 새로 읽게 되어, 토큰이 없으면 비인증 한도(IP당 시간당 60번, 한 번 열 때 6~7번 호출)에 걸리기 쉽다. 사용자는 배포를 먼저 하고 토큰은 나중에 넣기로 했다(2026-11-30).

## 완료 조건

- `vercel env ls --environment production`에 두 프로젝트 모두 `GITHUB_READ_TOKEN`이 보인다.
- 등록 뒤 재배포한 상황판을 연속으로 열어도 「한도 초과」 안내가 뜨지 않는다.

---

## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약
- 사용자가 GitHub fine-grained 읽기 토큰을 만들어 Vercel `jam`·`jam-stage` 두 프로젝트의 Production 환경변수 `GITHUB_READ_TOKEN`(Sensitive)으로 등록하고 재배포했다(2026-11-30). 토큰 값은 에이전트가 다루지 않았다.
- 카리나가 등록과 재배포 결과를 확인했다(아래 테스트 결과).

### 변경된 파일
```
- (코드 변경 없음, Vercel 환경변수만 등록)
```

### 테스트 결과
- [x] `vercel env ls production`에 두 프로젝트 모두 `GITHUB_READ_TOKEN`(Secret, Production)이 보였다(2026-11-30 17:17 KST 확인).
- [x] 등록 뒤 재배포가 모두 Ready가 됐다. `jam`은 `jam-qndoqsu2y`(`dpl_47gmLz865ek6Ns4gHNeyjnZaDvBS`)이고 `j-a-m.app`이 실제로 이 배포를 서빙한다(`deploy-gate.mjs served` 일치). `jam-stage`는 `jam-stage-qdd596mp9`(`dpl_CAB9QoeQgRrWWmNnJ9ZJaAqrcD7e`)이고 `stage.j-a-m.app`에 연결돼 있다. 두 배포 모두 환경변수 등록 시각 뒤에 만들어졌다.
- [x] 사용자가 관리자 계정으로 상황판을 여러 번 열어 「한도 초과」 안내 없이 정상으로 보이는 것을 확인했다(2026-11-30). 에이전트의 브라우저에는 관리자 로그인이 없고, staging 자동 로그인 계정은 어드민을 열 수 없다(DEV_PROCESS_GUARDRAILS 패턴 13).
