---
id: "20261201_0201"
category: Feature
priority: P2
status: CLOSED
created: 2026-12-01
parent: "20261130_1514"
---

# [Feature] /intro 시나리오 D·B를 실제 화면 캡처로 교체한다 (C-3)

## 핵심 요약

- 요구사항: `/intro` 시나리오 D(⑬~⑯)와 B(⑰~⑳)의 판을 판 조립(`menuPanels.tsx`) 대신 실제 서비스 화면 캡처로 바꾼다. C-1·C-2의 캡처 기반(숨은 캡처 경로·`capture.mjs`·`targets.meta.json` 좌표·`CapturePanel`)을 그대로 넓혀 쓴다. 마디 구성·시간·큰 글자·카메라·손가락 점·이름표 커서 연출은 PRD 5-4·5-5절 그대로 둔다. 상위 티켓 작업 분해의 C-3 가운데 시나리오 D·B 교체 부분이고, 시나리오 C 신규 제작은 다음 하위 티켓으로 나눈다(규모 때문).
- 구현 계획: (1) 숨은 캡처 경로에 두 시나리오가 쓰는 화면·상태를 더하고(아래 목록), (2) 캡처 대상·좌표를 `targets.json`에 더하고, (3) `scenarioDScenes.tsx`·`scenarioBScenes.tsx`가 캡처와 좌표로 판을 그리게 바꾼다. 캡처 실행은 카리나가 한다.
- 관련 파일: `jam-web/src/components/intro/scenes/scenarioDScenes.tsx`·`scenarioBScenes.tsx`·`sceneKit.tsx`·`menuScenes.tsx`(C-2 캡처 적용 방식 참고)·`CapturePanel.tsx`, `jam-web/src/lib/introCapture/`(`captureMeta.ts`·`captureView.ts`·`apiFixtures.ts`·`buildProps.ts`·`scenario.ts`·`CaptureScreens.tsx`·`CaptureShell.tsx`), `jam-web/src/app/dev-sample/intro-capture/[screen]/page.tsx`, `jam-web/scripts/intro-capture/capture.mjs`·`targets.json`. 실제 화면: 투데이(`(main)/page.tsx`), 동기화 결과·획득 연출(`jam-web/src/components/SyncButton.tsx`, `BadgeRevealOverlay.tsx`), 미션 상세(`(main)/missions/[id]`), 소식(`(main)/notifications/NotificationsClient.tsx`), 컬렉션 상세(`(main)/collections/[id]`), 체크인(`(main)/drops/DropsClient.tsx`).

## 배경 / 문제 정의

상위 티켓 20261130_1514의 2026-11-30 방향 전환에 따른 작업이다. C-2(티켓 20261201_0030)에서 메뉴 마디를 캡처로 바꿨고, 체크인 지도는 네이버 지도 인증이 localhost를 거절해 사용자가 지도 화면을 직접 제공하기로 했다(2026-12-01).

## 상세 요구사항

### 서비스/코드베이스 관점
- C-1·C-2와 같은 원칙: DB에 쓰지 않고, 실제 화면 컴포넌트를 복제하거나 고쳐 그리지 않는다. 데이터와 «동작 막기»만 바꾼다. 실제 유저 정보는 넣지 않는다(데모 유저, 가공 닉네임).
- 필요한 캡처(지도 제외):
  - 시나리오 D: 투데이(푸드트럭 홈 피드 카드, C-1 캡처 재사용), 미션 상세 기본·«참가» 눌림(C-1 재사용), 투데이 동기화 진행 중·획득 연출에 「광화문광장」 체크인 배지, 소식 화면에 «1/4 만났어요»~«미션 완료» 소식이 쌓인 상태와 챕터 게이지(챕터 2), 푸드트럭 한정 아이템 배지가 보이는 장소 카드.
  - 시나리오 B: 컬렉션 상세(9칸, 6/9와 9/9 완성 상태), 장소 카드 두 곳(«서울숲 곤충식물원» 조각 픽업, «뚝섬미술관»), 챕터 게이지 상승.
- **지도가 필요한 장면**(D ⑮ 체크인 지도, B ⑰ 9곳 핀 원경, ⑱·⑲ 지도 위 장소 카드): 사용자가 지도 화면을 제공하기로 했다. 지도가 없는 동안에는 장소 카드만 캡처한 이미지(지도 없는 배경)나 C-2와 같은 빈 판 틀로 물러서고, 지도 캡처가 들어오면 같은 자리에 바꿔 끼우게 이미지 id와 좌표 이름을 정해 둔다. 이름표 커서 «하루»·손가락 점은 `/intro` 연출로 캡처 위에 얹는다.
- 소식·획득 연출처럼 클라이언트가 `/api`로 받는 화면은 C-2처럼 GET 고정 응답으로 채운다. 쓰기와 그 밖의 `/api`는 막는다.
- 판 조립 코드는 시나리오 D·B가 더는 쓰지 않으면 정리한다(오픈·철학이 쓰는 것은 남긴다). 남기는 것과 지우는 것을 요약에 적는다.

### UI/UX 관점
- 연출은 PRD 5-4·5-5절 그대로다. 상태 전환은 겹친 캡처의 교차로 한다. 진행 숫자(1/4, 6/9, 9/9 등)는 캡처 속 화면 숫자와 맞춘다.
- 앞선 결정 유지: 레드 배경 배지 보상 행과 «Mystic» 노출을 피한다, 고정 용어(획득·드랍·픽업·체크인), 브랜드 이름 없음(«파트너 브랜드»), 위치 표시 «푸드트럭 · n/4»·«9조각 · n/4».
- 판 안 글자 크기: 가로 휴대폰(844×390)에서 정착한 장면의 판 안 글자가 화면 기준 12px 이상(상위 티켓 결정 표).
- 움직임 줄이기에서는 각 마디가 마지막 상태 캡처로 정지한다.

## 구현 계획

규모: 바뀌는 파일 약 12개, 약 800줄(추정, 캡처 이미지 제외). `plan_only` 기준을 넘는다. 근거와 면제 사유는 「주요 의사결정」.

| # | 파일 | 내용 | 예상 줄 |
|---|---|---|---|
| 1 | `jam-web/src/app/dev-sample/intro-capture/[screen]/page.tsx`, `jam-web/src/lib/introCapture/CaptureScreens.tsx` | 동기화·획득, 소식, 컬렉션 상세, 장소 카드 화면 값 추가 | 120 |
| 2 | `jam-web/src/lib/introCapture/buildProps.ts`·`scenario.ts`·`apiFixtures.ts` | 시나리오 D·B 데모 데이터와 GET 고정 응답 | 200 |
| 3 | `jam-web/scripts/intro-capture/targets.json` | 캡처 대상·상태·좌표 이름 추가 | 80 |
| 4 | `jam-web/src/components/intro/scenes/scenarioDScenes.tsx`·`scenarioBScenes.tsx` | 판을 캡처와 좌표로 그림 | 250 |
| 5 | `jam-web/src/components/intro/scenes/menuPanels.tsx`·`sceneKit.tsx` | 쓰지 않게 된 판 조립 정리 | -200 |
| 6 | 시험 | 새 화면 props에 유저 정보·Mystic 없음, 쓰기 거절, 시나리오 장면이 캡처·좌표를 쓰고 움직임 줄이기에서 마지막 캡처로 정지 | 100 |
| 7 | `docs/service/prd/intro/PRD.md` | 5-4·5-5·5-6절 갱신 | 30 |

## 완료 조건

- 시나리오 D·B의 판이 실제 화면 캡처로 보이고, 마디 구성·시간·큰 글자·카메라·손가락 점·이름표 커서가 PRD 5-4·5-5절과 같다. 손가락 점과 확대 중심이 기록된 좌표의 실제 요소 위에 놓인다.
- 캡처 중 쓰기 요청과 고정 응답 밖의 `/api` 요청이 0건, 콘솔 오류 0건이다(지도 캡처 제외). 캡처에 실제 유저 정보가 없다.
- 지도가 필요한 장면은 지도 캡처가 없을 때 정해진 대체 화면으로 보이고, 지도 캡처를 같은 id로 넣으면 그대로 바뀐다.
- `/intro`를 여는 동안 네트워크 요청이 같은 출처 정적 파일뿐이다.
- 가로 휴대폰(844×390)에서 정착한 장면의 판 안 글자가 화면 기준 12px 이상이다.
- 움직임 줄이기에서 각 마디가 마지막 상태로 정지하고 마디 이동이 된다.
- `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약

- 시나리오 D(⑬~⑯)와 B(⑰~⑳)의 판을 실제 화면 캡처 19장으로 바꿨다. 새 캡처 화면은 동기화 진행 중(sync-running), 획득 연출(sync-reveal), 장소 카드(poi-limited·poi-piece-1·poi-piece-2·poi-piece-2-empty), 소식(news-1~4), 챕터 게이지(gauge-start·full·next·risen), 컬렉션 상세(collection-6·collection-9)다. 투데이·미션 상세는 C-1 캡처를 함께 쓴다.
- 판 조립 코드는 정리했다. `menuPanels.tsx`에는 오픈·철학이 쓰는 TodayPanel·SyncPill·BadgeThumb·Gauge·판 틀만 남겼고, `demoData.ts`에서 시나리오 D·B용 데모 값을 지웠다.
- 재작업(사용자 결정 «실제 체크인장소로 바꿔»): 장소를 프로덕션에 실제로 있는 체크인 장소인 광화문역(시나리오 D)과 서울숲역·뚝섬역(시나리오 B)으로 바꿨다. 배지와 컬렉션은 한 행에서 이름·그림·등급을 함께 가져온다. 9조각 컬렉션은 «무명을 쫓는 야식가들»의 RARE 9칸이고, 푸드트럭 한정 아이템은 «시장 골목의 전설»의 «남은 순대»(RARE)다. 투데이 기본 화면과 게이지 시작 챕터를 챕터 3(420/1000)으로 맞췄고, 게이지가 오른 뒤에는 챕터 4다.
- 내보내기(`export-content.mjs`)에 badges.item_book_id와 poi.linked_badge_id 열을 더했다. 시나리오에 쓰는 배지(컬렉션 두 곳 72건, 체크인 배지 3건)와 장소 3곳은 따로 조회해 합친다. 배지 전체 조회 상한(1000건)보다 실제 배지 수(4190건)가 많아 생기는 누락을 막는다.
- 지도가 필요한 장면(⑮ 체크인 지도, ⑰ 핀 원경)은 지도 캡처가 오기 전까지 판 틀만 보인다. 같은 이미지 id로 넣으면 바뀐다.

### 변경된 파일
```
docs/service/prd/intro/PRD.md (5-4·5-5·5-6)
docs/service/prd/ui-components/tokens.md (자동 생성 사용량 표)
jam-web/scripts/intro-capture/export-content.mjs, targets.json
jam-web/src/app/dev-sample/intro-capture/[screen]/page.tsx
jam-web/src/components/intro/demoData.ts, introConfig.ts
jam-web/src/components/intro/scenes/scenarioDScenes.tsx, scenarioBScenes.tsx, sceneKit.tsx, menuPanels.tsx
jam-web/src/components/intro/scenes/__tests__/scenarioDScenes.test.tsx, scenarioBScenes.test.tsx, scenarioScenes.captures.test.tsx
jam-web/src/lib/i18n/ko.ts
jam-web/src/lib/introCapture/CaptureScreens.tsx, CaptureShell.tsx, CaptureClientParts.tsx, apiFixtures.ts, buildProps.ts, captureMeta.ts, content.ts, demoUser.ts, scenario.ts
jam-web/src/lib/introCapture/__tests__/introCapture.test.ts, introCaptureScreens.test.ts
jam-web/src/lib/introCapture/content.json (프로덕션 읽기 전용 내보내기, 카리나 실행)
jam-web/public/intro/captures/*.webp, targets.meta.json (캡처, 카리나 실행)
```

### 테스트 결과
- [x] 설치본 `scripts/verify.sh` 통과(21단계, 머지 전 리뷰 커밋 f7456c8fb에서 실행. 브랜치가 staging 끝에서 갈라져 머지 뒤 상태와 같다)
- [x] 캡처 28장 중 지도 2장을 뺀 26장: 고정 응답 밖 `/api` 요청 0건, 콘솔 오류 0건. 지도 2장(checkin-map·checkin-card)은 네이버 지도 인증 401로 실패해 버렸다(사용자가 지도 화면을 주기로 함)
- [x] 프로덕션 내보내기 확인: 체크인 배지 «광화문역»·«서울숲역»·«뚝섬역»(common, 그림 있음)이 들어왔고, 세 장소의 linked_badge_id가 같은 이름의 배지다. «무명을 쫓는 야식가들» RARE 9개가 모두 그림과 함께 들어왔다. «남은 순대»는 네 등급이 있고 RARE가 선택된다
- [x] 미리보기(가로 844×390)에서 `/intro` 시나리오 D·B를 재생해 새 캡처(광화문역 피드 카드·획득 연출·남은 순대 장소 카드·소식·게이지, 서울숲역 장소 카드·컬렉션 6/9)로 보이는 것을 확인했다

### UX Writing 검증 *(사용자 노출 텍스트가 있을 경우 필수)*
**가이드:** `docs/service/writing/UX_WRITING_GUIDELINE.md` 참조

- [x] 용어 일관성: 고정 용어만 사용 (획득·드랍·픽업·체크인·포인트 등). 게이트 체크리스트 12번에서 확인
- [x] 톤앤매너: 상황에 맞는 톤 (배지=신남, 거래=단호, 오류=전문)
- [x] 에러 메시지: 해당 없음(새 오류 문구 없음)
- [x] 문장 규칙: 해요체, 간결함, 마침표 위치 정확
- [x] 표기 규칙: 날짜/시간/금액/기간 직관적 형식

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
| 1차 | 4 | 474,053 | 93,970 / 16,521 | 29분 7초 | 160 |
| 2차 재작업 | 4 | 279,859 | 30,911 / 17,607 | 32분 12초 | 96 |
| 합계 | 8 | 753,912 | 124,881 / 34,128 | 61분 19초 | 256 |

### 주요 의사결정 / 핵심 메모

- 계획 반환 면제: 예상 규모가 파일 약 12개·약 800줄로 `plan_only` 기준을 넘는다. 상위 티켓 20261130_1514의 「작업 분해」 C-3이 이 범위를 정했고(시나리오 C 신규는 규모 때문에 다음 하위 티켓으로 분리), 사용자가 2026-12-01 «다음 진행해»라고 지시했다. 「구현 계획」을 파일 단위로 적고 이 근거로 면제한다.
- 지도 장면: 사용자가 2026-12-01 «지도 화면은 나중에 내가 제공해줄게»라고 했다. 지도 캡처 없이 진행하고 대체 화면으로 물러선다.
- 채원① 판정(1차·2차 모두): 재사용. 새 컴포넌트·토큰 없음, 승인 필요 항목 없음.
- 1차 결과: 게이트 WARN, 채원② 중대 문제 없음. 카리나가 캡처를 확인해 보니, 화면은 실제와 같았지만 이름과 그림의 짝이 맞지 않았다(«광화문광장» 체크인 배지에 «METRO 춘천역» 그림, «푸른 도토리» 같은 옛 데모 이름에 다른 배지 그림, «서울 9조각» 제목에 «SUNSET HUNTER LOG» 표지). 투데이 기본 화면은 챕터 3인데 게이지 장면은 챕터 1→2로 올라 숫자도 맞지 않았다. 원인: «광화문광장»·«서울숲 곤충식물원»·«뚝섬미술관»에는 실제 체크인 배지가 없어서, 이름은 지어 쓰고 그림은 다른 배지에서 골랐다.
- 사용자 결정(2026-12-01): «실제 체크인장소로 바꿔». 2차 재작업으로 장소와 배지·컬렉션을 프로덕션의 실제 짝으로 바꿨다(구현 내용 요약 참고). 장소와 배지 짝은 카리나가 프로덕션을 읽기 전용으로 조회해 정했다.
- 2차 결과: 게이트 WARN(아현 작업 폴더에서 DB를 조회할 수 없어 내보내기와 재캡처를 카리나 몫으로 넘김). 카리나가 내보내기·재캡처·미리보기 확인을 마쳐 WARN 사유를 해소했다. 채원② 중대 문제·제안 없음.
- 첫 실행 때 연출을 줄인 부분(1차 PRD에 반영): ⑬ 나머지 흐림 연출 제외, ⑰ 이름표 9개 제외, ⑲ 완성 카드 대신 6/9와 9/9 캡처의 교차, ⑰ 패닝 방향을 가로에서 세로로 바꿈, «1/4 만났어요»는 공지형 소식으로 넣음.
- 상태: 지도 캡처를 기다리느라 C-2(티켓 20261201_0030)와 같이 WAITING이었고, 티켓 20261201_1718(C-6)에서 지도 캡처 7장을 채워 두 티켓을 함께 닫았다(2026-12-01).

### 잔여 이슈
- (해소) 지도 캡처 대기였던 ⑮ 체크인 지도, ⑰ 핀 원경은 C-6에서 채웠다. 아래는 당시 기록이다. 지도가 오면 같은 이미지 id로 넣고, 핀 위치가 실제 체크인 장소인지도 같은 기준으로 확인한다(게이트 범위 밖 발견물 [참고], `jam-web/src/lib/i18n/ko.ts:2182`).
- 오픈 마디(①②)는 아직 옛 조립 판(«푸른 도토리», «오늘 받은» 등)을 쓴다. C-4의 «쓰지 않게 된 판 조립 정리»와 P3 티켓 20261130_2211(«주웠어요» 문구 정리)의 범위다.
