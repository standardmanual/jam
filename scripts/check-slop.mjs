#!/usr/bin/env node
// 슬롭 검사 — docs/service/writing/SLOP_DICTIONARY.md의 금칙 단어·금지 문장을
// origin/staging 대비 diff의 추가된 라인(커밋 전 워킹트리 포함)에서 찾는다 (티켓 20260918_0951, 20260924_0037).
//
// 검사 대상: jam-web/**, docs/** (단 docs/tickets/**·docs/archive/**·docs/assets/**·
// docs/operations/trendresearch/**/notes/**·**/archive/**와 7-6 컨텐츠 입력의 데이터 파일(CONTENT_DATA_FILE)은 제외 —
// 티켓 본문은 작업 이력이고 보관·생성 산출물, 사용자가 넣은 자료 원문, 공용 DB 이름과 확인된 원고를 옮겨 적은
// 데이터는 새로 쓰는 글이 아니다. 세계관·마케팅 문서도 docs/ 아래에 있어 검사 대상이다). 전체 파일이 아니라 diff의 추가 라인만 보는 이유는
// 이미 승인된 기존 텍스트까지 매번 걸리면 게이트가 무의미해지기 때문이다.
//
// "안티 슬롭 구조 원칙"(서론 없는 본론 진입 등)과 "이모지 남발"은 문자열 매칭으로
// 판단할 수 없어 이 스크립트의 대상이 아니다 — 한국어 리뷰·사람 검토가 담당한다.
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const DICT_PATH = 'docs/service/writing/SLOP_DICTIONARY.md'

// 검사에서 빼는 컨텐츠 데이터 파일(정확한 경로만): /intro 캡처용으로 프로덕션 컨텐츠를 그대로 내보낸 content.json(티켓 20261130_2329, 프로덕션에 이미 있는 문구라 새로 쓴 글이 아니다), 짝짓기 데이터 하나와 그 원천인 짝짓기 표 문서, 7-6의 백업 표·트라이브별 컨텐츠 마이그레이션.
// 짝짓기 표 문서는 실제 배지 이름을 옮겨 적은 표라서 같은 줄의 이름 하나만 고쳐도 옛 배지 이름이 걸린다(티켓 20261116_1250, 사용자 결정).
const CONTENT_DATA_FILE =
  /^(jam-web\/scripts\/jam2-content\/pairing\.json|jam-web\/src\/lib\/introCapture\/content\.json|docs\/service\/content\/ITEMBOOK_REPLACEMENT_MAP\.md|jam-web\/supabase\/migrations\/\d+_(content_overwrite_backup|tribe_content_[a-z0-9_]+)\.sql)$/

// 금칙 패턴의 `~`는 «아무 글자»다. 앞·끝의 `~`는 떼어 내고(그 앞뒤에 무엇이 오든 맞는다), 중간의 `~`는 한 글자 이상이 오는 자리로 둔다
// (티켓 20261126_2224: 예전에는 끝의 `~`만 지워서 앞·중간에 `~`가 든 패턴이 글자 그대로만 맞아 아무 줄도 잡지 못했다).
function extractQuoted(text) {
  return [...text.matchAll(/"([^"]+)"/g)].map((m) => m[1].replace(/^~+|~+$/g, '').trim())
}

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// 패턴 하나가 줄에 맞는지 판정하는 함수를 만든다. 중간에 `~`가 없으면 부분 문자열 비교 그대로다.
function toMatcher(pattern) {
  if (!pattern.includes('~')) return (content) => content.includes(pattern)
  const re = new RegExp(pattern.split('~').map(escapeRe).join('.+'))
  return (content) => re.test(content)
}

function loadPatterns() {
  const lines = readFileSync(DICT_PATH, 'utf8').split('\n')
  let mode = null
  const patterns = new Set()

  for (const line of lines) {
    if (line.startsWith('## 1.')) {
      mode = 'words'
      continue
    }
    if (line.startsWith('## 2.')) {
      mode = 'sentences'
      continue
    }
    if (line.startsWith('## 3.')) {
      mode = null
      continue
    }
    if (!line.trim().startsWith('|')) continue
    if (/^\|\s*-+\s*\|/.test(line)) continue // 헤더 구분선

    const cols = line
      .split('|')
      .map((c) => c.trim())
      .filter((_, i, arr) => i > 0 && i < arr.length - 1)
    if (cols.length === 0) continue

    if (mode === 'words') {
      if (cols[0] === '금칙') continue // 헤더 행
      extractQuoted(cols[0]).forEach((p) => p && patterns.add(p))
    } else if (mode === 'sentences') {
      if (cols[0] === '유형') continue // 헤더 행
      extractQuoted(cols[1] ?? '').forEach((p) => p && patterns.add(p))
    }
  }
  return [...patterns]
}

function parseAddedLines(diff, prefix = '') {
  const added = []
  let currentFile = null
  let lineNo = 0
  for (const dline of diff.split('\n')) {
    if (dline.startsWith('+++ ')) {
      // 파일 경로에 공백이 있으면 git diff가 뒤에 탭을 붙여 끝을 표시한다.
      const path = dline.slice(6).trimEnd()
      currentFile = path === '/dev/null' ? null : prefix + path
      continue
    }
    if (dline.startsWith('--- ')) continue
    if (dline.startsWith('@@')) {
      const m = dline.match(/\+(\d+)/)
      lineNo = m ? parseInt(m[1], 10) - 1 : 0
      continue
    }
    if (dline.startsWith('+')) {
      lineNo++
      added.push({ file: currentFile, line: lineNo, content: dline.slice(1) })
    } else if (!dline.startsWith('-')) {
      lineNo++
    }
  }
  return added
}

function collectAddedLines() {
  const opts = { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
  execSync('git fetch origin staging --quiet', { stdio: 'ignore' })
  // pathspec으로 범위를 좁히면 이동 전 경로가 빠져 이름 변경을 감지하지 못하고, 옮긴 파일 전체가
  // '추가된 줄'로 잡힌다. 전체 diff로 이름 변경을 감지한 뒤 대상 경로는 여기서 거른다.
  // 인자로 경로를 주면 그 파일만 판정한다(테스트가 워킹트리의 다른 미커밋 변경에 흔들리지 않게 — 티켓 20260924_0652).
  const only = process.argv.slice(2)
  const inScope = (f) =>
    f &&
    (only.length === 0 || only.includes(f)) &&
    (f.startsWith('jam-web/') || f.startsWith('docs/')) &&
    !f.startsWith('docs/tickets/') &&
    !f.startsWith('docs/archive/') &&
    !f.startsWith('docs/assets/') &&
    // 사용자가 넣은 트렌드 자료 원문(notes/)과 지난 회차 기록(archive/)은 만든 뒤 고치지 않으므로 금칙어 검사에서 뺀다 (티켓 20260930_1518, 20261102_1355)
    !/^docs\/operations\/trendresearch\/[^/]+\/[^/]+\/(notes|archive)\//.test(f) &&
    // 7-6 컨텐츠 입력의 데이터 파일은 새로 쓴 글이 아니라 옮겨 적은 데이터다(티켓 20261022_1137): 짝짓기 데이터는 공용 DB의
    // 옛 배지 이름(SQL이 옛 행을 찾는 키)이고, 컨텐츠 SQL은 그 이름과 사용자가 확인한 원고 문구를 그대로 담는다
    !CONTENT_DATA_FILE.test(f)
  // 워킹트리 기준으로 비교한다 — 커밋 전(verify.sh를 커밋 전에 돌리는 경우)의 수정·스테이징 줄과
  // 추적되지 않는 새 파일도 잡는다. `origin/staging...HEAD`만 보면 커밋 전 줄이 빠져 CI와 결과가 갈렸다.
  const base = execSync('git merge-base origin/staging HEAD', opts).trim()
  const added = parseAddedLines(execSync(`git diff --find-renames ${base}`, opts)).filter((a) => inScope(a.file))
  const untracked = execSync('git ls-files --others --exclude-standard', opts).split('\n').filter(inScope)
  for (const file of untracked) {
    const buf = readFileSync(file)
    if (buf.includes(0)) continue // 널 바이트가 있으면 바이너리 — 깨진 문자열로 읽지 않고 건너뛴다
    buf
      .toString('utf8')
      .split('\n')
      .forEach((content, i) => added.push({ file, line: i + 1, content }))
  }
  return added
}

const patterns = loadPatterns()
const matchers = patterns.map((p) => [p, toMatcher(p)])
const addedLines = collectAddedLines()

const findings = []
for (const { file, line, content } of addedLines) {
  for (const [p, matches] of matchers) {
    if (matches(content)) {
      findings.push({ file, line, pattern: p })
    }
  }
}

if (findings.length > 0) {
  console.error(`슬롭 검사 실패: ${findings.length}건`)
  for (const f of findings.slice(0, 20)) {
    console.error(`  ${f.file}:${f.line} — "${f.pattern}"`)
  }
  if (findings.length > 20) console.error(`  ...외 ${findings.length - 20}건`)
  console.error('docs/service/writing/SLOP_DICTIONARY.md의 대체 표현을 참고해 고치세요.')
  process.exit(1)
}

console.log(`슬롭 검사 통과 (${patterns.length}개 패턴 대조)`)
process.exit(0)
