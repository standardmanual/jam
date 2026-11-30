#!/usr/bin/env node
// check-design-doc — jam-web/DESIGN.md와 스토리북 배경이 토큰 파일과 어긋나지 않게 거른다
// (티켓 20261130_1442, 상위 20261130_1441 «누락 원인»: 2026-11-29 바탕 변경 때 DESIGN.md가 빠졌다).
//
// 사용법
//   node scripts/check-design-doc.mjs            DESIGN.md 끝 생성 구간을 다시 쓴다
//   node scripts/check-design-doc.mjs --check    생성 구간이 낡았거나 아래 검사에 걸리면 종료 코드 1
//   node scripts/check-design-doc.mjs --stage    다시 쓰고 git add 한다 (pre-commit이 쓴다)
//   --root <dir>    시험용: 원천이 있는 저장소 루트
//
// 기계가 거르는 것
//   1. DESIGN.md 끝 생성 구간의 핵심 토큰 최종 값 표가 토큰 파일과 같은가
//   2. 손으로 쓴 부분에 hex 색 값이나 토큰 파일에 없는 `--이름`이 없는가
//   3. 스토리북 기본 배경이 --background 최종 값과 같고, 스토리가 지정한 배경 이름이 values에 있는가
// 사람이 확인할 것: DESIGN.md 산문의 규칙 서술, 스토리 이름·설명, UI 규칙 절.
//   목록은 docs/service/prd/ui-components/README.md 「UI 규칙」의 «토큰 변경 때 함께 고칠 곳»이 단일 원천이다.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { collect, parseDeclarations } from './gen-token-catalog.mjs'

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOC_REL = 'jam-web/DESIGN.md'
const PREVIEW_REL = 'jam-web/.storybook/preview.tsx'
const STORY_DIRS = ['jam-web/src', 'jam-web/design-system']
export const BEGIN = '<!-- BEGIN generated: check-design-doc -->'
export const END = '<!-- END generated: check-design-doc -->'

export const TARGETS = [
  '--background', '--page-bg', '--card-bg', '--surface', '--background-secondary', '--background-inverse',
  '--foreground-on-page', '--muted-on-page', '--border-on-page',
  '--foreground-on-surface', '--muted-on-surface', '--border-on-surface',
  '--action-on-page', '--action-on-surface', '--accent', '--font-family-base',
  '--rarity-common', '--rarity-rare', '--rarity-epic', '--rarity-mystic',
  '--jam-red', '--jam-yellow', '--jam-green', '--jam-purple', '--jam-blue',
]

// 서비스 층 토큰 파일(gen-token-catalog의 SOURCES와 같은 순서). collect() 행에는 정의 파일이 없어 여기서 찾는다.
const DEF_FILES = [
  'jam-web/design-system/tokens/primitive.css',
  'jam-web/src/app/jam-theme.css',
  'jam-web/design-system/tokens/semantic.css',
  'jam-web/design-system/tokens/component.css',
]
function defFileOf(root, name) {
  for (const f of DEF_FILES) {
    const css = readIf(path.join(root, f))
    if (css !== null && parseDeclarations(css).some((d) => d.name === name && d.stack.length > 0)) return f
  }
  return ''
}

const tableCell = (s) => s.replace(/\|/g, '\\|')

/** 생성 구간 본문(표)을 만든다. 없는 대상 토큰은 missing에 모은다. */
export function renderTable(rows, root) {
  const svc = rows.filter((r) => r.layer !== 'admin')
  const missing = []
  const lines = ['| 토큰 | 최종 값 | 정의 파일 |', '|---|---|---|']
  for (const name of TARGETS) {
    const r = svc.find((x) => x.name === name)
    if (!r) {
      missing.push(name)
      continue
    }
    lines.push(`| \`${name}\` | \`${tableCell(r.final)}\` | \`${defFileOf(root, name)}\` |`)
  }
  return { table: lines.join('\n'), missing }
}

/** frontmatter와 생성 구간을 뺀 손으로 쓴 부분 */
export function handWritten(text) {
  let t = text.replace(/^---\n[\s\S]*?\n---\n/, '')
  const b = t.indexOf(BEGIN)
  const e = t.indexOf(END)
  if (b >= 0 && e > b) t = t.slice(0, b) + t.slice(e + END.length)
  return t
}

export function checkProse(text, allNames) {
  const errs = []
  const lines = handWritten(text).split('\n')
  lines.forEach((line) => {
    if (/(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/.test(line)) {
      errs.push(`DESIGN.md 서술에는 값을 적지 않는다(CLAUDE.md 규칙 5). 값은 생성 구간이 보여 준다: «${line.trim().slice(0, 60)}»`)
    }
    for (const m of line.matchAll(/`(--[a-z0-9-]+)/g)) {
      const n = m[1]
      const ok = n.endsWith('-') ? allNames.some((x) => x.startsWith(n)) : allNames.includes(n)
      if (!ok) errs.push(`DESIGN.md에 토큰 파일에 없는 이름 ${n}이 있습니다: «${line.trim().slice(0, 60)}»`)
    }
  })
  return errs
}

function readIf(file) {
  return existsSync(file) ? readFileSync(file, 'utf8') : null
}

function walkStories(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walkStories(p, out)
    else if (e.name.endsWith('.stories.tsx')) out.push(p)
  }
  return out
}

export function checkStorybook(root, rows) {
  const errs = []
  const preview = readIf(path.join(root, PREVIEW_REL))
  if (preview === null) return [`${PREVIEW_REL}가 없습니다.`]
  const block = preview.match(/values\s*:\s*\[([\s\S]*?)\]/)
  const entries = [...(block?.[1] ?? '').matchAll(/name\s*:\s*['"]([^'"]+)['"]\s*,\s*value\s*:\s*['"]([^'"]+)['"]/g)].map((m) => ({ name: m[1], value: m[2] }))
  const names = entries.map((e) => e.name)
  const bg = entries.find((e) => e.name === 'background')
  const token = rows.find((r) => r.layer !== 'admin' && r.name === '--background')
  if (!bg) errs.push(`${PREVIEW_REL}의 backgrounds.values에 name: 'background' 항목이 없습니다.`)
  else if (!token) errs.push('토큰 파일에 --background가 없습니다.')
  else if (bg.value.toLowerCase() !== token.final.toLowerCase()) {
    errs.push(`스토리북 기본 배경이 --background와 다릅니다(스토리북은 CSS 변수를 못 읽어 값을 직접 적는다): 스토리북 ${bg.value} ↔ --background ${token.final}`)
  }
  for (const d of STORY_DIRS) {
    for (const f of walkStories(path.join(root, d))) {
      const m = readFileSync(f, 'utf8').matchAll(/backgrounds\s*:\s*\{\s*default\s*:\s*['"]([^'"]+)['"]/g)
      for (const x of m) {
        if (!names.includes(x[1])) errs.push(`${path.relative(root, f)}: 스토리북 values에 없는 배경 이름 '${x[1]}'`)
      }
    }
  }
  return errs
}

/** 기대 문서 본문을 만든다. 구간이 없으면 끝에 붙인다. */
export function buildDoc(text, table) {
  const block = `${BEGIN}\n${table}\n${END}`
  const b = text.indexOf(BEGIN)
  const e = text.indexOf(END)
  if (b >= 0 && e > b) return text.slice(0, b) + block + text.slice(e + END.length)
  return `${text.replace(/\s*$/, '')}\n\n${block}\n`
}

function parseArgs(argv) {
  const o = { check: false, stage: false, root: REPO_ROOT }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--check') o.check = true
    else if (argv[i] === '--stage') o.stage = true
    else if (argv[i] === '--root') o.root = path.resolve(argv[++i])
  }
  return o
}

export function main(argv = process.argv.slice(2)) {
  const o = parseArgs(argv)
  const docPath = path.join(o.root, DOC_REL)
  const cur = readIf(docPath)
  if (cur === null) {
    console.error(`design-doc: ${DOC_REL}가 없습니다.`)
    return 1
  }
  const rows = collect(o.root)
  const { table, missing } = renderTable(rows, o.root)
  const errs = []
  if (missing.length) errs.push(`생성 구간 대상 토큰이 토큰 파일에 없습니다: ${missing.join(', ')}. 대상 목록에서 빼거나 토큰을 되살리세요.`)
  const next = buildDoc(cur, table)
  if (o.check && next !== cur) errs.push('DESIGN.md 생성 구간이 낡았습니다. `node scripts/check-design-doc.mjs`를 실행해 다시 쓰세요.')
  errs.push(...checkProse(next, rows.map((r) => r.name)))
  errs.push(...checkStorybook(o.root, rows))

  if (!o.check && !missing.length && next !== cur) writeFileSync(docPath, next)
  if (errs.length) {
    for (const e of errs) console.error(`design-doc: ${e}`)
    return 1
  }
  if (o.check) {
    console.log('design-doc 통과')
    return 0
  }
  console.log(`design-doc: ${DOC_REL}를 ${next === cur ? '그대로 두었습니다' : '다시 썼습니다'}.`)
  if (o.stage) {
    try {
      execFileSync('git', ['add', '--', docPath], { cwd: o.root, stdio: 'inherit' })
    } catch {
      console.error('design-doc: git add에 실패했습니다.')
      return 1
    }
  }
  return 0
}

const canon = (p) => {
  try {
    return realpathSync(p)
  } catch {
    return path.resolve(p)
  }
}
if (process.argv[1] && canon(process.argv[1]) === canon(fileURLToPath(import.meta.url))) {
  process.exit(main())
}
