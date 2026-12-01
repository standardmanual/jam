import type { Metadata, Viewport } from 'next'
import { d } from '@/lib/i18n'
import IntroPlayer from '@/components/intro/IntroPlayer'

/**
 * 서비스 소개 인터랙티브 페이지 (티켓 20261130_1518, 상위 20261130_1514).
 *
 * `(main)` 그룹 밖의 공개 경로다. 탭바 레이아웃·인증 흐름을 타지 않고 `proxy.ts`의 `publicPaths`에 올라 있다.
 * Supabase·Strava·지도 API를 호출하지 않는다.
 */
export const metadata: Metadata = {
  title: d.intro.metaTitle,
  description: d.intro.metaDescription,
  // 공유 그림(og:image)은 같은 폴더의 opengraph-image 규약이 태그를 더하고, 트위터 카드도 그 그림을 쓴다
  openGraph: {
    type: 'website',
    title: d.intro.metaTitle,
    description: d.intro.metaDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: d.intro.metaTitle,
    description: d.intro.metaDescription,
  },
}

/** 무대가 검정이라 주소창·상태 막대 색도 검정이다(무대 바탕 토큰 `--intro-stage-background`의 값, 메타 태그는 토큰을 읽지 못해 값으로 둔다) */
export const viewport: Viewport = {
  themeColor: '#000000',
}

export default function IntroPage() {
  return <IntroPlayer />
}
