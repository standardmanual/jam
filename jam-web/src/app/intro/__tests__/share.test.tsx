/**
 * /intro 링크 공유 미리보기 (티켓 20261201_1257)
 * 실행: cd jam-web && npx vitest run src/app/intro/__tests__/share.test.tsx
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { metadata } from '../page'
import Image, { alt, contentType, size } from '../opengraph-image'
import { SHARE_CAPTURES, captureDataUri } from '@/lib/introShare/shareAssets'

describe('/intro 공유 메타데이터', () => {
  it('Open Graph 제목·설명·종류와 트위터 큰 카드를 선언한다', () => {
    expect(metadata.openGraph).toMatchObject({ type: 'website', title: d.intro.metaTitle, description: d.intro.metaDescription })
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' })
  })
})

describe('/intro 공유 그림', () => {
  it('크기는 1200×630 PNG이고 설명 글이 있다', () => {
    expect(size).toEqual({ width: 1200, height: 630 })
    expect(contentType).toBe('image/png')
    expect(alt.length).toBeGreaterThan(0)
  })

  it('쓰는 캡처 파일이 저장소에 있다(없으면 빌드가 실패해야 한다)', () => {
    for (const file of SHARE_CAPTURES) expect(existsSync(join(process.cwd(), 'public', 'intro', 'captures', file)), file).toBe(true)
  })

  it('캡처 webp를 PNG data URI로 바꾼다', async () => {
    expect(await captureDataUri(SHARE_CAPTURES[0])).toMatch(/^data:image\/png;base64,/)
  })

  it('실제로 1200×630 PNG를 렌더한다', async () => {
    const res = await Image()
    const meta = await sharp(Buffer.from(await res.arrayBuffer())).metadata()
    expect([meta.format, meta.width, meta.height]).toEqual(['png', 1200, 630])
  }, 30000)
})
