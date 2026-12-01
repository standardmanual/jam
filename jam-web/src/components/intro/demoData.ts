/**
 * /intro 로컬 배지 그림 목록 (티켓 20261130_1518). DB·Strava를 부르지 않는다. 철학 ④·⑤의 피드 행·트라이브 카드는 실제 화면 캡처로 바뀌어 여기서 지웠다(티켓 20261201_1446).
 * 배지 그림은 서비스 아이템 배지 그림 가운데 JAM 표식만 있는 것을 /public/intro/badges/ 로컬 파일로 쓴다(런타임에 외부 주소를 부르지 않는다, 사람 형상·브랜드 글자 없음).
 */

/** 문장 속 슬롯이 돌아가며 보여 줄 배지 그림(0.2초마다 교체). 서비스 아이템 배지 그림을 256px webp로 줄여 로컬에 둔 파일이다 */
export const DEMO_SLOT_IMAGES = [
  '/intro/badges/acorn-blue.webp',
  '/intro/badges/leaf-green.webp',
  '/intro/badges/acorn-orange.webp',
  '/intro/badges/glove-sky.webp',
  '/intro/badges/barrel-red.webp',
  '/intro/badges/straw-red.webp',
] as const

/**
 * 오픈 마디 ② 오른쪽 «오늘 획득한 [슬롯]»이 돌려 보여 줄 배지 그림. 획득 카드 3장(`d.intro.open.revealBadgeNames` 순서)과 같은 실제 아이템 배지 행의 그림을
 * 256px webp로 줄여 로컬에 둔 파일이다(티켓 20261201_1443).
 */
export const OPEN_SLOT_IMAGES = ['/intro/badges/open-hotdog.webp', '/intro/badges/open-chair.webp', '/intro/badges/open-stopwatch.webp'] as const
