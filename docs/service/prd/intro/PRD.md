---
type: prd
description: "로그인 없이 열리는 서비스 소개 인터랙티브 페이지 /intro의 목적, 공개 범위, 무대·폰 목업·미니 모드·가로 유도·마디 이동·조작 장치 규칙과 오픈 마디 ①②의 구성을 코드 기준으로 정의한 PRD다."
related:
  - "20261130_1514"
  - "20261130_1518"
  - "20261130_1843"
  - "20261130_2329"
  - "20261201_1256"
  - "20261201_1446"
code:
  - "jam-web/src/app/intro/page.tsx"
  - "jam-web/src/components/intro/IntroPlayer.tsx"
  - "jam-web/src/components/intro/introConfig.ts"
  - "jam-web/src/components/intro/scenes/menuScenes.tsx"
  - "jam-web/src/components/intro/scenes/philosophyScenes.tsx"
  - "jam-web/src/components/intro/scenes/menuPanels.tsx"
  - "jam-web/src/components/intro/player/sceneNavigation.ts"
  - "jam-web/src/proxy.ts"
  - "jam-web/scripts/intro-capture/capture.mjs"
  - "jam-web/src/lib/introCapture/buildProps.ts"
---

# /intro 서비스 소개 인터랙티브 페이지 PRD

> 상위 기획은 티켓 `20261130_1514`(전체 스토리보드와 하위 티켓 7개), 이 문서가 다루는 구현은 하위 티켓 `20261130_1518`(플레이어·가로 유도·오픈 마디 ①②)이다.
> 철학·메뉴·시나리오 마디는 이후 하위 티켓에서 이 플레이어 위에 올라온다.

## 1. 목적과 범위

가입하지 않은 사람에게 서비스를 영상처럼 짧게 보여 준다. 영상 파일 없이 HTML 요소의 위치·크기·투명도·흐림을 움직인다. 소리는 없다.

- 경로: `/intro`. `(main)` 그룹 밖이라 탭바 레이아웃과 인증 흐름을 타지 않는다.
- 공개: `jam-web/src/proxy.ts`의 `publicPaths`에 `/intro`가 있어 로그인 없이 열린다.
- 호출 금지: Supabase·Strava·지도 API를 부르지 않는다. 판은 실제 화면 캡처 이미지(`public/intro/captures/`)와 좌표만 읽고, 문구는 `ko.ts`, 로컬 배지 그림 목록은 `demoData.ts`다.
- 화면 부품: 표시 전용 정본(`TopNavBar`, `ChapterGaugeCard`, `BadgeRevealCarousel`의 판 안 표시 변형, `TabBarStatic`)만 쓴다. `SyncButton`처럼 API를 부르거나 `createPortal`·`useRouter`로 판 밖에 그리는 컴포넌트는 쓰지 않는다.
- 문구: 사용자에게 보이는 글자는 `ko.ts`의 `intro` 묶음에 있다.

## 2. 무대와 폰 목업

| 항목 | 규칙 |
|---|---|
| 무대 | 순수 검정 바탕(`--intro-stage-background`) 위 16:9. 실제 보이는 높이(`100dvh`)와 폭에 맞춰 비율을 지키며 줄이거나 늘린다. 무대 바깥도 검정이고, 가로에서 좌우 safe-area는 무대 바깥에 둔다. `themeColor`도 검정이다. |
| 좌표 | 장면은 무대 좌표 640×360으로 그리고 통째로 `scale`한다. 값은 `introConfig.ts`에 있다. |
| 폰 목업 | 서비스 화면(캡처)은 폰 목업 안에 통째로 보인다(2-1절). 확대·카메라로 화면을 자르지 않는다. |
| 이동 | 폰 전체를 옮기는 패닝(⑥ 원경 5대, ㉒㉖ 카드→카드)과 등장·퇴장 흐림뿐이다. 폰 안 화면은 고정이고 캡처만 불투명도로 바뀐다. 확대로 판을 줄이거나 키우는 카메라 단계(원경·중경·근경)는 없다. |
| 흐림 | `INTRO_BLUR_ENABLED` 하나로 켜고 끈다. 끄면 크기·투명도만 쓴다. 폰이 패닝하는 동안은 걸지 않고 폰·글자 개별 요소에만 건다. |
| 움직임 줄이기 | 각 장면은 마지막 상태로 멈추고 흐림·이동이 없다. 마디 이동은 된다. |

## 2-1. 폰 목업과 미니 모드 (티켓 `20261201_1850` C-7)

사용자 지시(2026-12-01) «잘린 서비스 화면들을 폰 목업 안에 넣어», «스켈레톤 UI처럼 표시하되 메뉴 제목이나 로고·CTA 버튼 정도는 짧은 텍스트로, 서비스를 그대로 축약, 홈 피드 카드나 배지 목록은 배지 이미지를 작게», «미션 이미지는 회색 배경 없이 가득 채워», «홈 피드 카드도». 앞선 «실제 화면만» 결정은 «실제 화면의 미니멀 축약»으로 바뀐다.

### 폰 목업

| 항목 | 규칙 |
|---|---|
| 크기 | 폰 높이 328(무대 위·아래 여백 16씩), 베젤 6, 화면 높이 316, 화면 폭 = 316×390/844 ≈ 146, 폰 폭 ≈ 158. 화면 배율 = 146/390 ≈ 0.374(`PHONE_SCALE`). 값은 `introConfig.ts`의 `PHONE_*`다. |
| 면·선·색 | 베젤 면 `--background-inverse`, 둘레 선 1px `--border-on-page`, 화면 바탕 `--background`, 펀치홀 `--intro-stage-background`(지름 6, 화면 위에서 6 아래, 가운데). 바깥 모서리 `rounded-3xl`, 화면 모서리 `rounded-2xl`. 새 토큰·정본 변경은 없다. |
| 넣지 않는 것 | 그림자·유리·반사·그라데이션·측면 버튼·레드 면·시계·상태 바·홈 바. 장식이라 `aria-hidden`이고 눌리지 않는다. |
| 안 화면 | 캡처 이미지는 화면 폭 100%·비율 유지·위 정렬이라 정착한 장면에서 네 가장자리가 잘리지 않는다. 긴 캡처 ⑦·⑩(메뉴)만 폰 화면 안에서 `translateY`로 넘기고(`MENU_CAPTURE_SCROLL_MS`), 컬렉션 상세(`collection-6`·`collection-9`)는 화면보다 긴 캡처라 조각 칸이 화면 위쪽에 오게 놓고 아래가 이어진다. |
| 자리 | 폰은 좌우 한쪽(`PHONE_SIDE_X` 56)에 두고 큰 글자는 반대편(폭 `PHONE_TEXT_WIDTH` 260, 간격 `PHONE_TEXT_GAP` 56)에 둔다. 한 마디 안에서 폰 자리를 옮기지 않고 화면(캡처)만 크로스페이드한다. 폰 두 대는 같은 높이·같은 선에 간격 16(`PHONE_GAP`)으로 나란히 둔다(⑮ 6초 이후·⑲ 7초 이후: 소식·컬렉션 폰 옆에 챕터 게이지 폰). 폰 한 쪽 자리는 `sceneKit.tsx`의 `phoneLeft`·`phoneTextBox`가 정한다. |
| 로딩·빈 상태 | 폰 틀과 화면 바탕은 고정 크기로 먼저 보이고 캡처는 불투명도로 나타난다. 캡처가 없거나 읽지 못하면 같은 크기의 글자 없는 빈 폰 화면이다(요청·오류 없음). |
| 부품 | `components/intro/scenes/PhoneMockup.tsx`(틀), `CapturePanel.tsx`(틀 안 캡처 층), `sceneKit.tsx`(`PhoneSlot`·`GaugePanel`·`phoneView`·`screenPoint`). 점·커서 좌표는 `phoneView`로 줄어든 이미지 위 meta 비율에서 `screenPoint`가 계산한다(손으로 맞추지 않는다). |

### 글자 크기 규칙(사용자 결정)

폰 안 화면에는 «정착한 장면에서 판 안 글자 12px 이상» 규칙을 적용하지 않는다(화면 배율 0.374라 서비스 14px 글자는 약 5px이 된다). 폰 안 글자는 읽는 글자가 아니라 «여기에 버튼이 있다»는 형태 신호이고, 의미는 폰 밖 큰 글자가 전한다. 시험의 12px 계산은 폰 밖 큰 글자와 손가락 점(터치 크기)으로 좁히고, 폰 안 검사는 «캡처가 폰 화면 안에 통째로 들어온다»(`phoneMockup.test.tsx`)로 바꿨다.

### 미니 모드 (캡처 경로 전용)

실제 서비스 화면을 그대로 그린 뒤 DOM을 바꿔 글자를 막대로, 배지 그림을 작게 만든 화면을 캡처한다. 변환 코드(`src/lib/introCapture/CaptureMini.tsx`)는 캡처 경로(`dev-sample/intro-capture/[screen]?mini=1`, `(main)` 밖·noindex·프로덕션 404)에서만 켜지고 `/intro` 번들에 들어가지 않는다(시험이 import 그래프로 확인한다). 서비스 화면 컴포넌트·`components/ui/`는 고치지 않는다.

- 글자: 유지 목록 밖 글자는 `<span data-mini-bar>`로 감싸 글자를 투명(`-webkit-text-fill-color`)하게 하고 글자색 `--mini-bar-alpha`(18%)의 배경 막대를 같은 자리·폭·줄 구성(`box-decoration-break: clone`)으로 그린다. 두 글자 이하(숫자·시간)는 최소 폭 0.7em이다. 막대 농도는 화면별로 다르게 두지 않고 `MINI_BAR_ALPHA` 하나다(저대비 화면이 있으면 22~28%로 올린다).
- 유지 목록(글자 그대로):

  | 선택자 | 의미 |
  |---|---|
  | `button` | CTA·필터 칩·알약 |
  | `[role='tab']` | 탭 |
  | `h1`·`h2` | 로고·메뉴·섹션 제목 |
  | `header`·`nav` | 상단 바 |
  | `.jam-tabbar` | 하단 탭바 |

- 그림: **줄이는 것은 배지 그림뿐**이다. 경로 허용 목록 `img[src*="/images/badges/"]`·`img[src*="/images/item_books/"]`에 있는 그림만 `scale(0.7)`(`MINI_BADGE_SCALE`)을 건다. 미션 표지·홈 피드 카드 표지(`/images/today_cards/`·`/images/ops-inbox/`)·지도 이미지와 마커·아바타는 허용 목록에 없어 변환이 걸리지 않는다(새 그림 경로도 기본은 «줄이지 않음»). 표지는 자기 칸을 `object-fit: cover`로 가득 채워야 하고 칸 뒤 회색·분홍 배경이 비치면 완료가 아니다. 안 덮이면 서비스 코드가 아니라 `CaptureMini`에서 표지 `img`에 `object-fit: cover`·폭·높이 100% 보정을 거는 방식으로 푼다.
- 지도(`[data-fake-map-ready]`) 안은 변환하지 않는다. SVG·스크립트·스타일도 건너뛴다.
- 재적용: 화면이 바뀌거나(눌림 등) 새 DOM이 생기면 `MutationObserver`로 다시 적용한다. 적용이 끝나 있는 동안만 `<html data-mini-ready>`가 붙고, `capture.mjs`는 이 표식 뒤에만 요소 상자를 재고 찍는다(기본이 미니 모드, `--no-mini`로 끔). 막대로 바뀐 글자도 `textContent`는 그대로라 `button:has-text('…')` 같은 선택자가 그대로 맞는다.

## 3. 가로 유도

휴대폰(마우스 호버가 없는 기기)만 거친다. PC는 바로 무대를 연다. 방향은 `matchMedia('(orientation: landscape)')`와 `innerWidth > innerHeight`를 함께 본다. 방향을 읽기 전 첫 렌더는 검정 화면만 보인다.

| 단계 | 화면 | 동작 |
|---|---|---|
| ① 세로 진입 | 휴대폰 윤곽 선 아이콘이 90° 돌아가는 동작 반복, «가로로 돌려서 보세요», 맨 아래 «세로로 볼게요» | 4초 동안 돌리지 않으면 세로 고정 안내 문구를 더한다 |
| ② 가로 감지 | «탭해서 시작» (화면 전체가 탭 영역) | 탭하면 전체 화면·가로 고정을 요청하고(실패는 조용히 넘김) 재생을 시작한다 |
| ③ 재생 중 세로 전환 | 재생이 멈추고 ①의 안내 | 가로로 돌아오면 멈춘 곳에서 이어진다 |
| ④ «세로로 볼게요» | 16:9 무대를 화면 폭에 맞춰 축소, 위아래 검정 | 같은 조작 규칙 |

## 4. 마디 이동과 조작 장치

| 항목 | 규칙 |
|---|---|
| 입력 | 휴대폰은 무대 위에서 위로 쓸면 다음, 아래로 쓸면 이전. PC는 휠·트랙패드·위아래 방향키. 스페이스는 일시정지·재생이다. |
| 판정 | 40px 이상 쓸거나 빠르게 튕기면 넘긴다. 짧은 탭은 조작 장치를 보여 준다(판정 함수는 `player/sceneNavigation.ts`). |
| 한 번에 하나 | 전환 0.3초(퇴장) 동안 새 마디 준비, 0.5초 동안 입력을 받지 않는다. 휠 관성은 잠금을 연장해 막는다. |
| 전환 | 지금 마디가 흐려지며 빠지고 새 마디가 처음부터 재생된다. 일시정지 중이어도 넘기면 재생이 다시 시작된다. |
| 양 끝 | 첫 마디에서 이전은 반응이 없고, 마지막 마디에서 다음은 첫 마디로 간다. 마디가 끝나면 다음 마디로 자동으로 이어진다. |
| 위치 표시 | 넘길 때마다 무대 위쪽 가운데에 «오픈 · 1/2»·«철학 · 1/3» 같은 표시가 1초 보인다. |
| 조작 장치 | 평소에는 없고 탭하면 3초 보인다: 일시정지·재생, 챕터 이동(오픈·철학 활성), «소리 없음». |
| 브라우저 동작 | `touch-action: none`, `overscroll-behavior: none`으로 당겨서 새로고침과 주소창 접힘을 막는다. 판 안 요소는 눌리지 않는다. |
| 경과 시간 | 한 곳(`player/useScenePlayer.ts`)에서만 센다. |

## 5. 오픈 마디 ①② (14초)

| 마디 | 초 | 무대 | 글자 | 기법 |
|---|---|---|---|---|
| ① | 0–1.5 | 가운데 탭바 캡슐에서 투데이만 커지고 나머지는 접힌다 | | 확대 |
| | 1.5–5 | | «하던 대로 [달리고 → 걷고 → 타고 → 오르고]» | 타자, 교체 |
| | 5–7 | 글자가 왼쪽으로 밀리고 오른쪽에 동기화 알약 | «끝나면 [동기화 알약]» | 슬롯 |
| ② | 7–10 | 투데이 폰이 올라오고 손가락 점이 동기화 알약을 누른다 | | 상승, 누름 |
| | 10–14 | 같은 판 위에서 획득 연출 배지 카드 3장이 0.8초 간격으로 바뀌고 마지막이 JAM 카드 | 오른쪽 «오늘 획득한 [배지 그림 슬롯]» (왼쪽 정렬) | 차례, 슬롯 |

장면 정의는 `components/intro/scenes/openScenes.tsx`, 기법 부품은 `components/intro/motion/`(타자·교체·흐림 등장·그림 슬롯·손가락 점)에 있다.

### 오픈 ② 실제 화면 캡처 (티켓 `20261201_1443` C-5a)

- ②의 판은 실제 화면 캡처 한 장 위에 층을 겹쳐 불투명도로 바꾼다(시나리오 C ㉒와 같은 방식). 층: `today-open`(투데이) → `reveal-open-1`·`reveal-open-2`·`reveal-open-3`(획득 연출 배지 카드) → `reveal-open-jam`(JAM 카드). 7–10초 판이 아래에서 올라오고(0.1초, 900ms) 1.5초에 점이 `syncButton` 좌표(`today-open` meta)로 올라와 약 2.1초에 누르고, 3.0초에 투데이 → 카드 1로 바뀌고 오른쪽 열이 나온다. 카드는 3.2초부터 0.8초마다 바뀌어 마지막 JAM 카드에서 멈춘다. 점은 판이 움직이기 전인 3.0초에 빠진다(스토리보드는 3.5초지만 판이 움직이는 동안 점이 알약에서 떨어져 보인다). 움직임 줄이기는 처음부터 JAM 카드만 보이고 점은 없으며 오른쪽 열도 보인다. 보이지 않는 동안의 판·오른쪽 열은 `inert`와 `aria-hidden`이다.
- 투데이: 시나리오 D(푸드트럭) 카드가 아니라 내보낸 홈 피드 카드 한 장이다. 기준은 표지 이미지 없는 텍스트 박스(`feed_type=text_box`)의 `mission_spotlight`·`badge_spotlight` 카드이고 글에 «받다»·«줍다»·Mystic이 없을 것. 고른 행은 «이번 시즌 최대 400P 미션»(`OPEN_FEED_CARD_ID`, `scenario.ts`)이고 이 행이 없으면 같은 기준의 다음 행, 그것도 없으면 카드 없이 그린다. 상태 띠는 신규 유저가 보는 실제 안내 문구(`d.todayStatus.suggestionMissions`)와 팔로잉 시작 안내이고 푸드트럭 미션이 아니다. 인사·챕터 게이지는 데모 유저 값이다.
- 획득 카드 3장: 실제 아이템 배지 «한 입 핫도그»(RARE)·«넘어진 의자»(EPIC)·«초시계»(RARE). 이름·그림·등급은 `content.json`의 한 행에서 나오고 설명만 «아이템 배지 획득»(`ko.ts` `intro.open.revealDescription`)이다. JAM 카드의 숫자는 데모 값(`OPEN_REVEAL_JAM`)이고 문구는 정본 화면이 그리는 `d.today.syncJamEarned`다.
- 오른쪽 열 «오늘 획득한 [슬롯]»의 슬롯 그림은 카드 3장과 같은 배지 그림을 256px webp로 줄여 둔 로컬 파일(`public/intro/badges/open-*.webp`, `demoData.ts`의 `OPEN_SLOT_IMAGES`)이다. 폰은 왼쪽이고 이 열은 폰 반대편(`phoneTextBox('left')`, 왼쪽 정렬·세로 가운데)이다.
- 숨은 경로 새 화면 값: `today?open=1`, `reveal?open=1`(배지 카드 3장 + JAM 카드). 획득 연출은 시작 카드 번호를 받지 않아 카드 번호는 주소가 아니라 `targets.json`의 `press` 단계(`ArrowRight`를 0·1·2·3번)로 만든다. 새 캡처 id: `today-open`(좌표 `syncButton`·`todayFeedCard`)·`reveal-open-1`·`reveal-open-2`·`reveal-open-3`·`reveal-open-jam`.
- 폰 목업(2-1절): 투데이·획득 연출 캡처는 폰 화면 폭 100%로 통째로 보인다. 폰이 아래에서 올라오는 연출(900ms)은 그대로이고 확대는 없다. 알약이 화면 위쪽에 놓여 카드가 같이 보이는지는 재촬영 뒤 844×390에서 눈으로 확인한다.

## 5-2. 철학 마디 ③④⑤ (15초, 마디당 5초)

티켓 `20261130_1728`. 마디 ②의 다음이 ③이고, ⑤의 다음은 오픈 ①이다. 위치 표시는 «철학 · 1/3»~«철학 · 3/3».

티켓 `20261201_1446` C-5b부터 세 마디의 판은 모두 **실제 화면 캡처 한 장(또는 층)** 이다(사용자 결정 «실제 화면만»). 판을 조립하지 않으므로 서비스에 없는 카드·행·그림은 없다. 판 위치 표시와 마디 길이(5초)는 그대로다.

| 마디 | 무대 | 글자 | 기법 |
|---|---|---|---|
| ③ | 오른쪽 폰(폰 목업)에 실제 투데이 캡처(`today-strava`: 챕터 게이지 아랫부분 + «진행» 칸 «Strava 동기화하면 시작해요» + 팔로잉 칸)가 흐림에서 들어와 약 1초 선명하다가 흐려지며 물러난다(opacity 0.25·scale 0.92·blur 6, 1.0초부터 1초) | 폰 반대편(왼쪽) «새 운동 습관은»(1.2~3.0초) → «필요 없어요»(3.0초~), 같은 자리 | 흐림 등장, 교체 |
| ④ | 친구 활동 피드 캡처(`feed-friends`, 행 4개: 배지 획득(Rare)·미션 완료·배지 획득(Epic)·아이템 픽업)가 왼쪽 폰(폰 목업)에 한 번에 흐림에서 들어오고, 이름표 커서 «이하루»(1.5초)·«박민준»(1.9초)가 폰 아래에서 올라와 각각 첫째·셋째 행 상자 오른쪽 끝 안쪽을 가리킨다 | 폰 오른쪽 «겨루지 않고, 함께 봐요»(0.5초) | 흐림 등장, 이름표 |
| ⑤ | 트라이브 선택 화면 캡처(`tribe-pick-0`~`5`, 카드 5장이 세로로 한 화면, 그림 자리 없음, 하단 탭바 없음)가 왼쪽 폰(폰 목업)에 통째로 들어온다. 0~1.6초 선택 없음, 1.6초부터 0.6초마다 `tribe-pick-1`→`5`가 앞 층 위에서 불투명도(500ms)로 나타난다 | 폰 오른쪽 열(④와 같은 자리)에 «다섯 트라이브, / 다섯 이야기»(0.5초) 두 줄과 그 아래 트라이브 이름 한 줄이 1.6초부터 0.6초마다 선택과 같은 순서로 바뀐다 | 흐림 등장, 교체 |

④의 행 4개는 캡처 안에 이미 있어 «0.3초 간격으로 나온다»는 연출은 없다(캡처 한 장으로 불가능, 사용자 결정 «실제 화면만»의 결과). 이름표가 박자를 맡는다. ⑤의 부채꼴 펼침·카드별 밝아짐·카드 그림도 없다(실제 트라이브에 이미지가 없어 실제 화면에는 그림이 없다. 이미지가 생기면 같은 방법으로 다시 찍는다). ⑤ 큰 글자는 폰 오른쪽 열에 둔다(사용자 승인 2026-12-01, 폰 목업 이후에도 같다).

보이지 않는 동안(아직 나오지 않은 판·커서·글자·교체 낱말)은 `inert`와 `aria-hidden`이다. 움직임 줄이기: ③ 물러난 투데이 + «필요 없어요», ④ 피드 캡처 + 이름표 두 개 최종 위치 + 글자, ⑤ `tribe-pick-0` + «다섯 트라이브, 다섯 이야기»(이름 교체 줄은 그리지 않음).
장면 정의는 `components/intro/scenes/philosophyScenes.tsx`(판 부품은 `sceneKit.tsx`), 문구는 `ko.ts`의 `intro.philosophy`다. 트라이브 이름 5개(`tribeNames`)는 `/intro`가 `content.json`을 직접 읽지 않게(번들) 이름만 `ko.ts`에 두고, 시험이 내보낸 활성 트라이브의 순서·철자와 같은지 확인한다. 트라이브 `sort_order`가 모두 같아 순서는 내보낸 순서(실제 온보딩 화면과 같은 조회 순서)다.

### 철학 캡처 파일 계약 (티켓 `20261201_1446` C-5b)

- 새 이미지 id 8개: `today-strava`(좌표 `todayStatusLeft`)·`feed-friends`(좌표 `feedList`·`feedRow1`·`feedRow3`)·`tribe-pick-0`~`tribe-pick-5`(좌표 `tribeList`).
- 숨은 경로 새 화면 값: `today?strava=none`(«진행» 칸이 Strava 안내, 상단 바도 미연동 모양, 카드는 오픈 ②와 같은 실제 홈 피드 카드), `feed`(실제 `FeedSection`에 행 4개), `tribe?pick=0..5`(실제 `TribeStep`, 0은 선택 없음). 트라이브 화면은 캡처 틀 `CaptureShell`의 `frame="onboarding"`(탭바 없음, `PAGE_GRADIENT_BACKGROUND`)로 그린다. 피드 행의 배지는 액티비티 배지 행 하나(이름·그림·등급), 미션은 실제 미션 행, 픽업 장소는 실제 장소 행이다. 친구 이름은 화면에 없고 `/intro`가 이름표로 얹는다. 유저 정보는 없고 user id는 가공 값이다.
- 가로 휴대폰(844×390): 폰 안 글자 12px 규칙은 폰 목업 이후 적용하지 않는다(2-1절). 시험은 같은 마디에서 겹치는 캡처(`tribe-pick-0`~`5`)의 크기가 같은지만 meta로 확인한다.
- 정리: 철학 판 조립(가짜 Strava 카드·피드 행·부채꼴 카드)과 `demoData.ts`의 `DEMO_FEED_*`·`DEMO_TRIBE*`, `public/intro/badges/tribes/`, `ko.ts`의 `strava`·`feedRows`·`tribes`·`menu`의 `collections`·`pois`·`missions`·`profileName`을 지웠다. 오픈 ①이 쓰는 `SyncPill`·`BadgeThumb`·(`menuPanels.tsx`), `DEMO_SLOT_IMAGES`·`OPEN_SLOT_IMAGES`와 `public/intro/badges/` 바로 아래 그림, `people`(«이하루»·«박민준»)은 쓰는 곳이 있어 남겼다.

## 5-3. 메뉴 마디 ⑥~⑫ (33초)

티켓 `20261130_1843`. 철학 ⑤의 다음이 ⑥이고, ⑫의 다음은 오픈 ①이다. 위치 표시는 «메뉴 · 1/7»~«메뉴 · 7/7», 챕터 이동의 «메뉴»는 ⑥으로 간다. 판은 실제 서비스 화면 캡처 이미지(티켓 `20261201_0030` C-2, 5-6절)이고 눌리지 않는다. 캡처 파일이 아직 없으면 글자 없는 빈 폰 화면으로 물러선다. `/intro`는 지도 API를 부르지 않고 캡처 이미지만 쓴다. 지도가 있는 캡처 7장은 제공받은 지도 이미지 위에 실제 체크인 화면을 그린 것이다(5-6절 «지도 캡처»). 손가락 점은 `targets.meta.json`의 요소 좌표 비율로 계산한다(폰 목업 이후 확대 중심은 없다).

| 마디 | 길이 | 무대 | 글자 | 기법 |
|---|---|---|---|---|
| ⑥ | 4초 | 폰 5대(투데이·배지·체크인·미션·인벤토리)를 `MENU_FAR_SCALE`(0.75)로 줄여 나란히 놓고 가로로만 왼쪽으로 흐르며(감속), 각 폰 위에 탭 이름 | 탭 이름 5개 | 패닝 |
| ⑦ | 5초 | 왼쪽 폰: 투데이 긴 캡처가 폰 화면 안에서 위로 스크롤 | «오늘의 나를 한눈에» | 차례 |
| ⑧ | 5초 | 배지 캡처: 손가락 점이 탭 3개(액티비티 → 컬렉션 → 체크인)를 차례로 누르고 탭이 선택된 캡처 3장이 불투명도로 바뀜 | «움직임 · 물건 · 장소», 눌린 탭에 맞는 낱말이 강조 | 누름, 교체 |
| ⑨ | 5초 | 체크인 캡처: 마커 하나를 누르면 지도 캡처가 장소 카드가 올라온 캡처로 바뀜 | «가까운 장소에 두고, / 가져와요» | 누름, 상승 |
| ⑩ | 5초 | 미션 목록 캡처: 긴 캡처가 위로 두 번 넘어감 | «기간 안에 목표를 / 채우는 도전» | 차례 |
| ⑪ | 5초 | 인벤토리 캡처: 빈 칸을 누르면 그 칸이 채워지고 «n/n»이 1 오른 캡처로 바뀜 | «모으고, 꽂고, 섞어요» | 누름 |
| ⑫ | 4초 | 프로필 캡처 전체가 폰에 보이고 손가락 점이 «트라이브 · 챕터 N» 줄 위에 놓임(확대 없음) | 오른쪽 «나의 이야기가 쌓이는 곳» | 점 |

⑦~⑫는 폰을 왼쪽, 글자를 오른쪽 같은 자리에 둔다(폰 자리 고정). 움직임 줄이기: 각 마디가 마지막 상태로 정지한다(⑥ 패닝 끝, ⑧ 체크인 탭 활성, ⑨ 장소 카드 올라온 상태, ⑪ 배지가 꽂힌 상태).
장면 정의는 `components/intro/scenes/menuScenes.tsx`, 폰 부품(`PhoneSlot`·`phoneView`·`screenPoint`)은 `sceneKit.tsx`, 문구는 `ko.ts`의 `intro.menu`다. `menuPanels.tsx`에는 오픈 ①이 쓰는 동기화 알약·배지 그림 조각만 남았다(판 틀은 `PhoneMockup.tsx`가 대체했다). 배지 판의 세 탭 이름은 서비스의 실제 탭(액티비티·체크인·컬렉션)이다.

## 5-4. 시나리오 D «푸드트럭이 떴다!» 마디 ⑬~⑯ (38초)

티켓 `20261130_1926`, 판은 실제 화면 캡처로 교체(티켓 `20261201_0201` C-3). 메뉴 ⑫의 다음이 ⑬이고, ⑯의 다음은 오픈 ①이다(지금 만든 마지막 마디 기준). 위치 표시는 «푸드트럭 · 1/4»~«푸드트럭 · 4/4», 챕터 이동의 «시나리오»는 ⑬으로 간다. 판은 캡처 이미지(5-6절)이고 눌리지 않는다. 캡처가 없으면 글자 없는 빈 폰 화면으로 물러선다. 폰은 왼쪽에 고정하고 손가락 점은 `targets.meta.json` 비율 좌표에서 계산한다(확대 없음).

| 마디 | 길이 | 무대 | 글자 | 기법 |
|---|---|---|---|---|
| ⑬ | 11초 | 0–3초 판 없음 / 3–7초 투데이 캡처(`today`)에서 푸드트럭 홈 피드 카드로 점이 눌림 / 7–11초 미션 상세 기본(`mission-default`) → 점이 «참가»를 누르면 눌림 캡처(`mission-pressed`)로 교차 | «푸드트럭이 떴다!» | 타자, 누름, 교차 |
| ⑭ | 9초 | 0–3초 글자 / 3–6초 투데이 캡처(확대 없이 같은 폰), 누르면 «동기화 진행 중» 캡처(`sync-running`) / 6–9초 획득 연출 캡처(`sync-reveal`, «광화문역» 체크인 배지, 이름·그림·등급은 장소 `광화문역`의 `linked_badge_id` 배지 한 행) | «광화문역을 지나서 달리면» | 교체, 누름 |
| ⑮ | 12초 | 0–6초 장소 카드 캡처(`poi-limited`, 지도 캡처 `map-poi-limited`가 있으면 그것)에서 푸드트럭 한정 아이템 배지(컬렉션 «시장 골목의 전설»의 «남은 순대», 실제 이름·그림 짝)를 누름 / 6–12초 같은 왼쪽 폰 안에서 소식 캡처 `news-1`→`news-4`(«1/4 만났어요»→«2/4»→«3/4»→«미션 완료»가 위에 쌓인 모습)로 바뀌고, 그 옆 두 번째 폰에 챕터 게이지 캡처 `gauge-start`→`gauge-full`→`gauge-next`(투데이 기본 화면의 챕터가 N이면 «챕터 N+1») | «그 자리에서만»(앞 6초) | 누름, 교차 |
| ⑯ | 6초 | 글자만 | «네 번 모두 만나면, 파트너 브랜드 혜택» | 교체 |

움직임 줄이기: ⑬은 «참가» 눌림 캡처, ⑭는 획득 연출 캡처, ⑮는 `news-4`와 `gauge-next`(«미션 완료»·다음 챕터), ⑯은 «파트너 브랜드 혜택»으로 정지한다(이전에는 ⑬이 눌림 직전의 미션 상세였다). 혜택은 «파트너 브랜드 혜택»으로만 쓰고 브랜드 이름·로고 글자·사람 형상은 없다. 진행 숫자(1/4~4/4)는 소식 캡처의 행 수와 같다. «나머지가 흐려지고 «참가»만 남는» 연출은 캡처 한 장에서 만들 수 없어 뺐다.
소식 행은 어드민이 쓴 문장을 그대로 그리는 공지형 소식(`announcement`)으로 채운다(실제 소식 종류에는 «1/4 만났어요» 문구가 없다).
장면 정의는 `components/intro/scenes/scenarioDScenes.tsx`, 공용 부품은 `sceneKit.tsx`, 문구는 `ko.ts`의 `intro.scenarioD`다.

## 5-5. 시나리오 B «도시에 흩어진 9조각» 마디 ⑰~⑳ (38초)

티켓 `20261130_2217`, 판은 실제 화면 캡처로 교체(티켓 `20261201_0201` C-3). ⑯의 다음이 ⑰이고 ⑳의 다음은 오픈 ①이다(지금 만든 마지막 마디 기준). 위치 표시는 «9조각 · 1/4»~«9조각 · 4/4», 챕터 이동 «시나리오»는 그대로 ⑬으로 간다. 판은 눌리지 않는다.

| 마디 | 길이 | 판 | 큰 글자(판 밖) |
|---|---|---|---|
| ⑰ | 8초 | 0–3초 판 없음 / 3–8초 오른쪽 폰에 지도 캡처(`map-pins`, 9곳 핀)가 폰 화면 안에서 천천히 넘어감(화면보다 길 때만). 지도 캡처가 없으면 빈 폰 화면 | «도시에 흩어진 [그림 슬롯]»→«9조각» |
| ⑱ | 11초 | 0–6초 «서울숲역» 장소 카드 캡처(`poi-piece-1`, 장소 카드의 조각도 같은 컬렉션 배지, 지도 캡처 `map-poi-piece-1`이 있으면 그것)에서 점이 조각을 누름 / 6–11초 컬렉션 «무명을 쫓는 야식가들» 상세 캡처 6/9(`collection-6`, 칸은 그 컬렉션 RARE 배지 9개의 실제 이름·그림 순서) | «장소마다 한 조각씩»(앞 6초) |
| ⑲ | 13초 | 0–7초 «뚝섬역» 장소 카드(`poi-piece-2-empty` → 이름표 커서 «이하루»(`--jam-blue`)가 7번 조각을 내려놓으면 `poi-piece-2`로 교차, 점이 조각을 누름) / 7–13초 같은 폰에 컬렉션 상세 9/9 완성(`collection-9`), 옆 폰에 챕터 게이지 캡처 `gauge-start`→`gauge-risen`(상승) | «남는 건 두고,»→«필요한 건 가져와요»(앞 7초) |
| ⑳ | 6초 | 없음 | «완성하면 한정 아이템 배지»→«가장 높은 등급이면 파트너 브랜드 혜택» |

바뀐 점: 이전 코드 판의 ⑰ 핀 이름표 9개 레이어와 ⑲ 완성 카드(`CollectionGridCard`)는 뺐다(핀·이름은 지도 캡처가, 완성은 컬렉션 상세 캡처의 «컬렉션 완성!» 알림이 보인다). 칸이 하나씩 차는 단계(6→9)는 두 캡처의 교차로 대신한다. 폰 안 글자 12px 규칙은 적용하지 않는다(2-1절). ⑰은 폰이 오른쪽·큰 글자가 왼쪽이고 ⑱⑲는 폰이 왼쪽·큰 글자가 오른쪽이며, ⑲ 7초부터 컬렉션 폰 옆에 게이지 폰이 나온다. 움직임 줄이기: ⑰은 «9조각»+지도 판, ⑱은 `collection-6`, ⑲는 `collection-9`+`gauge-risen`, ⑳은 마지막 문구로 정지하고 손가락 점·커서는 그리지 않는다.
장면 정의는 `components/intro/scenes/scenarioBScenes.tsx`, 문구는 `ko.ts`의 `intro.scenarioB`다. 장소·배지·컬렉션 이름은 프로덕션에 실제로 있는 체크인 장소(`서울숲역`·`뚝섬역`·`광화문역`, 분류 `train_subway`)와 그 배지·컬렉션 행의 이름·그림 짝이다(티켓 `20261201_0201` 재작업, 사용자 결정 2026-12-01 «실제 체크인장소로 바꿔»). 푸드트럭 이야기는 시나리오 연출이다.

## 5-5-2. 시나리오 C «실제 레시피» 마디 ㉑~㉔ (38초)

티켓 `20261201_1042`(사용자 결정 2026-12-01 «실제 레시피 그대로»). ⑳의 다음이 ㉑이고 ㉔의 다음은 오픈 ①이다. 위치 표시는 «레시피 · 1/4»~«레시피 · 4/4»이고 시나리오 D·B 표시는 그대로다. 레시피·재료·보상·장소는 프로덕션 행 그대로다: 레시피 «녹음 부스의 셔터 소리»(보상 50포인트, 등급 대응형, 칸 5개), 재료 «USB 메모리»·«초시계»·«팝필터»·«방음 스펀지»·«12장 달력»(RARE, 컬렉션 «삼십 초의 소리»), 보상 «반셔터 간판»(RARE), 장소 «합정역»·«홍대입구역»(분류 지하철). id는 `scenario.ts`와 `export-content.mjs` 상단에 있다. 슬롯 후보와 보상 배지는 RARE 행만 쓰고 Mystic·레드 면은 어떤 캡처에도 없다.

| 마디 | 길이 | 판 | 큰 글자(판 밖) |
|---|---|---|---|
| ㉑ | 9초 | 오른쪽 폰에 믹스 화면 재료 0칸(`combine-0`), 폰 자리는 마디 안에서 고정(확대·올라옴 없음) | «재료 다섯 개를 모으면»(앞 4초, 폰 왼쪽) |
| ㉒ | 12초 | 0–4초 동기화 알약(`sync-pill`)을 점이 누르면 USB 메모리 획득 연출(`sync-reveal-usb`) / 4–12초 «합정역»(`poi-hapjeong`, 초시계·팝필터)에서 픽업을 누르고 폰 전체가 옆으로 패닝해 «홍대입구역»(`poi-hongdae`, 방음 스펀지·12장 달력)에서 픽업을 누름 | «하나는 동기화로»(앞 3.6초) → «나머지는 장소에서» |
| ㉓ | 12초 | 믹스 화면 재료 1칸(`combine-1`)→3칸(`combine-3`)→5칸(`combine-5`) 교차, 점이 «믹스» 단추를 누름, 8초부터 결과(`combine-result`, 반셔터 간판 획득 연출) | 없음 |
| ㉔ | 5초 | 없음 | «레시피를 완성하면,»→«파트너 브랜드 혜택»(가운데 정렬은 시리즈를 마무리하는 이 마디만) |

- 캡처 id(스크립트가 만든다): `combine-0`·`combine-1`·`combine-3`·`combine-5`·`combine-result`·`sync-pill`·`sync-reveal-usb`·`poi-hapjeong`·`poi-hongdae`. 새 대상 이름: `combineRecipeRow`·`combineSlotGrid`·`mixButton`(`syncButton`·`poiPickupButton`·`poiPieceRow`는 재사용).
- 새 화면 값(숨은 경로): `combine?filled=0|1|3|5`(실제 `CombineClient`, 칸을 채우는 것은 `targets.json`의 클릭 단계이고 주소의 `?recipe=`는 없으면 시나리오 레시피로 보낸다)·`combine-result`·`sync-pill`(상단 바 동기화 알약만)·`reveal?badge=usb`(투데이 없이 상단 바 위 획득 연출)·`poi-card?v=hapjeong|hongdae`. 투데이·게이지는 쓰지 않는다(소속 트라이브가 보이지 않게). 실제 믹스 화면에는 숫자 진행 표시가 없고 칸이 채워지는 것으로 진행을 보인다.
- 믹스 결과는 실제 흐름(`CombineClient`의 성공 결과 `BadgeRevealOverlay`)처럼 배지 카드만 보이고 포인트 숫자는 믹스 화면 보상 행(50 Point)에 있다. 믹스 요청은 쓰기라 보내지 않고 결과 화면을 값으로 직접 연다.
- 내보내기: `combination_recipes`·`combination_recipe_slots`를 레시피 id로, 칸의 허용 배지와 보상 배지를 id로, 장소 2곳을 id로 읽는다(SELECT만). 믹스 화면·동기화 알약은 확대 없이 폰 화면에 통째로 보인다(2-1절). 재료 칸 이름은 막대가 되므로 칸 이름을 읽는 장면이 아니다.
- 장면 정의는 `components/intro/scenes/scenarioCScenes.tsx`, 문구는 `ko.ts`의 `intro.scenarioC`다.

## 5-5-3. 시나리오 A «이어달리기» 마디 ㉕~㉘ (38초)

티켓 `20261201_1256`(사용자 결정 2026-12-01 «실제 화면만»). ㉔의 다음이 ㉕이고 ㉘의 다음은 오픈 ①이다. 위치 표시는 «이어달리기 · 1/4»~«이어달리기 · 4/4»이고 앞 시나리오 표시는 그대로다. 실제 서비스에 없는 화면(«23명의 손을 거쳤어요» 홈 피드 카드·레드 면·배지 보상 행)은 만들지 않는다. 미션 «드랍하고, 픽업하고, 이어가기»(보상 10포인트), 장소 «남산»·«북악산»(분류 산), 아이템 «종이 버스표»(RARE, 컬렉션 «행운의 잡동사니»)는 프로덕션 행 그대로다. id는 `scenario.ts`와 `export-content.mjs` 상단에 있다. 일련번호는 데모 값 42를 실제 시트 형식(4자리 prefix + 6자리 숫자, 예 `JAMR000042`)으로 쓰고 prefix는 데모 값이다. «박민준»(`--jam-purple`)·«정소윤»(`--jam-yellow`)는 데모 닉네임이다.

| 마디 | 길이 | 판 | 큰 글자(판 밖) |
|---|---|---|---|
| ㉕ | 8초 | 0–4초 없음 / 4–8초 미션 상세(`relay-mission-default`), 점이 «참가»를 누르면 `relay-mission-pressed` | «혼자 이기는 달리기 말고,»→«함께 잇는 달리기»(왼쪽, 앞 3.6초, 움직임 줄이기는 폰 오른쪽 열) |
| ㉖ | 12초 | 0–6초 «남산» 빈 카드(`relay-poi-namsan-empty`)→«박민준»이 드랍한 카드(`relay-poi-namsan`)→픽업 시트(`relay-pickup-sheet`)→점이 픽업을 누르면 빈 카드 / 6–12초 폰 전체가 옆으로 패닝해 «북악산» 빈 카드(`relay-poi-bukak-empty`)→드랍 개체 선택 시트(`relay-drop-sheet`)→점이 «종이 버스표»를 고르면 내 아이템 카드(`relay-poi-bukak-mine`) | «내가 달린 만큼 더 멀리»(패닝 뒤) |
| ㉗ | 10초 | 북악산 카드에 «정소윤»이 와서 점이 픽업을 누르면 빈 카드로 교차, 5.2초부터 소식(`relay-news`, 맨 위 줄 «정소윤님이 종이 버스표를 픽업했어요») | 없음 |
| ㉘ | 8초 | 없음 | «가장 길게 이어진 이어달리기의 주자 모두에게»→«파트너 브랜드 혜택»→«그중 몇 명은,»→«브랜드 앰버서더로.»(마지막 약 3초) |

- 캡처 id(스크립트가 만든다): `relay-mission-default`·`relay-mission-pressed`·`relay-poi-namsan-empty`·`relay-poi-namsan`·`relay-pickup-sheet`·`relay-poi-bukak-empty`·`relay-drop-sheet`·`relay-poi-bukak-mine`·`relay-news`. 새 대상 이름: `poiSerial`·`poiSheetButton`·`poiDropCandidate`·`newsTopRow`(`missionJoinButton`·`poiPickupButton`·`poiPieceRow`는 재사용).
- 새 화면 값(숨은 경로): `mission?relay=1`·`poi-card?v=relay-namsan-empty|relay-namsan|relay-bukak-empty|relay-bukak-mine`·`poi-sheet?v=relay-pickup|relay-drop`(장소 카드 위에 실제 `BadgeDetailSheet`·`ItemCandidateSheet`)·`news?relay=1`. 실제 화면 컴포넌트는 고치지 않고 props만 만든다. 드랍 시트는 같은 배지를 두 장(일련번호 7·42) 가진 상태다(실제 시트가 2장 이상일 때만 열리기 때문).
- 내보내기: 미션 1건(`missionDetails`)·장소 2곳·아이템 배지 1건을 id로, 미션 조건 라벨(`badge_metric_labels`)을 조건 키로 읽는다(SELECT만). 라벨이 없으면 조건 불릿 대신 조건 문구로 물러선다.
- 지도 캡처 자리: 남산→북악산 원경 패닝(㉖)은 만들지 않는다(티켓 20261201_1718, 제공받은 지도 이미지의 지역과 맞지 않고 사용자가 요청한 범위 밖이다). 카드→카드는 폰 두 대가 통째로 옆으로 넘어간다(`PHONE_PAN_STEP`, 두 번째 폰은 패닝 전에 무대 밖 오른쪽).
- 폰 안 글자는 12px 규칙을 적용하지 않는다(2-1절). 폰은 왼쪽에 고정하고, 이름표 커서는 폰 오른쪽 위 바깥에서 들어와 아이템 자리로 간다.
- 장면 정의는 `components/intro/scenes/scenarioAScenes.tsx`(`PhoneSlot`·`phoneView`는 `sceneKit.tsx` 공용), 문구는 `ko.ts`의 `intro.scenarioA`다.

## 5-6. 캡처 기반 (티켓 20261130_2329 C-1)

판 조립 방식 대신 실제 서비스 화면 캡처를 쓰기 위한 기반이다. 이미지는 `public/intro/captures/`에 webp로 커밋한다.

- 컨텐츠 내보내기: `jam-web/scripts/intro-capture/export-content.mjs`가 프로덕션 컨텐츠(배지·장소·트라이브·미션·홈 피드 카드, 화면에 필요한 열만)를 SELECT로만 읽어 `jam-web/src/lib/introCapture/content.json`에 쓴다. 유저 이름·사진·기록은 내보내지 않고 데모 값(`demoUser.ts`)을 쓴다. 시나리오에 쓰는 배지·장소는 상위 1000건 밖이어도 빠지지 않게 이름·컬렉션 id(`item_book_id`)로 따로 읽어 합치고, 장소의 `linked_badge_id`로 체크인 배지 행을 찾는다. 시나리오 덧붙임(«푸드트럭 네 번 만나기» 미션, «푸드트럭이 떴다!» 홈 피드 카드, 브랜드 이름 «파트너 브랜드»)은 `scenario.ts`다.
- 숨은 경로: `/dev-sample/intro-capture/{today|mission}`(로그인 레이아웃 밖, noindex, 메뉴·홈 링크 없음). 실제 화면 컴포넌트에 서버 페이지가 넘기던 props를 데이터로 만들어 넘긴다. 프로덕션 배포(VERCEL_ENV=production)에서는 404이고 `proxy.ts` 공개 경로에도 넣지 않는다.
- 동작 막기: `CaptureShell`이 `/api/` fetch를 거절하고 gtag·sendBeacon을 빈 함수로 바꾼다. 캡처 스크립트도 `/api/**`를 끊고 한 건이라도 나가면 실패로 알린다.
- 상태 고르기: 화면은 주소(`today`, `mission`)로, 미션 «참가» 눌림은 컴포넌트 안 상태라 `targets.json`의 `steps`(클릭)로 고른다.
- 캡처 절차: ① 메인 작업 폴더에서 `node jam-web/scripts/intro-capture/export-content.mjs` ② `jam-web`에서 `npm run dev` ③ `jam-web`에서 `node scripts/intro-capture/capture.mjs --channel chrome`(폭 390·배율 3·reducedMotion, 도움말 `--help`).

### 메뉴 캡처 파일 계약 (티켓 20261201_0030 C-2)

- 이미지: `public/intro/captures/{id}.webp`. id는 `today`·`today-full`·`badges-activity`·`badges-collection`·`badges-checkin`·`checkin-map`·`checkin-card`·`missions`·`missions-full`·`inventory-empty`·`inventory-filled`·`profile`(12장). 긴 캡처(`today-full`·`missions-full`)는 ⑦·⑩ 스크롤용이다.
- 좌표: `public/intro/captures/targets.meta.json` = `{"version":1,"images":{"<id>":{"width","height","targets":{"<이름>":{"x","y","w","h"}}}}}`. 이미지 픽셀 기준 요소 경계 상자이고 `capture.mjs`가 기록한다(`--only`로 일부만 돌리면 그 id만 바뀐다). 대상 이름은 `badgesTab.activity`·`badgesTab.collection`·`badgesTab.checkin`·`checkinMarker`·`inventoryEmptySlot`·`profileTribeLine`이다. 읽기는 `src/lib/introCapture/captureMeta.ts` 한 곳이다.
- 파일이 없을 때: meta에 항목이 없으면 이미지를 요청하지 않고 글자 없는 빈 판 틀(390×844 비율)과 판 가운데 좌표로 대체한다. meta가 깨져도 오류 없이 같게 물러선다.
- 새 화면 값(숨은 경로): `badges?tab=activity|collection|checkin`·`checkin`(`?v=card|pins|limited|piece-1|piece-2-empty|piece-2`는 지도 장면, 아래 «지도 캡처»)·`missions`·`inventory`·`inventory-filled`·`profile`. 체크인의 지도 마커·장소는 `apiFixtures.ts`의 고정 응답을 화면 안에서 돌려주고(GET만), 그 밖의 `/api`와 쓰기 요청은 거절한다. 네이버 지도 스크립트·타일은 부르지 않는다(아래 «지도 캡처»).
- 폰 목업(2-1절): 캡처는 폰 화면 폭 100%로 통째로 놓이고 확대하지 않는다. 폰 안 글자 12px 규칙은 적용하지 않는다.
- 캡처 경로의 미니 모드(2-1절): 66장은 `capture.mjs`가 미니 모드로 찍는다(재촬영은 카리나).

### 시나리오 D·B 캡처 파일 계약 (티켓 20261201_0201 C-3)

- 새 이미지 id(캡처 스크립트가 만든다): `mission-default`·`mission-pressed`(C-1 캡처, 이제 meta에도 기록)·`sync-running`·`sync-reveal`·`poi-limited`·`poi-piece-1`·`poi-piece-2-empty`·`poi-piece-2`·`news-1`~`news-4`·`gauge-start`·`gauge-full`·`gauge-next`·`gauge-risen`·`collection-6`·`collection-9`. `today`는 대상 좌표가 늘어 다시 찍는다.
- 지도 캡처(티켓 20261201_1718 C-6, 사용자 지시 2026-12-01 «이 지도 이미지를 사용해»): 체크인 캡처 7장(`checkin-map`·`checkin-card`·`map-pins`·`map-poi-limited`·`map-poi-piece-1`·`map-poi-piece-2-empty`·`map-poi-piece-2`)은 `public/intro/map/base.webp`(제공받은 지도, 마커·UI 없음)를 지도 층으로 깔고 실제 `DropsClient`·`MapView`가 마커·장소 카드·상단 바·탭바를 그린 화면이다. 실제 화면 코드는 고치지 않고, 캡처 경로에서만 `window.naver.maps` 자리에 대체 모듈(`src/lib/introCapture/fakeNaverMaps.ts`)을 끼운다. 대체 모듈은 서비스·`/intro` 번들 import 그래프 밖이다(시험이 확인한다).
  - 투영: 지도 중심이 화면 가로 가운데·세로 `anchorY` 자리에 오고 가로·세로 같은 축척(`metersPerPixel`)이다. 마커는 실제 POI 좌표를 같은 투영으로 놓는다(손으로 옮기지 않는다). 장면별 중심·축척은 `src/lib/introCapture/mapScenes.ts`(`MAP_SCENE_VIEWS`)에 있고, 마커가 상단 바·탭바·카드에 가리지 않는지 시험이 지킨다. 줌 값은 축척에서 환산하므로 마커 크기 규칙(줌 16 미만 1.3배)과 묶음 임계값(13)을 실제 앱 그대로 따른다.
  - 장면: `checkin-map`(가까운 장소·체크인 배지 마커, 드랍이 있는 마커는 강조색, 내 위치 점·정확도 원)·`checkin-card`(가장 가까운 드랍 지점 카드)·`map-pins`(서울숲역·뚝섬역에서 시작해 반경 1.5km 안에서 서로 가장 먼 곳을 하나씩 더한 9곳 핀)·`map-poi-limited`(광화문역, «남은 순대»)·`map-poi-piece-1`(서울숲역)·`map-poi-piece-2-empty`·`map-poi-piece-2`(뚝섬역). 카드 장면은 카드가 올라온 뒤 선택 마커가 카드 위쪽 띠에 오도록 지도 중심을 위로 올린다(`focusPoi`로 카메라가 그 장소로 옮겨 간다). 유저는 장소에서 동쪽으로 100m 떨어져 서 있어 내 위치 점이 선택 마커를 덮지 않는다. 지도 위 장소 카드 캡처는 `poi-limited`와 같은 좌표 이름(`poiPickupButton`·`poiPieceRow`)을 meta에 적는다.
  - 캡처 계약: 바탕 이미지 decode가 끝난 뒤에만 찍는다(`data-fake-map-ready`). 외부 주소 요청·쓰기 요청·고정 응답 밖 `/api`는 0건이어야 하고 한 건이라도 있으면 캡처 실패다. 단 앱이 원래 불러오는 글꼴 호스트 두 곳(`fonts.googleapis.com`·`fonts.gstatic.com`)은 외부 주소로 세지 않는다. 보이지 않는 동안(이미지 준비 전)의 마커 층에는 `inert`·`aria-hidden`을 걸고 준비되면 푼다. 이미지는 어둡게 덮지도 흐리게 하지도 않는다.
  - 지역 불일치: 제공받은 이미지는 용산·동작 일대(한강·동작대교·이촌역·동작역 등)이고 시나리오 장소는 광화문·서울숲·뚝섬이다. 마커는 장소 좌표를 투영한 자리라 지도 지명 라벨과 카드 이름이 어긋나 보인다. 사용자가 이 이미지를 쓰기로 한 결정의 결과이고, 코드는 이미지의 지명·좌표에 의존하지 않으므로 이미지 파일만 바꾸면 해소된다.
- 새 대상 이름: `todayFeedCard`·`missionJoinButton`·`syncButton`·`poiPickupButton`·`poiPieceRow`·`chapterGauge`·`collectionGrid`.
- 새 화면 값(숨은 경로): `today?gauge=start|full|next|risen`(챕터 게이지 상태)·`today?sync=1`(동기화 알약을 누르면 요청 없이 «진행 중»에 머문다)·`reveal`(획득 연출)·`poi-card?v=limited|piece-1|piece-2-empty|piece-2`(지도 없는 장소 카드, 지도 위 장소 카드는 `checkin?v=`)·`news?n=1..4`·`collection?filled=6|9`. 실제 화면 컴포넌트는 고치지 않고 props와 GET 고정 응답만 바꾼다.

## 5-7. 마무리 마디 ㉙와 링크 공유 미리보기 (8초)

티켓 `20261201_1257`(사용자 지시 2026-12-01 «C-4 진행해»). ㉘의 다음이 ㉙이고 ㉙의 다음은 오픈 ①이다. 위치 표시는 «마무리 · 1/1»이며 챕터 이동 단추 줄에는 마무리를 더하지 않는다(챕터 소속은 시나리오, 위치 이름만 «마무리»).

| 초 | 무대 | 글자 | 기법 |
|---|---|---|---|
| 0–3 | 없음 | «오늘 움직인 만큼,» → «JAM에 쌓여요»(같은 자리, 무대 높이 1/3 가운데) | 타자, 불투명도 교체 |
| 3–6 | 실제 탭바(`TabBarStatic`) 칸이 투데이→배지→체크인→미션→보관함 순으로 켜지고, 글자와 탭바 사이에 «JAM 시작하기»(위, 흰 알약)와 «다시 보기»(아래, 회색 알약)가 세로로 쌓여 나타남 | | 차례 |
| 6–8 | 누르지 않으면 글자·단추가 빠지고 투데이 칸을 중심으로 탭바가 커지며 오픈 ①로 이어짐 | | 확대, 마디 전환 페이드 |

«JAM 시작하기»는 서비스 첫 화면(`/`, 로그인 전이면 기존 로그인 흐름)으로 같은 탭에서 이동하고, «다시 보기»는 오픈 ①부터 다시 재생한다. 두 단추는 정본 `Button`이고 폭이 같으며 터치 영역 44px 이상, 간격 12px이다. 움직임 줄이기에서는 «JAM에 쌓여요»·탭바(투데이 켜짐)·두 단추 상태로 정지하고 자동으로 넘어가지 않는다. 문구는 `ko.ts` `intro.ending`에 있다. «JAM»은 서비스 이름이라 파트너 브랜드 이름 금지 규칙의 대상이 아니다.

링크 공유 미리보기: `app/intro/page.tsx`의 `metadata`가 `og:title`·`og:description`·`og:type=website`와 `twitter:card=summary_large_image`를 선언하고, `app/intro/opengraph-image.tsx`가 `og:image`(1200×630 PNG)를 만든다(트위터 카드도 같은 그림, 별도 `twitter-image` 없음). 그림은 검정(#000000) 바탕에 실제 화면 캡처 두 장(`today.webp`·`badges-collection.webp`, 기기 틀 없이 모서리만 둥글게)을 오른쪽에, JAM 로고(`jam-logo-white.png`)와 한 줄 문구를 왼쪽에 둔다. satori가 webp를 풀지 못해 `sharp`로 PNG로 바꿔 쓰고, 한글 글자꼴은 `jam-web/scripts/badge-image-gen/fonts/Pretendard-Bold.ttf`를 읽는다. 모두 같은 출처 파일이라 외부 요청이 없고, 캡처 파일이 없으면 빌드가 실패한다(`lib/introShare/shareAssets.ts`).

## 6. 정본 변형

`/intro`를 위해 정본에 더한 것은 모두 사용자 승인(2026-11-30, 티켓 `20261130_1518` 「주요 의사결정」)을 받았고 스토리 케이스가 있다. 기존 기본 동작은 바뀌지 않는다.

- `TabBar`: 표시 전용 `TabBarStatic`(링크·경로 판정 없음, 켜진 칸을 prop으로 받음, 불투명 면).
- `BadgeRevealCarousel`: `contained`(부모 박스 안, 배경 막·흐림·대화상자·닫기 버튼·키보드·드래그 끔)와 `index`(호출부가 정하는 카드 번호).
- `NameCursor`(새 정본, 티켓 `20261130_1728`, 2026-11-30 사용자 승인): 화살표 + 이름 캡슐, `tone` 5종(blue·purple·yellow·green·red), 표시 전용. 이름 글자는 `--base-neutral-900`.
- 토큰: `--intro-stage-background`(`--base-black`을 가리키는 무대 전용 토큰).
