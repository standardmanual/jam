import { ImageResponse } from 'next/og'
import { d } from '@/lib/i18n'
import {
  SHARE_BACKGROUND,
  SHARE_CAPTURES,
  SHARE_FOREGROUND,
  SHARE_SIZE,
  captureDataUri,
  loadShareFont,
  logoDataUri,
} from '@/lib/introShare/shareAssets'

/**
 * /intro 링크 공유 그림 (티켓 20261201_1257). 실제 화면 캡처 두 장(기기 틀 없이 모서리만 둥글게)을 오른쪽에 크게 놓고,
 * 왼쪽에 로고와 한 줄 문구만 둔다. 빌드 때 한 번 만들어지는 정적 그림이라 같은 출처 파일만 읽는다.
 * 트위터 카드도 이 그림을 쓴다(별도 twitter-image 없음).
 */
export const alt = d.intro.share.imageAlt
export const size = SHARE_SIZE
export const contentType = 'image/png'

const PHONE_WIDTH = 300
const PHONE_HEIGHT = Math.round((PHONE_WIDTH * 2532) / 1170)

export default async function Image() {
  const [logo, font, ...captures] = await Promise.all([logoDataUri(), loadShareFont(), ...SHARE_CAPTURES.map(captureDataUri)])
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: SHARE_BACKGROUND, color: SHARE_FOREGROUND, fontFamily: 'Pretendard' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 560, paddingLeft: 80 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 사유: ImageResponse 안에서는 next/image를 쓸 수 없다 */}
          <img src={logo} alt="" width={180} height={60} style={{ marginBottom: 40 }} />
          <div style={{ fontSize: 56, lineHeight: 1.3, wordBreak: 'keep-all' }}>{d.intro.share.imageLine}</div>
        </div>
        <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
          {captures.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- 사유: ImageResponse 안에서는 next/image를 쓸 수 없다
            <img
              key={SHARE_CAPTURES[i]}
              src={src}
              alt=""
              width={PHONE_WIDTH}
              height={PHONE_HEIGHT}
              style={{ position: 'absolute', left: i * (PHONE_WIDTH + 24), top: i === 0 ? 48 : 120, borderRadius: 32 }}
            />
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: 'Pretendard', data: font, style: 'normal', weight: 700 }] },
  )
}
