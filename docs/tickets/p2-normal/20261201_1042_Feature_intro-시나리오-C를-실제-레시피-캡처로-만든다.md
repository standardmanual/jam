---
id: "20261201_1042"
category: Feature
priority: P2
status: CLOSED
created: 2026-12-01
parent: "20261130_1514"
---

# [Feature] /intro 시나리오 C ㉑~㉔를 실제 레시피 «녹음 부스의 셔터 소리» 캡처로 만든다 (C-3 후반)

## 핵심 요약

- 요구사항: `/intro` 시나리오 B ⑳ 다음에 시나리오 C 마디 ㉑~㉔(38초)를 더한다. 판은 실제 서비스 화면 캡처(C-1~C-3 캡처 기반)이고, 레시피는 프로덕션의 실제 레시피 «녹음 부스의 셔터 소리»를 재료·보상·이름·그림 그대로 쓴다(사용자 결정 2026-12-01 «실제 레시피 그대로»). 스토리보드의 «다섯 트라이브에서 하나씩»은 실제 레시피 구조(칸 다섯 개가 한 컬렉션에서 나옴)와 맞지 않아 아래 「상세 요구사항」의 새 표로 바꾼다.
- 구현 계획: 숨은 캡처 경로에 믹스 화면 상태(재료 0·1·3·5칸, «믹스» 눌림, 결과)와 획득 연출·장소 카드 변형을 더하고, `scenarioCScenes.tsx`(신규)가 캡처·좌표로 마디를 그린다. 시나리오 D·B(`scenarioDScenes.tsx`·`scenarioBScenes.tsx`)의 구조를 그대로 따른다. 캡처 실행·내보내기는 카리나가 한다.
- 관련 파일: `jam-web/src/components/intro/IntroPlayer.tsx` 24행(`SCENES`), `jam-web/src/components/intro/scenes/scenarioBScenes.tsx`(장면 구조 참고, `SCENARIO_B_SCENES` 225행), `scenes/sceneKit.tsx`(`midPanel`·`layer`·`midView`·`Dot`·`bigText`), `jam-web/src/lib/introCapture/`(`CaptureScreens.tsx`·`buildProps.ts`의 `buildRevealItems`·`buildPoiCardProps`, `scenario.ts`, `apiFixtures.ts`, `content.ts`), `jam-web/src/app/dev-sample/intro-capture/[screen]/page.tsx`, `jam-web/scripts/intro-capture/targets.json`·`export-content.mjs`, 실제 믹스 화면 `jam-web/src/app/(main)/combine/page.tsx`·`CombineClient.tsx`·`RecipeSlotCard.tsx`·`RecipeRewardRow.tsx`·`PendingResultsSheet.tsx`(고치지 않고 props·고정 응답만 만든다), `jam-web/src/lib/i18n/ko.ts` `intro` 묶음(2178행 `scenarioB` 옆에 `scenarioC`).

## 배경 / 문제 정의

상위 티켓 20261130_1514 작업 분해 C-3의 후반부다. 앞부분(시나리오 D·B 캡처 교체)은 티켓 20261201_0201에서 했다. 판 조립 방식으로 만들던 시나리오 C(티켓 20261130_2312)는 방향 전환으로 중단했고, 이 티켓이 캡처 방식으로 새로 만든다.

프로덕션을 읽기 전용으로 조회한 결과(2026-12-01), 실제 레시피는 칸 다섯 개가 모두 한 트라이브의 한 컬렉션에서 나온다. 다섯 트라이브에서 하나씩 모으는 레시피는 없다. 사용자는 실제 레시피를 그대로 쓰기로 했다.

## 상세 요구사항

### 쓰는 실제 데이터 (프로덕션 읽기 전용 조회, 2026-12-01)

- 레시피: «녹음 부스의 셔터 소리»(`combination_recipes` id `6048cb5c-43e4-47e7-8e1a-a90dbd47bb58`, 보상 포인트 50, `grade_mode` `follow_materials`, 공개 시작 시각 없음, 칸 5개, 칸마다 같은 아이템의 네 등급이 허용됨).
- 재료(RARE, 모두 그림 있음, 컬렉션 «삼십 초의 소리» `46557b9f-ebf9-58f6-33a7-47067847ced1`, 트라이브 «비사이드 레코즈»): 칸 0 «USB 메모리»(`c470131e-6d61-4133-a92d-f659b2e3fceb`), 칸 1 «초시계»(`6725ea43-46b9-41f2-b47b-89a0d30f4dbe`), 칸 2 «팝필터»(`1ae949dd-e140-4e05-9e15-3946214c8683`), 칸 3 «방음 스펀지»(`cb8f6b24-770b-4ebf-9421-bcfd70cfbf72`), 칸 4 «12장 달력»(`a3156c8c-e276-4050-afd2-5b898f811779`).
- 보상(RARE 재료면 RARE): «반셔터 간판»(`1bbc0fb0-153c-4d26-8ab1-23499c5dde60`, 컬렉션 «골목길 필름 스냅»).
- 장소(실제 체크인 장소, 분류 `train_subway`, 체크인 배지 그림 있음): «합정역»(`61f21513-81c9-4cd6-beda-8b5a443371a3`), «홍대입구역»(`b0dec543-bca4-44ee-aa91-4d00e9f6422f`).
- 동기화로 아이템 배지가 생기는 규칙: 동기화는 소속 트라이브의 컬렉션에서만 아이템 배지를 발급한다(`docs/service/badge-engine/BADGE_ENGINE_UNIFIED.md` §3.0). 시나리오 C 화면에는 트라이브가 보이지 않으므로, 동기화 획득 연출의 «USB 메모리»는 비사이드 레코즈 소속 데모 유저의 결과로 둔다.

### 서비스/코드베이스 관점
- C-1~C-3과 같은 원칙: DB에 쓰지 않는다. 실제 화면 컴포넌트를 복제하거나 고쳐 그리지 않고, 서버 페이지가 넘기던 props와 GET 고정 응답만 만든다. 쓰기와 그 밖의 `/api`는 거절한다. 실제 유저 정보는 넣지 않는다.
- 배지·레시피·장소는 한 행에서 이름·그림·등급을 함께 가져온다. 이름만 짓거나 그림만 다른 배지에서 고르지 않는다(티켓 20261201_0201 결정). 레시피·재료·보상·장소 행이 내보내기에서 빠지지 않게 `export-content.mjs`에 이 레시피와 슬롯(`combination_recipes`·`combination_recipe_slots`, 필요한 열만), 재료·보상 배지, 장소 2곳을 id로 따로 읽어 합치는 조회를 더한다. SELECT 계열만 쓴다.
- 필요한 캡처(새 이미지 id 예시, 최종 id는 구현에서 정하고 PRD에 적는다):
  - 믹스 화면에서 레시피 «녹음 부스의 셔터 소리»를 고른 상태: 재료 0칸, 1칸(USB 메모리), 3칸(+초시계·팝필터), 5칸(«믹스» 활성), «믹스» 눌림.
  - 믹스 결과: 실제 믹스 화면이 성공 뒤 보여 주는 결과 화면(획득 연출이든 결과 시트든 실제 흐름 그대로)에 «반셔터 간판».
  - 동기화 획득 연출에 «USB 메모리»(기존 `reveal` 화면을 배지 값으로 고를 수 있게 넓힌다).
  - 장소 카드: «합정역»(초시계·팝필터), «홍대입구역»(방음 스펀지·12장 달력). 지도 없는 장소 카드 캡처로 두고, 지도 캡처 자리는 C-3과 같은 방식으로 예약한다.
- 투데이·게이지는 시나리오 C에 쓰지 않는다(소속 트라이브가 보이는 화면이 없게 한다).

### UI/UX 관점
- 새 스토리보드(사용자 결정 «실제 레시피 그대로»에 따라 바꾼 표, 38초). 위치 표시는 «레시피 · 1/4»~«레시피 · 4/4».

| 마디 | 초 | 판 | 큰 글자(판 밖) | 기법 |
|---|---|---|---|---|
| ㉑ | 0–4 | 믹스 화면, 레시피 «녹음 부스의 셔터 소리» 재료 0칸(다섯 재료 이름·그림이 보이는 상태) | «재료 다섯 개를 모으면» | 펼침 |
| | 4–9 | 같은 화면이 중경으로 올라옴 | | 상승 |
| ㉒ | 9–13 | 동기화 획득 연출에 «USB 메모리» | «하나는 동기화로» | 누름(동기화 알약) |
| | 13–21 | «합정역» 장소 카드(초시계·팝필터) → «홍대입구역» 장소 카드(방음 스펀지·12장 달력)로 넘어가며 장소마다 점이 픽업을 누름 | «나머지는 장소에서» | 패닝, 누름 |
| ㉓ | 21–29 | 믹스 화면 재료 1칸→3칸→5칸 교차, «믹스»를 점이 누름 | | 차례, 누름 |
| | 29–33 | 믹스 결과에 «반셔터 간판» | | 흐림등장 |
| ㉔ | 33–38 | 없음 | «레시피를 완성하면,» → «파트너 브랜드 혜택» | 교체 |

- 앞선 결정 유지: 레드 면(Mystic 등급, 배지 보상 행) 없음, 고정 용어(획득·드랍·픽업·체크인·믹스, «받다»·«줍다» 금지), 브랜드 이름 없음(«파트너 브랜드»), 판 안 글자는 가로 휴대폰(844×390)에서 정착한 장면 기준 12px 이상, 손가락 점은 «누름»이 있는 곳에만, 움직임 줄이기에서는 각 마디가 마지막 상태 캡처로 정지하고 점·커서를 그리지 않는다.
- 진행 숫자와 칸 수를 맞춘다(꽂힌 칸 수 = 화면 속 진행 표시).
- 실제 믹스 화면에 레드 면(Mystic 보상 행 등)이 보이면 그 상태를 피하는 데이터(RARE 재료와 RARE 보상)를 고른다. 피할 수 없으면 멈추고 보고한다.

## 구현 계획

규모: 바뀌는 파일 약 12개, 약 800줄(추정, 캡처 이미지 제외). `plan_only` 기준을 넘는다. 근거와 면제 사유는 「주요 의사결정」.

| # | 파일 | 내용 | 예상 줄 |
|---|---|---|---|
| 1 | `jam-web/scripts/intro-capture/export-content.mjs` | 레시피·슬롯·재료·보상·장소 2곳 읽기 전용 조회 추가 | 40 |
| 2 | `jam-web/src/lib/introCapture/content.ts`·`buildProps.ts`·`scenario.ts`·`apiFixtures.ts` | 믹스 화면 props·GET 고정 응답, 획득 연출 배지 선택, 장소 카드 2곳 | 220 |
| 3 | `jam-web/src/lib/introCapture/CaptureScreens.tsx`, `jam-web/src/app/dev-sample/intro-capture/[screen]/page.tsx` | `combine?filled=0|1|3|5`, `combine-result`, `reveal?badge=`, `poi-card?v=` 새 값 | 120 |
| 4 | `jam-web/scripts/intro-capture/targets.json` | 캡처 대상·상태·좌표 이름(재료 칸, «믹스» 단추 등) | 70 |
| 5 | `jam-web/src/components/intro/scenes/scenarioCScenes.tsx` (신규) | 마디 ㉑~㉔와 `SCENARIO_C_SCENES` | 220 |
| 6 | `jam-web/src/components/intro/IntroPlayer.tsx`, `introConfig.ts` | `SCENES`에 이어 붙임, 배치 상수 | 15 |
| 7 | `jam-web/src/lib/i18n/ko.ts` | `intro.scenarioC` 문구 | 20 |
| 8 | 시험 | 새 화면 props에 유저 정보·Mystic 없음, 레시피·재료·보상 이름과 그림이 한 행에서 옴, 쓰기 거절, 마디 길이·위치 표시, 움직임 줄이기 정지 | 120 |
| 9 | `docs/service/prd/intro/PRD.md` | 시나리오 C 절과 캡처 파일 계약 | 30 |

## 완료 조건

- 시나리오 B ⑳ 다음 마디가 ㉑이고 ㉑→㉔가 자동으로 이어진다. ㉔ 다음은 오픈 ①이다. 위치 표시가 «레시피 · 1/4»~«레시피 · 4/4»이고, 시나리오 D·B의 위치 표시는 그대로다.
- 마디 ㉑~㉔가 위 새 스토리보드 표의 순서·문구·기법대로 실제 화면 캡처 위에서 재생된다. 손가락 점과 확대 중심이 기록된 좌표의 실제 요소 위에 놓인다.
- 레시피·재료·보상·장소의 이름과 그림이 위 「쓰는 실제 데이터」의 프로덕션 행과 같다(카리나가 내보내기 뒤 확인해 완료 기록에 남긴다).
- 캡처 중 쓰기 요청과 고정 응답 밖의 `/api` 요청이 0건, 콘솔 오류 0건이다(지도 캡처 제외). 캡처에 실제 유저 정보와 레드 면이 없다.
- 가로 휴대폰(844×390)에서 정착한 장면의 판 안 글자가 화면 기준 12px 이상이다.
- 움직임 줄이기에서 각 마디가 마지막 상태로 정지하고 마디 이동이 된다.
- `scripts/verify.sh`가 통과한다.

---
## 완료 기록 *(작업 완료 후 작성)*

### 구현 내용 요약

- 시나리오 B ⑳ 다음에 시나리오 C ㉑~㉔(9·12·12·5초 = 38초, 위치 표시 «레시피 · 1/4»~«4/4»)를 더했다. ㉔ 다음은 오픈 ①이다. 장면 정의는 `scenes/scenarioCScenes.tsx`, 문구는 `ko.ts`의 `intro.scenarioC`, 명세는 PRD 5-5-2절이다.
- 판은 실제 화면 캡처 9장이다: 믹스 화면 재료 0·1·3·5칸(`combine-0|1|3|5`, 실제 `CombineClient`), 믹스 결과(`combine-result`, «반셔터 간판» RARE), 동기화 알약(`sync-pill`), 획득 연출(`sync-reveal-usb`, «USB 메모리» RARE), 장소 카드(`poi-hapjeong` 초시계·팝필터, `poi-hongdae` 방음 스펀지·12장 달력). 투데이·게이지는 쓰지 않아 소속 트라이브가 보이지 않는다.
- 내보내기(`export-content.mjs`)에 레시피·칸·재료·보상 배지·장소 2곳의 읽기 전용 조회를 더했다.
- 카리나 패치 ①: 재캡처 때 시나리오 B 컬렉션 9/9 캡처의 티켓 배경이 레드로 나왔다. 원인은 캡처 화면이 `deriveCoverTicketColor(undefined)`로 찍을 때마다 팔레트 색을 무작위로 고른 것이다. 실제 페이지처럼 `item_books.cover_params.bgHex`(«무명을 쫓는 야식가들» `#f31cb5`)를 내보내 쓰게 했다(타입·시험 포함). 6/9와 9/9가 같은 자홍색이 됐다.
- 카리나 패치 ②: 미리보기에서 ㉒ 뒷부분 장소 카드가 보이지 않았다. 판 틀은 `width: 100%`인데 두 카드를 모두 absolute로 띄워 부모 폭이 0이었다(실측 0×363). 첫 카드를 흐름 안에 두고 둘째 카드에 폭을 줬다.

### 변경된 파일
```
docs/service/prd/intro/PRD.md (5-5-2절)
docs/service/prd/ui-components/tokens.md (자동 생성 사용량 표)
jam-web/scripts/intro-capture/export-content.mjs, targets.json
jam-web/src/app/dev-sample/intro-capture/[screen]/page.tsx
jam-web/src/components/intro/IntroPlayer.tsx, introConfig.ts
jam-web/src/components/intro/scenes/scenarioCScenes.tsx (신규)
jam-web/src/components/intro/scenes/__tests__/scenarioCScenes.test.tsx (신규)
jam-web/src/lib/i18n/ko.ts
jam-web/src/lib/introCapture/CaptureScreens.tsx, buildProps.ts, captureMeta.ts, content.ts, scenario.ts, content.json
jam-web/src/lib/introCapture/__tests__/introCaptureScenarioC.test.ts (신규), introCaptureScreens.test.ts 외 기대값 2개
jam-web/public/intro/captures/ 새 9장 + collection-6·collection-9 + targets.meta.json (카리나 실행)
```

### 테스트 결과
- [x] 프로덕션 읽기 전용 내보내기 확인: 레시피 «녹음 부스의 셔터 소리» 1건, 칸 5개, 재료 5개(USB 메모리·초시계·팝필터·방음 스펀지·12장 달력)와 보상 «반셔터 간판»이 모두 RARE이고 그림이 있다. 장소 «합정역»·«홍대입구역» 행이 들어 있다
- [x] 캡처: 새 9장과 컬렉션 2장에서 고정 응답 밖 `/api` 0건, 콘솔 오류 0건. 지도 2장(checkin-map·checkin-card)은 네이버 지도 인증 401로 실패해 버렸다(C-2 대기 사항)
- [x] 캡처 눈 확인: 믹스 화면 레시피 이름과 칸 5개 이름·그림이 잘리지 않는다. 레드 면·Mystic이 없다. 결과에 «반셔터 간판»이 나온다
- [x] 미리보기(가로 844×390)에서 ㉑→㉔ 재생 확인: ㉑ 믹스 화면 펼침과 상승, ㉒ 동기화 알약→USB 메모리 획득→합정역→홍대입구역 패닝, ㉓ 칸 1→3→5 교차와 «믹스하기» 누름 뒤 «반셔터 간판», ㉔ 문구 교체
- [x] 설치본 verify(staging과 리뷰 커밋 955b617ee를 detached로 합친 상태): 21단계 중 test만 실패. 실패 시험 2개 가운데 `lockedItemExclusion.test.ts`는 따로 돌리면 통과하고 전체 재실행에서도 통과했다(부하 때 일시 실패). `cardFacePairs.test.tsx`는 staging만으로도 실패한다(다른 세션의 검색창 색 변경 `28ff78355`, 티켓 20261201_1120에 시험 기대값이 따라가지 않음). 이번 변경과 관계없다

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
| 1차 | 4 | 412,179 | 71,418 / 20,010 | 30분 7초 | 114 |
| 게이트만 재실행 1(FAIL) | 1 | 23,901 | 0 / 4,757 | 46초 | 6 |
| 게이트만 재실행 2 | 1 | 26,285 | 0 / 2,891 | 30초 | 5 |
| 게이트만 재실행 3 | 1 | 23,959 | 0 / 3,818 | 30초 | 4 |
| 합계 | 7 | 486,324 | 71,418 / 31,476 | 31분 53초 | 129 |

### 주요 의사결정 / 핵심 메모

- 실제 레시피 사용: 사용자가 2026-12-01 «실제 레시피 그대로»로 결정했다. 다섯 트라이브 예시 레시피(DB에 없는 구성)는 쓰지 않는다. 칸 5개이고 공개 중인 레시피 3개 가운데 «노을 구석의 트럭»은 재료가 시나리오 B 컬렉션(«무명을 쫓는 야식가들»)과 겹쳐서, «녹음 부스의 셔터 소리»를 골랐다(카리나 판단).
- 장소: 비사이드 레코즈 이야기와 어울리는 실제 체크인 장소 «합정역»·«홍대입구역»을 골랐다(카리나 판단).
- ㉔ 문구 «파트너 브랜드 혜택»: 판 밖 내레이션이고 시나리오 D·B와 같은 가상 마케팅 이벤트의 마무리라 그대로 둔다. 실제 레시피 보상(«반셔터 간판»·50P)은 ㉓ 결과 캡처가 보여 준다.
- 계획 반환 면제: 예상 규모가 파일 약 12개·약 800줄로 `plan_only` 기준을 넘는다. 상위 티켓 「작업 분해」 C-3이 이 범위를 정했고, 사용자가 2026-12-01 «시나리오 C 진행»이라고 지시했다. 「구현 계획」을 파일 단위로 적고 이 근거로 면제한다.

- 채원① 판정: 재사용. 새 컴포넌트·토큰 없음, 승인 필요 항목 없음.
- 1차 결과: 게이트 WARN(캡처 미검증), 채원② 중대 문제 없음.
- staging 이력 재작성(2026-12-01 10:50): 다른 세션이 `git pull --rebase origin staging` 뒤 `[배포]` push를 하면서, 아직 push하지 않았던 /intro 커밋들이 새 해시로 재배치돼 원격 staging에 올라갔다(내용 동일). 이 티켓의 리뷰 브랜치는 옛 base(bb80bf875)에서 갈라졌으므로, 카리나가 이 티켓 커밋 2개만 `git rebase --onto staging bb80bf875`로 새 staging 위에 옮겼다. 자동 생성 `tokens.md`는 충돌해 생성기로 다시 만들었다(커밋 040529a02).
- 게이트만 재실행: 카리나 패치 ①(표지 색)은 파일 3개로 gateOnly 기준(파일 2개·10줄 이내)을 하나 넘었다. 로직 판단이 없는 좁은 수정이라 직접 패치했다. 첫 재판정은 FAIL이었다(커밋된 content.json에 cover_params가 없어 저장소만으로 재현되지 않음, 타입·시험 없음). 보완(content.json·타입·시험) 뒤 PASS. 패치 ②(㉒ 판 폭, 파일 1개 3줄)도 PASS.
- 캡처 중 바뀐 기존 캡처 9장(today·sync-reveal 등)은 이전과 픽셀 수준 차이뿐이라 커밋하지 않았다.

### 잔여 이슈
- staging에 이미 있는 실패 시험 `src/components/ui/__tests__/cardFacePairs.test.tsx`(UserSearchBar 기대값 `--background-secondary` ↔ 실제 `--surface-on-inverse`)는 티켓 20261201_1120 쪽에서 고쳐야 한다.
- 믹스 화면 «유의사항» 문구에 «받지 못해요»·«받을 수 있어요»가 있다(실제 서비스 문구, 캡처에 보임). 고정 용어 정리는 서비스 쪽 문구 티켓에서 다룬다.
