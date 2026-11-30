import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { INTRO_CAPTURE_PATH, isIntroCaptureOpen } from '@/lib/introCapture/access'
import { hasAdminAccess, isOpsInboxTokenRequest, isValidAdminReadToken } from '@/lib/admin/auth'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  // 환경변수 미설정 시 인증 없이 통과 (개발/Preview 환경 안전 처리)
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Supabase 응답 지연/네트워크 오류 시 프록시 자체가 크래시하지 않도록 방어
  let user: { id: string; email?: string | null } | null = null
  try {
    const { data } = await supabase.auth.getUser()
    user = data.user
  } catch (err) {
    console.error('[proxy] supabase.auth.getUser() 실패:', err)
    return supabaseResponse
  }

  const { pathname } = request.nextUrl

  // 공개 경로 (세션 인증 불필요)
  // '/spike'는 검증용 스파이크 프로토타입 전용 경로 — 로그인 없이 접근 가능해야 한다
  // (20260819_001, staging 전용, main 머지 대상 아님)
  //
  // '/api/cron'은 **세션이 아니라 CRON_SECRET Bearer 토큰으로 인증**한다(각 라우트가 자체 검사).
  // Vercel cron 호출에는 Supabase 세션 쿠키가 없으므로, 여기서 걸러내면 요청이 라우트 핸들러에
  // 닿지 못하고 307로 리다이렉트된다 — cron이 조용히 실행되지 않는다(20260825_003).
  // 보안이 약해지는 게 아니라, 인증 주체가 미들웨어가 아니라 라우트라는 뜻이다.
  //
  // '/terms'(서비스 이용약관, 티켓 20261130_0018)도 같은 `(legal)` 그룹이라 공개한다.
  // '/privacy'·'/location-terms'는 법정 공개 문서라 로그인 전에도 읽을 수 있어야 한다
  // (개인정보 보호법 제30조제2항, 티켓 20260929_1400). 두 페이지는 인증 호출이 없는 `(legal)` 그룹이다.
  // '/probability'(확률 안내)도 같은 `(legal)` 그룹이고 로그인하지 않은 사람도 읽을 수 있어야 해서 공개한다
  // (운영 로직 18.3절, 티켓 20261021_1250).
  // '/intro'(서비스 소개 인터랙티브 페이지, 티켓 20261130_1518)는 로그인 없이 열린다. 인증·DB·Strava 호출이 없는 표시 전용 페이지다.
  const publicPaths = [
    '/login',
    '/auth/callback',
    '/forbidden',
    '/api/dev-login',
    '/spike',
    '/api/cron',
    '/terms',
    '/privacy',
    '/location-terms',
    '/probability',
    '/intro',
    // '/dev-sample/intro-capture'(티켓 20261130_2329)는 /intro 캡처용 숨은 경로다. 데이터를 읽거나 쓰지 않는다. 프로덕션에서는 목록에 넣지 않고 페이지도 404다.
    ...(isIntroCaptureOpen() ? [INTRO_CAPTURE_PATH] : []),
  ]
  const isPublicPath = publicPaths.some((p) => pathname === p || pathname.startsWith(p + '/'))

  // 어드민 자동화 읽기 토큰 (티켓 20260918_1149): GET /api/admin/* + 유효 토큰이면 로그인
  // 리다이렉트를 건너뛴다. 최종 인증은 각 라우트의 requireAdminRead(req)가 다시 검사한다
  // (여기서 통과시켜도 라우트가 한 번 더 확인하는 defense-in-depth).
  const isAdminReadTokenRequest =
    request.method === 'GET' &&
    pathname.startsWith('/api/admin/') &&
    isValidAdminReadToken(request.headers.get('x-admin-read-token'))

  // 운영 묶음 제출 경로의 토큰 쓰기 예외 (티켓 20260930_1816): 메서드·경로가 상수와 **정확히 일치**하고
  // 토큰이 맞을 때만 로그인 리다이렉트를 건너뛴다. 접두사(`/api/admin/`)로 열지 않는다 — 그러면 어드민
  // 쓰기 전체가 토큰으로 열린다. 최종 인증은 라우트의 requireOpsInboxSubmit(req)가 같은 함수로 다시 검사한다.
  const isOpsInboxSubmitTokenRequest = isOpsInboxTokenRequest(
    request.method,
    pathname,
    request.headers.get('x-admin-read-token')
  )

  if (!user && !isPublicPath && !isAdminReadTokenRequest && !isOpsInboxSubmitTokenRequest) {
    // STAGING_MODE: 미인증 유저를 /login 대신 /api/dev-login으로 자동 진입
    // (staging 환경에서는 로그인 화면 없이 테스트 계정으로 바로 진입)
    const isStagingMode = process.env.STAGING_MODE === 'true'
    const url = request.nextUrl.clone()
    url.pathname = isStagingMode ? '/api/dev-login' : '/login'
    return NextResponse.redirect(url)
  }

  if (user && pathname === '/login') {
    // 인증된 유저가 /login 접근 시 → / 로 리다이렉트
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  // 어드민 경로 보호: ADMIN_EMAILS 화이트리스트 OR users.is_admin 컬럼 (20260827_015)
  if (user && pathname.startsWith('/admin')) {
    const allowed = await hasAdminAccess(user.id, user.email)
    if (!allowed) {
      const url = request.nextUrl.clone()
      url.pathname = '/forbidden'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * 다음 경로를 제외한 모든 요청에 미들웨어 적용:
     * - _next/static (정적 파일)
     * - _next/image (이미지 최적화)
     * - favicon.ico, sitemap.xml, robots.txt
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
