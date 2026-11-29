/**
 * 알림(소식) 착지점 계산 — 티켓 20260824_021
 * 스펙: docs/service/prd/notification/PRD.md §3(20종 표의 "착지점" 열) · §6-6
 *
 * ## 착지점을 저장하지 않는 이유
 *
 * `target_href`를 컬럼으로 저장하면 라우트를 바꿀 때 **과거 소식이 전부 깨진다.**
 * `type`은 안정적이고 라우트는 변하므로, 변하는 쪽을 코드에 둔다.
 * PRD §3의 20종 표가 이 함수의 명세다.
 *
 * ## 2단 타겟 (아바타 탭 → 사람 / 본문 탭 → 대상)
 *
 * #13 단건·#26 단건·#30·#32는 아바타와 본문의 착지점이 다르다. 그런 행은
 * `avatarHref`가 채워지고, 화면은 행 전체를 링크로 감싸는 대신 아바타·본문에 각각
 * 링크를 넣는다(`<a>` 안의 `<a>`는 HTML상 무효라 행 전체 래핑을 쓸 수 없다).
 */
import { idList, recapContent, type NotificationView } from './message'
import { unknownNotificationType } from './types'

export interface NotificationTarget {
  /** 본문 탭 착지점. null이면 이동하지 않는 행 */
  href: string | null
  /** 아바타 탭 착지점. null이면 행 전체가 단일 링크(href 모드) */
  avatarHref: string | null
}

function profileHref(username: string | null | undefined): string | null {
  return username ? `/${username}` : null
}

/**
 * `actorHref`(=`/{username}` leaf 프로필 링크)에 출처 쿼리를 붙인다(20260831_2201).
 * 알림함에서 프로필로 들어가면 `ProfileClient`의 통계탭 클릭이 브라우저 히스토리에
 * 해시 엔트리를 쌓아, `TopNav`의 `<`(순수 `router.back()`)가 알림으로 안 돌아가고 그
 * 탭 히스토리를 되짚는 문제가 있었다. `ProfileClient`가 이 쿼리를 읽어 `TopNav`에
 * `backHref="/notifications"`를 조건부로 넘긴다.
 * `/{username}/followers`처럼 하위 경로가 붙는 링크(이미 자체
 * backHref를 정적으로 갖고 있음)에는 붙이지 않는다 — leaf 프로필 링크에만 적용한다.
 */
function withNotifSource(href: string | null): string | null {
  return href ? `${href}?from=notifications` : null
}

/** R15 사람 단위 묶음 행인가 — 착지를 그 사람 프로필로 올린다 */
function followingGrouped(payload: Record<string, unknown>): boolean {
  const v = payload.more_count
  return typeof v === 'number' && v >= 1
}

/** R11 묶음 행인가 — 착지를 목록 화면으로 올린다 */
function grouped(payload: Record<string, unknown>): boolean {
  const v = payload.target_count
  return typeof v === 'number' && v >= 2
}

export function notificationTarget(view: NotificationView): NotificationTarget {
  const p = view.payload
  const actorHref = profileHref(view.actor?.username)
  const meHref = profileHref(view.me.username)
  const single = (href: string | null): NotificationTarget => ({ href, avatarHref: null })

  switch (view.type) {
    // ── ① 활동 결산 — R6(새 화면을 만들지 않는다)의 착지 규칙 ──────────────
    //
    //   단일 개체(A칸)  → 그 개체 상세          첫 배지 + α    → 프로필
    //   1종 다수(B칸)   → 카테고리 목록          활동 2건 이상  → 프로필
    //   2종 이상        → /badges               포인트 섞임    → 프로필
    //   배지 없이 포인트만 → /points            JAM 섞임       → 프로필
    //
    // 포인트나 JAM이 섞이면 배지 목록으로 보낼 수 없어 프로필로 올라간다. 다만 A칸은
    // 보여줄 개체가 하나로 확정돼 있어(A2) 개체 상세를 유지한다.
    case 'activity_recap': {
      const c = recapContent(p)
      if (c.firstBadgeId) {
        return single(c.totalBadges > 1 ? (meHref ?? '/badges') : `/badges/${c.firstBadgeId}`)
      }
      // 포인트만이면 포인트 내역, JAM이 있으면(포인트가 섞여도) 챕터 게이지가 있는 프로필이다
      if (c.totalBadges === 0) return single(c.points > 0 && c.jam <= 0 ? '/points' : meHref ?? '/badges')
      if (c.activityCount >= 2) return single(meHref ?? '/badges')

      const single1 = c.totalBadges === 1
      if (single1) {
        if (c.rare) return single(`/badges/${c.rare.id}`)
        if (c.activityBadges.length === 1) return single(`/badges/${c.activityBadges[0].id}`)
        if (c.checkins.length === 1) return single(`/badges/${c.checkins[0].badge_id}`)
        // 아이템은 도감이 아니라 **내가 받은 개체**로 보낸다(A6)
        if (c.items.length === 1) return single(`/inventory/${c.items[0].inventory_item_id}`)
      }
      if (c.points > 0 || c.jam > 0) return single(meHref ?? '/badges')
      if (c.kinds >= 2 || c.rare) return single('/badges')
      if (c.activityBadges.length > 0) return single('/badges?tab=activity')
      if (c.checkins.length > 0) return single('/badges?tab=checkin')
      return single('/inventory')
    }

    // ── ② 컬렉션 ──────────────────────────────────────────────────────────
    case 'collection_slottable': {
      // 묶음은 컬렉션이 아니라 **배지를 센다** — 착지도 배지가 있는 곳(인벤토리)이다
      if (grouped(p)) return single('/inventory')
      const bookId = typeof p.item_book_id === 'string' ? p.item_book_id : ''
      return single(bookId ? `/collections/${bookId}` : '/collections')
    }
    case 'collection_near_complete': {
      if (grouped(p)) return single('/collections')
      const bookId = typeof p.item_book_id === 'string' ? p.item_book_id : ''
      return single(bookId ? `/collections/${bookId}` : '/collections')
    }
    case 'collection_completable': {
      if (grouped(p)) return single('/collections')
      // "완성할 수 있는데 아직 안 넣은" 시점의 소식이라 단순 이동이 아니라 **장착 모드**로 보낸다
      const bookId = typeof p.item_book_id === 'string' ? p.item_book_id : ''
      return single(bookId ? `/collections/${bookId}?slot=1` : '/collections')
    }

    // ── ③ 내가 드랍한 아이템 배지 ──────────────────────────────────────────
    case 'drop_picked_up': {
      const badgeIds = idList(p, 'badge_ids')
      const lockedCount = idList(p, 'locked_item_ids').length
      // 잠긴 채 픽업된 개체는 이름·그림을 싣지 않아 갈 곳이 없다 — 단건·묶음 모두 이동하지 않는다(티켓 20261018_1817)
      if (lockedCount === 1 && badgeIds.length === 0) return single(null)
      if (badgeIds.length + lockedCount <= 1) {
        // 픽업된 아이템은 이미 내 손을 떠나 인벤토리가 소프트 삭제 상태다 → 본문은 배지 상세로
        return { href: badgeIds[0] ? `/badges/${badgeIds[0]}` : meHref, avatarHref: withNotifSource(actorHref) }
      }
      // 묶음은 **갈 곳이 없다.** 픽업된 아이템은 소프트 삭제 상태라 개별 배지 상세로도
      // 못 가고 프로필로 보내봐야 볼 게 없다 — 갈 곳이 없으면 보내지 않는다
      return single(null)
    }
    case 'drop_spot_active': {
      if (grouped(p)) return single('/drops')
      const poiId = typeof p.poi_id === 'string' ? p.poi_id : ''
      return single(poiId ? `/drops?poi=${encodeURIComponent(poiId)}` : '/drops')
    }

    // ── ④ 미션 ────────────────────────────────────────────────────────────
    case 'mission_milestone':
    case 'mission_deadline':
    case 'mission_completed': {
      if (grouped(p)) return single('/missions')
      const id = typeof p.mission_id === 'string' ? p.mission_id : ''
      return single(id ? `/missions/${id}` : '/missions')
    }
    case 'mission_rank_up':
    case 'mission_ended': {
      if (grouped(p)) return single('/missions')
      const id = typeof p.mission_id === 'string' ? p.mission_id : ''
      return single(id ? `/missions/${id}/status` : '/missions')
    }
    // 대상이 아닌 트라이브가 된 미션의 상세는 404(없는 미션)라 단건이어도 목록으로 보낸다(티켓 20261019_1313)
    case 'mission_participation_cancelled':
      return single('/missions')

    // ── 챕터 오름 — 챕터는 내 프로필에서 본다(운영 로직 12.1절). 프로필은 아이디 경로이고, 아이디가 없으면 `/profile`로 보낸다(TopNav·SyncButton과 같은 대체) ──
    case 'chapter_up':
      return single(meHref ?? '/profile')

    // ── 트라이브 변경 — 소속 트라이브는 내 프로필에서 본다(티켓 20261021_1247). 아이디 경로가 없어도 갈 수 있는 `/profile`로 보낸다 ──
    case 'tribe_changed':
      return single('/profile')

    // ── 이용 정지·풀림 — 홈의 정지 안내 배너가 사유·정지일·문의 버튼을 모두 보여 주므로 홈으로 보낸다. 소식에는 사유를 싣지 않는다(티켓 20261021_1249 6-3 5회) ──
    case 'suspension_started':
    case 'suspension_lifted':
      return single('/')

    // ── 받지 않은 보상 — 미션 상세의 «받을 보상» 카드로 보낸다. 미션 id가 비면 목록으로 보낸다(티켓 20261021_1249 6-3 5회) ──
    case 'reward_pending': {
      const id = typeof p.mission_id === 'string' ? p.mission_id : ''
      return single(id ? `/missions/${id}` : '/missions')
    }

    // ── 캡슐 알림(과거 행 표시용 — 더는 보내지 않는다, 티켓 20261105_0105) — 캡슐은 홈에 있다(`CapsuleWidget`). 인벤토리 화면에는 캡슐이 없고, 받기와 안내 메시지도 캡슐 아래에 놓이므로(화면 반영은 U8) 홈으로 보낸다.
    //    인벤토리 빈칸 소식(`inventory_full`)은 «비울 곳»이라 인벤토리로 가지만, 이 소식은 «캡슐을 볼 곳»이 먼저다(티켓 20261028_1734 3회) ──
    case 'capsule_nearly_full':
    case 'capsule_jam_blocked':
      return single('/')

    // ── ⑤ 소셜 — 나에게 ───────────────────────────────────────────────────
    case 'followed': {
      const count = Math.max(view.actorCount, idList(p, 'actor_ids').length, 1)
      if (count <= 1) return { href: withNotifSource(actorHref), avatarHref: withNotifSource(actorHref) }
      return single(meHref ? `${meHref}/followers` : null)
    }

    // ── ⑥ 소셜 — 팔로우한 사람의 활동 ──────────────────────────────────────
    // R15 묶음("소식이 N건 더 있어요")은 **그 사람 프로필**로 보낸다 —
    // 약속한 나머지 소식을 보려면 대상이 아니라 사람이어야 한다
    case 'following_rare_badge':
      if (followingGrouped(p)) return single(withNotifSource(actorHref))
      // 타인 프로필 기본 화면이 배지 리스트라 해시 없이 가도 배지가 먼저 보인다(티켓 20261108_1216)
      return single(withNotifSource(actorHref))
    case 'following_collection_complete':
      if (followingGrouped(p)) return single(withNotifSource(actorHref))
      // 프로필의 컬렉션 화면은 없어졌다(티켓 20261108_1216) — 그 사람 프로필 기본 화면으로 보낸다
      return { href: withNotifSource(actorHref), avatarHref: withNotifSource(actorHref) }
    case 'following_mission_complete': {
      if (followingGrouped(p)) return single(withNotifSource(actorHref))
      const id = typeof p.mission_id === 'string' ? p.mission_id : ''
      return single(id ? `/missions/${id}/status` : '/missions')
    }

    // ── ⑧ 계정·시스템 ─────────────────────────────────────────────────────
    case 'strava_disconnected':
    case 'sync_stalled':
      return single('/')
    case 'inventory_full':
    case 'inventory_slots_low':
      return single('/inventory')
    case 'admin_points_changed':
      return single('/points')
    case 'announcement': {
      // 별도 공지 화면을 만들지 않고 투데이 카드 CMS를 재사용한다
      const cardId = typeof p.today_card_id === 'string' ? p.today_card_id : ''
      return single(cardId ? `/today/${cardId}` : null)
    }
    default:
      // 20종 전수에 case가 있어 여기서 view.type은 never다. 종류를 추가하고 이 파일을
      // 빠뜨리면 아래 호출이 컴파일 에러가 난다(20260827_021).
      unknownNotificationType(view.type)
      return single(null)
  }
}
