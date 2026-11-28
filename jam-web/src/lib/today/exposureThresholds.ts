/**
 * 투데이 노출 태그 경계값 — 챕터 구간·챕터 거의 참·인벤토리 여유 (티켓 20261026_2030 1회차)
 *
 * 전부 «가정 값»이다. 오픈 뒤 실제 데이터를 보고 맞춘다(balanceDashboard/targets.ts와 같은 태도).
 * 홈피드 세그먼트 값이지 서비스 운영 정책·밸런스 수치가 아니므로 정책 대시보드 항목은 따로 두지 않는다.
 */
import { INVENTORY_LOW_FREE_SLOTS } from '@/lib/admin/balanceDashboard/targets'

/** 챕터 구간 → 태그. 구간은 [min, max] 닫힌 범위다(1~3 초반·4~6 중반·7~9 후반·10 최고). */
export const CHAPTER_BANDS = [
  { min: 1, max: 3, tag: 'chapter_1_3' },
  { min: 4, max: 6, tag: 'chapter_4_6' },
  { min: 7, max: 9, tag: 'chapter_7_9' },
  { min: 10, max: 10, tag: 'chapter_10' },
] as const

/** 챕터 게이지(이번 챕터에서 모은 잼 ÷ 필요 잼)가 이 비율 이상이고 1 미만이면 «챕터 거의 참» (티켓 20261127_1746) */
export const CHAPTER_NEARLY_RISE_RATIO = 0.8

/** 인벤토리 남은 칸이 1~이 값이면 «거의 가득 참» (밸런스 대시보드와 같은 값) */
export { INVENTORY_LOW_FREE_SLOTS }
