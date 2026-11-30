---
name: JAM!
description: 운동 보상 게이미피케이션 모바일 웹 — 블랙 계열 기본 바탕 위에 흰·회색 면을 테두리 없이 올리고, 블랙·그레이·화이트와 JAM 강조색 5가지로 이루어진 시스템
---

# Design System: JAM!

이 문서는 어떤 토큰을 어디에 쓰는지만 적는다. 값의 원천은 `jam-web/design-system/tokens/*.css`다.
토큰 전체 목록(층·값·사용 수)은 생성 문서 `docs/service/prd/ui-components/tokens.md`, 서비스 화면 UI 규칙의
단일 원천은 `docs/service/prd/ui-components/README.md`의 「UI 규칙」 절이다.
`docs/plan/jam2/11 JAM 2.0 디자인 시스템.md`(이하 문서 11)는 결정 이력이라 현재 사실의 근거로 쓰지 않는다.

이 문서의 손으로 쓴 부분에는 색 값(hex)을 적지 않는다. 지금 값은 아래 「현재 기본 토큰 값」 생성 구간에서 본다.

## Overview

서비스 열(430px)의 기본 바탕 `--background`는 블랙 계열이다(2026-11-29, 티켓 20261129_1238·20261129_1406).
**디스플레이 다크 모드가 아니라 서비스의 기본 디자인 토큰을 바꾼 것**이고, 라이트/다크 전환은 없다.
그 위에 흰 카드(`--card-bg`)와 회색 면을 테두리 없이 면 대비만으로 올린다.

색 체계는 블랙·그레이·화이트와 JAM 강조색 5가지(`--jam-red`·`--jam-yellow`·`--jam-green`·`--jam-purple`·`--jam-blue`)다
(2026-11-07, 상위 티켓 20261107_2201). 강조색은 사용자가 지정한 사용처에만 쓴다. 희귀도 4색은 꾸밈이 아니라 기록된 데이터다.

밀도는 촘촘한 그리드(배지 컬렉션·인벤토리) 쪽에 가깝고, 리스트 화면(미션·알림·활동 피드)은 여백 있는
카드 행으로 완화한다. 어드민(`/admin`)은 이 시스템 대상이 아니다. `[data-admin-theme]` 스코프로 격리된
별도 shadcn 테마를 쓴다.

Creative North Star는 2026-10-16에 밝은 종이 바탕을 전제로 «The Field Notebook»으로 정했다. 2026-11-29 바탕 변경 뒤에는
다시 정하지 않았다.

**Key Characteristics:**
- 블랙 계열 기본 바탕, 그 위 글자·선과 면 위 글자·선을 토큰으로 가른다
- 카드는 테두리·그림자 없이 면 대비로 구분한다
- 희귀도 4색은 룩 앤 필이 아니라 데이터다
- 버튼·태그·탭바는 완전 캡슐(`rounded-full`)이 반복되는 실루엣이다

## Colors

컴포넌트는 Base 팔레트(`--base-white` 같은 이름)를 직접 참조하지 않고 역할 토큰만 쓴다. 정본 폴더
`jam-web/src/components/ui/`는 기본값 직접 참조 허용 구역이다(UI 규칙 절).

### 바탕과 면
- **바탕:** `--background`(서비스 열 바탕), `--page-bg`(서비스 열 바깥 html·body)
- **면:** `--card-bg`(카드·시트·모달·ListRow 면), `--surface`(흰 면), `--background-secondary`(카드 안 구획),
  `--btn-secondary`(보조 버튼 면), `--btn-dark`(Button `dim` 면), `--background-inverse`(반전 면), `--surface-on-inverse`(반전 면 위 한 단계 밝은 면)

### 바탕 위와 면 위 (The Page Base Rule)
바탕 위에 바로 놓이는 글자·선과, 흰·회색 면 위의 글자·선은 다른 값이다. 규칙은 `jam-web/design-system/tokens/page-base.css` 한 곳에 있다.

- 서비스 열 래퍼의 `data-page-base` 표식이 `--foreground`·`--muted`·`--link`·`--border`·`--separator`·`--action`·`--action-foreground`를
  바탕 위 값(`--foreground-on-page`·`--muted-on-page`·`--border-on-page`·`--action-on-page`·`--action-foreground-on-page`)으로 덮는다.
- 그 안의 연한 면(카드·시트·탭바·강조색 면 등, `page-base.css`의 목록)은 같은 변수를 면 위 값(`--foreground-on-surface`·`--muted-on-surface`·
  `--border-on-surface`·`--action-on-surface`·`--action-foreground-on-surface`)으로 되돌린다.
- 목록에 없는 방식으로 새 면을 칠하면 그 요소에 `data-light-surface` 표식을 단다.
- 컴포넌트는 보통 `--foreground`·`--muted`·`--border`만 쓰면 놓인 자리에 맞는 값을 받는다. 자리와 상관없이 한쪽 값이 필요할 때만
  `-on-page`·`-on-surface` 토큰을 직접 쓴다(예: TopNav 로고·제목은 `--foreground-on-page`).

### 글자·강조·상태
- **글자:** `--foreground`(제목·필수 정보), `--muted`(설명·보조), `--link`(본문 글자와 같은 색, 색만으로 링크를 구분하지 않는다),
  `--snow`(반전 면·이미지 위 글자), `--muted-on-inverse`(반전 면 위 보조 글자), `--overlay-foreground`(어두운 막·연출 무대 위 글자)
- **강조:** `--accent`는 면 채우기 전용이고 위 글자는 `--accent-foreground`다. 옅은 면은 `--accent-soft`다.
- **선과 상태:** `--border`, `--field-border`, `--separator`, `--backdrop`, `--success`, `--warning`, `--danger`, `--danger-text`, `--default`, `--default-soft`
- **포인트:** 포인트 값과 «포인트» 글자는 `--point-text`다.
- **JAM 강조색:** `--jam-*`는 사용자가 지정한 사용처에만 쓴다. 각 색의 지정 사용처는 `primitive.css`의 머리 주석에 있다.

### Named Rules
**The Fixed Rarity Rule.** `--rarity-common`·`--rarity-rare`·`--rarity-epic`·`--rarity-mystic`은 재매핑하지 않는다.
칩 위 글자는 등급마다 정해진 짝(`--rarity-common-foreground` 같은 이름)을 쓴다.

**The Text On Surface Rule.** 이미지·영상·어두운 막 위 글자만 `--snow`·`--overlay-foreground`를 쓰고, 나머지는 `--foreground`·`--muted`·`--link`다.
불투명도로 글자색을 만들지 않는다.

## Typography

**서체:** Noto Sans KR 하나(`--font-family-base`). 별도 display 서체 없이 굵기로 위계를 만든다.

- **줄바꿈 및 텍스트 래핑:** 디자인 시스템 및 서비스 전역 기본값으로 `text-wrap: balance`와 `word-break: keep-all`이 적용된다.
- **크기와 행간:** `--text-xs`부터 `--text-5xl`까지가 쌍(`--text-xs--line-height` 같은 이름)이다. 클래스에서는 Tailwind 기본
  유틸리티(`text-xs`~`text-5xl`)를 쓰고, 인라인 style과 CSS에서는 변수를 읽는다.
- **굵기:** `font-normal`·`font-medium`·`font-semibold`·`font-bold` 네 단계를 쓴다. `font-extrabold`는 서비스가 쓰지 않는다.
- **자간:** 모든 단계에서 0이다. 제목의 마이너스 자간도, 라벨의 플러스 자간도 두지 않는다.
- **긴 글 행간:** `--leading-loose`(조건·설명 블록), `--leading-reading`(여러 문단 산문).

## Layout

모바일 웹 우선이다. 유저 화면의 컨테이너 최대 폭은 `src/app/(main)/layout.tsx`를 따르고, 새 시스템의 화면 분기값은 유저 화면에 쓰지
않는다. 간격 눈금은 `--spacing-4`부터 `--spacing-96`까지이며 이름이 값을 따른다. Tailwind 단계 번호(`p-4`)와
다르므로 클래스 안에서는 변수를 쓰지 않는다.

시맨틱 토큰은 `--layout-card-padding`(시트·모달·빈 상태 안쪽), `--layout-section-gap`(섹션 사이), `--layout-element-gap`(요소 사이)다.
카드 안쪽 여백은 `--card-padding`이다. 터치 타겟 최소는 `--touch-target-min`, iOS 하단 안전영역은 `--spacing-safe-bottom`이다.

## Elevation & Depth

그림자가 없다. 카드(`Card tone="default"`)는 `--card-bg` 면이고 테두리도 없다. 블랙 계열 바탕 위에서 면 대비만으로 구분한다.
카드 안의 구획(`Card tone="tint"`, `ListRow tone="tint"`, 썸네일 칸, 라벨 칩)은 `--background-secondary` 면이다. 흰 카드 안에 흰 카드를 겹치지 않는다.
어두운 반전 카드(`Card tone="inverse"`)는 선택 신호처럼 면이 어두워야 하는 곳에만 쓴다.

블러는 탭바(`--tabbar-blur`)와 모달·시트 스크림(`--scrim-blur`, 동작 줄이기 설정에서는 0)만 쓴다. 스크림 색은 `--backdrop`이다.
안쪽 링으로 그린 테두리는 그림자가 아니다.

## Shapes

반경 눈금은 `--radius-xs`에서 `--radius-4xl`까지와 `--radius-full`이다. 클래스는 Tailwind 기본 유틸리티를 쓴다.
카드는 `rounded-2xl`, 버튼·태그·탭바는 `rounded-full`이다. 입력창은 캡슐(`--field-radius`)이고 Textarea만 카드와 같은
`rounded-2xl`이다. 카드에는 캡슐 반경을 섞지 않는다. 버튼으로 읽히기 때문이다.

## Components

정본 컴포넌트 전체 목록과 스토리는 생성 문서 `docs/service/prd/ui-components/README.md`에 있다. 아래는 자주 헷갈리는 것만 적는다.

### RarityBadge (신호 컴포넌트)
- **역할:** 배지 희귀도 4단계를 나타내는 캡슐 칩이다. `BadgeGridCard`, 배지 상세, 컬렉션 카드가 공유하는 단일 컴포넌트
  (`src/components/ui/RarityBadge.tsx`)라 고치면 참조하는 모든 화면에 반영된다.
- **색:** 등급별 배경과 대비 안전 글자 쌍(Fixed Rarity Rule). 무한레벨형 배지는 `rarity`가 NULL이라 RarityBadge 대신 레벨 칩을 쓴다.

### Cards
- **Card:** 톤은 `default`·`tint`·`inverse`다. 안쪽 여백 prop과 반경 prop이 없다.
- **BadgeGridCard:** 그리드 셀 카드. 썸네일, 이름, RarityBadge 또는 레벨 칩 순서다.
- **ListRow:** 목록 행 한 골격. `[indicator][lead] [본문] [value][쉐브론·체크]` + 행 바깥 `trail`이다. 톤은 `default`·`tint`·`flat`·`inverse`·`onInverse`이고,
  `tone="tint"`는 이미 카드 안에 들어간 행 전용, `tone="onInverse"`는 검정 카드 위 행이다.
- **배지 티켓:** 배지·미션 상세의 티켓 카드는 `--ticket-ink`·`--ticket-paper`·`--ticket-silhouette-*` 컴포넌트 토큰을 쓴다.

### Buttons
변형은 `primary`·`secondary`·`danger`·`outline`·`ghost`·`arrow`·`subtle`·`dim`이고, 놓이는 면은 `surface`(`main`·`sub`·`dark`)로 정한다.
`primary`는 `--action` 토큰 쌍을 쓰므로 놓인 자리로 갈린다: 바탕 위는 흰 알약, 흰·회색 면 위는 검정 알약이다(티켓 20261129_1513).
`dim`은 `--btn-dark` 면의 어두운 회색 알약이다. 모든 변형이 같은 높이다. 한 영역에 `primary`는 하나다.

### Navigation
- **TabBar:** 하단 고정, 항상 흰 필(`--tabbar-background`) + `--tabbar-blur`. 아이콘은 `--tabbar-icon`과 `--tabbar-icon-active`다.
- **TopNav:** 불투명 `--background` 면이고 구분선과 그림자가 없다. 로고·로고 글자·뒤로가기·제목은 `--foreground-on-page`다.
- **BottomSheet:** 스크림은 `--backdrop`, 패널은 기본 `--card-bg`이고 `panelTone="background"`면 `--background`(바탕 위 규칙이 적용된다)다.

## Do's and Don'ts

### Do:
- **Do** 바탕 위와 면 위 글자는 자리에 맡기고(`--foreground`·`--muted`·`--border`), 새 면은 `page-base.css` 목록이나 `data-light-surface`로 알린다.
- **Do** 카드는 `rounded-2xl`, 버튼과 태그는 `rounded-full`, 입력창은 `--field-radius`를 쓴다.
- **Do** 자간을 두지 않고 굵기는 400·500·600·700 중에서 고른다.
- **Do** 공유 컴포넌트(BadgeGridCard, ListRow, RarityBadge 등)의 시각 변경 전에 참조하는 모든 화면을 확인한다.

### Don't:
- **Don't** 라이트/다크 전환이나 «다크 모드» 설계를 만들지 않는다. 기본 토큰이 블랙 계열일 뿐이다.
- **Don't** accent 면 위에 다른 글자 토큰을 쓰지 않는다. `--accent-foreground`를 쓴다.
- **Don't** 카드에 캡슐 반경을 섞지 않는다.
- **Don't** 박스 섀도를 추가하지 않는다. 구분은 면 색으로 한다.
- **Don't** 희귀도 색과 JAM 강조색을 취향으로 바꾸거나 지정 사용처 밖으로 퍼뜨리지 않는다.
- **Don't** 팔레트 밖의 색을 이유 문서화 없이 추가하지 않는다.
- **Don't** 어드민(`/admin`)에 이 시스템을 적용하지 않는다.

## 현재 기본 토큰 값

이 절의 표는 생성기가 토큰 파일에서 만든다. 손으로 고치지 않는다(`scripts/check-design-doc.mjs`가 쓴다).

<!-- BEGIN generated: check-design-doc -->
| 토큰 | 최종 값 | 정의 파일 |
|---|---|---|
| `--background` | `#262626` | `jam-web/design-system/tokens/semantic.css` |
| `--page-bg` | `#e5e5e5` | `jam-web/design-system/tokens/semantic.css` |
| `--card-bg` | `#ffffff` | `jam-web/design-system/tokens/semantic.css` |
| `--surface` | `#ffffff` | `jam-web/design-system/tokens/semantic.css` |
| `--background-secondary` | `#e5e5e5` | `jam-web/design-system/tokens/semantic.css` |
| `--background-inverse` | `#171717` | `jam-web/design-system/tokens/semantic.css` |
| `--foreground-on-page` | `#fcfcfc` | `jam-web/design-system/tokens/semantic.css` |
| `--muted-on-page` | `color-mix(in srgb, #fcfcfc 70%, transparent)` | `jam-web/design-system/tokens/semantic.css` |
| `--border-on-page` | `#404040` | `jam-web/design-system/tokens/semantic.css` |
| `--foreground-on-surface` | `#171717` | `jam-web/design-system/tokens/semantic.css` |
| `--muted-on-surface` | `#737373` | `jam-web/design-system/tokens/semantic.css` |
| `--border-on-surface` | `#e5e5e5` | `jam-web/design-system/tokens/semantic.css` |
| `--action-on-page` | `#fcfcfc` | `jam-web/design-system/tokens/semantic.css` |
| `--action-on-surface` | `#171717` | `jam-web/design-system/tokens/semantic.css` |
| `--accent` | `#171717` | `jam-web/design-system/tokens/semantic.css` |
| `--font-family-base` | `"Noto Sans KR", -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif` | `jam-web/design-system/tokens/primitive.css` |
| `--rarity-common` | `#737373` | `jam-web/design-system/tokens/component.css` |
| `--rarity-rare` | `#00cc7a` | `jam-web/design-system/tokens/component.css` |
| `--rarity-epic` | `#f5a300` | `jam-web/design-system/tokens/component.css` |
| `--rarity-mystic` | `#ff2d87` | `jam-web/design-system/tokens/component.css` |
| `--jam-red` | `#FF1D1D` | `jam-web/design-system/tokens/primitive.css` |
| `--jam-yellow` | `#F9FD69` | `jam-web/design-system/tokens/primitive.css` |
| `--jam-green` | `#59C02B` | `jam-web/design-system/tokens/primitive.css` |
| `--jam-purple` | `#BA8AF7` | `jam-web/design-system/tokens/primitive.css` |
| `--jam-blue` | `#0695EC` | `jam-web/design-system/tokens/primitive.css` |
<!-- END generated: check-design-doc -->
