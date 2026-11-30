---
type: prd
status: active
description: "JAM! 에셋 제너레이터를 어드민 디자인 도구로 확장해 배지·미션·컬렉션·홈피드 대표 이미지를 수동·자동(윤진) 두 경로로 만들고 적용하는 스펙 정본이다. 에셋 화면의 3D 모드(Google Fonts·SVG를 3D 로고 PNG·동영상으로, ?mode=3d 진입)도 §16에 담는다."
tags: [어드민, 배지, 마케팅]
related:
  - "20260924_2154"
  - "20260925_1404"
  - "20260925_1416"
  - "20261103_1349"
  - "20261103_1733"
  - "20261103_1738"
code:
  - "jam-web/src/app/admin/asset-generator"
  - "jam-web/src/app/admin/assets"
  - "jam-web/src/lib/asset-generator"
  - "jam-web/src/lib/logo-3d"
  - "jam-web/src/app/api/admin/logo-3d/font/route.ts"
  - "jam-web/scripts/asset-generator"
---

# JAM! 에셋 제너레이터 — 배지 대표 이미지 제작 도구 PRD

> **상태: active.** 기획 승인(2026-09-24, 상위 티켓 [20260924_2154](../../../tickets/p2-normal/20260924_2154_Feature_배지-대표이미지-제작도구-확장-JAM-에셋-제너레이터-1단계-상위.md))
> 뒤 하위 티켓 10개를 순서대로 구현했고, 2026-09-25에 후속 범위(성공 기준 1~6 확인)까지 마쳐 상위
> 티켓을 CLOSED 처리했다. 기획 경위·결정 기록·리스크는 상위 티켓에 있고, 이 문서는
> **동작 정의와 규칙**만 담는다. 구현이 끝난 절은 §15에 표시한다. 1차 범위는 배지 프리셋 1종이고,
> 미션·컬렉션·홈피드 프리셋은 상위 티켓의 "하지 않을 것"에 남아 후속 차수 대상이다.
> 프로토타입 원본: `docs/assets/prototypes/20260924_jam-asset-generator.html`.

## 1. 한 줄 정의

브랜드 글자(J·A·M)나 업로드한 그림을 랜덤 곡선을 따라 반복 복사해 리본 모양 그래픽을 만드는 에셋
제너레이터를, 어드민 "디자인" 메뉴의 정식 화면으로 옮기고 이미지·텍스트 레이어와 프리셋을 더해
**배지 대표 이미지를 사람이 직접 만들거나(수동 경로) 윤진이 자동으로 만들어 컨펌받고 등록하는(자동 경로)** 도구.

## 2. 원칙

1. **두 경로, 한 엔진.** 수동 경로(어드민 화면)와 자동 경로(에이전트 CLI)는 같은 공용 모듈로 그린다. 같은 입력과
   같은 시드면 같은 이미지가 나온다.
2. **등록 실행 주체는 메인 세션.** 윤진은 등록 묶음(컨텐츠 내용 + 이미지 + 시드)을 파일로 준비할 뿐, 배지 데이터와
   이미지를 실제로 등록하는 스크립트는 사용자 컨펌 뒤 메인 세션(카리나)이 실행한다(CLAUDE.md 6항).
3. **컬러는 UI 디자인 토큰과 별개.** 배경색·그라데이션 끝색은 컨텐츠 단위로 정하고, **그라데이션 시작색은 항상
   배경색과 같다.**
4. **쉐이더 랩은 제거됐다.** 어드민 `/admin/shader-lab`(배지·미션·컬렉션 대표 이미지에 정지 PNG를 적용하던 별도 도구,
   배경 제너레이터와는 무관)은 2026-09-26 티켓
   [20260925_1416](../../../tickets/p2-normal/20260925_1416_Admin_어드민-쉐이더랩-트라이브컬렉션-배경일괄적용-제거.md)에서
   삭제했다. 에셋 제너레이터가 그 역할을 점진적으로 흡수할지는 후속 차수 열린 질문이다. 에셋 제너레이터의 텍스트 레이어가
   쓰는 구글 폰트 검색·로드 코드는 `src/lib/admin/googleFonts.ts`로 옮겨 그대로 쓴다.
5. **기존 `/jam-img`(아이콘 파이프라인)와 병행한다.** 두 경로 모두 배지 대표 이미지(`badges.image_url`)에 쓸 수 있고,
   어느 경로로 만들었는지 배지에 기록해 화면에 표시한다.

## 3. 화면 구성 (어드민 → 디자인 → 에셋 제너레이터)

| 영역 | 내용 |
|---|---|
| 스테이지 | 미리보기 캔버스. 비율 네 가지, 긴 변 1024px — 1:1(1024×1024) · 4:5(819×1024) · 9:16(576×1024) · 16:9(1024×576). 가로로 넓은 16:9도 같은 캔버스를 뷰포트 칸에 맞춰 줄여 보이며 출력 해상도는 그대로다. 재생/정지 토글, 정지 시 머리 위치 슬라이더 |
| 설정 패널 | 프로토타입과 같은 접기·펼치기 섹션. 원천 그래픽(글자 J·A·M 선택 / PNG·SVG 업로드) · 스테이지(비율·배경색) · 이미지(크기·블러·회전·진행 방향 회전) · 그라데이션(방향·시작색·끝색·시작색=배경색 연결) · 이동 곡선(불규칙성·다시 뽑기·속도·복사 간격·복사 수) |
| 도구 줄 | 전체 랜덤 · PNG 저장 · 영상 저장(길이 초 입력, 어드민 화면 전용) |
| 레이어 | 리본 레이어(기본, 1개) 위에 이미지 레이어·텍스트 레이어를 추가·순서 변경·삭제 (§4) |
| 프리셋 | 현재 레이어 구성(어드민 에셋 화면은 제작 탭 전체 값)을 이름 붙여 저장 · 불러오기 · 수정 · 삭제 (§5) |
| 적용 탭 | 배지 검색·필터 → 미리보기 → 적용 (§7) |

수동 경로에서는 **모든 속성을 직접 조절할 수 있고 전체 랜덤 버튼도 쓸 수 있다.** "색만 지정하고 나머지는 랜덤"
규칙은 자동 경로(§8)에만 적용된다.

## 4. 레이어

### 4.1 리본 레이어 (기본)

프로토타입의 속성을 그대로 갖는다: 원천 그래픽, 크기, 블러, 회전(진행 방향 회전 여부 포함), 그라데이션(방향·시작색·끝색),
곡선 불규칙성·시드, 속도, 복사 간격, 복사 수, 배경색. 곡선은 화면 밖으로 크게 나갔다 들어오며(길이의 30%), 시드에 따라 큰 고리(한 바퀴 원)를 한 번 그린다. 급하게 꺾이는
지점 없이 흐른다.

### 4.2 이미지 레이어

| 속성 | 내용 |
|---|---|
| 원본 | 업로드한 PNG/SVG. 프리셋에 저장할 때 저장소에 함께 올린다(§5) |
| 위치 | 스테이지 기준 비율(%)로 저장해 비율이 바뀌어도 상대 위치가 유지된다 |
| 크기 | 슬라이더 하나. 스테이지 짧은 변 대비 가로 크기(`widthPct`, 1~200%)만 저장하고 세로는 원본 비율로 계산한다. 새로 추가하거나 원본을 다시 올리면 원본 픽셀 크기로 시작한다. 예전 프리셋에 남은 `heightPct`는 읽을 때 무시한다 |
| 회전·불투명도 | 도 단위 · 0~100% |
| 컬러 오버레이 | 스위치(`overlayEnabled`)를 켜면 컬러 셀렉터(`overlayColor`, 기본 `#ffffff`)가 나타난다. 이미지의 불투명한 영역에 색을 입히고 투명한 영역은 그대로 둔다(알파 모양 유지, `source-in`). 불투명도는 그 결과에 적용한다. 브라우저·서버 렌더가 같은 `drawImageLayer`를 쓴다. 필드가 없는 예전 프리셋은 꺼짐으로 읽는다 |
| 순서 | 리본 레이어 위/아래. `layers` 배열 안 위치로 표현한다(§5) — 레이어별로 따로 두는 필드는 없다 |

### 4.3 텍스트 레이어

| 속성 | 내용 |
|---|---|
| 글자 내용 | **프리셋에 함께 저장한다** (`content`). 프리셋을 불러오면 저장된 글자가 그대로 복원되고 화면에서 고칠 수 있다(수동 경로의 기본값). 옛 프리셋처럼 저장된 값이 없으면 빈 문자열이다. 자동 경로에서는 CLI 입력(`--text01` 등 레이어 번호 인자, §8)으로 지정한 번호만 덮어쓰고 지정하지 않은 번호는 저장된 값을 그대로 쓴다. 여러 줄 입력을 허용한다 |
| 글꼴 | `{ family, weight }` 식별자. 구글 폰트 선택(검색 콤보박스, `shader-lab`과 같은 사용감이되 캔버스 `ctx.font`에 맞춰 이 화면 전용으로 새로 만든 컴포넌트) + 기본 시스템 글꼴(`system-ui`). 서버 렌더링(20260924_2201)이 같은 식별자로 폰트 파일을 등록한다 |
| 크기 | 스테이지 짧은 변 대비 %(`sizePct`) |
| 자간·행간 | 둘 다 글자 크기 대비 배수(`letterSpacing`·`lineHeight`) — 브라우저·서버 어느 캔버스 구현에서도 같은 결과를 내도록 `measureText` 기반으로 글자 단위 배치한다(`ctx.letterSpacing`에 기대지 않는다) |
| 정렬 | 왼쪽·가운데·오른쪽(`align`). 위치 x가 정렬 앵커다 — 왼쪽이면 텍스트 왼쪽 끝, 가운데면 가운데, 오른쪽이면 오른쪽 끝이 x에 닿는다. 여러 줄이면 각 줄이 같은 앵커에 맞춰진다 |
| 색·위치·회전·불투명도 | 색(`color`), 위치 x·y(%, x는 정렬 앵커·y는 텍스트 블록 중심 기준), 회전(°), 불투명도(0~100%) |
| 순서 | 리본 레이어 위/아래. `layers` 배열 안 위치로 표현한다(§5) — 레이어별로 따로 두는 필드는 없다 |

구현: `jam-web/src/lib/asset-generator/render.ts`의 `drawTextLayer`(브라우저·서버 공용). 이미지
레이어와 텍스트 레이어는 어드민 화면에서 `overlayLayers`(하나의 순서 있는 혼합 목록)로 함께
관리한다 — 프리셋(§5)이 `layers` 배열 하나에 리본·이미지·텍스트를 순서대로 저장하기 때문이다.

### 4.4 레이어 번호

이미지·텍스트 레이어는 종류별 번호로 부른다. 텍스트는 `text01`, `text02`, …, 이미지는 `img01`, `img02`, …다.

- 번호는 **저장하지 않는다.** 오버레이 레이어 배열(인덱스 0이 목록 맨 위)을 앞에서부터 훑으며 종류별로 01부터
  매긴다. 레이어를 추가·삭제하거나 순서를 바꾸면 번호가 다시 매겨지고, 기존 프리셋도 다시 저장하지 않고 바로
  번호가 붙는다.
- 리본 레이어는 번호 대상이 아니다(고정 1개).
- 예: 「미션」 프리셋(이미지 1개, 텍스트 3개)은 `img01`(로고), `text01`(조건 문구), `text02`(미션 이름), `text03`(MISSION)이다.
- 어드민 화면은 레이어 목록 항목마다 번호 칩을 보이고(텍스트는 그 뒤에 첫 줄 미리보기), 레이어를 선택하면 설정
  패널 위에 「선택한 레이어: text01」을 보인다.
- 규칙의 단일 원천은 `jam-web/src/lib/asset-generator/layerKeys.ts`(`getLayerKeys`·`formatLayerKey`·`parseLayerKey`)이고
  화면과 CLI가 같이 쓴다. `parseLayerKey`는 대소문자를 구분하고 숫자 두 자리 이상만 받는다(`text1`·`Text01`·`img00`은 해석 실패).

## 5. 프리셋

- **저장하는 것**: 대상 컨텐츠 유형(1차는 `badge`), 이름, 스테이지 비율, 이미지 레이어 목록(원본은 저장소 경로로), 텍스트
  레이어 목록(스타일과 글자 내용), 레이어 순서(오버레이 레이어 배열 안 위치로 표현). 레이어 번호(§4.4)는 저장 필드가
  아니라 이 순서로 계산한다.
- **저장하지 않는 것**: 기존 칸(`layers`)에는 리본 레이어 자체를 담지 않는다. 자동 경로에서는 리본 값(색·크기·블러·회전·곡선·랜덤 속성값과 시드)을
  생성할 때마다 CLI 입력으로 정한다. 어드민 에셋 화면의 제작 탭 전체 값은 `engine_state` v2가 따로 담는다(아래).
- **모드별 설정값(`engine_state`)**: 두 가지 형식이 있고, 형식·검증은 `jam-web/src/lib/asset-generator/engineState.ts`가 단일 원천이다.
  - **v1** `{ "mode": "3d", "version": 1, "state": { ... } }`(티켓 20261103_1736): 3D 값(입력·두께 `params`·색·시점)만 담는다. 기존 프리셋이 이 형식이고 그대로 불러온다.
  - **v2** `{ "mode": "studio", "version": 2, "state": { ... } }`(티켓 20261130_1530): 어드민 > 디자인 > 에셋 제작 탭의 모든 값을 담는다 — 활성 모드(shape·ribbon·3d), Shape 상태 전체(쉐입·세그먼트·병합·그라데이션 색·배경 방식·배경색·각도·그레인·애니메이션·속도·메탈·비비드·시드), 사용자 쉐입 목록(이름·너비·글리프 키·원본 확장자), Ribbon 상태 전체(글자 스탬프 또는 업로드 스탬프), 3D 상태 전체(3D 모드가 아닐 때도 저장), 랜덤 포함 체크, 내보내기 크기(PNG·동영상). 비율·오버레이 레이어는 기존 칸(`stage_ratio`, `layers`)이 맡고 형식을 바꾸지 않는다(자동 제작 CLI·운영툴은 이 두 칸만 읽는다). 「콘텐츠 적용」 탭 값·되돌리기 기록·선택 레이어·상태 문구·녹화 진행 상태는 저장하지 않는다.
  - **업로드 파일**: 올린 SVG(3D)·리본 업로드 스탬프·사용자 쉐입 원본(PNG·SVG, 최대 6개)은 행에 넣지 않고 저장소 `asset-generator/presets/{presetId}/` 아래 `engine-3d.svg` · `ribbon-source.{png|svg}` · `shape-{글리프 키}.{png|svg}`로 올려 `svgUrl`·`url`에 주소만 담는다. 파일당 5MB 이하. 서버는 클라이언트가 보낸 주소를 항상 버리고 업로드 결과로 덮는다. 불러온 프리셋을 다시 저장할 때는 화면이 받아 둔 원문 파일을 다시 보낸다. 덮어쓸 때 더는 쓰지 않는 저장소 파일은 남는다(삭제 API가 폴더 전체를 지운다).
  - **받지 못한 파일 «유지»(티켓 20261130_1701)**: 불러올 때 사용자 쉐입 원본·리본 업로드 스탬프·3D SVG를 받지 못한 채 변경 저장하면, 화면은 그 항목을 `keep: true`로 보낸다(사용자가 그 스탬프·SVG·쉐입을 바꾸지 않은 동안만). 서버는 **덮어쓰기(`id` 있음)일 때만** 그 프리셋 행의 현재 `engine_state`(v2는 같은 키·리본·3D, v1 `'3d'`는 3D SVG)에서 저장소 주소를 옮겨 담고, 클라이언트 주소는 받지 않는다. 옮길 주소가 없으면 그 항목을 뺀다(쉐입 제외·리본 글자 J·3D SVG 없음). 새 저장에서는 `keep`을 무시하고, 같은 요청에 파일이 있으면 파일이 우선하며, 저장되는 JSON에는 `keep`이 남지 않는다. 받지 못한 쉐입도 6개 상한에 함께 센다.
  - 서버는 JSON 객체·32KB 이하·허용 `mode`·`version`·알려진 필드만(색 `#rrggbb`, 유한수, 열거형, 문자열 길이, 세그먼트 8개·사용자 쉐입 6개 상한)을 검증한다. 불러올 때 알 수 없는 `mode`·`version`이나 깨진 값은 무시한 채 비율·레이어만 불러오며 경고를 한 줄 보인다. 사용자 쉐입·스탬프 파일을 받지 못하면 그 항목만 기본값으로 두고 경고한다. 칸이 비어 있는 기존 프리셋은 지금처럼 비율·레이어만 불러온다.
- **불러오기와 수정(티켓 20261130_1530)**: 프리셋 목록 항목에 「불러오기」「수정」이 있다. 「불러오기」는 값만 가져오고(편집 상태 해제) 저장하면 새 프리셋이 된다. 「수정」은 값을 가져오고 그 프리셋을 편집 상태로 열어, 이름·대상 유형도 그 프리셋 것으로 바뀌며 저장 버튼이 「변경 저장」이 된다. 수정 상태의 저장은 덮어쓰기 확인 창을 거쳐 그 프리셋을 지금 값으로 바꾸고 편집 상태를 유지한다. 「수정 취소」는 편집 상태만 풀고, 대상 유형을 바꾸거나 수정 중인 프리셋을 삭제해도 풀린다. Preset 섹션은 모든 모드를 아우르므로 제작 탭 맨 위(Mode 섹션 위)에 있다.
- 프리셋의 이미지 원본은 프리셋 저장 시 저장소(`asset-generator/presets/{presetId}/…`)에 올리고, 프리셋은 그 경로를 가리킨다.
- **로고를 교체할 때는 프리셋도 함께 바꾼다.** 프리셋의 로고는 코드가 아니라 DB 이미지 레이어(`layers[].assetUrl`)가 가리키는 저장소 파일이다. 코드의 글자 경로와 PNG만 바꾸면 자동 제작 이미지에는 옛 로고가 남는다(티켓 20261101_2136).
  자동 경로는 어드민 화면 없이 이 경로만으로 렌더링할 수 있어야 한다.
- 사람이 어드민에서 만든다. 에이전트는 프리셋을 만들지 않고 고르기만 한다.
- 프리셋 목록(`GET /api/admin/asset-generator/presets`)과 단건(`GET /api/admin/asset-generator/presets/{id}`) 조회는 어드민 세션 외에 `x-admin-read-token` 헤더로도 호출할 수 있다. 저장·삭제는 세션 인증만 받는다.

## 6. 컬러 규칙

| 항목 | 수동 경로 | 자동 경로 |
|---|---|---|
| 배경색 | 화면에서 선택 | 채원·윈터가 컨텐츠 단위로 제시한 값 |
| 그라데이션 시작색 | 배경색과 같음(연결 기본 켜짐, 끌 수 있음) | **항상 배경색과 같음** |
| 그라데이션 끝색 | 화면에서 선택 | 채원·윈터가 제시한 값 |

컬러 방향은 별도 표 문서로 고정하지 않는다. 윤진이 매번 쓰는 컨텐츠 기획 문서(주간 리포트 「홈피드 초안」 표, 월간 리포트
「배지·미션 제안 재료」 절)에 컨텐츠별 배경색·끝색과 선택 근거를 적고, 채원(브랜드 일관성·대비)과 윈터(트라이브·세계관 색의
의미)가 그 컨텐츠 단위로 방향을 제시하거나 검수한다.

## 7. 수동 경로

```
어드민 화면에서 조절(또는 전체 랜덤) → (선택) 프리셋 불러오기 → 텍스트 내용 입력
→ 적용 탭에서 배지 검색·필터 → 미리보기 → 적용
→ 원본 PNG 보관 + 서비스용 WebP 축소본 생성 → badges.image_url 갱신 + 제작 경로 기록
```

- 검색·필터는 기존 `/api/admin/badges/search`와 어드민 목록 테이블 공통 컴포넌트(티켓 20260924_0916)를 재사용한다.
- 적용은 공용 저장 함수 `applyGeneratedImage`의 관례(도구별 저장 폴더)를 따르되, WebP 축소본 생성과 제작 경로 기록이 더해진다(§9·§10).

## 8. 자동 경로 (윤진)

```
윤진: 프리셋 선택 + 배경색·끝색(채원·윈터 제시) + 배지 텍스트 → CLI 실행 → PNG + 시드
→ 등록 묶음 파일(배지 이름·설명·획득 조건 + 이미지 경로 + 시드) 준비 → 사용자 컨펌 요청(기획안과 이미지를 함께 보여 줌)
사용자: 컨펌
메인 세션: 등록 스크립트 실행 → 배지 데이터 + 이미지 함께 등록 → 등록 기록·되돌림 SQL 남김
```

- CLI 입력: 프리셋 ID, 배경색, 끝색, 레이어 번호별 값(텍스트 글자·이미지 원본), (선택) 시드. 나머지 리본 속성은 프리셋 대상 유형의 랜덤 규칙(전체 랜덤 버튼과
  같은 범위)으로 채운다. 출력: PNG 파일 경로와 시드.
- 등록 기록·되돌림 SQL 형식은 홈피드 카드 등록 선례(티켓 20260923_2252)를 따른다.
- **CLI 실제 명령(티켓 20260924_2201, 서버 캔버스 라이브러리 `@napi-rs/canvas` 2026-09-25 사용자 승인)**:
  ```
  cd jam-web
  npx tsx scripts/asset-generator/render.mjs \
    --preset <프리셋 id> --bg "#ff1a00" --end "#ff4dff" --text01 "배지 이름" [--text02 "짧은 설명"] [--img01 /절대/경로.png] \
    --out /absolute/path/out.png [--seed 123]
  ```
  성공하면 표준 출력에 `{ out, seed, preset, stage: { w, h }, presetSource, layers: { applied, saved } }` JSON 한 줄을 낸다. 인자 누락·프리셋 없음·
  글꼴 다운로드 실패 등 어떤 오류든 한국어 메시지로 종료 코드 1로 끝난다(기본 글꼴로 조용히 대체하지 않는다).
  프리셋 조회 경로는 환경변수로 고른다(`.env.local`과 `process.env`를 합쳐 읽고 `process.env`가 우선한다,
  `jam-web/scripts/asset-generator/presetSource.mjs`의 `pickPresetSource`). ① **어드민 읽기 API**:
  `ADMIN_API_BASE_URL`·`ADMIN_API_READ_TOKEN`이 둘 다 있으면 이 경로를 쓴다(두 변수는 클라우드 예약 환경에도 등록돼 있다. 다만 아래처럼 지금 예약 실행은 이 CLI를 돌리지 않는다). ② **서비스 롤 키**(로컬 세션):
  API 변수가 없고 `NEXT_PUBLIC_SUPABASE_URL`·`SUPABASE_SERVICE_ROLE_KEY`(기존 `jam-web/scripts/recraft/*.js`와 같은 이름)가
  둘 다 있으면 DB에서 직접 읽는다. 두 경로 모두 불가하면 없는 변수명을 알리고 종료 코드 1로 끝난다.
- **예약(클라우드) 실행에서의 사용: 없다.** 주간 예약 실행은 이미지·묶음·`--dry-run`을 만들지 않고 `render.mjs`도 실행하지 않는다(티켓 20260930_1519가 티켓 20260926_1207의 주간 이미지 단계를 껐다). 이미지는 승인 뒤 세션에서 만든다. 정본은 `.claude/skills/jam-work/references/scheduled-jobs.md` 4-12이고 이미지가 필요한 카드의 판별 기준은 [HOME_FEED_REGISTRATION_BUNDLE.md](HOME_FEED_REGISTRATION_BUNDLE.md) §1.1이다.
- **프리셋 목록 CLI(티켓 20260926_1209)**: 프리셋 id를 모를 때 대상 유형과 이름으로 찾는다. 읽기 API 경로만 쓰므로
  `ADMIN_API_BASE_URL`·`ADMIN_API_READ_TOKEN`이 필요하다(서비스 롤 키 경로 없음).
  ```
  cd jam-web
  npx tsx scripts/asset-generator/list-presets.mjs [--target-type badge|mission|collection|home_feed]
  ```
  한 줄에 하나씩 `<id> · <이름> · <비율>`을 출력한다(이름의 개행은 공백). `--target-type`을 생략하면 전체 목록이고 허용값 밖이면
  한국어 메시지로 종료 코드 1이다. 예를 들어 홈피드 카드용 프리셋은 `--target-type home_feed`로 뽑은 줄 중 이름이 `홈피드`인 줄의
  id를 `render.mjs --preset`에 넘긴다.
- **레이어 번호로 값 지정(티켓 20260927_0100, 이전의 배열 순서 규칙 `--text`·`--subtext` 대체)**: 프리셋의 텍스트·이미지 레이어는 어드민 화면의 번호와 같은
  이름으로 지정한다. 번호는 레이어 목록 위에서 아래로 종류별 01부터다(텍스트 `text01`, `text02`, …, 이미지 `img01`, `img02`, …. 규칙 함수 `jam-web/src/lib/asset-generator/layerKeys.ts`,
  적용 모듈 `jam-web/scripts/asset-generator/applyLayerValues.mjs`). 번호는 저장하지 않고 배열 순서로 계산하므로 **프리셋을 어드민에서 다시 저장해 레이어 순서를 바꾸면
  번호가 뒤바뀐다** — 배치 요청은 그 프리셋의 번호와 넣을 값을 함께 지정한다.
  - **인자**: `--text01 "글자"`(리터럴 `\n`은 개행으로 바꾼다), `--img01 <절대 경로 또는 https URL>`. 같은 번호를 두 번 주면 종료 코드 1이다. 정규 형태만 받는다 —
    `text1`·`text001`·`Text01`·`img00`은 「번호 형식이 올바르지 않아요(예: text01)」 오류다. 옛 인자 `--text`·`--subtext`는 없어졌고 주면 새 인자 이름을 안내하며 종료 코드 1이다(별칭 없음).
  - **필수 인자**: `--preset`·`--bg`·`--end`·`--out`(홈피드 원샷은 `--card`·`--out-dir` 등). 텍스트 값은 필수가 아니다.
  - **지정하지 않은 번호**: 프리셋에 저장된 글자·이미지를 그대로 쓴다. 빠뜨린 값이 눈에 띄도록 출력 JSON의 `layers.applied`(값을 지정한 번호)와 `layers.saved`(저장된 값을 쓴 번호)에 목록을 낸다.
  - **없는 번호**: 프리셋에 없는 번호를 주면 그 프리셋의 번호 목록을 담은 오류로 멈춘다(예: 「이 프리셋에 없는 번호예요: text05. 있는 번호: img01, text01, text02, text03」).
    프리셋의 번호는 어드민 레이어 목록의 번호 칩, 이 오류 메시지, 실행 결과의 `layers`로 확인한다(번호만 조회하는 전용 명령은 없다).
    **예외 — 홈피드 프리셋(`target_type = home_feed`, 카드 이미지)과 미션 프리셋(`target_type = mission`, 미션 이미지, 티켓 20261121_1726)**: 없는 번호는 오류가 아니라 무시하고 실행 결과 `layers.ignored`로 알린다(홈피드 개편 7회차, 티켓 20261121_1722). 글자·로고 층을 뺀 프리셋에 에이전트가 옛 인자(`--text01` 등)를 줘도 이미지 제작이 실패하지 않게 하려는 것이다. 홈피드 원샷은 무시한 글자를 묶음 `image.text`·`image.subtext`에 적지 않고 출력의 `warnings`로 알린다. 번호 형식 검사와 적용하는 값(이미지 주소 형식 등)의 검사는 그대로이고, 배지·컬렉션 프리셋은 이전처럼 엄격하다(구현: `applyLayerValues`의 선택 인자 `ignoreMissingKeys`, TS `jam-web/src/lib/asset-generator/renderPreset.ts`와 CLI `jam-web/scripts/asset-generator/applyLayerValues.mjs`가 같은 규칙. 운영툴 브라우저 제작도 홈피드·미션 프리셋이면 같은 무시 모드다, `imageRender.client.ts`).
  - **이미지 원본 교체**: `--img01`은 원본만 바꾼다. 위치·크기(`widthPct`)·회전·불투명도·컬러 오버레이는 프리셋 값 그대로이고 세로 크기는 새 원본의 비율로 계산된다(§4.2).
    원본은 PNG·SVG, 5MB 이하이며 형식은 파일 내용으로 판별한다(`jam-web/scripts/asset-generator/loadLayerImage.mjs`). 없는 파일·큰 파일·지원하지 않는 형식·내려받기 실패는 종료 코드 1이다.
    URL은 https만 받고, 내려받기에 15초 시간 제한과 5MB 상한(`Content-Length` 헤더와 스트리밍 양쪽)을 걸며, 오류 문구에는 주소의 쿼리·해시를 싣지 않는다. 리다이렉트(3xx)는 따라가지 않고 오류로 멈춘다(`redirect: 'manual'`) — https 주소가 http·내부 주소로 넘기는 우회를 막는다. 로컬 파일 경로 입력은 그대로다.
  - 출력 JSON에는 값 자체(`text01` 등)를 넣지 않는다(재현 정보는 등록 묶음의 `image`가 맡는다). 홈피드 원샷의 묶음 기록 필드 `image.text`·`image.subtext`는 이름을 유지하고
    각각 `--text01`·`--text02`에 넣은 값을 기록한다.
  - **글자·로고 층 없음(홈피드 개편 7회차, 티켓 20261121_1722)**: 사용자가 «배지 이미지를 뺀 카드 이미지(썸네일·카드 커버)에는 텍스트도 로고도 넣지 않는다»고 확정했다. 홈피드 프리셋 3개(1:1·16:9·4:5)에서 로고 이미지 층 1개와 제목·설명 글자 층 2개를 빼는 데이터 변경은 7회차-2가 한다. 리본에 들어가는 «J» 모양 스탬프는 그대로 남고 엔진(리본 그리기)은 바뀌지 않는다. 코드는 7회차-1에서 층이 없는 홈피드 프리셋을 받아들인다(위 «없는 번호»의 예외). 아래 `text01`·`text02`·로고와 글자 수 가이드의 서술은 **데이터 변경 전의, 또는 글자 층이 있는 프리셋에만 해당**한다. 흰 글자 대비 계산(`contrast.mjs`)은 글자 층이 없으면 `--no-text`로 건너뛴다(계산하지 않고 `{"skipped":true,…}`, 종료 코드 0).
  - 홈피드 프리셋(`홈피드`, id `51aa4673-f723-4929-ac20-a302202b7aa7`)은 7회차-2 전에는 `text01` = 「피드 제목」(세로 31%·글자 크기 10%), `text02` = 「간단한 설명」(세로 41%·크기 5%)이다.
    「미션」 프리셋(id `98562783-36c9-44aa-8fba-3c4793608f28`)은 7회차-2 전에는 `text01` = 조건 문구, `text02` = 미션 이름이고 `text03`은 고정 라벨 `MISSION`(저장된 글자를 그대로 쓴다)이다.
    **글자 층 없음(미션 이미지, 7회차-5, 티켓 20261121_1726)**: 사용자가 «미션 이미지 글자 제거»를 결정했다(2026-11-21). 미션 프리셋의 로고 층과 글자 층 3개를 빼는 데이터 변경은 7회차-2가 하고, 그 이후 `text01`~`text03` 서술은 적용되지 않는다(층이 있는 프리셋에만 해당). 코드는 층이 없는 미션 프리셋도 받아들인다: `renderCardPng`가 미션 프리셋의 없는 번호를 무시하고 `layers.ignored`로 알리며, 기존 미션 이미지 일괄 적용(`apply-mission-images.mjs`)은 프리셋에 글자 층이 하나도 없으면 `values`의 없는 번호를 오류로 보지 않고, 흰 글자 대비 검사와 오른쪽 여백 넘침 검사(`textOverflow.mjs`)를 건너뛰며 「알아둘 점」으로 알린다. 글자 층이 있는 프리셋이면 이전과 똑같이 엄격하다.
  - **적용(7회차-2, 티켓 20261121_1723, 2026-11-21, 마이그레이션 350)**: 홈피드 프리셋 3개(`51aa4673-f723-4929-ac20-a302202b7aa7`·`c5491ad2-12d4-4ab0-a59d-6897067a8a9a`·`a4d7f928-2531-4cc4-a611-3399db244bfe`)와 미션 프리셋(`98562783-36c9-44aa-8fba-3c4793608f28`)의 `layers`를 빈 배열로 바꿨다(로고 이미지 층과 글자 층 제거, 리본과 «J» 스탬프는 남는다). 바꾸기 전 층은 백업 표 `asset_presets_layers_backup_20261121`(id·name·target_type·stage_ratio·layers)에 있고, 되돌림은 `jam-web/supabase/migrations/350_asset_presets_text_logo_free_down.sql`이다. 이 적용 이후 위 `text01`·`text02`·`text03`·로고·글자 수 가이드의 서술은 층이 있는 프리셋(배지 등)에만 해당한다. 새 프리셋 행 데이터 변경 SQL은 이 350이 가장 최근이다(그 앞은 `seed_20261101_asset_presets_latest_logo.sql`).
  - **홈피드 비율별 프리셋(티켓 20261031_2049, 2026-10-31)**: `홈피드 16:9`(id `c5491ad2-12d4-4ab0-a59d-6897067a8a9a`, 1024×576, `hero`·`ticket`용)와 `홈피드 4:5`(id `a4d7f928-2531-4cc4-a611-3399db244bfe`, 819×1024, `poster`·`dome`용)가 있다. 글자·로고 크기가 스테이지 짧은 변 기준이라 16:9는 1:1보다 키워(제목 17.8%·설명 8.9%·로고 23.1%) 같은 픽셀 크기로 맞췄고, 4:5는 짧은 변이 너비라 크기 %가 같다. 4:5는 포스터가 아래 45%에 글자를 두지 못하므로 로고를 위(세로 10%)에 두고 제목 33%·설명 43%다. 글자 수 가이드(제목 공백 포함 11자 이하 1줄, 설명 22자 이하)는 두 비율에서 같다(너비가 같거나 비례한다). 샘플 문구로 실렌더해 확인했다. 시드 파일은 `jam-web/supabase/seed_20261031_asset_presets_home_feed_ratios.sql`이다.
  - **글자 수 가이드(글자 층이 있는 홈피드 프리셋에만 해당, 1:1 스테이지 1280×1280, 2026-09-26 서비스 롤 경로로 실렌더한 실측, 글꼴 Noto Sans KR 600)**:

    | 항목 | 실측 | 가이드 |
    |---|---|---|
    | 제목(크기 10% = 128px) 1줄 | 10자는 좌우 여백 약 130px, 공백 포함 12자(`한강 러닝 크루 챌린지`)는 여백 약 70px로 들어간다. 15자(`한강 러닝 크루 챌린지 도전`)는 양쪽이 잘린다 | **공백 포함 11자 이하, 1줄**. 실측으로 들어간 12자보다 한 글자 적게 잡은 기준이다(2026-09-27 사용자 결정). 등록 묶음 검사가 이 값을 강제한다(티켓 20260927_2035) |
    | 설명(크기 5% = 64px) 1줄 | 공백 포함 22자(`이번 주 일요일까지 함께 달려요 도전해요`)는 여백 약 105px로 들어간다. 32자는 양쪽이 잘린다 | **공백 포함 22자 이하** |
    | 제목을 `\n`으로 2줄 | 제목 두 번째 줄이 설명(세로 41%)과 글자가 겹쳐 읽을 수 없다 | **금지** — 제목은 항상 1줄 |
    | 설명을 `\n`으로 2줄 | 첫 줄 윗부분이 제목 글자 아랫부분에 맞닿는다(겹치지는 않는다). 글자는 읽힌다 | 가능하면 1줄, 부득이할 때만 2줄(줄당 공백 포함 15자 이하로 실측 — `이번 주 30km를 함께 달려요` + `일요일까지 도전해 보세요`) |

    한 줄이 스테이지 너비를 넘어도 자동으로 줄바꿈하지 않고 그냥 잘리므로 글자 수는 호출하는 쪽이 지킨다.
    위 실측 문구에서 숫자·영문(`30km`)은 한글 글자보다 폭이 좁았다. 한도 근처의 문구는 렌더 결과 PNG를 열어 잘림·겹침을 눈으로 확인한다.
- **기존 미션 이미지 일괄 적용(티켓 20260926_2346)**: 이미 등록된 미션의 대표 이미지를 「미션」 프리셋으로 한꺼번에 만들어 바꾸는 CLI다
  (`jam-web/scripts/asset-generator/apply-mission-images.mjs`, 흐름 `applyMissionImagesFlow.mjs`). 렌더(`renderCardPng`)와 WebP 변환은 위 CLI·적용 탭과 같은 엔진이다.
  새 미션 등록(`register-mission.mjs`)은 새 행을 만드는 용도라 기존 미션의 이미지를 바꾸지 못해 별도로 둔다.
  - **입력(계획 파일)**: `{ preset, items: [{ match: { title }, values: { text01, text02, … }, bg, end, expectCount }] }` — 미션 제목 기준 목록이다. `match.title`은 DB 미션 제목,
    `values`는 위 「레이어 번호로 값 지정」과 같은 번호별 값(현재 계획은 `text01` = 조건 문구, `text02` = 미션 이름), `bg`·`end`는 `#RRGGBB`, `expectCount`는 그 제목의 DB 미션 수다. 같은 제목의 미션이 여럿이면 항목 하나가 모두에 적용되고
    **시드는 미션마다 따로 뽑는다**(제목은 같아도 이미지는 다르다). 나머지 리본 옵션은 시드에서 파생한다(`deriveRibbonFromSeed`, 어드민 「전체 무작위」와 같은 규칙).
    현재 계획: `docs/assets/mission-images/20260926_mission-image-plan.json`.
  - **검증(아무것도 쓰기 전)**: 프리셋 id 형식, 색 형식, `values` 번호 형식·값 비어 있지 않음, `values`의 번호가 프리셋에 실제로 있는지(이미지 번호는 원본 파일도), 제목별 DB 미션 수 = `expectCount`(다르면 전체 중단), 배경색·끝색과 프리셋 텍스트 색의
    대비 4.5:1 이상(글자 층이 하나도 없는 프리셋이면 번호 확인과 대비 검사를 건너뛰고 알림만 낸다, 티켓 20261121_1726). 계획에 없는 미션이 DB에 있으면 알림만 한다.
  - **사용법과 안전 절차**(cwd는 `jam-web`, 경로는 절대 경로, 서비스 롤 키 필요):
    1. **미리보기** `npx tsx scripts/asset-generator/apply-mission-images.mjs --plan <계획.json> --out-dir <폴더>` — 미션마다 `<id>.png`, 미션별 시드·색·적용한 `values`·크기를 적은
       `resolved.json`, 모든 이미지를 모은 `contact-sheet.png`(칸 번호 = `resolved.json`의 `index`)를 폴더에 쓴다. DB·저장소에는 쓰지 않는다. 텍스트를 빈 캔버스에 따로 그려
       스테이지 오른쪽 여백(가로 3%)에 닿는 이미지는 경고 목록에 올린다.
    2. **승인** — 사용자가 이미지 전체와 경고 목록을 확인하고 승인한다. 실행 주체는 메인 세션(카리나)이다(Supabase는 공용 DB라 적용은 즉시 프로덕션에 반영된다).
    3. **적용** `... --out-dir <폴더> --apply` — 검토한 이미지 그대로 올린다(다시 렌더하지 않는다). 쓰기 전에 모든 PNG 존재·5MB 이하·미션 존재·WebP 변환을 확인한다.
       미션마다 (1) 기존 이미지가 있으면 저장소의 기존 PNG·WebP를 `<폴더>/backup/`에 백업 (2) 원본 PNG 업로드(`missions/asset-generator/{id}.png`, upsert)
       (3) 1024px WebP 업로드 (4) `missions.image_url`(`?v=<시각>`)·`image_source = 'agent-generator'` 갱신 순서다. 시작 전 이전 값을 `<폴더>/applied.json`에 기록하고,
       한 건이라도 실패하면 즉시 멈추고 진행 상황을 출력한다.
    4. **롤백** `... --rollback <폴더>/applied.json` — 미션마다 이전 `image_url`·`image_source`(null 포함)로 되돌리고 백업한 저장소 파일을 다시 올린다.
       백업이 없던 경로에 새로 올린 파일은 지우지 않는다(미션이 더 이상 가리키지 않는다).
  - 이미 적용한 폴더(`applied.json`이 있음)에는 미리보기·적용을 다시 하지 않는다. 새 폴더에서 미리보기부터 한다.
- **리본 원천 그래픽 기본값**: CLI 인자에는 원천 그래픽(브랜드 글자/업로드 이미지) 선택지가 없다 — 어드민 기본값과
  같은 브랜드 글자 'J'로 고정한다(`jam-web/scripts/asset-generator/brandLetters.mjs`). 정지 프레임 위치(애니메이션
  진행도)도 항상 0으로 고정한다(어드민 초기 상태와 동일) — 실렌더 비교 시 어드민에서 원천 그래픽·머리 위치를 바꾸지
  않은 기본 상태로 PNG를 저장해야 CLI 결과와 같은 그림이 나온다.
- **글꼴**: 프리셋 텍스트 레이어의 글꼴 식별자(`{family, weight}`)에 해당하는 구글 폰트 TTF 파일을 내려받아
  `os.tmpdir()` 아래 캐시하고 `GlobalFonts.registerFromPath`로 등록한다(`jam-web/scripts/asset-generator/fonts.mjs`).
  브라우저 로더도 텍스트 레이어가 고른 굵기의 스타일시트(`wght@<굵기>`)를 직접 요청해 같은 굵기의 실제 파일을 쓴다
  (`assetGeneratorHelpers.ts`의 `loadFontInBrowser`, 티켓 20260925_0148). 그 패밀리에 없는 굵기는 브라우저에서 불러오기
  오류로 안내되고, 서버는 내려받기 실패 시 기본 글꼴로 대체하지 않고 오류로 중단한다.
- **비교 스크립트**: `jam-web/scripts/asset-generator/compare.mjs <PNG 1> <PNG 2>` — 크기 일치·픽셀 차이 비율·
  차이 최댓값을 JSON으로 낸다. 어드민 PNG와 CLI PNG의 실렌더 비교에 쓴다.
  **실측 기준(2026-09-25, 시드 12345·1:1·이미지 1+텍스트 1)**: 어드민 PNG와 CLI PNG는 픽셀 단위로 정렬된다(CLI를 1px 옮기면 평균 차이가
  2배로 커지고 이동 없을 때 최소). 평균 절대 차이 0.9/255, 차이 8 초과 픽셀 1.4%, 32 초과 0.34%, 64 초과 0.1%이며 차이는 스탬프·글자
  가장자리 안티앨리어싱에 몰려 있다. 이미지 레이어 안쪽과 단색 배경의 차이는 0이다. `compare.mjs`의 `diffRatio`는 채널 하나라도
  다른 픽셀의 비율이라 이 조합에서 0.42로 나오므로, 판정은 임계값별 비율과 평균 차이로 한다. 같은 시드로 CLI를 두 번 실행하면 PNG가
  바이트까지 같다.
- **등록 묶음과 등록 스크립트(티켓 20260924_2202)**: 형식·검증 규칙·절차의 정본은
  [REGISTRATION_BUNDLE.md](REGISTRATION_BUNDLE.md)다. 묶음은 JSON 한 벌(`bundle.json`)과 PNG를 한 폴더에 둔다(권장
  `docs/assets/badge-bundles/<묶음 ID>/`). 담는 것은 배지 필드(이름·설명·유형·등급 또는 레벨·조건 등), 이미지 경로, 시드,
  프리셋 ID, 배경색·끝색, 컬러 선택 근거 링크, 작성자, 작성 시각이다. 사람이 읽는 컨펌 자료는 별도 문서가 아니라 `--dry-run`
  출력(배지·이미지·시드·색·등록 예정 내용·되돌림 SQL 미리보기)이 맡는다.
  ```
  cd jam-web
  npx tsx scripts/asset-generator/register-badge.mjs --bundle <bundle.json 절대경로> [--dry-run] [--record-dir <폴더>]
  npx tsx scripts/asset-generator/register-badge.mjs --undo <registration-record.json 절대경로> [--dry-run]
  ```
  지원 유형은 `activity`·`item`이고(`checkin`은 POI 연결이 필요해 1차 범위 밖) 신규 배지만 등록한다. 배지 행 규칙은 어드민 배지 생성 API와
  같은 검증 함수를 재사용한다. 등록 순서는 이미지 업로드(원본 PNG + WebP) → 배지 행 insert(`image_source = 'agent-generator'`)이며
  insert가 실패하면 올라간 파일을 지운다. 성공하면 `registration-record.json`과 되돌림 SQL이 든 `registration.sql`을 남긴다(형식은
  홈피드 카드 등록 선례를 따른다). `--undo`는 사용자 데이터가 붙지 않았을 때만 파일 2개와 배지 행을 지운다. **스크립트는
  사용자 컨펌 뒤 메인 세션만 `--dry-run` 없이 실행한다.**
- **미션 등록 묶음과 등록 스크립트(티켓 20260925_1412)**: 형식·검증 규칙·절차의 정본은
  [MISSION_REGISTRATION_BUNDLE.md](MISSION_REGISTRATION_BUNDLE.md)다. 배지와 같은 흐름이되 필드는 미션 스키마(`mission_type`·
  `condition_json`·기간·보상·표시 방식·게이트·노출 모드)에 맞추고, 묶음에 «세계관 검수 기록»(`world_review`: 세계관과 닿는 내용
  여부·윈터 검수 여부·사유)을 남긴다. 권장 폴더는 `docs/assets/mission-bundles/<묶음 ID>/`이다.
  ```
  cd jam-web
  npx tsx scripts/asset-generator/register-mission.mjs --bundle <bundle.json 절대경로> [--dry-run] [--record-dir <폴더>]
  npx tsx scripts/asset-generator/register-mission.mjs --undo <registration-record.json 절대경로> [--dry-run]
  ```
  어드민 미션 생성 API의 검증 함수 3종(`checkMissionCondition`·`checkMissionConditionValue`·`findGateMissionSaveError`)을 같은 순서로
  재사용한다. 저장 경로는 적용 탭과 같은 `missions/asset-generator/{id}.png|webp`이고 미션 행에는 `image_url`과
  `image_source = 'agent-generator'`가 들어간다. `--undo`는 `missions`를 참조하는 외래 키 6곳(완료·참여 이력, 랭킹 스냅샷, 포인트 원장,
  투데이 카드, 랭킹 모드)에 사용자 데이터가 없을 때만 미션 행과 파일 2개를 지운다. 배지 등록 스크립트 5개 파일은 고치지 않았다.
  **스크립트는 사용자 컨펌 뒤 메인 세션만 `--dry-run` 없이 실행한다.**
- **홈피드 카드 등록 묶음과 등록 스크립트(티켓 20260925_1413)**: 형식·검증 규칙·절차의 정본은
  [HOME_FEED_REGISTRATION_BUNDLE.md](HOME_FEED_REGISTRATION_BUNDLE.md)다. 배지·미션과 같은 흐름이되 필드는 `today_cards` 스키마(템플릿·노출
  형태·노출 조건 태그·기간·참조 필드·컨텐츠 유형)에 맞추고, 세계관 검수 기록(`world_review`)을 남긴다. 권장 폴더는
  `docs/assets/home-feed-bundles/<묶음 ID>/`이다.
  ```
  cd jam-web
  npx tsx scripts/asset-generator/register-home-feed-card.mjs --bundle <bundle.json 절대경로> [--dry-run] [--record-dir <폴더>]
  npx tsx scripts/asset-generator/register-home-feed-card.mjs --undo <registration-record.json 절대경로> [--dry-run]
  ```
  어드민 `today_cards` 생성 API는 본문을 검증 없이 insert하므로 재사용할 검증 함수가 없다. 규칙은 어드민 폼·`today-sections.ts` 상수·DB CHECK에서
  가져오고 허용값 목록은 그 상수를 import한다. 저장 경로는 적용 탭과 같은 `today_cards/asset-generator/{id}.png|webp`이고 카드 행에는
  `cover_image_url`(`image_url`이 아니다)과 `image_source = 'agent-generator'`가 들어간다. 기존 주간 편성의 시드 SQL 등록 카드는 `image_source`가
  NULL이라 두 경로가 구분된다. 중복 검사는 «제목 + 시작 일시»다. `--undo`는 `today_card_events`(`today_cards`를 참조하는 유일한 외래 키, 삭제 규칙은
  `ON DELETE SET NULL`)에 노출·열람 기록이 없을 때만 카드 행과 파일 2개를 지운다. 배지·미션 등록 스크립트는 고치지 않았다.
  **스크립트는 사용자 컨펌 뒤 메인 세션만 `--dry-run` 없이 실행한다.**

## 9. 출력 규격과 최적화

| 용도 | 제작 규격 | 서비스 적용 |
|---|---|---|
| 배지 대표 이미지 | 1:1 · 4:5 · 9:16 · 16:9, 긴 변 1024 원본 PNG | 긴 변 **1024px** 이하로 줄인 WebP(유형 구분 없이 통일, 원본이 더 작으면 확대하지 않음) |
| 마케팅 소재 | 1:1 · 4:5 · 9:16 · 16:9, 긴 변 1024 | 서비스에 올리지 않음(PNG·MP4 다운로드) |

- **1024px 기준(티켓 20261116_1522, 사용자 원칙 2026-11-16: «긴 변 1024 또는 1024×1024»)**: 2026-11-16 사용자
  결정으로 긴 변 1280에서 1024로 바꿨다. 그 전에 올린 이미지는 1280 이하 그대로이고 다시 변환하지 않았다.
  이전 1280px는 서비스에서 이 WebP를 가장 크게 그리는 `missions/[id]/MissionDetailClient.tsx`의 가로 전체
  정사각형 이미지(최대 표시 크기 640px, `sizes="(max-width: 640px) 100vw, 640px"`)의 2배로 정한 값이었다.
  1024 원본은 그 한 곳의 2배 화면에서 약간 덜 선명할 수 있다. 아이템 배지 이미지 생성(`normalize.ts`)의
  1024 캔버스와 기준이 같아졌다. 브라우저 저장용 변환본의 폭(`WARM_IMAGE_WIDTHS` 96·256·384·640)은 그대로다.
  그보다 작은 칸(배지 그리드·홈피드 카드·지도 마커 등)은
  `SafeImage`를 거친 Next 이미지 최적화가 화면 크기에 맞게 줄여 내려준다. 변환 헬퍼는
  `jam-web/src/lib/admin/badgeImageWebp.ts`(`BADGE_IMAGE_WEBP_MAX_LONG_SIDE_PX`), sharp
  `resize({fit: 'inside', withoutEnlargement: true})`로 비율을 유지하고 확대하지 않는다.
- 원본 PNG와 WebP 축소본을 모두 저장소에 보관한다: `badges/asset-generator/{badgeId}.png`, `badges/asset-generator/{badgeId}.webp`.
  `image_url`은 WebP를 가리킨다.
- 적용 파일 크기 상한은 기존 공용 함수와 같다(5MB, 원본 PNG 업로드 기준).

### 9.1 배지 이미지 로딩 규칙 (티켓 20261115_1237)

서비스 화면이 배지 그림을 받는 방식이다. 화면 모양은 바뀌지 않는다.

- **변환 캐시 수명 31일**: `next.config.ts`의 `images.minimumCacheTTL`이 2678400초다. 저장소 주소는 `?v=` 값이나 업로드 시각이 파일 이름에 있어 그림이 바뀌면 주소가 바뀐다.
- **정적 파일 배지(`/badges/…`)는 변환을 거치지 않는다**: `SafeImage`가 `unoptimized`로 원래 주소를 직접 요청하고, `next.config.ts`의 `headers()`가 `Cache-Control: public, max-age=86400, stale-while-revalidate=2592000`을 붙인다(`isDirectStaticBadgeSrc`, `jam-web/src/lib/imageSrc.ts`). 같은 이름으로 그림을 교체해도 하루 뒤에는 새 그림을 확인한다. 이 헤더는 그림 파일 확장자로 끝나는 주소에만 붙인다. `/badges`와 `/badges/[id]`는 같은 주소 대역을 쓰는 화면이라서, 대역 전체에 붙이면 화면 응답까지 캐시된다.
- **첫 화면 분량은 지연 로딩을 끈다**: `SafeImage`의 `eager`가 `loading="eager"`를 넣는다(`<head>` 선로드는 넣지 않는다). 기준은 그리드(3열) 앞 12칸(`FIRST_SCREEN_GRID_COUNT`), 지점 카드 갤러리 앞 6칸(`FIRST_SCREEN_GALLERY_COUNT`), 대표 그림(배지 상세·드랍 시트 히어로, 컬렉션 히어로), 지점 카드 확인 단계의 80px 그림이다. 그 뒤 칸은 지연 로딩이다.
- **새 화면이 지킬 것**: 배지 그림은 `SafeImage` 또는 `BadgeGridCard`로 그린다(원본 `<img>` 금지). 그리드에서 첫 화면에 보이는 칸에는 `eager`를 준다. HTML 문자열(지도 마커)은 `optimizedImageUrl(src, 폭)`으로 카드와 같은 주소를 만든다. 폭은 next 기본 폭(96·128·256 등)에서 고른다.
- **곧 열 화면의 그림 미리 받기(티켓 20261115_1344)**: 메인 화면이 뜬 뒤 한가한 시점에 인벤토리·배지함의 그림을 브라우저 캐시에 넣어 둬서, 그 기기에서 처음 여는 화면에도 그림이 화면과 함께 보인다. 화면 모양은 바뀌지 않는다.
  - **대상**: 인벤토리 전체(30칸 한도, 화면과 같은 필터, 잠긴 개체 제외)와 배지함 `activity` 탭 앞 12칸(`FIRST_SCREEN_GRID_COUNT`, 화면과 같은 조회·정렬·계열 접기). 합쳐서 42개를 넘기지 않는다. 목록은 `GET /api/badge-images/warmup`이 원본 주소로 돌려준다(`jam-web/src/lib/badges/firstScreenBadgeImages.ts`, 배지함 목록 규칙은 `activityBadgeList.ts`를 화면과 공유한다).
  - **실행 조건**: `(main)` 레이아웃의 `BadgeImageWarmup`이 탭(브라우저 세션)마다 한 번, 페이지 로드가 끝난 뒤 `requestIdleCallback`(없으면 2초 뒤)으로 시작한다. `saveData`가 켜져 있으면 하지 않는다. 6장씩 차례로 `fetchPriority=low`로 받고, 실패해도 화면에 영향이 없다.
  - **주소 규칙**: `optimizedImageUrl(src, nextImageWidthFor(90, devicePixelRatio))`. 90px 카드는 1배 화면 w=96, 2배 이상 w=256이다. 화면이 요청하는 주소와 한 글자라도 다르면 캐시가 맞지 않으므로, `BadgeGridCard`의 srcset과 같은지 시험으로 고정한다.
- **작은 칸의 변환 폭 통일(티켓 20261115_1455)**: 56px 칸(`BadgeGridCard`의 `compact`: 지점 카드 갤러리·드랍 선택)은 `SafeImage`의 `variantWidth={90}`로 90px 카드와 같은 변환본(96·256)을 요청한다. 한 번 받은 그림을 두 곳이 함께 쓰고, 표시 크기(56×56)와 마크업은 그대로다. 정적 파일 배지(`unoptimized`)는 영향이 없다. 3배 화면에서는 128 대신 256 변환본이 쓰여 조금 더 선명하다.
- **드랍 지도 미리 받기(티켓 20261115_1455)**: 드랍 지도(`DropsClient`)에서 지점 목록이 도착하면 한가한 시점(`requestIdleCallback`, 없으면 2초 뒤)에 `in_drop_range`이고 `available_drops_count`가 1 이상인 지점을 가까운 순으로 최대 3곳 골라(`pickWarmupPois`, `jam-web/src/lib/poi/dropMapWarmup.ts`) `/api/drops/poi/:id`의 `badge_image_url`을 받는다. 주소는 위 «주소 규칙»과 같고, 받기는 인벤토리 미리 받기와 같은 공용 함수(`jam-web/src/lib/warmImages.ts`, 6장씩 낮은 우선순위)를 쓴다. 지도 화면이 떠 있는 동안 이미 부른 지점은 다시 부르지 않고 합쳐 9곳을 넘기지 않는다. `saveData`가 켜져 있으면 하지 않고, 실패해도 화면에 영향이 없다. 응답은 `PoiCarouselModal`의 `dropsCache`에 넣지 않는다 — 그사이 다른 사람이 주워 갈 수 있어 목록은 카드가 열릴 때의 조회를 쓴다.
- **올린 직후 예열(티켓 20261115_1620)**: 그림을 저장하면 서버가 화면이 쓰는 변환 주소를 한 번씩 요청해 변환 캐시에 넣어 둔다. 새 그림을 누군가 처음 볼 때 변환을 기다리지 않게 하려는 것이고, 화면 코드는 바뀌지 않는다.
  - **폭 네 개**: 96·256·384·640(`WARM_IMAGE_WIDTHS`, `jam-web/src/lib/images/warmImageVariants.ts`). 카드·작은 칸 96(1배)·256(2배), 시트 대표 그림 384, 배지 상세 대표 그림 640이다. `Accept: image/webp`로 요청하고, 정적 파일 배지·변환 대상이 아닌 주소는 요청하지 않는다. 요청마다 8초 제한이 있고 실패해도 던지지 않는다.
  - **연결 지점**: 어드민 API 세 곳(`badge-image-generator/apply`, `badge-image/generate`, `upload-image`의 이미지 파일)이 저장 직후 `after()`로 예열한다. 응답은 늦어지지 않는다. `jam-web/scripts/recraft/register-badge-images.js`는 DB 반영 뒤 `--warm-origin`(기본 `https://stage.j-a-m.app`)으로 예열한다.
  - **대상 출처**: 요청이 들어온 출처 하나다. staging과 프로덕션은 Vercel 프로젝트가 달라 변환 캐시가 따로다. 프로덕션은 JAM 2.0 출시 뒤 `jam-web/scripts/warm-badge-image-variants.mjs`(원본 주소 JSON 목록, `--origin`·`--dry-run`·`--concurrency`)로 기존 그림을 일괄 예열한다.

## 10. 제작 경로 표시

배지·미션·컬렉션·홈피드에 제작 경로 값을 기록하고 어드민 목록·상세에 라벨로 보여 준다(컬렉션은 신규 기획이 없어 `agent-generator`가 쓰이지 않는다).

| 값 | 라벨 | 기록 시점 |
|---|---|---|
| `admin-generator` | 수동 제작 | 어드민 적용 탭에서 적용할 때 |
| `agent-generator` | 윤진 자동 | 등록 스크립트가 등록할 때 |
| `jam-img` | 아이콘 파이프라인 | `/jam-img`의 `register-badge-images.js`가 등록할 때(후속: 스크립트에 값 기록 추가) |
| (비움) | 미상 | 기존 배지. 소급 채우기는 열린 질문 |

**적용 탭·등록 스크립트 밖에서 이미지가 바뀌면 제작 경로는 NULL(미상)로 돌아간다.** 배지·미션·
컬렉션·홈피드의 폼 저장 라우트(`PUT /api/admin/badges/[id]`, `PATCH /api/admin/missions/[id]`,
`PUT /api/admin/itembooks/[id]`, `PATCH /api/admin/today/[id]`)는 이미지 컬럼(`image_url`·
`cover_image_url`) 값이 기존 값과 실제로 달라질 때만 `image_source`를 NULL로 갱신한다(판정:
`jam-web/src/lib/admin/imageSourceReset.ts`, null·빈 문자열·앞뒤 공백은 같은 값으로 본다). 이미지를
바꾸지 않고 다른 필드만 저장하면 값이 유지된다. `jam-img` 파이프라인 경로는 이 규칙의 대상이 아니다.
배지·컬렉션·미션·홈피드의 **생성(POST)·수정(PUT·PATCH) 라우트 8종 모두** 요청 본문에 실린 `image_source`를 **무시한다**(수정은 티켓 20260925_2003, 생성은
20260925_2023). 그래서 생성 시점의 제작 경로는 NULL(미상)로 시작하고, 적용 탭·등록 스크립트가 이후에 값을 채운다.

어드민 배지 목록(`/admin/badges`)의 "제작 경로" 필터로 값별로 걸러 볼 수 있고, 목록 행·상세
헤더에 라벨이 보인다(라벨 매핑 단일 출처: `jam-web/src/lib/admin/contentImageSource.ts`, 티켓
20260925_1407에서 미션까지 공용으로 일반화됐다). 미션·컬렉션·홈피드 목록의 "제작 경로" 필터는
해당 테이블의 CHECK가 허용하지 않는 `jam-img`를 뺀 옵션(`IMAGE_SOURCE_FILTER_OPTIONS_WITHOUT_ICON`)을
쓰고, 배지 목록만 `jam-img`를 포함한 3값 옵션(`IMAGE_SOURCE_FILTER_OPTIONS`)을 쓴다(티켓 20260925_1707).

## 11. 시드와 재현

리본 레이어의 랜덤 속성은 하나의 시드(마스터 시드)에서 결정적으로 뽑는다. 같은 프리셋·같은 색·같은 텍스트·같은
시드면 두 경로 모두 같은 이미지가 나온다. 시드는 등록 묶음과 등록 기록에 남긴다.

**마스터 시드 규칙(`deriveRibbonFromSeed`, `jam-web/src/lib/asset-generator/random.ts`, 티켓 20260924_2201)**:
`mulberry32(마스터 시드)`로 만든 난수원을 그대로 `randomizeRibbonConfig`에 넘겨, 리본 랜덤 속성 전부(배경색·끝색
포함)와 곡선 시드(반환값의 `seed` 필드, `buildPath`가 쓰는 값)를 한 시드에서 뽑는다 — 순수 함수라 같은 마스터
시드는 항상 같은 값을 낸다. 배경색·끝색·텍스트 내용은 이 함수의 대상이 아니다(호출자가 별도 입력으로 받는다, §8).

- **에이전트 CLI**: `--seed`가 없으면 마스터 시드를 새로 뽑아 이 함수로 리본 속성을 채우고, 있으면 그대로 쓴다.
- **어드민 화면**: "전체 무작위" 버튼은 마스터 시드를 새로 뽑아 이 함수로 채운다(원천 그래픽의 브랜드 글자 선택은
  이 함수의 대상이 아니라 별도 랜덤이다). 설정 패널의 "이동 곡선" 섹션에 현재 마스터 시드 표시 + 시드 입력·
  "시드 불러오기" 버튼이 있어, CLI와 같은 시드를 넣으면 같은 리본이 나온다. 곡선 섹션의 기존 "무작위" 버튼(곡선 시드만
  다시 뽑는다)은 이 마스터 시드와 별개로 남아 있다 — 이 버튼을 쓰면 화면에 표시된 마스터 시드와 실제 리본이
  어긋날 수 있다(마스터 시드 표시는 마지막으로 "전체 무작위"·"시드 불러오기"를 실행한 시점 기준이다).

**옛 시드의 호환 경계(티켓 20261007_1602)**: 곡선 알고리즘이 바뀐 뒤(티켓 20260926_1827 이전에 기록한) 옛 시드는 더 이상
같은 그림을 내지 않는다. 같은 시드라도 스테이지 비율·크기가 다르면 곡선 후보 평가가 달라져 곡선이 다르다
(`curve.test.ts`가 이 경계를 고정한다). 옛 시드로 같은 그림을 다시 얻는 일은 지원하지 않는다.

**프리셋 저장 검증과 읽기 호환(티켓 20261007_1602)**: 저장 API(`POST /api/admin/asset-generator/presets`,
검증 함수 `jam-web/src/lib/asset-generator/presetValidate.ts`)는 저장을 엄격하게, 렌더는 관대하게 둔다.

- 이미지 레이어의 오버레이 색(`overlayColor`)은 `#rrggbb` 6자리만 받는다.
- 이미 `http(s)://`로 시작하는 이미지 주소는 환경변수 `NEXT_PUBLIC_SUPABASE_URL`의 호스트와 같은 https 주소만 받는다
  (환경변수가 없으면 모두 거절). blob URL 등 그 밖의 값은 같은 레이어 id의 파일 필드를 받아 저장소에 올린다.
- `overlayEnabled: true`인데 색이 없는 저장은 거절한다.
- 거절 문구는 현상 → 원인 → 해결 순서의 해요체다. 운영 DB의 기존 프리셋(홈피드·미션)의 실제 모양은 이 검증을 통과한다.
- 읽기·렌더는 그대로 관대하다. 옛 프리셋의 `heightPct`는 버리고 `overlayEnabled`가 없으면 꺼짐으로 채우며, 켜져 있는데
  색이 없으면 렌더가 색을 입히지 않고 원본 이미지를 그린다.

## 12. 데이터 (`asset_presets`는 확정 — 티켓 20260924_2159, `badges.image_source`는 확정 — 티켓 20260924_2200, 실행은 사용자 승인 뒤 메인 세션)

- `asset_presets`(마이그레이션 `185_asset_presets.sql`, `target_type` CHECK는 `187_asset_presets_target_type_expand.sql`로
  확장, 2026-09-25 jam-prod 적용 — 티켓 20260925_1405 완료 기록): `id`(uuid), `name`(text), `target_type`(text, CHECK
  `badge`·`mission`·`collection`·`home_feed` 4종), `stage_ratio`(text, CHECK `1:1`·`4:5`·`9:16`·`16:9` — `16:9`는 마이그레이션 `205_asset_presets_stage_ratio_16x9.sql`로 확장), `layers`(jsonb — 오버레이 레이어(이미지·텍스트)
  목록과 순서를 담는다. 텍스트 레이어는 글자 내용(`content`)도 담고, 리본 레이어는 담지 않는다, §5), `engine_state`(jsonb NULL — 모드별 설정값. 마이그레이션 `315_asset_presets_engine_state.sql`, §5), `created_by`(uuid, FK 없음 — 운영 편의
  데이터), `created_at`·`updated_at`. RLS 활성화·정책 없음(service_role 전용, 어드민 API가 `getAdminUser()`로
  이미 어드민만 통과시킨다). 이미지 레이어의 원본 파일은 `images` 버킷의
  `asset-generator/presets/{presetId}/{layerId}.{png|svg}` 경로에 함께 올라간다(직렬화·역직렬화 순수 함수는
  `jam-web/src/lib/asset-generator/presetSerialize.ts`).
- `badges.image_source`(text NULL, 마이그레이션 `186_badges_image_source.sql`): §10의 값. CHECK 제약
  `badges_image_source_check`로 `admin-generator`·`agent-generator`·`jam-img` 3종만 허용, 기존 행은
  전부 NULL(미상) — CHECK가 NULL은 통과시키므로 별도 백필 없는 순수 확장(expand) 마이그레이션이다.
- 마이그레이션은 파일 작성까지 하위 티켓에서 하고, 실행은 사용자 승인 뒤 메인 세션이 한다.

### 12.1 슬라이더 성능 규칙 (티켓 20261130_1736)

제작 탭 슬라이더는 한 번 끄는 동안 입력이 수십 번 온다. 그래서 (1) 원시 값 하나만 바꾸는 핸들러는 상태 전체를
JSON 복제(`cloneState`)하지 않고 `withPrimitiveField`로 얕게 복사한다(세그먼트·색 배열 안을 고치는 핸들러만 복제).
(2) 미리보기 뷰포트는 비율·모드가 바뀔 때만 캔버스 크기를 다시 맞추고, 크기가 그대로면 `width`·`height`를 다시
대입하지 않는다. (3) 슬라이더 행은 손잡이·값 표시를 바로 따라가게 하고 상위 상태 갱신은 프레임당 한 번으로 묶되
(`useFrameCoalescedUpdate`), 되돌리기 기록을 남기는 첫 변경과 손을 놓을 때의 마지막 값은 기다리지 않고 반영한다.

## 13. 하지 않을 것 (1차)

- ~~미션·컬렉션·홈피드(`today_cards`) 프리셋과 적용~~ **2026-09-25 2차 착수** — 상위 티켓
  [20260925_1404](../../../tickets/p2-normal/20260925_1404_Feature_에셋제너레이터-2차-미션컬렉션홈피드확장-윤진신규기획-상위.md)
  참고
- 배지 배경(`background_color`·`background_shader_id`·`background_image_url`·`background_video_url`) 적용
- 영상(MP4)의 서버 생성 (어드민 화면에서만 저장)
- ~~`shader-lab` 코드 수정~~ 쉐이더 랩은 2026-09-26에 삭제됐다(티켓
  [20260925_1416](../../../tickets/p2-normal/20260925_1416_Admin_어드민-쉐이더랩-트라이브컬렉션-배경일괄적용-제거.md)).
  배경 저작 기능의 에셋 제너레이터 흡수는 후속 차수에서 다룬다
- 프리셋 없이 색만 지정하는 완전 랜덤 CLI 모드 (열린 질문)

## 14. 관련 문서

- 1차 상위 티켓: [20260924_2154](../../../tickets/p2-normal/20260924_2154_Feature_배지-대표이미지-제작도구-확장-JAM-에셋-제너레이터-1단계-상위.md)
- 2차 상위 티켓: [20260925_1404](../../../tickets/p2-normal/20260925_1404_Feature_에셋제너레이터-2차-미션컬렉션홈피드확장-윤진신규기획-상위.md)
  (미션·컬렉션·홈피드 확장 + 윤진 신규 기획 자동 경로)
- 선행 참조: 홈피드 자동화 [20260923_2252](../../../tickets/p2-normal/20260923_2252_Feature_홈피드-배지-미션-운영-자동화-파이프라인-1단계-상위.md)
  (컨펌→등록 흐름, 등록 기록·되돌림 SQL), 어드민 목록 공통화 [20260924_0916](../../../tickets/p2-normal/20260924_0916_Admin_어드민-목록-테이블-공통화.md)
- 등록 묶음 형식·등록 스크립트: [REGISTRATION_BUNDLE.md](REGISTRATION_BUNDLE.md)(배지),
  [MISSION_REGISTRATION_BUNDLE.md](MISSION_REGISTRATION_BUNDLE.md)(미션),
  [HOME_FEED_REGISTRATION_BUNDLE.md](HOME_FEED_REGISTRATION_BUNDLE.md)(홈피드 카드)
- 어드민 PRD: [admin-ui/ADMIN_PRD.md](../admin-ui/ADMIN_PRD.md)
- 배지 아이콘 파이프라인: `.claude/skills/jam-img/SKILL.md`

## 15. 구현 상태 (2026-09-25 기준)

- [20260924_2155](../../../tickets/p2-normal/20260924_2155_Infra_에셋-제너레이터-공용-모듈-분리-곡선-스탬프-색-레이어합성.md) 완료: 그리기 로직을 `jam-web/src/lib/asset-generator/`
  (types·random·curve·render)로 분리했다. 프로토타입은 이 모듈을 번들링한
  `docs/assets/prototypes/20260924_jam-asset-generator.core.js`를 그대로 불러와 쓴다(재생성:
  `node jam-web/scripts/asset-generator/build-prototype.mjs`). 서버 렌더링(캔버스 라이브러리 실제
  구현체)은 아직 없다 — render.ts는 캔버스 팩토리·이미지 로더 인터페이스만 둔다(하위 티켓 2201).
- [20260924_2156](../../../tickets/p2-normal/20260924_2156_Admin_에셋-제너레이터-어드민-디자인-화면-신설-기본기능-이식.md) 완료:
  어드민 "디자인" 묶음에 `/admin/asset-generator` 화면을 신설했다(`jam-web/src/app/admin/asset-generator/`).
  §3·§4.1의 리본 레이어 속성 전부(원천 그래픽·스테이지 비율·이미지·그라데이션·이동 곡선)를
  같은 범위·기본값으로 조절할 수 있고, 전체 무작위·재생/정지·머리 위치·PNG 저장·영상 저장을
  지원한다. 프리셋(§5)·적용 탭(§7)·이미지/텍스트 레이어(§4.2·§4.3)는 아직 없다(하위 티켓
  2159·2200).
- [20260924_2157](../../../tickets/p2-normal/20260924_2157_Admin_에셋-제너레이터-이미지-레이어-추가.md) 완료:
  §4.2 이미지 레이어(위치·크기·회전·불투명도, 리본 위 고정)를 구현했다(티켓 20260926_1741에서
  크기를 원본 비율 단일 슬라이더로, 컬러 오버레이를 추가했다). `render.ts`에
  `drawImageLayer`를 추가하고, 어드민 화면에 레이어 목록(추가·순서·삭제)·속성 패널을 붙였다.
  업로드 원본은 화면 메모리(blob URL)에만 두고 저장소에는 올리지 않는다(하위 티켓 2159).
  레이어 식별은 배열 인덱스가 아니라 id로 추적한다(순서 변경 후에도 선택이 어긋나지 않는다).
  PNG·영상 저장은 이미지 레이어 원본 로드를 기다린 뒤 캡처하고, 원본 다시 올리기·삭제로 안 쓰는
  캐시 항목은 함께 정리한다. 텍스트 레이어(§4.3)·프리셋(§5)·적용 탭(§7)은 아직 없다.
- [20260924_2158](../../../tickets/p2-normal/20260924_2158_Admin_에셋-제너레이터-텍스트-레이어-추가-구글폰트.md) 완료:
  §4.3 텍스트 레이어(글꼴·크기·자간·행간·정렬·색·위치·회전·불투명도, 여러 줄 허용)를 구현했다.
  `render.ts`에 `drawTextLayer`를 추가했고(자간은 `measureText` 기반 글자 단위 배치), 어드민
  화면의 이미지 레이어 목록을 `overlayLayers`(이미지·텍스트 혼합, 순서 있는 목록)로 확장해 두
  종류를 함께 관리한다(`moveImageLayer`·`removeImageLayer`는 id 기반 제네릭으로 넓혔다). 구글
  폰트 선택은 `googleFonts.ts`(20260916_2001)의 검색·로드·대기 함수를 재사용하되
  `shader-lab`과는 별도로 캔버스 `ctx.font`에 맞춘 검색 콤보박스(`TextLayerFields.tsx`)를 새로
  만들었다(`shader-lab` 파일·`googleFonts.ts`는 수정하지 않았다). PNG·영상 저장은 이미지 원본
  로드에 더해 폰트 다운로드 완료까지 기다린 뒤 캡처한다. 프리셋(§5)·적용 탭(§7)은 아직 없다.
- [20260924_2159](../../../tickets/p2-normal/20260924_2159_Admin_에셋-제너레이터-프리셋-저장-불러오기.md) 완료:
  §5 프리셋 저장·불러오기·삭제를 구현했다. 마이그레이션은 파일만 작성했다(`185_asset_presets.sql`, 실행은
  사용자 승인 뒤 메인 세션). 어드민 API(`/api/admin/asset-generator/presets`, `.../[id]`)가 목록·저장(신규/
  덮어쓰기)·상세·삭제를 맡고, 이미지 레이어 원본은 `images` 버킷에 함께 올린다(삭제 시 폴더째 정리). 화면은
  설정 패널 Accordion 맨 위 "프리셋" 섹션(`PresetPanel.tsx`)이고, 덮어쓰기·삭제는 `AlertDialog`로 확인한다.
  직렬화·역직렬화는 `presetSerialize.ts`의 순수 함수로 뺐다. 적용 탭(§7)은 아직 없다.
- [20260924_2200](../../../tickets/p2-normal/20260924_2200_Admin_에셋-제너레이터-배지-적용-제작경로-표시-출력규격-최적화.md) 완료:
  §7 적용 탭·§9 출력 규격·§10 제작 경로 표시를 구현했다. 마이그레이션은 파일만 작성했다
  (`186_badges_image_source.sql`, 실행은 사용자 승인 뒤 메인 세션). 어드민 화면은 오른쪽 패널을
  shadcn Tabs로 "제작"/"적용" 두 화면으로 나누고(`page.tsx`), 왼쪽 스테이지 캔버스는 탭과
  무관하게 공유한다(`ApplyTab.tsx`). 배지 검색·선택은 기존 `BadgeSearchSelect`를 재사용했다.
  적용 API(`/api/admin/asset-generator/apply`)는 원본 PNG를 `badges/asset-generator/{id}.png`에
  보관하고 sharp(`lib/admin/badgeImageWebp.ts`)로 긴 변 1024px WebP를 만들어
  `badges/asset-generator/{id}.webp`에 저장한 뒤, `image_url`을 WebP로, `image_source`를
  `admin-generator`로 갱신한다. 라벨·필터 옵션은 `lib/admin/contentImageSource.ts`(티켓
  20260925_1407에서 `badgeImageSource.ts`를 미션까지 공용으로 일반화)가 단일 출처이고, 어드민
  배지 목록(`BadgesTable.tsx`·`BadgeCard.tsx`)·필터(`BadgesFilterBar.tsx`)·상세 헤더
  (`BadgeDetail.tsx`)·수정 폼 헤더(`BadgeForm.tsx`)가 이를 공유한다.
- [20260924_2201](../../../tickets/p2-normal/20260924_2201_Infra_에셋-제너레이터-에이전트-CLI-프리셋-컬러-텍스트-PNG-시드기록.md) 완료:
  §8 자동 경로 CLI·§11 마스터 시드 규칙을 구현했다. 서버 캔버스 라이브러리 `@napi-rs/canvas`(2026-09-25 사용자
  승인)를 `jam-web/scripts/asset-generator/serverCanvas.ts`가 `render.ts`의 CanvasFactory·ImageLoader 인터페이스로
  구현하고(경계 캐스트 2개, 브라우저 쪽과 같은 방식), `fonts.mjs`가 구글 폰트 TTF를 내려받아 캐시·등록한다.
  `random.ts`의 `deriveRibbonFromSeed`가 마스터 시드 규칙의 단일 출처이고, 어드민 "전체 무작위"·새 "시드 불러오기"
  UI(`AssetGeneratorPanel.tsx` "이동 곡선" 섹션)도 이를 함께 쓴다. CLI(`render.mjs`)는 `tsx`로 실행한다(esbuild
  사전 번들 대신 — 이유는 `render.mjs` 상단 주석). 비교 스크립트 `compare.mjs`(sharp 사용)는 카리나 실렌더에서
  어드민 PNG와 CLI PNG를 비교하는 데 쓴다. `jam-web/package.json`에 `@napi-rs/canvas`를 추가했다(사전 빌드
  바이너리, 네이티브 빌드 불필요). 격리 워크트리에는 DB가 없어 실제 프리셋 조회·어드민 PNG 비교(완료 조건의
  실렌더 비교)는 카리나가 머지 뒤에 한다.
- [20260924_2202](../../../tickets/p2-normal/20260924_2202_Infra_배지-등록묶음-포맷과-등록-스크립트.md) 구현(스크립트 작성까지, 실제
  등록은 사용자 컨펌 뒤 메인 세션): §8 등록 묶음 형식과 등록 스크립트를 만들었다. 형식 정본은 `REGISTRATION_BUNDLE.md`(JSON 한 벌,
  필드 표·예시·실행 절차·되돌림). `register-badge.mjs`(`tsx`, cwd는 `jam-web`)가 묶음 검증 → 이미지 업로드(원본 PNG + WebP) →
  배지 행 insert → 등록 기록·되돌림 SQL 생성을 맡고, `--dry-run`은 어떤 것도 쓰지 않으며, `--undo`는 파일 2개와 배지 행을 지운다.
  어드민 배지 생성 API의 검증 함수(`findRarityLevelError`·`isValidFamilyKey`·`findBadgeConditionSaveError`)를 그대로 재사용해
  규칙이 갈라지지 않게 했고, 어드민 API의 insertPayload 키 목록과 어긋나면 테스트가 실패한다. 예시 묶음은
  `jam-web/scripts/asset-generator/__fixtures__/example-bundle/`에 있다. 격리 워크트리에서는 서비스 키가 없어 단위 테스트의 스텁
  클라이언트로 순서·실패 처리를 확인했고, 실제 등록·되돌림은 머지 뒤 메인 폴더에서 시험 배지 1건으로 확인했다(2026-09-25, 아래).
  작성자·배지 이름의 줄바꿈·제어 문자는 검증에서 거절하고 SQL 기록 주석에서도 한 줄로 정리한다(게이트 보안 지적, 카리나 패치).
- **등록 스크립트 실제 실행 확인(2026-09-25, 시험 배지 1건, 실행 뒤 되돌림)**: 키가 있는 환경의 `--dry-run`은 DB 읽기 검사(이름 중복)까지 통과했다.
  실제 등록으로 `badges` 행(`image_source = 'agent-generator'`), 저장소 원본 PNG(입력 파일과 같은 바이트, 1280×1280)와 WebP(400×400)가 생기고
  공개 URL이 서빙됐으며, 어드민 배지 목록의 "윤진 자동" 칩·제작 경로 필터·상세 헤더 라벨이 보였다. `--undo`는 참조 검사(없음) 뒤 배지 행과
  파일 2개를 지웠고 배지 수·저장소가 시험 전과 같았다. 시험 배지는 유효 시작일을 2099년으로 두어 배지 엔진의 평가 대상에서 뺐다.
- [20260925_1412](../../../tickets/p2-normal/20260925_1412_Infra_미션-등록묶음-포맷과-등록스크립트.md) 구현(스크립트 작성까지, 실제
  등록은 사용자 컨펌 뒤 메인 세션): §8 미션 등록 묶음 형식과 등록 스크립트를 만들었다. 형식 정본은
  `MISSION_REGISTRATION_BUNDLE.md`이고 `register-mission.mjs`(`tsx`, cwd는 `jam-web`)가 묶음 검증 → 이미지 업로드(원본 PNG + WebP) →
  미션 행 insert → 등록 기록·되돌림 SQL 생성을 맡는다. 배지 등록 스크립트 5개 파일은 수정하지 않고 부품(인자 파싱·묶음 파일 읽기·UUID
  형식·기록 파일 쓰기·시각 표기)만 import했으며, 미션 전용 부분은 `registerMission{Bundle,Flow,Record}.mjs`에 새로 썼다. 되돌림 전
  사용자 데이터 검사 대상 6곳은 생성 타입의 외래 키에서 뽑았고 테스트가 타입과 대조한다. 예시 묶음은
  `jam-web/scripts/asset-generator/__fixtures__/example-mission-bundle/`에 있다. **실제 등록·되돌림 확인(2026-09-25, 숨김 시험 미션 1건,
  실행 뒤 되돌림)**: 키가 있는 환경의 읽기 전용 `--dry-run`으로 보상 배지·조건 배지·조건 지점(`poi` 테이블)·제목 중복 검사를 실제 DB로 확인했다(존재하는 값은
  통과, 소프트 삭제된 배지·존재하지 않는 값은 거절). 실제 등록으로 `image_source = 'agent-generator'`, `missions/asset-generator/{id}.webp` 이미지 주소(응답 200),
  저장소 PNG·WebP 2개가 생겼고, `--undo`(`--dry-run` 포함)는 참조 6곳 없음을 확인한 뒤 행과 파일 2개를 지워 시험 전과 같아졌다.
- [20260925_1413](../../../tickets/p2-normal/20260925_1413_Infra_홈피드-등록묶음-포맷과-등록스크립트.md) 구현(스크립트 작성까지, 실제
  등록은 사용자 컨펌 뒤 메인 세션): §8 홈피드 카드 등록 묶음 형식과 등록 스크립트를 만들었다. 형식 정본은
  `HOME_FEED_REGISTRATION_BUNDLE.md`이고 `register-home-feed-card.mjs`(`tsx`, cwd는 `jam-web`)가 묶음 검증 → 이미지 업로드(원본 PNG + WebP) →
  `today_cards` 행 insert → 등록 기록·되돌림 SQL 생성을 맡는다. 배지·미션 등록 스크립트 9개 파일은 수정하지 않고 부품만 import했으며 홈피드 전용
  부분은 `registerHomeFeed{Bundle,Flow,Record}.mjs`에 새로 썼다. 검증 규칙의 원천은 어드민 폼·`today-sections.ts` 상수·DB CHECK이고(생성 API에는
  검증이 없다), 허용값 목록이 DB CHECK 마이그레이션과 갈라지지 않는지 테스트가 대조한다. 되돌림 전 검사 대상은 생성 타입의 외래 키(`today_card_events.card_id`
  하나)에서 뽑았고 테스트가 타입과 대조한다. 예시 묶음은 `jam-web/scripts/asset-generator/__fixtures__/example-home-feed-bundle/`에 있다. **실제 등록·되돌림
  확인(2026-09-25, 비활성·2099년 시험 카드 1건, 실행 뒤 되돌림)**: 키가 있는 환경의 읽기 전용 `--dry-run` 9종으로 참조 행 존재(배지·미션·컬렉션·랭킹 모드)와 「제목 + 시작 일시」
  중복 거절을 실제 DB로 확인했다(초 단위 시작 일시의 카드는 거절되고, 마이크로초가 붙은 옛 카드는 같은 값을 넣어도 잡히지 않는 한계가 있다 — 티켓 20260925_2106). 실제 등록으로
  `is_active = false`, `image_source = 'agent-generator'`, `today_cards/asset-generator/{id}.webp` 이미지 주소(응답 200), 저장소 PNG·WebP 2개가 생겼고, `--undo`는
  `today_card_events` 참조 없음을 확인한 뒤 행과 파일을 지워 시험 전과 같아졌다.
- **2차 확장(상위 티켓 20260925_1404, 미션·컬렉션·홈피드) 완료**: 하위 티켓 11개와 파생 티켓의 결과는 아래와 같다.
  - [20260925_1405](../../../tickets/p2-normal/20260925_1405_Admin_에셋제너레이터-프리셋-대상유형-확장-target-type.md): `asset_presets.target_type`을
    배지·미션·컬렉션·홈피드 4종으로 넓혔다(마이그레이션 187). 프리셋 목록·저장은 유형별로 나뉜다(`?targetType=`).
  - 프리셋 저장·불러오기(미션 1406·컬렉션 1408·홈피드 1410)와 적용 탭·제작 경로(미션 1407·컬렉션 1409·홈피드 1411): 적용 탭 「콘텐츠 유형」 드롭다운으로 4유형을 전환해
    검색·미리보기·적용한다. 적용은 유형마다 저장 경로(`missions/`·`item_books/`·`today_cards/asset-generator/{id}`)와 이미지 컬럼이 다르다 — 홈피드는 `image_url`이 아니라
    `cover_image_url`이다. `image_source` 컬럼은 `missions`(188)·`item_books`(189)·`today_cards`(190)에 새로 생겼고 값 어휘는 배지와 같되 `jam-img`는 배지에만 허용된다.
  - [20260925_1414](../../../tickets/p2-normal/20260925_1414_Infra_윤진-에이전트-정의-갱신-정기기획-신규제안-허용.md)·[1415](../../../tickets/p2-normal/20260925_1415_Infra_채원-윈터-에이전트-정의-갱신-3종컨텐츠-일반화.md):
    윤진·채원·윈터 정의를 배지·미션·홈피드로 일반화했다(컬렉션 제외). 예약(클라우드) 실행의 이미지 범위는 티켓 20260926_1207이 넓혔다가 티켓 20260930_1519가 다시 껐다: **주간 예약 실행은 이미지·묶음·`--dry-run`을 만들지 않고 이미지는 승인 뒤 세션에서 만든다**. 배지·미션과 월간 「배지·미션 제안 재료」는 「이미지 준비 대기」를 유지한다(`scheduled-jobs.md` 4-12).
    실제 클라우드 루틴 저장 프롬프트 교체는 사용자 승인 뒤 카리나가 한다.
  - [20260925_1707](../../../tickets/p3-low/20260925_1707_UI_미션필터-제작경로-jam-img-옵션-항상-빈결과.md): 제작 경로 필터 옵션을 배지 3값(`jam-img` 포함)과 미션·컬렉션·홈피드 2값으로 나눴다(§10).
  - 이미지 저장 라우트 정합(20260925_1940·2003): 이미지 컬럼이 폼 저장으로 바뀌면 `image_source`를 NULL로 되돌리고, 생성·수정 라우트 8종은 본문의 `image_source`를 무시한다(수정 20260925_2003, 생성 20260925_2023, §10).
    어드민 목록 4곳(홈피드·미션·컬렉션·배지)의 주 조회 오류는 빈 목록이 아니라 오류 화면으로 보낸다(20260925_1941).
- **2차 확장 성공 기준 확인(2026-09-25, 카리나)**: 프로덕션 공용 DB에 **임시·비활성 콘텐츠**(숨김 미션 1·비활성 컬렉션 1·비활성 2099년 홈피드 카드 1)를 만들고 어드민 화면으로 확인한 뒤 모두 지웠다.
  운영 중인 실제 콘텐츠의 이미지를 바꾸지 않으려는 선택이며, 삭제 후 콘텐츠·프리셋·저장소 파일이 시작 전과 같음(미션 55·컬렉션 100·홈피드 카드 53·프리셋 0·적용 파일 0)을 조회로 확인했다.
  화면 확인은 로컬 개발서버(코드 동일, DB 공용)로 했고, staging(`jam-stage`)의 `Ready` 빌드(2026-09-25 21:36)는 1413까지의 코드를 담는다(1707은 다음 push 때 배포).
  1. 적용 탭 4유형: 미션·컬렉션·홈피드 각각 검색(운영 콘텐츠는 섞이지 않고 임시 1건만 나옴)·미리보기·적용이 동작했다. 2. 프리셋: 3종을 화면에서 저장하고 유형별 목록(`?targetType=`)·불러오기(상세 조회)를
  확인한 뒤 삭제했다. 3. 적용 결과: 세 유형 모두 원본 PNG 1280×1280을 보관하고 WebP 400×400을 반영했으며(WebP 4~5KB), `image_source = 'admin-generator'`, 이미지 컬럼(홈피드는 `cover_image_url`)이 WebP 주소였다.
  4. 제작 경로 라벨: 미션·컬렉션·홈피드 목록과 상세에서 「수동 제작」이 보이고, 필터는 「수동 제작·윤진 자동·미상」(배지는 「아이콘 파이프라인」 포함 3값)이다.
  5. 자동 경로: 배지(2202)·미션(1412)·홈피드(1413)를 시험 등록·되돌림으로 확인했다. 6. 세계관 검수 기록: 미션·홈피드 묶음의 `world_review`가 dry-run 요약에 표시되고, 세계관과 닿는데 윈터 검수를 거치지 않은 묶음은 스크립트가
  거절한다(테스트). 7. 윤진 정의: 갱신했고 등록 실행 금지(`--dry-run` 없이 실행·`--undo`)는 유지했다.
- **상위 티켓 후속 범위 완료(2026-09-25, 카리나)**: 상위 티켓의 성공 기준 1~6을 staging(DB는 프로덕션
  공용)에서 실제 배지로 확인했다. 새 실렌더 대신 하위 티켓 완료 시점에 이미 수행한 실제 배지 검증을
  기준별로 대조했다 — 기준 1(프리셋 저장, 이미지+텍스트 레이어)·2 일부(프리셋 불러오기 왕복)는
  2159, 2 나머지(검색·필터·미리보기·적용)는 2200, 3(자동 경로 전체: CLI→등록 묶음→등록 스크립트)은
  2202, 4(원본 보관+WebP 축소본)는 2200, 5(제작 경로 라벨 "수동 제작"·"윤진 자동")는 2200·2202,
  6(같은 시드 재현, PNG 바이트 동일)은 2201에서 각각 실제 DB·저장소에 쓰고 되돌리는 방식으로
  확인됐다(각 티켓 완료 기록의 "카리나 로컬/실제 실행 확인" 참고). 마이그레이션 185·186은 2026-09-25
  jam-prod(`ceehnkzdbecxwzxrhhns`)에 적용된 상태를 재확인했다.

## 16. 에셋 화면의 3D 모드 (입체 로고) — 티켓 20261103_1733 통합

어드민 「디자인 → 에셋」(`/admin/assets`) 화면의 Mode 세 번째 버튼 「3D (입체 로고)」다. 옛 별도 화면 `/admin/logo-3d`와 「3D 로고」 메뉴는 티켓 20261103_1738에서 없앴고, 옛 주소는 `/admin/assets?mode=3d`로 임시(307) 이동한다. 상위 티켓 [20261103_1349](../../../tickets/p2-normal/20261103_1349_Feature_3D-로고-제너레이터-별도-어드민-페이지-상위.md)(형상 엔진·입력 변환)와 [20261103_1733](../../../tickets/p2-normal/20261103_1733_Feature_3D-모드를-에셋-화면으로-통합-프리셋-확장-상위.md)(에셋 화면 통합)에 요구사항·결정 기록이 있고, 이 절은 구현된 동작과 규칙만 담는다.

### 16.1 한 줄 정의
Google Fonts 글자(또는 SVG 로고)를 3D로 압출하고, 원본보다 앞뒤로 튀어나오는 스틸 틀을 자동으로 만든 뒤, 두께·색·회전·줌·시점을 조절해 PNG나 턴테이블 동영상으로 저장하는 에셋 화면의 생성 모드다.

### 16.2 진입
- 주소의 `mode` 쿼리가 처음 열 모드를 정한다: `shape`·`ribbon`·`3d`. 없거나 알 수 없는 값은 무시하고 기본 모드(`shape`)로 연다(`parseEngineModeParam`). 열린 뒤에는 Mode 버튼으로 바꾼다(주소는 따라 바뀌지 않는다).
- 로그인·권한은 기존 어드민 레이아웃이 확인한다.

### 16.3 구성
| 층 | 위치 | 역할 |
|---|---|---|
| 형상 엔진 | `jam-web/src/lib/logo-3d/buildGeometry.ts` | 윤곽 → 틀·타일·바닥판 (티켓 20261103_1350) |
| 입력 변환 | `jam-web/src/lib/logo-3d/fontOutline.ts`, `svgOutline.ts` | 폰트·SVG → 윤곽 (티켓 20261103_1351) |
| 폰트 중계 | `GET /api/admin/logo-3d/font?family&weight` | 구글 폰트 TTF를 서버가 받아 흘려보냄 (어드민 로그인 필수) |
| 3D 모드 코드 | `jam-web/src/app/admin/assets/logo3d/` | 뷰포트·설정 파일·설정 섹션·폰트/SVG 윤곽 훅·턴테이블 (티켓 20261103_1734·1737) |
| 에셋 화면 | `jam-web/src/app/admin/assets/` | 모드 전환·패널(`ShapeStudioPanel`)·페이지 |

패널 컴포넌트는 `@/components/admin/ui/*`(shadcn/ui)만 쓰고 네이티브 `<select>`는 쓰지 않는다. 3D 모드의 섹션 순서는 Mode → Preset → Canvas → Input → Thickness → Color → View → Background → Overlay Layers → Export다. 랜덤 생성은 3D 모드에서 막힌다.

### 16.4 입력
- 폰트 글자: 폰트 검색 드롭다운(정적 카탈로그 `googleFontsCatalog.json`), 굵기 100~900, 글자열(최대 24자). 글자열은 300ms 멈춘 뒤 반영한다.
- SVG 파일: 업로드한 SVG 문자열을 브라우저 `DOMParser`로 읽는다(5MB 이하). 스크립트·외부 이미지 요소는 읽기 전에 지운다.
- SVG 파일 모드를 고르고 올린 파일이 없으면 기본으로 JAM! 로고(`design-system/assets/logo/jam-logo.svg`와 같은 내용의 번들 상수 `assets/logo3d/logo3dDefaultSvg.ts`)를 3D로 보여 준다. SVG를 올리면 올린 파일로 바뀌고, 폰트 모드를 거쳐 돌아와도 올린 파일이 유지된다. 기본 로고의 PNG 파일명은 `logo-3d-jam-logo-{비율}.png`다(티켓 20261103_1712).
- 둘 중 하나만 활성이다. 폰트·글자열을 건드리면 폰트로, SVG를 올리면 SVG로 전환된다.
- 불러오는 동안 미리보기에 「불러오는 중이에요...」를 보이고, 실패하면 패널 위쪽 오류 영역에 `[현상] → [원인] → [해결책]` 문장을 보이며 **이전에 만든 3D 로고를 그대로 유지**한다.
- 3D 모드가 아닐 때는 폰트를 받지도 형상을 만들지도 않는다.

### 16.5 조절 항목
| 구역 | 항목 | 비고 |
|---|---|---|
| 두께 | 로고 깊이, 외곽선 폭, 틀 앞쪽 돌출, 틀 모서리 둥글림, 타일 모서리 둥글림 | 범위는 `LOGO3D_PARAM_RANGES`. 윤곽 최소 두께를 넘는 값은 형상 엔진이 상한으로 줄이고, 사유를 패널에 「값을 자동으로 조정했어요」로 보인다 |
| 색 | 프리셋 팔레트 7종(스틸 · 하늘/민트/그린/로즈, 골드 · 크림, 그래파이트 · 라임, 코퍼 · 네이비. 틀·타일 색과 어울리는 배경 쌍), 틀 색·타일 색 직접 선택 | 팔레트를 누르면 틀·타일뿐 아니라 공유 배경 `bgA`·`bgB`·`bgAngle`도 그 팔레트 값으로 바뀐다(배경 방식은 그대로, Shape 그라데이션 프리셋과 같은 동작이며 되돌리기로 이전 배경이 돌아온다). 직접 고르면 팔레트 선택이 풀린다 |
| 시점 | 원근 / 등각, 회전 X·Y·Z(−180~180°), 줌(30~300%) | 등각은 방위각 45°·고도 약 35.264°의 직교 투영. 기본 조명·재질 묶음은 `LOGO3D_LOOK` |
| 배경·비율 | Shape 모드와 같은 Background·Canvas 섹션 | 값을 Shape와 공유한다. 3D 전용 배경 상태는 없다. `?mode=3d`로 처음 열거나 3D 모드에서 초기화하면 배경이 첫 팔레트(스틸 · 하늘, `#6ed3fe` → `#29a3f3`, −45°)의 배경이 된다. Shape·Ribbon에서 3D로 전환할 때는 배경을 바꾸지 않는다 |
| 레이어 | Overlay Layers(이미지·텍스트) | 3D 위에 합성된다 (티켓 20261103_1735) |

슬라이더를 끄는 동안은 형상을 즉시 다시 만들지 않고 한가해질 때 만든다. 회전·줌·시점·색·배경을 바꿀 때는 형상을 다시 만들지 않고 다시 그리기만 한다.

### 16.6 스테이지(배경) 3모드
에셋 화면 Background 섹션(`BackgroundMode`·`bgA`·`bgB`·`bgAngle`)을 그대로 쓴다.

| 모드 | 쓰는 입력 | 비고 |
|---|---|---|
| Gradient | 배경 A, 배경 B, 배경 각도 | 각도 0°면 왼쪽(A) → 오른쪽(B), 양수는 위쪽으로 돈다. 팔레트 배경의 −45°는 좌상(A) → 우하(B)다. 색은 smoothstep으로 섞는다 |
| Solid | 배경 A | 나머지 입력은 비활성 |
| Transparent | 없음 | 미리보기는 체크무늬, 저장한 PNG의 배경 픽셀 알파는 0 |

### 16.7 회전·줌 입력
슬라이더와 마우스가 같은 상태를 바꾼다. 미리보기를 드래그하면 가로 이동은 Y, 세로 이동은 X 회전(1px당 0.5°)이고, 휠은 줌이다. 카메라를 도는 방식(OrbitControls)이 아니라 로고를 돌리는 방식이라 슬라이더 값과 항상 일치한다.

### 16.8 저장
- PNG: Export 섹션의 크기(긴 변)와 비율 규칙을 따른다. Gradient·Solid는 2D 캔버스에 배경을 먼저 칠하고 3D 이미지·오버레이 레이어를 위에 얹는다. Transparent는 배경을 칠하지 않는다. 파일명은 `logo-3d-{글자열 앞부분 12자}-{비율}.png`이고 비율의 `:`는 `x`로 바꾼다(예: `logo-3d-JAM-16x9.png`). SVG는 파일 이름을 쓴다 (티켓 20261103_1735).
- 동영상: 로고가 지금 회전값(rotY)에서 시작해 Y축으로 한 바퀴(360°) 돌고 처음 각도로 끝나는 턴테이블 영상이다. 길이(`VIDEO_SEC`)·크기 규칙·녹화 형식은 Shape 모드 동영상과 같다 (티켓 20261103_1737).
- 프리셋 저장·불러오기의 3D 설정값(`engine_state`)은 §5, 콘텐츠 적용은 §7.

### 16.9 렌더 품질과 Blender 렌더의 차이
- 실시간 WebGL이라 크롬·유약 반사는 Blender 경로 추적 렌더보다 품질이 낮다. 반사용 환경 맵(밝은·어두운 띠가 있는 스튜디오 환경)으로 맞추되 차이는 남는다.
- 재질: 틀은 금속성 0.95·거칠기 0.36의 매트 스틸, 타일은 거칠기 0.3·광택층 거칠기 0.07의 도자기(`MeshPhysicalMaterial`)다. 환경은 배경과 별개라 배경이 투명이어도 반사는 그대로다.
- 장식이 많거나 획이 매우 가는 폰트는 외곽선·둥글림이 깨질 수 있어 형상 엔진이 값을 줄이고 사유를 알린다.

### 16.10 알려진 한계
- 한글 폰트는 파일 전체를 받는다(Noto Sans KR 700이 약 6.0MB). 용량을 줄이는 처리는 다음 단계다.
- 틀 윗면(평평한 띠)은 폭이 0.0003보다 좁아지지 않도록 틀 모서리 둥글림이 줄어든다(줄면 사유가 경고로 나온다). 외곽선 폭과 틀 모서리 둥글림을 최솟값·최댓값 어느 조합으로 쓰든 A·M·J 모두 윗면에 납작한 삼각형이 생기지 않는 것을 시험(`jam-web/src/lib/logo-3d/__tests__/logo3dParamRange.test.ts`)으로 확인했다. 다만 슬라이더 중간값 일부 조합(예: A에서 외곽선 폭 0.013 × 틀 모서리 둥글림 0.006)에서는 윗면에 가는 삼각형이 남아 이음선이 보일 수 있다. 윗면 삼각분할이 긴 직선 띠의 중간 점을 지우는 것이 원인이라 별도 처리 대상이다.
- 굵기는 100~900을 모두 고를 수 있지만 폰트마다 있는 굵기가 다르다. 없는 굵기를 고르면 오류 영역에 안내가 나온다.

## 17. 액티비티 배지 템플릿 (티켓 20261116_0234, 상위 20261115_2353)

분류별 템플릿은 코드에 정의하고, 제작 화면이 이름·값 글자를 얹어 배지 이미지를 만든다(2026-11-16 «템플릿을 넣는 방식» 결정: 어드민에 SVG를 올리지 않고 템플릿마다 개발해서 넣는다, 티켓 20261116_1513). 옛 «SVG를 올려 저장» 흐름은 없앴다.

### 17.1 표 `activity_badge_templates`
- 표는 DB에 남아 있고(0줄) 코드는 읽거나 쓰지 않는다. 표를 지우는 일은 프로덕션 공용 DB의 축소 단계라 별도 티켓에서 한다.
- 분류 이름은 `jam-web/src/lib/admin/activityBadgeTemplate/resolveTemplateText.ts`의 `BADGE_TEMPLATE_CLASS_LABEL`이 단일 원천이다.

### 17.2 어드민 API (모두 어드민만, 아니면 403)
- 템플릿 목록·저장·삭제 API(`GET`·`PUT`·`DELETE /api/admin/activity-badge-templates`)는 2026-11-16에 없앴다.
- `POST /api/admin/activity-badge-templates/register`(티켓 20261116_0728), `multipart/form-data`(`badgeId`, `params` JSON 글자, `image` PNG): 브라우저가 구운 PNG를 WebP로 바꿔 `images` 버킷의 `badges/activity-template/{id}.png|webp`에 `upsert`로 올리고, `badges`의 `image_url`(WebP 주소 + `?v=`), `image_gen_params`(정리된 템플릿 조정값), `image_source`(`'admin-generator'`)를 고친다. 순서와 실패: 권한 없음 403 → 본문·배지 id·조정값(`parseTemplateBadgeParams`가 `null`)·PNG 아님·5MB 초과·긴 변이 1024px 아님은 400 → 액티비티 배지 없음 404 → 올리기·표 고치기 실패 500(DB 오류 원문은 싣지 않는다). 응답은 `{ badgeId, badgeName, imageUrl, originalUrl, webpBytes }`이고 응답 뒤에 변환본을 미리 만든다. `image_source`에 새 값을 더하지 않는 까닭은 CHECK 제약(마이그레이션 186) 때문이며, 어떤 도구인지는 `image_gen_params.kind`로 가린다.
- `POST /api/admin/activity-badge-image/search`(기존 검색): 요청에 `familyKey`(비어 있지 않은 글자)를 주면 `family_key`가 같은 배지만 조회한다(다른 조건과 함께 걸 수 있다). 응답 항목에 `templateParams`가 더해진다: `image_gen_params`가 템플릿 조정값이면 정리된 값, 옛 생성기 값이거나 없으면 `null`.
  - 분류 필터(티켓 20261116_1442): 요청에 `templateClass`(`metric`·`days`·`streak`·`count`·`etc` 중 하나, 그 밖의 값은 무시)를 주면 그 분류의 배지만 돌려준다. 분류는 DB 칸이 아니라 획득 조건에서 계산하는 값이라, 이 조건이 있을 때만 다른 조건에 맞는 배지를 1,000줄씩 끝까지 읽어 분류를 계산하고 걸러 낸 뒤 페이지를 자른다. 응답의 `total`·`totalPages`는 걸러 낸 뒤의 수다. `etc`(기타)는 네 분류(`streak`·`days`·`metric`·`count`)의 규칙에 맞지 않는 배지를 모두 모은 분류라(티켓 20261117_1703), 예전에 «분류 없음»이던 배지가 여기 들어간다. 기타의 값 글자는 임시 규칙으로 `total_count`가 숫자면 «N회», 아니면 `weekly_count`가 숫자면 «주 N회», 둘 다 아니면 빈 글자다(기타 템플릿을 받으면 다시 정한다). 조건이 없으면 DB에서 한 페이지만 읽는다(`pickActivityBadgeImageSearchPage`).

### 17.3 템플릿은 코드에 정의한다
- 위치: `jam-web/src/lib/admin/activityBadgeTemplate/templates/`(분류마다 파일 하나와 SVG 문자열, `index.ts`의 `getBadgeTemplateDef`). 항목의 꼴은 `templateDef.ts`의 `BadgeTemplateDef`다. 지금 정의가 있는 분류는 `metric`(운동 수치, 이름 원호·값 직선, `templates/metric.ts`·티켓 20261117_1920, 2026-11-17에 위·아래 반원 그림으로 교체, 원본의 아래 반원 그라데이션은 `flattenLowerHalf`가 단색 초록 `#0A8B5E`로 바꿔 색 칸에서 조정된다·티켓 20261117_2025), `days`(쌓은 날, 이름 원호·값 직선, `templates/days.ts`·티켓 20261117_1140), `streak`(이어 온 날, 직선 글자, `templates/streak.ts`·티켓 20261116_1634)와 `count`(횟수와 양, 이름 위쪽 원호·값 아래쪽 원호 둘 다 원호 자리, `templates/count.ts`·티켓 20261118_1506, 사용자가 준 `Group 30.svg`를 그대로 옮긴 `countSvg.ts`)이다. 그리고 `etc`(기타, 이름 위쪽 원호·값 아래쪽 원호 둘 다 원호 자리, `templates/etc.ts`·티켓 20261118_1206, 사용자가 준 `Group 28.svg`를 그대로 옮긴 `etcSvg.ts`)가 있어 다섯 분류가 모두 정의를 가진다. `etc`의 값 자리 샘플 글자(«JOIN AND MOVE»)는 그릴 때 걷어 내져 값 글자가 그 자리에 놓인다. `count` 그림 아래 바깥의 «JOIN AND MOVE»는 그림의 일부이고 글자 자리가 아니다. `streak`는 원본 SVG(`streakSvg.ts`)의 두 `<text>` id를 `nameSampleTextLayers`가 `name`·`value`로 바꾼 사본을 쓴다. `days`는 글자가 모양(`<path>`)이라, 원본(`daysSvg.ts`)에서 `Union`·`Line`으로 시작하지 않는 두 `<path>`의 id를 `nameSampleShapes`가 `name`·`value`로 바꾼 사본을 쓴다(글꼴 Noto Sans KR 900).
- 새 템플릿은 사용자가 SVG와 글꼴·분류를 주면 카리나가 원본에 겹쳐 수치를 맞춰 코드에 넣는다.
- 직선 자리에는 선택 칸 `maxWidth`(viewBox 단위의 글자 폭 상한)가 있다. 값이 0보다 크면 `layoutSlotText`가 그것을 상한으로 쓰고, 없으면 아래 «넘치면 줄이는 규칙»의 기본 상한을 쓴다.
- 원호 자리에는 선택 칸 `pathRadius`(글자 사이 각도를 재는 호의 반지름)가 있다. 없으면 `baselineRadius`와 같다. 글자의 위치(x, y)는 `baselineRadius`로 정하고, 글자 사이 각도·차지하는 각도(`spanDeg`)·줄이는 규칙의 각도만 `pathRadius`로 계산한다. 사용자가 알려 준 글자 설정을 기준선 반지름 하나로 놓으면 원본과 어긋나서 둔 칸이다(`etc`가 쓴다: 이름 기준선 319.63·간격 369.34, 값 기준선 400.75·간격 372.5). `pathRadius`가 0 이하이거나 유한한 수가 아니면 배치하지 않는다(`null`).
- 자리의 종류는 직선(`TemplateSlot`: x·y에 놓는 글자)과 원호(`TemplateArcSlot`: 원을 따라 놓는 글자, 계산은 `arcText.ts`의 `layoutArcText`)다.
- 샘플 글자 레이어의 `id`는 이름 `name`, 값 `value`다. 그리기 전에 `stripSlotText`가 이 레이어를 걷어 낸다.
- 그리기: 화면은 템플릿 SVG를 문서에 직접 끼워 넣지 않고 이미지(`img`나 캔버스)로만 그린다.

### 17.4 템플릿 등록 화면
- 2026-11-16에 없앴다(티켓 20261116_1513). «템플릿» 탭과 SVG 올리기·검증·지우기가 없다.

### 17.5 제작 화면 (티켓 20261116_0555, 개편 20261116_1513)
- 경로: `/admin/activity-badge-template`. 탭이 없고 «배지 만들기» 화면 하나다. 페이지는 DB를 읽지 않고 `listTemplateItems()`(`templateItem.ts`)가 돌려준 코드의 템플릿을 쓴다. 다섯 분류를 `metric`·`days`·`streak`·`count`·`etc` 순서로 주고 정의가 없는 분류는 `svg`·`slots`가 `null`이다.
- 흐름: 배지 검색 → 선택 → 그 배지가 속한 분류의 템플릿 위에 이름과 값을 그린 미리보기. 검색은 `POST /api/admin/activity-badge-image/search`를 쓰고, 응답 항목의 `templateClass`·`templateClassLabel`·`templateValue`·`familyKey` 네 칸으로 분류와 값을 얻는다. 기타 배지는 분류가 `etc`라 «기타 템플릿이 아직 준비되지 않았어요.»가 보이고, 분류가 `null`인 배지는 이제 나오지 않는다(안내 코드는 남겨 두었다). 템플릿이 없는 분류는 미리보기 대신 안내를 보인다. 템플릿이 없는 분류의 안내는 «{분류 이름} 템플릿이 아직 준비되지 않았어요.»이고 버튼은 없다.
- 그리는 순서(`renderTemplateBadge`, 브라우저 전용): ① `stripSlotText`로 샘플 글자를 걷어 낸 SVG를 이미지로 불러온다. ② 캔버스는 긴 변 × 긴 변 정사각형이고, 그림은 안쪽 상자에 맞춘다: 상자의 한 변은 긴 변 × 870÷1024(이미지 생성 메뉴의 `normalize.ts` `BOX_PX`÷`CANVAS_PX`와 같은 기준, 시험이 대조한다), 가운데 정렬, 바깥은 투명(`layoutTemplateContent`). 미리보기와 등록의 긴 변은 모두 1024다. ③ 직선 자리는 `resolveTemplateFont`→`loadFontInBrowser`→`layoutSlotText`→`toTextLayerInput`→`drawTextLayer`로 안쪽 상자 기준으로 그린다. ④ 원호 자리는 글자마다 폭을 재서 `layoutArcText`로 위치·회전을 구하고 글자 하나씩 회전해 그린다. 글자가 비면 그리지 않는다. 배지를 빠르게 바꿔 고르면 마지막 요청의 결과만 남는다.
- 글꼴 조각: 구글 폰트의 한글은 여러 조각으로 나뉘어 내려온다. `loadFontInBrowser` 뒤에 `document.fonts.load(글꼴, 그릴 글자)`로 그 글자가 든 조각까지 기다린 다음 그린다(`loadFontForText`). 기다리지 않으면 한글이 다른 글꼴로 그려진다.
- 세로 위치(직선 자리): SVG는 글자의 기준선 위치를 주고 `drawTextLayer`는 `textBaseline: 'middle'`로 그린다. 두 선의 거리는 같은 글자를 두 기준선으로 재서 `actualBoundingBoxAscent`의 차이로 구한다(`measureMiddleOffsetEm`).
- 분류 필터(티켓 20261116_1442): 검색 카드의 이름 입력 칸 다음에 «분류» 선택 상자가 있다. 선택지는 «전체 분류»와 다섯 분류(운동 수치·쌓은 날·이어 온 날·횟수와 양·기타)이고, 값을 바꾼 뒤 «검색»을 눌러야 결과가 바뀐다. «전체 분류»면 요청에 `templateClass`를 싣지 않는다.
- 검색 결과 썸네일(티켓 20261116_1640): 검색 API 응답 항목에 `imageUrl`(`badges.image_url` 그대로, 비면 `null`)을 더했고 `hasImage`는 그대로다. 결과 표의 «이미지» 칸은 이미지가 있으면 48px 칸에 `optimizedImageUrl(imageUrl, 96)` 주소의 그림을 `object-contain`·`loading="lazy"`로 보이고, 없으면 «없음»을 보인다(«있음» 글자는 썸네일로 대체). 그림을 불러오지 못하면 «불러오지 못함»으로 바꾸고, 주소가 바뀌면 다시 시도한다. 등록에 성공하면 응답의 새 주소로 그 줄의 썸네일을 바꾼다.
- 글꼴 대응: 자리의 글꼴 이름이 구글 폰트 목록에 있으면 그 글꼴을 불러오고, 없거나 불러오지 못하면 시스템 기본 글꼴로 바꿔 그리고 화면에 안내한다.
- 넘치면 줄이는 규칙: 직선 자리는 넣을 글자의 폭이 상한(`maxWidth`가 있으면 그 값, 없으면 자리 기준 좌우 여백 중 좁은 쪽의 2배 × 0.92)을 넘으면, 원호 자리는 글자 묶음이 `maxSpanDeg`를 넘으면 글자 크기를 비례해 줄이고 안내한다. 자리를 그리지 못하면 «{이름|값} 자리에 글자를 그리지 못했어요.»를 안내하고, 미리보기를 못 그리면 «미리보기를 그리지 못했어요. 잠시 후 다시 시도해 주세요.»를 보인다.


### 17.6 색과 글자 조정 (티켓 20261116_0653)
- 위치: «배지 만들기» 탭의 미리보기 옆(좁은 화면에서는 아래)에 «조정» 카드가 붙는다. 바꾸는 즉시 미리보기가 다시 그려진다. 버튼 «처음으로»는 조정값이 기본값이면 비활성이다.
- 템플릿 색: ① 색 계열 여덟 개(빨강·주황·노랑·초록·청록·파랑·보라·분홍). 템플릿의 대표 색(채도·명도가 어중간하지 않은 색 중 쓰인 횟수×채도가 가장 큰 색)을 고른 계열의 색상으로 돌리고, 나머지 색도 같은 각도로 따라 돈다(`hueShift`). 대표 색이 없으면(무채색뿐) 버튼이 비활성이다. ② 색상·채도·명도 슬라이더. ③ 색 칸: 템플릿에 쓰인 색마다 색 입력이 하나 있고 하나씩 바꿀 수 있다(`overrides`). 바꾼 칸에는 «되돌리기»가 붙는다.
- 이름 글자·값 글자: 색, 글꼴(구글 폰트 검색, «템플릿 글꼴»은 템플릿을 따름), 굵기, 크기(50~200%)를 바꾼다.
- 가운데 기준: 예시 글자의 폭은 템플릿 원래 글꼴·굵기·크기로 재고, 넣을 글자의 폭·넘치면 줄이기·그리기는 조정한 글꼴·굵기·크기·색으로 한다. 가운데 위치(`x`, `textAnchor`)와 기준선 `y`, 자간 배수는 원래 값이라 글꼴이나 크기를 바꿔도 가운데가 옮겨 가지 않고 키우면 글자가 기준선에서 위로 자란다.
- 조정값의 꼴: `TemplateBadgeParams`(`kind: 'activity-template'`, `v: 1`, `color{hueShift, saturation, lightness, overrides}`, `text{name, value}{color, fontFamily, fontWeight, sizeScalePct}`). 글자 칸의 `null`은 템플릿을 따른다는 뜻이다. 다른 배지를 골라도 조정값은 유지되고 «처음으로»로 기본값에 돌아간다.
- 조정값 저장(등록)은 17.7에서 한다.

### 17.7 등록 (티켓 20261116_0748, 서버는 20261116_0728)
- 버튼: 미리보기의 이름·값·분류 아래에 «등록»과 «같은 계열 모두 등록»(고른 배지에 `familyKey`가 있을 때만). 두 버튼 모두 확인 대화상자를 거친다. 등록은 서비스에 보이는 배지 이미지를 바로 바꾸고, 일괄 등록은 한 번에 여러 개를 바꾸기 때문이다.
- 등록 규격: 브라우저가 화면에 붙이지 않은 캔버스에 긴 변 1024px로 다시 그린 PNG를 `POST /api/admin/activity-badge-templates/register`에 보낸다. 서버가 원본 PNG와 WebP를 올린다. 이름·값 자리 가운데 하나라도 그리지 못했으면(`skipped`) 보내지 않는다. 글꼴 대체·글자 줄임은 막지 않는다.
- 저장되는 값: 배지의 `image_url`, `image_gen_params`(조정값 `TemplateBadgeParams`), `image_source`(`'admin-generator'`, 도구 구분은 `image_gen_params.kind`).
- 일괄 등록: 고른 배지의 `familyKey`로 검색 API를 불러 받은 단계 가운데 `templateClass`가 같은 것만 대상으로 삼는다. 지금 조정값 그대로 단계마다 이름·값만 바꿔 한 단계씩 차례로 등록하고(동시에 보내지 않는다), 실패해도 끝까지 간다. 끝나면 «{n}개 가운데 {ok}개를 등록했어요.»와 실패 목록을 보인다. 진행 중에는 등록 버튼·조정 패널·«선택»이 잠긴다. 대상이 없으면 대화상자 대신 알림을 띄운다.
- 조정값 불러오기: 저장된 조정값이 있는 배지를 고르면 그 값으로 바꾸고 «이 배지에 저장된 조정값을 불러왔어요»를 보인다. 없으면 지금 조정값을 유지한다(17.6).

### 17.8 메뉴 연결과 옛 생성기 삭제 (티켓 20261116_0809)
- 어드민 «디자인» 메뉴의 «액티비티 배지»가 이 화면(`/admin/activity-badge-template`)을 연다. 개발 중에 따로 두었던 «배지 템플릿» 항목은 없앴다.
- 옛 화면 `/admin/activity-badge-image`와 옛 등록 API `POST /api/admin/activity-badge-image/generate`는 2026-11-16에 없앴다. 옛 주소로 들어오면 이 화면으로 넘어가고, 옛 등록 API는 404다.
- 옛 생성기로 등록한 이미지(`badges/activity/{id}.png`, `image_url`)와 `image_gen_params`의 옛 조정값은 그대로 남는다. 새 화면은 `kind`가 다른 값을 조정값으로 읽지 않는다.
- 검색 API 주소(`/api/admin/activity-badge-image/search`)는 그대로다. 응답에서 `imageGenParams` 칸은 빠졌고, DB 오류 때 원문 대신 «배지를 검색하지 못했어요. 잠시 후 다시 시도해 주세요.»를 돌려준다.
