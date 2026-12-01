#!/usr/bin/env node
/**
 * /intro 화면 캡처 (티켓 20261130_2329 C-1, 20261201_0030 C-2, 20261201_1718 C-6)
 *
 * 실행(카리나): 먼저 jam-web에서 `npm run dev`로 개발 서버를 켠 뒤, 다른 터미널의 jam-web에서
 *   node scripts/intro-capture/capture.mjs --channel chrome [--base http://localhost:3000] [--only today,badges-activity] [--no-mini]
 *   (--channel: 설치된 브라우저로 돌린다. chrome·msedge. 생략하면 Playwright가 받은 chromium을 쓴다)
 *   (--no-mini: 미니 모드를 끄고 원본 화면 그대로 찍는다. 기본은 미니 모드다)
 *   (--help: 이 도움말)
 * 입력: scripts/intro-capture/targets.json (화면·단계·요소 상자 목록)
 * 출력: jam-web/public/intro/captures/{id}.webp (폭 390, 배율 3)와 targets.meta.json(이미지 크기와 요소 상자, 이미지 픽셀 기준).
 *       --only로 일부만 돌리면 meta는 그 id의 항목만 바꾸고 나머지는 그대로 둔다. 결과 파일을 커밋한다.
 *
 * - 미니 모드(기본, 티켓 20261201_1850 C-7): 주소에 mini=1을 붙여, 화면이 그려진 뒤 글자를 막대로·배지 그림을 작게 바꾸는 변환(src/lib/introCapture/CaptureMini.tsx)을 켠다.
 *   변환이 끝나면 <html data-mini-ready>가 붙고, 화면이 바뀌면(눌림 단계 등) 지워졌다가 다시 붙는다. 이 표식이 있을 때만 요소 상자를 재고 찍는다.
 *   유지 글자(button·tab·h1·h2·header·nav·.jam-tabbar)는 그대로라 button:has-text(...) 선택자는 그대로 맞는다. 막대로 바뀐 글자도 textContent는 같다.
 * - 숨은 경로 /dev-sample/intro-capture/{screen}을 연다. 화면 상태 중 컴포넌트 안 상태(눌림)는 targets.json의 steps(클릭)로 만든다.
 * - /api/** 요청은 모두 끊고, 한 건이라도 나가거나 콘솔 오류가 있으면 실패로 끝낸다(동작 막기의 이중 방어).
 *   체크인 지도의 마커·장소는 화면 안에서 고정 응답(src/lib/introCapture/apiFixtures.ts)이 채우므로 네트워크로 나가지 않는다.
 * - "fakeMap": true 대상(체크인 지도 7장)은 네이버 지도 스크립트 대신 제공받은 이미지(public/intro/map/base.webp)를 까는 대체 모듈이 지도를 그린다
 *   (src/lib/introCapture/fakeNaverMaps.ts, 티켓 20261201_1718). 이 대상은 개발 서버 밖으로 나가는 요청이 한 건이라도 있으면 실패로 끝낸다.
 *   waitFor에 대체 지도 «준비됨» 표식(data-fake-map-ready, 이미지 decode 뒤에 붙는다)이 들어 있어, 로딩 중인 지도는 찍지 않는다.
 *   유저 위치는 브라우저가 아니라 화면 안의 대체 위치 조회가 돌려준다(장면마다 다르다).
 * - Next.js 개발 표시(왼쪽 아래 «N» 원)는 찍기 전에 숨긴다(next.config는 바꾸지 않는다).
 * - 단계의 "press": "ArrowRight"는 키보드 키를 누른다(획득 연출이 시작 카드 번호를 받지 않아, 카드 넘기기를 방향키로 만든다. 티켓 20261201_1443).
 * - 눌림 단계에 scrollAboveTabBar가 있으면 waitFor 요소가 하단 탭바 위로 다 보이게 스크롤하고, 가려지면 실패로 끝낸다.
 * - "fullPage": true 대상은 화면 아래까지 이어진 긴 캡처를 찍는다(⑦ 투데이·⑩ 미션 목록의 위로 넘기는 연출용).
 * - waitFor는 선택자 하나 또는 선택자 목록(모두 나타날 때까지 기다린다)이다.
 * - "boxes": { 대상이름: 선택자 }는 손가락 점·확대 중심이 놓일 요소의 경계 상자를 meta에 기록한다(손으로 좌표를 맞추지 않는다).
 *   선택자에 맞는 요소가 없으면 실패로 끝낸다.
 * - reducedMotion=reduce, 웹폰트 로드와 네트워크 안정 뒤에 찍는다.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const here = path.dirname(fileURLToPath(import.meta.url))
const webRoot = path.join(here, '..', '..')

const HELP = `사용법: node scripts/intro-capture/capture.mjs --channel chrome [--base http://localhost:3000] [--only today,badges-activity]
  --channel  설치된 브라우저로 돌린다(chrome, msedge). 생략하면 Playwright가 받은 chromium을 쓴다
  --base     개발 서버 주소(기본 http://localhost:3000)
  --only     쉼표로 이은 id만 캡처한다(targets.json의 id)
  --no-mini  미니 모드를 끄고 원본 화면 그대로 찍는다(기본은 미니 모드)
  --help     이 도움말`

function parseArgs(argv) {
  const out = { base: 'http://localhost:3000', only: null, channel: null, help: false, mini: true }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base') out.base = argv[++i]
    else if (argv[i] === '--only') out.only = new Set(argv[++i].split(','))
    else if (argv[i] === '--channel') out.channel = argv[++i]
    else if (argv[i] === '--no-mini') out.mini = false
    else if (argv[i] === '--help' || argv[i] === '-h') out.help = true
  }
  return out
}

// Next.js 개발 표시 요소(nextjs-portal 등)를 숨기는 CSS. 개발 서버에서만 생기고 프로덕션 빌드에는 없다.
const HIDE_DEV_INDICATOR_CSS = `
  nextjs-portal, [data-nextjs-toast], [data-nextjs-dev-tools-button], [data-next-badge-root], #__next-build-watcher { display: none !important; }
`

/** 미니 변환이 끝났다는 표식(<html data-mini-ready>)을 기다린다. 화면이 바뀐 직후에는 표식이 지워지는 데 한 박자가 걸려 먼저 잠깐 쉰다 */
async function waitMiniReady(page) {
  await page.waitForTimeout(150)
  await page.waitForSelector('html[data-mini-ready]', { timeout: 30000 })
}

/** selector(Playwright 문법) 요소의 아래면이 하단 탭바(.jam-tabbar) 위쪽에 margin만큼 떨어지게 스크롤한다. 끝내 가려지면 오류를 던진다. */
async function scrollAboveTabBar(page, selector, margin = 16) {
  const el = page.locator(selector).first()
  const barTop = async () => (await page.locator('.jam-tabbar').first().boundingBox()).y
  const elBottom = async () => {
    const box = await el.boundingBox()
    return box.y + box.height
  }
  const overlap = (await elBottom()) - ((await barTop()) - margin)
  if (overlap > 0) await page.evaluate((dy) => window.scrollBy(0, dy), overlap)
  await page.waitForTimeout(300)
  if ((await elBottom()) > (await barTop())) throw new Error(`${selector} 요소가 하단 탭바에 가려졌어요`)
}

/** 선택자별 요소 경계 상자를 이미지 픽셀(CSS px × 배율) 기준으로 잰다. fullPage면 문서 기준, 아니면 화면 기준이다. */
async function measureBoxes(page, boxes, scale, fullPage) {
  const out = {}
  for (const [name, selector] of Object.entries(boxes ?? {})) {
    const locator = page.locator(selector).first()
    if ((await locator.count()) === 0) throw new Error(`${name}: 선택자에 맞는 요소가 없어요 (${selector})`)
    const rect = await locator.evaluate((el, withScroll) => {
      const r = el.getBoundingClientRect()
      return { x: r.left + (withScroll ? window.scrollX : 0), y: r.top + (withScroll ? window.scrollY : 0), w: r.width, h: r.height }
    }, fullPage)
    out[name] = { x: Math.round(rect.x * scale), y: Math.round(rect.y * scale), w: Math.round(rect.w * scale), h: Math.round(rect.h * scale) }
  }
  return out
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    console.log(HELP)
    return
  }
  const config = JSON.parse(fs.readFileSync(path.join(here, 'targets.json'), 'utf8'))
  const outDir = path.join(webRoot, config.outputDir)
  fs.mkdirSync(outDir, { recursive: true })
  const metaPath = path.join(outDir, config.metaFile)
  const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : { version: 1, images: {} }
  meta.version = 1
  meta.images ??= {}
  const scale = config.viewport.deviceScaleFactor

  const browser = await chromium.launch(args.channel ? { channel: args.channel } : {})
  const failures = []
  try {
    const context = await browser.newContext({
      viewport: { width: config.viewport.width, height: config.viewport.height },
      deviceScaleFactor: scale,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      geolocation: config.geolocation,
      permissions: ['geolocation'],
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
      // 지도 대체 장면은 개발 서버 밖으로 나가는 요청이 없어야 한다(data·blob 주소는 네트워크가 아니다)
      const externalRequests = []
      if (target.fakeMap) {
        const baseOrigin = new URL(args.base).origin
        // 서비스 `globals.css`가 원래 불러 오는 글꼴(Noto Sans KR)은 지도·API 호출이 아니므로 허용한다. 그 밖의 외부 주소(지도 서버 등)는 실패다
        const fontHosts = new Set(['fonts.googleapis.com', 'fonts.gstatic.com'])
        page.on('request', (req) => {
          const url = req.url()
          if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) return
          const { origin, hostname } = new URL(url)
          if (origin !== baseOrigin && !fontHosts.has(hostname)) externalRequests.push(url)
        })
      }

      try {
        const url = `${args.base}/dev-sample/intro-capture/${target.screen}`
        await page.goto(args.mini ? `${url}${target.screen.includes('?') ? '&' : '?'}mini=1` : url, { waitUntil: 'networkidle' })
        await page.addStyleTag({ content: HIDE_DEV_INDICATOR_CSS })
        await page.evaluate(() => document.fonts.ready)
        for (const selector of [target.waitFor ?? []].flat()) await page.waitForSelector(selector, { timeout: 30000 })
        if (args.mini) await waitMiniReady(page)
        for (const step of target.steps ?? []) {
          if (step.click) await page.click(step.click)
          if (step.press) await page.keyboard.press(step.press)
          if (step.waitFor) await page.waitForSelector(step.waitFor)
          if (step.scrollAboveTabBar) await scrollAboveTabBar(page, step.scrollAboveTabBar)
          if (args.mini) await waitMiniReady(page)
        }
        // 진입 연출이 끝나고 정착한 화면을 잡는다.
        await page.waitForLoadState('networkidle')
        await page.waitForTimeout(target.settleMs ?? 800)
        if (args.mini) await waitMiniReady(page)

        const fullPage = target.fullPage === true
        const boxes = await measureBoxes(page, target.boxes, scale, fullPage)

        const file = path.join(outDir, `${target.id}.${config.format}`)
        const sharp = (await import('sharp')).default
        // Playwright는 webp 직접 저장을 못 해 png로 찍어 sharp로 바꾼다.
        const shot = await page.screenshot({ type: 'png', fullPage })
        // 긴 캡처는 푸터(약관 링크·큰 로고) 위에서 자른다. 연출이 끝까지 넘겨도 푸터가 보이지 않게 한다.
        const footerTop = fullPage ? await page.evaluate(() => { const f = document.querySelector('footer'); return f ? f.getBoundingClientRect().top + window.scrollY : null }) : null
        const full = await sharp(shot).metadata()
        const cut = footerTop ? Math.min(full.height, Math.round(footerTop * scale)) : null
        const png = cut ? await sharp(shot).extract({ left: 0, top: 0, width: full.width, height: cut }).png().toBuffer() : shot
        const info = await sharp(png).metadata()
        if (config.format === 'webp') await sharp(png).webp({ quality: config.quality }).toFile(file)
        else fs.writeFileSync(file, png)
        const kb = Math.round(fs.statSync(file).size / 1024)
        console.log(`저장: ${path.relative(webRoot, file)} (${kb}KB, ${info.width}x${info.height})`)
        if (target.meta !== false) meta.images[target.id] = { width: info.width, height: info.height, targets: boxes }
      } catch (err) {
        failures.push(`${target.id}: ${err instanceof Error ? err.message : String(err)}`)
      }

      const apiCalls = blockedApi.slice(apiBefore)
      if (apiCalls.length > 0) failures.push(`${target.id}: /api 요청 ${apiCalls.length}건 (${apiCalls.join(', ')})`)
      if (externalRequests.length > 0) failures.push(`${target.id}: 외부 주소 요청 ${externalRequests.length}건 (${externalRequests.join(', ')})`)
      if (consoleErrors.length > 0) failures.push(`${target.id}: 콘솔 오류 ${consoleErrors.length}건 (${consoleErrors[0]})`)
      await page.close()
    }
  } finally {
    await browser.close()
  }

  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n')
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
