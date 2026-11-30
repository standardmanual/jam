// check-design-doc 시험 (티켓 20261130_1442). 임시 폴더에 최소 토큰·DESIGN.md·preview.tsx를 만들어 --root로 돌린다.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { TARGETS, main } from './check-design-doc.mjs'

const TOK = 'jam-web/design-system/tokens/semantic.css'
const DOC = 'jam-web/DESIGN.md'
const PREVIEW = 'jam-web/.storybook/preview.tsx'

function tokenCss(bg = '#262626') {
  const lines = TARGETS.map((n) => `  ${n}: ${n === '--background' ? bg : '#111111'};`)
  return `:root {\n${lines.join('\n')}\n}\n`
}
const previewTsx = (v = '#262626') =>
  `export default { parameters: { backgrounds: { default: 'background', values: [\n { name: 'background', value: '${v}' },\n] } } }\n`

const write = (root, rel, text) => {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true })
  writeFileSync(path.join(root, rel), text)
}

function run(root, args) {
  const errs = []
  const orig = console.error
  const origLog = console.log
  console.error = (m) => errs.push(String(m))
  console.log = () => {}
  try {
    return { code: main([...args, '--root', root]), errs }
  } finally {
    console.error = orig
    console.log = origLog
  }
}

/** 최소 저장소를 만들고 생성 구간까지 채운 상태로 돌려준다. */
function fresh() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'dd-'))
  write(root, TOK, tokenCss())
  write(root, PREVIEW, previewTsx())
  write(root, DOC, '---\nname: t\n---\n\n# 제목\n\n본문\n')
  assert.equal(run(root, []).code, 0)
  return root
}

test('통과', () => {
  assert.equal(run(fresh(), ['--check']).code, 0)
})

test('생성 구간이 낡으면 실패', () => {
  const root = fresh()
  write(root, TOK, tokenCss('#333333'))
  write(root, PREVIEW, previewTsx('#333333'))
  const r = run(root, ['--check'])
  assert.equal(r.code, 1)
  assert.match(r.errs.join('\n'), /생성 구간이 낡았/)
})

test('서술의 hex 값은 실패', () => {
  const root = fresh()
  const p = path.join(root, DOC)
  writeFileSync(p, readFileSync(p, 'utf8').replace('본문', '본문 #123456'))
  const r = run(root, ['--check'])
  assert.equal(r.code, 1)
  assert.match(r.errs.join('\n'), /값을 적지 않는다/)
})

test('없는 토큰 이름은 실패', () => {
  const root = fresh()
  const p = path.join(root, DOC)
  writeFileSync(p, readFileSync(p, 'utf8').replace('본문', '`--없는-토큰`을 쓴다').replace('--없는-토큰', '--missing-token'))
  const r = run(root, ['--check'])
  assert.equal(r.code, 1)
  assert.match(r.errs.join('\n'), /--missing-token/)
})

test('묶음 표기는 접두 토큰이 있으면 통과', () => {
  const root = fresh()
  const p = path.join(root, DOC)
  writeFileSync(p, readFileSync(p, 'utf8').replace('본문', '`--jam-*`와 `--rarity-*`를 쓴다'))
  assert.equal(run(root, ['--check']).code, 0)
})

test('스토리북 배경이 다르면 실패', () => {
  const root = fresh()
  write(root, PREVIEW, previewTsx('#f1f0eb'))
  const r = run(root, ['--check'])
  assert.equal(r.code, 1)
  assert.match(r.errs.join('\n'), /스토리북 기본 배경이 --background와 다릅니다/)
})

test('스토리의 없는 배경 이름은 실패', () => {
  const root = fresh()
  write(root, 'jam-web/src/a.stories.tsx', "export const A = { parameters: { backgrounds: { default: 'dark' } } }\n")
  const r = run(root, ['--check'])
  assert.equal(r.code, 1)
  assert.match(r.errs.join('\n'), /없는 배경 이름 'dark'/)
})
