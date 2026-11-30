---
id: "20261130_1704"
category: Admin
priority: P3
status: OPEN
created: 2026-11-30
parent: "20261130_1530"
specs:
  - docs/service/prd/asset-generator/PRD.md
---

# [Admin] 프리셋 업로드의 Content-Type·SVG 내용·주소 경로 검사를 좁힌다

## 핵심 요약
- 요구사항: 보안 점검의 [참고] 세 가지를 묶는다. ① png 업로드의 Content-Type을 클라이언트가 보낸 `file.type`으로 쓴다(`contentTypeOf`). ② 서버가 SVG·PNG 실제 내용(매직바이트, `<script>`·`onload`)을 검사하지 않는다. ③ `engineState.ts`의 주소 검증이 호스트만 대조하고 경로 접두(`asset-generator/presets/{id}/`)는 보지 않는다.
- 구현 계획: Content-Type을 확장자에서 서버가 정하고, SVG는 스크립트·이벤트 속성을 거절하는 검사를 검토하고, 주소 검증에 경로 접두를 더한다.
- 관련 파일: `jam-web/src/app/api/admin/asset-generator/presets/route.ts`(`contentTypeOf`), `jam-web/src/lib/asset-generator/engineState.ts`(주소 검증)

## 배경 / 문제 정의
티켓 20261130_1530 배포 전 보안 점검(민지 모드 ②, 2026-11-30), 발견물 모두 [참고]. 지금 영향이 작은 근거: 올리는 사람은 어드민뿐이고, 저장 API가 클라이언트 주소를 모두 버리며, `images` 버킷의 허용 MIME이 이미지·video/mp4로 잠겨 있고 상한이 5MB다(2026-11-30 운영 DB `storage.buckets` 조회로 확인). SVG를 `<img>`나 인라인 DOM으로 직접 렌더하는 경로가 새로 생기면 우선순위를 올린다.

## 완료 조건
- 세 항목 각각 바꾸거나, 바꾸지 않는 이유를 티켓에 적는다. 바꾼 항목은 라우트·검증 시험으로 확인한다.

