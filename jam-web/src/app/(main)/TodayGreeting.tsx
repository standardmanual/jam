import { d, t } from '@/lib/i18n'

/**
 * /intro 캡처 경로(티켓 20261130_2329)가 쓰는 홈 인사말 두 줄. 홈 서버 페이지(`page.tsx`)의 인사말 블록과 같은 문구·클래스다.
 * 홈 페이지는 이 컴포넌트를 쓰지 않는다 — 홈 구조를 소스 문자열로 고정하는 시험(homeGreeting·capsuleMount·home-banner)이 있어
 * 홈 화면을 건드리지 않으려고 복제본으로 두고, `introCapture.test.ts`가 두 클래스 문자열이 같음을 고정한다.
 */
export default function TodayGreeting({ displayName }: { displayName: string }) {
  return (
    <p className="text-2xl font-bold">
      <span className="block truncate">{t(d.todayStatus.greetingName, { name: displayName })}</span>
      <span className="block">{d.todayStatus.greetingBody}</span>
    </p>
  )
}
