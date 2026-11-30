/**
 * /intro 캡처 경로를 열어도 되는 환경인가 (티켓 20261130_2329 C-1)
 *
 * 프로덕션 배포(VERCEL_ENV=production)에서는 닫는다. 캡처는 로컬 개발 서버에서 하므로 프로덕션에서 열 이유가 없다.
 * `src/proxy.ts`의 공개 경로 목록도 같은 판정으로 개발·스테이징에서만 이 경로를 로그인 없이 연다.
 */
export const INTRO_CAPTURE_PATH = '/dev-sample/intro-capture'

export function isIntroCaptureOpen(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV !== 'production'
}
