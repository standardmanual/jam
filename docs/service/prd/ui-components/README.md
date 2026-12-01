---
type: prd
status: active
description: "서비스 화면이 조합해 쓰는 정본 UI 컴포넌트(jam-web/src/components/ui)의 파일·export·설명·스토리 목록이다. 생성기가 만든다."
related:
  - "20261126_0947"
code:
  - "jam-web/src/components/ui"
---

# 정본 UI 컴포넌트 목록

## UI 규칙

이 절이 서비스 화면 UI 규칙의 단일 원천이다. 채원·민지 정의와 `jam-web/CLAUDE.md`는 이 절을 가리킨다.

- 화면 코드(`jam-web/src/app/**`의 서비스 경로, 도메인 컴포넌트)는 아래 정본 컴포넌트를 조합하고 배치(위치·크기·간격)만 한다. 색·글자·모서리·그림자·테두리 같은 시각 값은 정본 폴더 `jam-web/src/components/ui/` 안에서만 쓴다.
- 새 정본 컴포넌트, 기존 정본의 새 변형(variant), 토큰 추가·수정은 사용자 승인을 받는다. 승인은 티켓이나 그 상위 티켓의 `- 사용자 승인: YYYY-MM-DD — …` 줄로 남긴다. 새 정본은 같은 이름의 스토리 파일과 함께 들어온다.
- 어드민 화면(`jam-web/src/app/admin/`)은 이 규칙 밖이다(shadcn 표준).
- `jam-web/src/components/ui/` 폴더의 기본값(`--base-*`·`--spacing-*` 등) 직접 참조는 허용 구역이다(`scripts/check-ui-rules.mjs`의 허용 구역). 화면 코드는 계속 의미·컴포넌트 토큰만 쓴다.
- 기계가 거르는 것: `scripts/check-ui-rules.mjs`가 임의값·색 리터럴·인라인 시각 값·원시 요소·기본값 직접 참조·팔레트 클래스를 거절한다(verify·CI·pre-commit·편집 훅). `scripts/check-ui-approval.mjs`가 승인 줄 없는 정본·토큰 변경과 스토리 없는 새 정본을 거절한다(로컬 commit-msg 훅뿐이고 CI는 다시 보지 않는다). 정본 폴더 밖 컴포넌트가 의미 토큰 클래스로 자기 모양을 갖는 경우는 기계가 못 보므로 채원①·민지가 판단한다.
- **서비스 기본 바탕은 블랙 계열이다**(2026-11-29, 티켓 20261129_1238·20261129_1406): `--background`가 #262626(`--base-neutral-800`)이다. **디스플레이 다크 모드가 아니라 서비스의 기본 디자인 토큰을 바꾼 것**이고 라이트/다크 전환은 없다(결정 4). 글자·선은 둘로 나뉜다: 바탕 위는 `--foreground-on-page`·`--muted-on-page`·`--border-on-page`(흰색 계열), 흰·회색 카드·탭바 같은 면 위는 `--foreground-on-surface`·`--muted-on-surface`·`--border-on-surface`(검정 계열)다. 열 래퍼의 `data-page-base`가 둘을 가르고(규칙은 `design-system/tokens/page-base.css`), 면을 목록에 없는 방식으로 칠하면 `data-light-surface` 표식을 단다. TopNav의 로고·로고 글자·뒤로가기·제목은 `--foreground-on-page`(흰색)를 명시한다. 기본 행동 버튼(primary 알약, `Button` main·sub)은 `--action`·`--action-foreground` 쌍이라 **서비스 바탕 위는 흰 알약(글자 검정), 카드·면 위는 검정 알약**이다(티켓 20261129_1513, 사용자 지시 2026-11-29). 호출부는 색을 고르지 않고 놓인 자리가 정한다. 바탕보다 밝은 어두운 면(`--surface-on-inverse` 입력칸 등) 안에서 주 행동을 검정 알약으로 보일 때는 `Button variant="inverse"`(`--background-inverse` + 흰 글자, 티켓 20261201_1132)다. 검정 알약이 목적이면 `data-light-surface` 표식 대신 `inverse`를 쓴다. 서비스 바탕 위 주 행동은 `main`(흰 알약)이다. 주변 면과 상관없이 같은 모양이 필요한 보조 알약은 `Button variant="dim"`이다(`--btn-dark` #404040 + 흰 글자, 티켓 20261129_1850): 배지 상세 «공유하기»와 컬렉션 상세 «모두 빼기»가 쓰고, 컬러 티켓 안쪽 구간의 «버튼은 잉크색 글자» 규칙이 건너뛴다(`bg-btn-dark`).
- **토큰 변경 때 함께 고칠 곳**(티켓 20261130_1441): 기본 토큰(바탕·글자·행동 색·강조색)이나 `page-base.css`를 바꾸는 커밋은 아래를 같은 커밋에서 맞춘다. ① `jam-web/DESIGN.md`의 서술(값은 적지 않고 토큰 이름과 규칙만, 「현재 기본 토큰 값」 표는 `check-design-doc`이 쓴다) ② 이 「UI 규칙」 절 ③ 스토리북: `jam-web/.storybook/preview.tsx`의 배경 값, `jam-web/design-system/foundations/Colors.stories.tsx`, 바탕을 전제로 이름·설명을 적은 스토리 ④ `docs/plan/jam2/11 JAM 2.0 디자인 시스템.md` §0에 결정 한 줄(이력) ⑤ 토큰 카탈로그 `tokens.md`(생성기). ①의 생성 구간·없는 토큰 이름·서술의 값, ③의 스토리북 배경 값은 `scripts/check-design-doc.mjs`가 verify·pre-commit에서 거른다. 나머지는 사람이 확인한다.

## 목록과 생성

이 목록의 표는 `node scripts/gen-component-list.mjs`가 만든다. 표는 손으로 고치지 않는다. 설명은 컴포넌트 파일 JSDoc의 `@summary`(없으면 JSDoc 첫 문장)에서 가져온다.
디자인 토큰(층·이름·값·클래스·사용 수)의 카탈로그는 [tokens.md](tokens.md)에 있다. 이 문서도 `node scripts/gen-token-catalog.mjs`가 만든다.
스토리가 없는 정본 파일은 허용하지 않는다(`verify`의 `component-list` 단계와 pre-commit이 검사). 새 정본 컴포넌트는 같은 이름의 스토리 파일과 함께 들어와야 한다.

<!-- BEGIN generated: component-list -->
정본 컴포넌트 파일 51개 · 스토리 있음 51개 · 없음 0개

| 파일 | export | 설명 | 스토리 (제목·개수) |
|---|---|---|---|
| `Accordion.tsx` | Accordion | 한 번에 하나만 펼쳐지는 접이식 목록이다. 철학 화면의 자주 묻는 질문에서 쓴다. | UI/Navigation/Accordion (1개) |
| `Avatar.tsx` | Avatar | 프로필 사진을 원이나 둥근 사각형 안에 그리고 사진이 없으면 사용자 아이콘을 보여 주는 아바타다. 사진이 없을 때 흰 면을 칠할지는 face로 고르며, 목록 줄… | UI/Cards/Avatar (5개) |
| `AvatarPickButton.tsx` | AvatarPickButton | 아바타를 감싼 «사진 고르기» 버튼이다. 올리는 중에는 덮개가 씌워진다. 프로필 편집·온보딩에서 쓴다. | UI/Buttons/AvatarPickButton (3개) |
| `BadgeGridCard.tsx` | BadgeGridCard, BadgeGridCardPlaceholder | 배지 한 장을 정사각 썸네일과 이름·칩으로 보여 주는 격자 카드다. 배지 목록·컬렉션 상세·믹스 재료 칸에서 쓴다. | UI/Cards/BadgeGridCard (18개) |
| `BadgeHeroSection.tsx` | BadgeHeroSection | 배지 한 장의 이미지·등급 칩·이름·설명을 가운데로 쌓은 대표 카드다. 배지 상세 페이지와 드랍 바텀시트, 잠긴 아이템 배지 상세에서 쓴다. | UI/Cards/BadgeHeroSection (7개) |
| `BadgeLevelChip.tsx` | BadgeLevelChip | 무한레벨형 배지의 «Lv.N» 칩이다. 등급 칩 대신 홈 피드·미션 목록·배지 상세·획득 연출에서 쓴다. | UI/Cards/BadgeLevelChip (3개) |
| `BadgeRevealCarousel.tsx` | BadgeRevealCarousel | 배지를 얻은 순간 카드를 3D로 넘겨 보는 전체 화면 캐러셀이다. 배지 획득 연출과 보류 아이템 배지 고르기에서 쓴다. | UI/Patterns/BadgeRevealCarousel (15개) |
| `BottomSheet.tsx` | BottomSheet | 화면 아래에서 올라와 끌어 내려 닫는 시트다. 배지 공유·합성·컬렉션 등 여러 화면에서 쓴다. | UI/Feedback/BottomSheet (4개) |
| `Button.tsx` | Button | 변형·크기·면을 고르는 기본 버튼이다. 로그인·팔로우·배지 상세 등 거의 모든 화면에서 쓴다. | UI/Buttons/Button (23개) |
| `Card.tsx` | Card | 흰 면의 둥근 카드 틀이다. 서비스 화면 대부분의 묶음 면이며 tint는 카드 안 구획, inverse는 선택·안내 신호에 쓴다. | UI/Cards/Card (4개) |
| `Carousel.tsx` | Carousel | 가운데 카드가 선택되는 무한 순환 가로 캐러셀이다. 지도의 장소 카드 모달에서 쓴다. | UI/Navigation/Carousel (3개) |
| `CategorySticker.tsx` | CategorySticker | 홈 피드 카드 모서리에 붙는 분류 스티커다. 정원 바탕에 분류 문구와 JAM 로고 글자를 얹는다. | UI/Cards/CategorySticker (3개) |
| `ChapterGaugeCard.tsx` | ChapterGaugeCard, ChapterGaugeCardSkeleton, ChapterGaugeCardError | 트라이브 이름·챕터 번호와 모은 JAM 게이지를 한 장에 담은 어두운 카드다. 챕터 진행을 보여 주는 프로필·홈에서 쓴다. | UI/Cards/ChapterGaugeCard (20개) |
| `Checkbox.tsx` | Checkbox | 라벨이 붙은 체크박스다. 온보딩의 만 14세 이상 확인에서 쓴다. | UI/Forms/Checkbox (2개) |
| `CollectionGridCard.tsx` | CollectionGridCard | 컬렉션 한 개를 수집 진행도와 함께 보여 주는 격자 카드다. 배지 목록의 컬렉션 탭에서 쓴다. | UI/Cards/CollectionGridCard (5개) |
| `CountLabelButton.tsx` | CountLabelButton | 숫자 위·이름 아래로 쌓은 누르는 칸이다. 프로필의 팔로워·팔로잉·포인트 칸에서 쓴다. | UI/Buttons/CountLabelButton (3개) |
| `EmptyState.tsx` | EmptyState | 내용이 없을 때 제목·설명·버튼을 보여 주는 안내 블록이다. 배지·친구·컬렉션 등 목록 화면에서 쓴다. | UI/Feedback/EmptyState (3개) |
| `Footer.tsx` | Footer | 전역 하단 푸터다. 메인·온보딩 레이아웃에서 쓴다. | UI/Navigation/Footer (1개) |
| `FooterLogo.tsx` | FooterLogo | 푸터 맨 아래에서 올라오는 JAM! 로고다. Footer가 쓴다. | UI/Navigation/FooterLogo (1개) |
| `IconButton.tsx` | IconButton | 아이콘만 담은 44px 원형 버튼이다. 배지 획득 연출·장소 카드 모달·지도 내 위치에서 쓴다. | UI/Buttons/IconButton (3개) |
| `IconLabelButton.tsx` | IconLabelButton | 동그라미 아이콘 아래에 글자를 둔 세로 버튼이다. 배지 공유 시트의 복사하기·저장하기·더보기에서 쓴다. | UI/Buttons/IconLabelButton (4개) |
| `InlineNotice.tsx` | InlineNotice | 지금은 안 되는 까닭을 한두 문장으로 알리는 안내 블록이다. 로그인·컬렉션·조합·드랍 시트에서 쓴다. | UI/Feedback/InlineNotice (3개) |
| `Input.tsx` | Input | 캡슐 모양의 글자 입력칸이다. 프로필 편집·사용자 검색·온보딩·탈퇴 시트에서 쓴다. | UI/Forms/Input (7개) |
| `ItemSerialCode.tsx` | ItemSerialCode | 아이템 배지의 일련번호를 앞 4자 카드와 숫자 상자로 그리는 스탬프다. 배지 상세와 드랍 바텀시트, 잠긴 배지 상세에서 쓴다. | UI/Patterns/ItemSerialCode (2개) |
| `LabelChip.tsx` | LabelChip | 카드 좌상단에 붙는 작은 라벨 칩이다. 오늘 현황 줄·정지 안내·획득 이력의 «처음 받은 날»·기사 화면에서 쓴다. | UI/Cards/LabelChip (3개) |
| `ListCard.tsx` | ListCard | 이미지·제목·칩·값·푸터를 한 장에 쌓아 보여 주는 목록 카드다. 미션 목록에서 미션 한 건을 그릴 때 쓴다. | UI/Cards/ListCard (3개) |
| `ListRow.tsx` | ListRowEm, ListRowChip, ListRow | 왼쪽 이미지·제목·보조 문구·오른쪽 값을 슬롯으로 조합하는 목록 행이다. 홈 피드·팔로우 목록·획득 이력·레시피 보상 등 여러 목록에서 쓴다. | UI/Cards/ListRow (18개) |
| `LoadMoreButton.tsx` | LoadMoreButton | 목록 끝에서 더 불러오는 전체 폭 버튼이다. 친구 피드·알림·포인트 내역에서 쓴다. | UI/Buttons/LoadMoreButton (3개) |
| `LockedTile.tsx` | LockedTile | 잠긴 아이템 배지를 자물쇠 하나로 대신 보여 주는 정사각 타일이다. 잠긴 배지 상세·배지 격자·드랍 시트·미션 보상에서 쓴다. | UI/Cards/LockedTile (3개) |
| `MixerSlot.tsx` | ActionCircle, MixerSlot | 믹스·등급 올리기에서 재료 배지를 담는 슬롯 카드다. 빈 칸·잠긴 칸·채운 칸 세 상태를 그린다. | UI/Patterns/MixerSlot (4개) |
| `NameCursor.tsx` | NameCursor | 화살표와 이름 캡슐로 다른 사용자의 위치를 가리키는 표시 전용 이름표다. 서비스 소개 페이지(`/intro`)에서 쓴다. | UI/Display/NameCursor (2개) |
| `NotificationBell.tsx` | NotificationBell | 읽지 않은 알림이 있으면 빨간 점이 뜨는 종 버튼이다. 상단 바 오른쪽에서 쓴다. | UI/Navigation/NotificationBell (2개) |
| `PointText.tsx` | PointText | 포인트 값과 «포인트» 단위를 주황색 한 덩어리로 보여 준다. 미션·레시피 보상, 포인트 내역, 문장 속 포인트에서 쓴다. | UI/Patterns/PointText (3개) |
| `PopInNumber.tsx` | PopInNumber | 숫자가 바뀔 때 각 자리가 블러와 함께 아래에서 들어오는 숫자 전환이다. 프로필의 팔로워 수와 챕터 게이지 카드의 모은 JAM에서 쓴다. | UI/Patterns/PopInNumber (2개) |
| `ProgressBar.tsx` | ProgressBar | 진행률을 가로 막대로 보여 주는 바다. 미션 상세·오늘 상태 띠·랭킹 줄에서 쓴다. | UI/Feedback/ProgressBar (4개) |
| `ProgressCountBar.tsx` | ProgressCountBar | 진행 막대와 오른쪽 «n/n» 수치를 한 줄로 보여 준다. 컬렉션 상세와 인벤토리에서 쓴다. | UI/Feedback/ProgressCountBar (2개) |
| `RarityBadge.tsx` | RarityBadge | 배지 등급(Rare·Epic·Mystic 등)을 보여 주는 칩이다. 홈 피드·미션 목록·배지 상세·컬렉션·등급 올리기에서 쓴다. | UI/Cards/RarityBadge (7개) |
| `Select.tsx` | Select | 캡슐 모양의 선택 상자다. 배지 목록의 필터·정렬과 미션 목록의 정렬에서 쓴다. | UI/Forms/Select (1개) |
| `Skeleton.tsx` | Skeleton | 불러오는 동안 자리를 채우는 반짝이는 막대다. 프로필·챕터 게이지 카드·합성 결과 시트에서 쓴다. | UI/Feedback/Skeleton (3개) |
| `SlidingTabs.tsx` | SlidingTabs | 활성 알약이 탭 사이를 미끄러지는 탭 전환이다. 배지·미션 목록, 홈 피드, 문의 화면에서 쓴다. | UI/Navigation/SlidingTabs (3개) |
| `SlotCircleButton.tsx` | SlotCircleButton | 컬렉션 칸 모서리의 «빼기»·«추가» 원형 버튼이다. 컬렉션 상세 칸 격자와 조합 레시피 칸에서 쓴다. | UI/Buttons/SlotCircleButton (5개) |
| `SlotOutline.tsx` | SlotOutline | 컬렉션 슬롯에서 아직 없는 배지의 윤곽을 점선으로만 그리는 외곽선이다. 배지 격자 카드의 빈 칸에서 쓴다. | UI/Cards/SlotOutline (3개) |
| `SwapText.tsx` | SwapText | 같은 자리에서 문구가 바뀔 때 위로 빠지고 아래에서 들어오는 문구 전환이다. 프로필 버튼·잠긴 아이템 배지 상세·믹스 결과 시트에서 쓴다. | UI/Patterns/SwapText (2개) |
| `SyncIconButton.tsx` | SyncIconButton | 동기화를 누르는 아이콘 원형 버튼이다. 홈을 뺀 화면의 상단 바에서 쓴다. | UI/Buttons/SyncIconButton (3개) |
| `TabBar.tsx` | TabBarStatic, TabBar | 탭바 캡슐을 표시만 하는 변형이다. 링크·경로 판정·훅이 없고 화면에 고정되지 않아 부모 안에 놓인다. | UI/Navigation/TabBar (7개) |
| `Toast.tsx` | ToastRow, ToastScrim, ToastProvider | 화면 아래에 잠깐 뜨는 알림 한 줄과 그 공급자다. 팔로우·공유·합성 등 결과 알림에서 쓴다. | UI/Feedback/Toast (3개) |
| `TopNav.tsx` | TopNav | 서비스의 상단 바다. 뒤로가기·제목·동기화·알림 종·아바타를 얹고 메인 화면 대부분에서 쓴다. | UI/Navigation/TopNav (6개) |
| `TopNavBar.tsx` | TopNavBar | 뒤로가기·제목·오른쪽 칸을 가진 상단 바 본체다. 서비스 TopNav와 약관 화면 LegalTopNav가 감싸 쓴다. | UI/Navigation/TopNavBar (1개) |
| `VisitCountChip.tsx` | VisitCountChip | 체크인 배지를 방문한 횟수를 «×N» 칩으로 보여 준다. 배지 목록 카드와 배지 상세에서 2회 이상 방문했을 때만 쓴다. | UI/Cards/VisitCountChip (2개) |
| `WanderingEyesLoader.tsx` | WanderingEyesLoader | 눈동자가 돌아다니다 깜빡이는 대기 표시다. 화면 전환·배지 획득 연출·공유 버튼 등 로딩에서 쓴다. | UI/Feedback/WanderingEyesLoader (2개) |
| `icons.tsx` | 42개 (HomeIcon, MedalIcon, CheckinIcon 외) | 라인·채움 두 벌의 JAM! 아이콘 세트다. 서비스 대부분의 화면이 가져다 쓴다. | UI/Icons/IconCatalog (1개) |
<!-- END generated: component-list -->
