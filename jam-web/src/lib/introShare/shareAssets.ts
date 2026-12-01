import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

/**
 * /intro 공유 그림 재료 (티켓 20261201_1257). 같은 출처 정적 파일만 읽는다(외부 요청 없음).
 * satori(ImageResponse)가 webp를 풀지 못하므로 캡처는 sharp로 PNG data URI로 바꿔 쓴다. 파일이 없으면 던진다(빌드가 실패한다).
 */

/** 공유 그림 크기 */
export const SHARE_SIZE = { width: 1200, height: 630 } as const
/** 토큰 값 복제: 바탕은 `--intro-stage-background`, 글자는 `--foreground-on-page`의 값이다(코드 렌더라 CSS 토큰을 읽지 못한다) */
export const SHARE_BACKGROUND = '#000000'
export const SHARE_FOREGROUND = '#ffffff'
/** 그림에 놓는 실제 화면 캡처(왼쪽부터). 기기 틀 없이 두 장만 쓴다 */
export const SHARE_CAPTURES = ['today.webp', 'badges-collection.webp'] as const
/** 캡처를 그림에 놓을 때 줄이는 폭(px). 화면에 놓이는 폭의 2배쯤이라 또렷하다 */
export const SHARE_CAPTURE_PIXEL_WIDTH = 640

const publicPath = (...parts: string[]) => join(process.cwd(), 'public', ...parts)

export async function captureDataUri(file: string): Promise<string> {
  const png = await sharp(await readFile(publicPath('intro', 'captures', file)))
    .resize({ width: SHARE_CAPTURE_PIXEL_WIDTH })
    .png()
    .toBuffer()
  return `data:image/png;base64,${png.toString('base64')}`
}

export async function logoDataUri(): Promise<string> {
  return `data:image/png;base64,${(await readFile(publicPath('jam-logo-white.png'))).toString('base64')}`
}

/** 한글 글자꼴. 기본 글자꼴에는 한글이 없어 저장소 안 Pretendard를 읽는다 */
export const loadShareFont = () => readFile(join(process.cwd(), 'scripts', 'badge-image-gen', 'fonts', 'Pretendard-Bold.ttf'))
