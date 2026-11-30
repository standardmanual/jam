---
id: "20261130_1442"
category: Infra
priority: P2
status: CLOSED
created: 2026-11-30
closed: 2026-11-30
parent: "20261130_1441"
---

# [Infra] DESIGN 문서의 토큰 값 생성 구간과 스토리북 배경 대조 검사를 verify와 pre-commit에 붙인다

## 핵심 요약

- 요구사항: 토큰을 바꾸고 `jam-web/DESIGN.md`·스토리북을 고치지 않으면 커밋이나 `verify`가 막히게 한다. 2026-11-29 바탕 변경 때 DESIGN.md가 빠져 다른 세션이 옛 밝은 바탕 서술을 현재 디자인으로 읽었다(상위 티켓 20261130_1441 «누락 원인»).
- 구현 계획: 새 스크립트 `scripts/check-design-doc.mjs`가 ① DESIGN.md 끝의 생성 구간에 핵심 토큰의 최종 값을 쓰고 ② 손으로 쓴 부분의 hex 값·없는 토큰 이름을 거절하고 ③ 스토리북 기본 배경이 `--background` 최종 값과 같은지 본다. `verify`와 pre-commit에 붙이고, 계약 검사의 낡은 표현 범위를 DESIGN.md·DS 폴더·스토리북 설정까지 넓힌다. 낡은 스토리 이름·설명도 고친다.
- 관련 파일(지도):
  - 새 파일 `scripts/check-design-doc.mjs`, `scripts/check-design-doc.test.mjs`
  - `scripts/gen-token-catalog.mjs` — `collect(root)`(102행 부근)와 `resolveValue`(55행 부근)를 export된 그대로 가져다 쓴다. 이 파일은 고치지 않는다
  - `scripts/verify.sh` — 1행 머리 주석의 단계 목록·개수, 174행 부근 `token-catalog` 단계 뒤에 `design-doc` 단계 추가, 181행 통과 문구
  - `.githooks/pre-commit` — 297~302행 토큰 카탈로그 블록 바로 뒤
  - `docs/agents/contract.json` — `paths_exist.paths`(12행~), `stale_phrases.scope`·`phrases`(281행~)
  - `jam-web/DESIGN.md` — 마지막 절 「현재 기본 토큰 값」
  - `jam-web/src/components/ui/ListRow.stories.tsx` 125·139행(`backgrounds: { default: 'dark' }` — 스토리북에 `dark` 배경이 없다)
  - `jam-web/src/components/ui/Button.stories.tsx` 23·29·102·108행(«밝은 바탕용» 이름)
  - `jam-web/src/components/today/ArticleView.stories.tsx` 12행(«캔버스는 크림»), `jam-web/src/components/ui/LabelChip.stories.tsx` 24행(«크림 바탕 위(기사 화면)용»)
  - `docs/service/prd/ui-components/README.md` 「UI 규칙」의 «토큰 변경 때 함께 고칠 곳» 항목 끝

## 배경 / 문제 정의

토큰 카탈로그(`tokens.md`)는 생성기와 `verify`의 `token-catalog` 단계가 지켜서 낡지 않았다. 손으로 쓴 DESIGN.md와 스토리북 배경 값(`preview.tsx`의 문자열 `'#262626'`, «토큰을 바꾸면 여기도 같이 바꾼다» 주석)은 사람의 기억에만 기댄다. 계약 검사 `stale_phrases`의 범위(`CLAUDE.md`·`docs/`·`.claude/`·`scripts/`·`.githooks/`)에는 `jam-web/`이 없다.

## 상세 요구사항

### 서비스/코드베이스 관점

`scripts/check-design-doc.mjs` (사용법은 `gen-token-catalog.mjs`와 같은 모양: 인자 없음 = 다시 쓰기, `--check`, `--stage`, 시험용 `--root <dir>`)

1. **생성 구간.** `jam-web/DESIGN.md` 끝 「현재 기본 토큰 값」 절 아래에 `<!-- BEGIN generated: check-design-doc -->` … `<!-- END generated: check-design-doc -->` 구간을 둔다. 구간 안은 표 하나다: `| 토큰 | 최종 값 | 정의 파일 |`. 대상 토큰(이 순서):
   `--background`, `--page-bg`, `--card-bg`, `--surface`, `--background-secondary`, `--background-inverse`, `--foreground-on-page`, `--muted-on-page`, `--border-on-page`, `--foreground-on-surface`, `--muted-on-surface`, `--border-on-surface`, `--action-on-page`, `--action-on-surface`, `--accent`, `--font-family-base`, `--rarity-common`, `--rarity-rare`, `--rarity-epic`, `--rarity-mystic`, `--jam-red`, `--jam-yellow`, `--jam-green`, `--jam-purple`, `--jam-blue`.
   최종 값은 `collect()`가 주는 행의 `final`(서비스 층, admin 층 제외)이다. 대상 토큰이 토큰 파일에서 사라지면 `--check`가 실패하고 «대상 목록에서 빼거나 토큰을 되살리세요»라고 알린다.
2. **손으로 쓴 부분 검사(`--check`와 쓰기 모두).** 생성 구간과 frontmatter 밖에서
   - hex 색 값(`#` + 16진 3·4·6·8자리, 단어 경계)이 있으면 실패: «DESIGN.md 서술에는 값을 적지 않는다(CLAUDE.md 규칙 5). 값은 생성 구간이 보여 준다».
   - 백틱 안의 `--이름`(정규식 ``/`(--[a-z0-9-]+)/``)이 토큰 파일(`collect()` 결과 이름 전체, 서비스·어드민 층 모두)에 없으면 실패. 단 `-`로 끝나는 묶음 표기(예: `--jam-*`를 쓰면 `--jam-`로 잡힌다)는 그 접두로 시작하는 토큰이 하나라도 있으면 통과.
3. **스토리북 배경 대조.** `jam-web/.storybook/preview.tsx`에서 `backgrounds.values`의 `name: 'background'` 항목 값을 정규식으로 읽어 `--background` 최종 값과 대소문자 무시로 비교한다. 다르면 실패: «스토리북 기본 배경이 --background와 다릅니다(스토리북은 CSS 변수를 못 읽어 값을 직접 적는다)». 그리고 `jam-web/src/**/*.stories.tsx`·`jam-web/design-system/**/*.stories.tsx`의 `backgrounds: { default: '<이름>' }`이 `values`에 없는 이름이면 실패.
4. 머리 주석에 «기계가 거르는 것(위 1~3)»과 «사람이 확인할 것(DESIGN.md 산문의 규칙 서술, 스토리 이름·설명, UI 규칙 절)»을 나눠 적는다. 사람이 확인할 것의 목록은 다시 적지 말고 `docs/service/prd/ui-components/README.md` 「UI 규칙」의 «토큰 변경 때 함께 고칠 곳»을 가리킨다.

`scripts/check-design-doc.test.mjs` — `node:test`. 임시 폴더에 최소 토큰 파일·DESIGN.md·preview.tsx를 만들어 `--root`로 돌린다. 경우: 통과, 생성 구간 낡음, 서술 hex, 없는 토큰 이름, 묶음 표기 통과, 스토리북 배경 불일치, 스토리의 없는 배경 이름.

연결:
- `scripts/verify.sh`: `token-catalog` 뒤에 `design-doc` 단계(`node scripts/check-design-doc.mjs --check`). 머리 주석의 «20단계»와 목록, 통과 문구를 21단계로 맞춘다.
- `.githooks/pre-commit`: 토큰 카탈로그 블록 뒤에, 스테이지된 `jam-web/design-system/*`·`jam-web/src/*`·`jam-web/DESIGN.md`·`jam-web/.storybook/*` 변경이 있으면 `node scripts/check-design-doc.mjs --stage`, 실패하면 `doclint=1`.
- `docs/agents/contract.json`: `paths_exist.paths`에 `scripts/check-design-doc.mjs`, `scripts/check-design-doc.test.mjs`, `jam-web/DESIGN.md`. `stale_phrases.scope`에 `jam-web/DESIGN.md`, `jam-web/design-system/`, `jam-web/.storybook/`를 더하고 `phrases`에 두 줄:
  - `{ "text": "크림 바탕", "reason": "서비스 기본 바탕은 2026-11-29부터 블랙 계열이다(티켓 20261129_1238·20261129_1406, 20261130_1441)", "allow_in": ["docs/plan/jam2/11 JAM 2.0 디자인 시스템.md"] }`
  - `{ "text": "라이트 전용", "reason": "라이트/다크 전환이 없을 뿐 기본 바탕은 블랙 계열이다(티켓 20261130_1441)", "allow_in": ["docs/plan/jam2/11 JAM 2.0 디자인 시스템.md"] }`
  - `_allow_why`: 11번 문서는 결정 이력이라 옛 바탕 서술을 그대로 둔다.
- `docs/service/prd/ui-components/README.md` «토큰 변경 때 함께 고칠 곳» 항목 끝에 한 문장: «①의 생성 구간·없는 토큰 이름·서술의 값, ③의 스토리북 배경 값은 `scripts/check-design-doc.mjs`가 verify·pre-commit에서 거른다. 나머지는 사람이 확인한다.»

### UI/UX 관점 (스토리만, 화면 변화 없음)
- `ListRow.stories.tsx`의 두 스토리: 없는 배경 이름 `dark` 지정을 지운다(데코레이터가 이미 반전 면을 그린다).
- `Button.stories.tsx`: «밝은 바탕용»을 실제 의미에 맞게 고친다. 해당 스토리가 `surface="sub"`이면 «흰·회색 면 위용»으로 쓴다(`Button.tsx` 24행 주석 확인). 스토리 export 이름은 바꾸지 않는다(다른 곳이 참조할 수 있다).
- `ArticleView.stories.tsx` 12행·`LabelChip.stories.tsx` 24행: «크림» 표현을 지우고 «서비스 바탕(`--background`) 위»로 쓴다. 대비 수치는 새로 적지 않는다.

## 구현 계획

위 순서대로. 생성 구간은 스크립트를 한 번 실행해 채운다. `node scripts/gen-token-catalog.mjs`도 다시 돌려 카탈로그가 낡지 않았는지 본다(스토리 수정은 사용 수에 영향이 없어야 한다).

규모: 바뀌는 파일 약 12개, 약 400줄(새 스크립트·시험 포함)로 `plan_only` 임계값을 넘는다. 파일 단위 계획을 위에 적었으므로 면제한다.

## 완료 조건

- `node scripts/check-design-doc.mjs --check`가 통과하고, DESIGN.md 생성 구간 표의 `--background` 행이 `#262626`이다.
- 시험: `node --test scripts/check-design-doc.test.mjs`가 7가지 경우를 모두 통과한다.
- 되돌림 시험: `jam-web/.storybook/preview.tsx`의 배경 값을 임시로 다른 값으로 바꾸면 `--check`가 종료 코드 1이다(시험 후 되돌림). DESIGN.md 서술에 `#123456`을 넣어도 1이다.
- `scripts/verify.sh` 전체 통과(21단계), `node scripts/check-contract.mjs` 통과.
- `git grep -n "default: 'dark'" -- jam-web`의 결과가 없다.

- 사용자 승인: 2026-11-30 — «디자인시스템과 토큰 그리고 스토리북, 관련문서가 업데이트가 안된거 같은데. 이유를 알려주고 업데이트가 제대로 되도록 워크플로우를 개선해»(검사 장치 추가와 스토리 이름·설명 정리. 토큰 값·정본 컴포넌트 변경은 없음)

---
## 완료 기록

### 구현 내용 요약

`scripts/check-design-doc.mjs`를 새로 만들었다. DESIGN.md 끝 생성 구간에 핵심 토큰 25개의 최종 값 표를 쓰고, 손으로 쓴 부분의 hex 값·없는 토큰 이름과 스토리북 배경 불일치·없는 배경 이름을 거절한다. verify 21단계와 pre-commit에 붙이고, 계약 검사의 낡은 표현 범위를 DESIGN.md·DS 폴더·스토리북 설정까지 넓혔다. 낡은 스토리 이름·설명 4개 파일을 정리했다. 토큰 값과 정본 컴포넌트 코드는 바뀌지 않았다.

### 변경된 파일
```
scripts/check-design-doc.mjs (새 파일)
scripts/check-design-doc.test.mjs (새 파일)
scripts/verify.sh
.githooks/pre-commit
docs/agents/contract.json
docs/service/prd/ui-components/README.md
jam-web/DESIGN.md
jam-web/src/components/ui/ListRow.stories.tsx, Button.stories.tsx, LabelChip.stories.tsx
jam-web/src/components/today/ArticleView.stories.tsx
```

### 테스트 결과
- [x] 설치본 워크트리(`npm ci`)에서 staging + 리뷰 브랜치를 합쳐 `scripts/verify.sh` 21단계 전체 통과 (카리나, 머지 전)
- [x] 머지 뒤 staging에서 `check-design-doc --check`·`check-contract`·`gen-token-catalog --check` 통과, `node --test scripts/check-design-doc.test.mjs` 7건 통과
- [x] 게이트 리뷰(민지) PASS. 되돌림 시험: 스토리북 배경을 다른 값으로 바꾸면 종료 코드 1 (아현·민지 확인)

### 배포 정보
- 배포일: 미배포 (staging 로컬 머지 `0f64df68c`, push는 사용자 요청 때)
- 환경: staging
- 커밋: 2f330d5ba (머지 0f64df68c)

### 주요 의사결정 / 핵심 메모
- 리뷰 브랜치 범위: bef7c49ea..2f330d5ba, 11개 파일. 채원②는 실행되지 않았다(유형 `infra`).
- tokenUsage(출력 토큰): jam-developer 20,844, gate 2,749. Workflow 전체 111,447 토큰, 약 20분.

### 잔여 이슈
- 범위 밖 발견물: 스토리북 배경 대조의 정규식 읽기 → 티켓 20261130_1505 (P3)
- 컴포넌트 주석의 «크림 바탕 위 대비» 근거 문장은 상위 티켓 20261130_1441 잔여 이슈에 남아 있다.
