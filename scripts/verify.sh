#!/bin/bash
# verify — 21단계를 한 번에 실행한다: lint · typecheck · test · asset-bundle · slop · scripts-test · contract · team-doc · team-map · ticket-index · scheduled-jobs · home-feed-doc · skills · client-server-imports · spacing · ui-rules · token-refs · admin-palette · component-list · token-catalog · design-doc.
# (티켓 20260918_0421, 근거: JAM-WORK/05_자동화목록.md A1)
#
# 출력은 통과/실패와 실패 항목만 남긴다(20줄 이내). 단계별 전체 로그는 임시 파일에 남기고
# 실패한 단계의 로그 경로만 알려준다 — 사람이 필요할 때 그 파일을 열어 본다.
#
# 사용법: scripts/verify.sh
#   (리뷰 브랜치 push 시 .githooks/pre-push가 이 스크립트를 자동으로 호출한다)
set -uo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel)"
JAM_WEB="$REPO_ROOT/jam-web"

if [ ! -d "$JAM_WEB/node_modules" ]; then
  echo "verify 건너뜀: jam-web/node_modules가 없습니다."
  echo "  scripts/workspace-setup.sh link <이 워크트리 경로> 로 연결하거나 npm install을 실행하세요."
  exit 1
fi

LOG_PREFIX="$(mktemp -d)/verify"
FAILED=()

run_step() {
  local name="$1"
  shift
  if ! ( cd "$JAM_WEB" && "$@" ) >"$LOG_PREFIX.$name" 2>&1; then
    FAILED+=("$name")
  else
    rm -f "$LOG_PREFIX.$name"
  fi
}

run_step lint npm run lint:ci
run_step typecheck npm run typecheck
run_step test npm test
# 프로토타입 번들(docs/assets/prototypes/*.core.js)이 TS 원본과 어긋나면 실패한다 (티켓 20260924_2237).
run_step asset-bundle node scripts/asset-generator/build-prototype.mjs --check

# 슬롭/금칙어 검사: docs/service/writing/SLOP_DICTIONARY.md의 금칙 단어·금지 문장을
# origin/staging 대비 diff의 추가 라인에서 찾는다 (티켓 20260918_0951).
if ! ( cd "$REPO_ROOT" && node scripts/check-slop.mjs ) >"$LOG_PREFIX.slop" 2>&1; then
  FAILED+=("slop")
else
  rm -f "$LOG_PREFIX.slop"
fi

# 루트 scripts/*.test.mjs와 .claude/workflows/*.test.mjs를 순서대로 실행한다 (티켓 20260919_1306,
# 20260922_0207). jam-web의 npm test는 이 파일들을 보지 않아, doc-check처럼 모든 커밋에서 도는
# 훅의 엔진이나 파이프라인 진입점(jam-work.js)이 깨져도 드러나지 않았다. 하나라도 실패하면 이
# 단계 전체가 실패한다.
if ! (
  cd "$REPO_ROOT" || exit 1
  # push 훅 안에서는 git이 GIT_DIR 등을 물려주고, 임시 저장소에서 git init·config를 실행하는 테스트가
  # 그 값을 받으면 실제 저장소 설정에 쓴다(티켓 20260921_1116: core.bare·core.hooksPath·user 오염).
  for v in $(env | sed -n 's/^\(GIT_[A-Za-z_]*\)=.*/\1/p'); do unset "$v"; done
  rc=0
  for t in scripts/*.test.mjs .claude/workflows/*.test.mjs; do
    node "$t" || { echo "실패: $t"; rc=1; }
  done
  exit $rc
) >"$LOG_PREFIX.scripts-test" 2>&1; then
  FAILED+=("scripts-test")
else
  rm -f "$LOG_PREFIX.scripts-test"
fi

# 문서가 환경에 대해 주장하는 사실을 실제와 대조한다 (티켓 20260920_1907).
# 에이전트 정의·스킬 문서는 실행되지 않아 서술이 틀려도 아무 검사에 걸리지 않았다. 실제로
# 규칙 9와 SKILL.md가 정면으로 모순된 채 방치됐고, 같은 드리프트가 하루 조사에서 네 건 나왔다.
if ! ( cd "$REPO_ROOT" && node scripts/check-contract.mjs ) >"$LOG_PREFIX.contract" 2>&1; then
  FAILED+=("contract")
else
  rm -f "$LOG_PREFIX.contract"
fi

# team-operations.md의 사실 표가 실제 설정에서 생성된 최신본인지 확인한다 (같은 티켓).
# 손으로 쓴 표는 반드시 낡으므로, 표를 고치는 대신 근거 설정을 고치고 생성기를 돌려야 한다.
if ! ( cd "$REPO_ROOT" && node scripts/gen-team-doc.mjs --check ) >"$LOG_PREFIX.team-doc" 2>&1; then
  FAILED+=("team-doc")
else
  rm -f "$LOG_PREFIX.team-doc"
fi

# docs/agents/team-map.html(팀 지도 시각화)이 같은 근거에서 생성된 최신본인지 확인한다 (티켓 20260922_2242).
if ! ( cd "$REPO_ROOT" && node scripts/gen-team-map.mjs --check ) >"$LOG_PREFIX.team-map" 2>&1; then
  FAILED+=("team-map")
else
  rm -f "$LOG_PREFIX.team-map"
fi

# docs/tickets/_index.json(티켓 색인)이 git 인덱스의 티켓 파일에서 생성된 최신본인지 확인한다 (티켓 20261026_2028).
# 경로를 지정한 부분 커밋은 pre-commit 훅이 만든 색인이 그 커밋에 들어가지 않으므로 여기서 잡는다.
if ! ( cd "$REPO_ROOT" && node scripts/gen-ticket-index.mjs --check ) >"$LOG_PREFIX.ticket-index" 2>&1; then
  FAILED+=("ticket-index")
else
  rm -f "$LOG_PREFIX.ticket-index"
fi

# scheduledJobs.generated.ts(어드민 캘린더의 Claude 예약 루틴 표시)가 scheduled-jobs.md에서
# 생성된 최신본인지 확인한다 (티켓 20260924_0905).
if ! ( cd "$REPO_ROOT" && node scripts/gen-scheduled-jobs.mjs --check ) >"$LOG_PREFIX.scheduled-jobs" 2>&1; then
  FAILED+=("scheduled-jobs")
else
  rm -f "$LOG_PREFIX.scheduled-jobs"
fi

# docs/service/prd/home-feed/PRD.md의 생성 구간(노출 태그·템플릿·레이아웃·이동 목적지 표)이
# today-sections.ts·targetHref.ts에서 생성된 최신본인지 확인한다 (티켓 20260927_2036). 스테이지
# 상태 기준인 동기화 검사(--staged)는 커밋 시점에만 의미가 있어 여기에는 넣지 않는다.
if ! ( cd "$REPO_ROOT" && node scripts/gen-home-feed-doc.mjs --check ) >"$LOG_PREFIX.home-feed-doc" 2>&1; then
  FAILED+=("home-feed-doc")
else
  rm -f "$LOG_PREFIX.home-feed-doc"
fi

# .claude/skills/*/SKILL.md·.claude/agents/*.md의 frontmatter 구조 평가 (티켓 20260922_1523).
if ! ( cd "$REPO_ROOT" && node scripts/check-skills.mjs ) >"$LOG_PREFIX.skills" 2>&1; then
  FAILED+=("skills")
else
  rm -f "$LOG_PREFIX.skills"
fi

# 'use client' 파일이 정적·동적 값 import를 따라가다 서버 전용 모듈(next/headers 등)에 닿는지 확인한다
# (티켓 20260924_1639, 동적 import() 추적은 20261017_1638). lint·typecheck·단위 테스트는 이 오류를 못 잡고
# 실렌더에서만 드러났다.
if ! ( cd "$REPO_ROOT" && node scripts/check-client-server-imports.mjs ) >"$LOG_PREFIX.client-server-imports" 2>&1; then
  FAILED+=("client-server-imports")
else
  rm -f "$LOG_PREFIX.client-server-imports"
fi

# 서비스 화면 소스에 눈금 밖 간격(임의 px, 32px 이상 단계, 큰 눈금 변수)이 있는지 검사한다
# (티켓 20261108_2140, 간격 5회차). 위반은 예외 없이 실패한다(줄 단위 예외는 spacing-allow).
if ! ( cd "$REPO_ROOT" && node scripts/check-spacing.mjs ) >"$LOG_PREFIX.spacing" 2>&1; then
  FAILED+=("spacing")
else
  rm -f "$LOG_PREFIX.spacing"
fi

# 서비스 화면 소스에 DS 밖 값(임의값 클래스·색 리터럴·인라인 시각 style·원시 폼 요소)이 있는지 검사한다
# (티켓 20261125_2012, UI 소스 정리 2-1회차). 위반은 예외 없이 실패한다(줄 단위 예외는 ui-allow).
if ! ( cd "$REPO_ROOT" && node scripts/check-ui-rules.mjs ) >"$LOG_PREFIX.ui-rules" 2>&1; then
  FAILED+=("ui-rules")
else
  rm -f "$LOG_PREFIX.ui-rules"
fi

# 코드가 참조하는 var(--x)가 토큰 파일·globals.css에 정의돼 있는지 확인한다
# (티켓 20261126_0750, 옛 DS 동기화 검사의 미정의 토큰 검사를 옮겼다).
if ! ( cd "$REPO_ROOT" && node scripts/check-token-refs.mjs ) >"$LOG_PREFIX.token-refs" 2>&1; then
  FAILED+=("token-refs")
else
  rm -f "$LOG_PREFIX.token-refs"
fi

# 어드민 코드의 기본 팔레트·그림자 클래스가 admin-theme.css에 정의돼 있는지 확인한다
# (티켓 20261126_2115, UI 소스 정리 9-4회차. 정의 없는 클래스는 규칙이 만들어지지 않고 조용히 무시된다).
if ! ( cd "$REPO_ROOT" && node scripts/check-admin-palette.mjs ) >"$LOG_PREFIX.admin-palette" 2>&1; then
  FAILED+=("admin-palette")
else
  rm -f "$LOG_PREFIX.admin-palette"
fi

# 정본 컴포넌트 목록 문서가 최신인지, 스토리 없는 정본 파일이 없는지 확인한다
# (티켓 20261126_0947, UI 소스 정리 6-1a회차).
if ! ( cd "$REPO_ROOT" && node scripts/gen-component-list.mjs --check ) >"$LOG_PREFIX.component-list" 2>&1; then
  FAILED+=("component-list")
else
  rm -f "$LOG_PREFIX.component-list"
fi

# 토큰 카탈로그 문서가 토큰·화면 코드와 같은 최신본인지 확인한다 (티켓 20261126_2116, UI 소스 정리 9-5회차).
if ! ( cd "$REPO_ROOT" && node scripts/gen-token-catalog.mjs --check ) >"$LOG_PREFIX.token-catalog" 2>&1; then
  FAILED+=("token-catalog")
else
  rm -f "$LOG_PREFIX.token-catalog"
fi

# DESIGN.md 생성 구간·서술의 토큰 이름과 값·스토리북 배경이 토큰 파일과 같은지 확인한다 (티켓 20261130_1442).
if ! ( cd "$REPO_ROOT" && node scripts/check-design-doc.mjs --check ) >"$LOG_PREFIX.design-doc" 2>&1; then
  FAILED+=("design-doc")
else
  rm -f "$LOG_PREFIX.design-doc"
fi

if [ ${#FAILED[@]} -eq 0 ]; then
  echo "verify 통과: lint · typecheck · test · asset-bundle · slop · scripts-test · contract · team-doc · team-map · ticket-index · scheduled-jobs · home-feed-doc · skills · client-server-imports · spacing · ui-rules · token-refs · admin-palette · component-list · token-catalog · design-doc"
  exit 0
else
  echo "verify 실패: ${FAILED[*]}"
  for name in "${FAILED[@]}"; do
    echo "  - $name 로그: $LOG_PREFIX.$name"
  done
  # test 단계가 실패하면 실패한 시험 파일 경로를 중복 없이 최대 60줄 남긴다. CI 기록에는 로그 파일이 남지 않아
  # 게이트가 기존 실패와 새 실패를 가르지 못했다(티켓 20261115_0030).
  for name in "${FAILED[@]}"; do
    if [ "$name" = "test" ] && [ -f "$LOG_PREFIX.test" ]; then
      echo "실패한 시험 파일:"
      CLEAN_TEST_LOG="$(perl -pe 's/\e\[[0-9;]*m//g' "$LOG_PREFIX.test")"
      FAIL_FILES="$(printf '%s\n' "$CLEAN_TEST_LOG" | sed -n 's/^ *FAIL  *\([^ >]*\).*/\1/p' | awk '!seen[$0]++' | head -60)"
      if [ -z "$FAIL_FILES" ]; then
        # vitest의 FAIL 줄이 없으면 test:node(tsx로 파일마다 "→ 경로"를 찍고 첫 실패에서 멈춘다) 쪽 실패다.
        # 마지막 "→ " 줄이 실패한 파일이다.
        FAIL_FILES="$(printf '%s\n' "$CLEAN_TEST_LOG" | sed -n 's/^→ \(.*\)$/\1/p' | tail -1)"
      fi
      printf '%s\n' "$FAIL_FILES" | sed '/^$/d' | sed 's/^/  - /'
    fi
  done
  exit 1
fi
