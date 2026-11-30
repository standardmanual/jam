#!/usr/bin/env node
/**
 * /intro 화면 캡처 (티켓 20261130_2329 C-1)
 *
 * 실행(카리나): 먼저 jam-web에서 `npm run dev`로 개발 서버를 켠 뒤
 *   node jam-web/scripts/intro-capture/capture.mjs [--base http://localhost:3000] [--only today,mission-default]
 * 입력: scripts/intro-capture/targets.json (화면·단계 목록)
 * 출력: jam-web/public/intro/captures/{id}.webp (폭 390, 배율 3)
 *
 * - 숨은 경로 /dev-sample/intro-capture/{screen}을 연다. 화면 상태 중 컴포넌트 안 상태(눌림)는 targets.json의 steps(클릭)로 만든다.
 * - /api/** 요청은 모두 끊고, 한 건이라도 나가거나 콘솔 오류가 있으면 실패로 끝낸다(동작 막기의 이중 방어).
 * - reducedMotion=reduce, 웹폰트 로드와 네트워크 안정 뒤에 찍는다.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const here = path.dirname(fileURLToPath(import.meta.url))
const webRoot = path.join(here, '..', '..')

function parseArgs(argv) {
  const out = { base: 'http://localhost:3000', only: null }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base') out.base = argv[++i]
    else if (argv[i] === '--only') out.only = new Set(argv[++i].split(','))
  }
  return out
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const config = JSON.parse(fs.readFileSync(path.join(here, 'targets.json'), 'utf8'))
  const outDir = path.join(webRoot, config.outputDir)
  fs.mkdirSync(outDir, { recursive: true })

  const browser = await chromium.launch()
  const failures = []
  try {
    const context = await browser.newContext({
      viewport: { width: config.viewport.width, height: config.viewport.height },
      deviceScaleFactor: config.viewport.deviceScaleFactor,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const blockedApi = []
    await context.route('**/api/**', (route) => {
      blockedApi.push(route.request().url())
      return route.abort()
    })

    for (const target of config.targets) {
      if (args.only && !args.only.has(target.id)) continue
      const page = await context.newPage()
      const consoleErrors = []
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
      })
      page.on('pageerror', (err) => consoleErrors.push(String(err)))
      const apiBefore = blockedApi.length

      await page.goto(`${args.base}/dev-sample/intro-capture/${target.screen}`, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      for (const step of target.steps ?? []) {
        await page.click(step.click)
        if (step.waitFor) await page.waitForSelector(step.waitFor)
      }
      // 진입 연출이 끝나고 정착한 화면을 잡는다.
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(800)

      const file = path.join(outDir, `${target.id}.${config.format}`)
      if (config.format === 'webp') {
        // Playwright는 webp 직접 저장을 못 해 png로 찍어 sharp로 바꾼다.
        const sharp = (await import('sharp')).default
        const png = await page.screenshot({ type: 'png' })
        await sharp(png).webp({ quality: config.quality }).toFile(file)
      } else {
        await page.screenshot({ path: file, type: 'png' })
      }
      const kb = Math.round(fs.statSync(file).size / 1024)
      console.log(`저장: ${path.relative(webRoot, file)} (${kb}KB)`)

      const apiCalls = blockedApi.slice(apiBefore)
      if (apiCalls.length > 0) failures.push(`${target.id}: /api 요청 ${apiCalls.length}건 (${apiCalls.join(', ')})`)
      if (consoleErrors.length > 0) failures.push(`${target.id}: 콘솔 오류 ${consoleErrors.length}건 (${consoleErrors[0]})`)
      await page.close()
    }
  } finally {
    await browser.close()
  }

  if (failures.length > 0) {
    console.error('캡처는 저장했지만 아래 문제가 있어요. 이미지를 쓰지 말고 원인을 확인해 주세요.')
    for (const f of failures) console.error(`- ${f}`)
    process.exit(1)
  }
  console.log('완료: /api 요청 0건, 콘솔 오류 0건')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
