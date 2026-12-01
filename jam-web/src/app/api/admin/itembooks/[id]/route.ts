import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getAdminUser } from '@/lib/admin/auth'
import { collectItemBookReferences, ITEM_BOOK_REFERENCE_SOURCES, summarizeReference } from '@/lib/admin/reference-guards'
import { imageSourceReset, imageUrlTypeError } from '@/lib/admin/imageSourceReset'
import { GOOGLE_FONT_CATALOG } from '@/lib/admin/googleFonts'
import type { ItemBookRow } from '@/types/database'
import type { Json } from '@/types/database.generated'

// DB 오류 원문은 응답에 싣지 않고 로그에만 남긴다(티켓 20260926_1602). 현상 → 원인 → 해결책 순서.
const SAVE_ERROR_MESSAGE = '컬렉션을 저장하지 못했어요. 서버에서 저장 중 오류가 났어요. 잠시 뒤 다시 시도해 주세요.'
const DELETE_ERROR_MESSAGE = '컬렉션을 삭제하지 못했어요. 서버에서 삭제 중 오류가 났어요. 잠시 뒤 다시 시도해 주세요.'
// 본문이 JSON `null`이면 아래 `body.` 접근이 던져 500이 된다(티켓 20260926_1601). 다른 어드민 라우트의 본문 오류 문구와 같다.
const INVALID_BODY_MESSAGE = '요청 형식이 올바르지 않습니다.'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser()
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const body = await req.json()
  if (body === null) return NextResponse.json({ error: INVALID_BODY_MESSAGE }, { status: 400 })

  const imageUrlError = imageUrlTypeError(body.image_url)
  if (imageUrlError) return NextResponse.json({ error: imageUrlError }, { status: 400 })

  const supabase = createServiceClient()

  // 부분 body 병합을 위해 기존 row를 먼저 조회한다 — body에 없는(undefined) 필드는 기존 값을
  // 그대로 유지한다(20260827_007, tribes PUT과 동일 패턴). 존재하지 않는 id면 update 시도
  // 전에 404로 응답한다.
  const { data: existingData, error: fetchError } = await supabase
    .from('item_books')
    .select('*')
    .eq('id', id)
    .single()
  if (fetchError || !existingData) return NextResponse.json({ error: '아이템북을 찾을 수 없습니다.' }, { status: 404 })
  const existing = existingData as ItemBookRow

  const nextIsActive = body.is_active !== undefined ? body.is_active : existing.is_active

  const { data, error } = await supabase
    .from('item_books')
    .update({
      name: body.name !== undefined ? body.name : existing.name,
      description: body.description !== undefined ? body.description : existing.description,
      image_url: body.image_url !== undefined ? body.image_url : existing.image_url,
      // 이미지가 실제로 바뀔 때만 제작 경로를 NULL(미상)로 되돌린다(티켓 20260925_1940 방침 A).
      ...imageSourceReset(existing.image_url, body.image_url),
      required_activity_badge_id: body.required_activity_badge_id !== undefined ? body.required_activity_badge_id : existing.required_activity_badge_id,
      reward_badge_id: body.reward_badge_id !== undefined ? body.reward_badge_id : existing.reward_badge_id,
      reward_points: body.reward_points !== undefined ? Math.max(0, body.reward_points) : existing.reward_points,
      tribe_id: body.tribe_id !== undefined ? body.tribe_id : existing.tribe_id,
      story_text: body.story_text !== undefined ? body.story_text : existing.story_text,
      is_active: nextIsActive,
      // 노출 기간(마이그레이션 171, 티켓 20260914_1729) — badges.valid_from/valid_until과
      // 동일한 부분 병합 패턴. 컬렉션이 비활성(기간 밖 포함)이어도 소속 배지는 건드리지 않는다.
      valid_from: body.valid_from !== undefined ? body.valid_from : existing.valid_from,
      valid_until: body.valid_until !== undefined ? body.valid_until : existing.valid_until,
      background_color: body.background_color !== undefined ? body.background_color : existing.background_color,
      background_shader_id: body.background_shader_id !== undefined ? body.background_shader_id : existing.background_shader_id,
      background_image_url: body.background_image_url !== undefined ? body.background_image_url : existing.background_image_url,
      background_video_url: body.background_video_url !== undefined ? body.background_video_url : existing.background_video_url,
      // [20260901_1944] 애니메이션 해제는 명시적 null로 온다 — undefined(필드 생략)와 구분 유지.
      background_animation: body.background_animation !== undefined ? body.background_animation : existing.background_animation,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('[itembooks PUT 저장 오류]', error)
    return NextResponse.json({ error: SAVE_ERROR_MESSAGE }, { status: 500 })
  }

  return NextResponse.json({ itemBook: data })
}

/**
 * 목록/상세 화면의 부분 갱신용 — 폼의 전체 저장 PUT과 별개(20260823_006).
 * body: { is_active?, name_en?, cover_params? } 중 하나 이상. 보낸 칸만 갱신한다(name_en·cover_params는 티켓 20261124_1744).
 *
 * 티켓 20260914_1729: 소속 아이템배지 연쇄 소프트삭제/복구(`cascadeDeactivateItemBookBadges`/
 * `cascadeActivateItemBookBadges`)를 완전히 폐지했다 — 컬렉션의 활성/비활성(및 노출 기간)은
 * 소속 배지의 활성 여부와 이제 완전히 독립적이다. 컬렉션이 비활성이어도 배지의 `item_book_id`
 * 배정 관계는 그대로 유지되고, 배지 자체의 활성 여부는 배지 쪽 PATCH(`/api/admin/badges/[id]`)로만
 * 관리된다.
 */
const HEX6 = /^#[0-9a-f]{6}$/
const COVER_FONT_KEYS = ['title', 'tribe', 'join']
let catalogFamilies: Set<string> | null = null
/** fonts 칸(선택). 알려진 키만, 카탈로그에 있는 family와 100 단위 weight만 허용한다 */
function isValidCoverFonts(v: unknown): boolean {
  if (v === undefined) return true
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  catalogFamilies ??= new Set(GOOGLE_FONT_CATALOG.map((e) => e.family))
  return Object.entries(v as Record<string, unknown>).every(([k, f]) => {
    if (!COVER_FONT_KEYS.includes(k)) return false
    if (!f || typeof f !== 'object' || Array.isArray(f)) return false
    const { family, weight } = f as Record<string, unknown>
    return (
      typeof family === 'string' && catalogFamilies!.has(family) &&
      typeof weight === 'number' && Number.isInteger(weight) && weight >= 100 && weight <= 900 && weight % 100 === 0
    )
  })
}

/** 표지 생성기 설정 모양(version 1). DB는 모양을 강제하지 않으므로 여기서 거른다 */
function isValidCoverParams(v: unknown): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const o = v as Record<string, unknown>
  const tc = o.textColors as Record<string, unknown> | null
  return (
    o.version === 1 &&
    typeof o.rerolls === 'number' && Number.isInteger(o.rerolls) && o.rerolls >= 0 &&
    typeof o.bgHex === 'string' && HEX6.test(o.bgHex) &&
    (o.bgSource === 'auto' || o.bgSource === 'manual') &&
    !!tc && typeof tc === 'object' &&
    ['title', 'tribe', 'join'].every((k) => typeof tc[k] === 'string' && HEX6.test(tc[k] as string)) &&
    isValidCoverFonts(o.fonts)
  )
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser()
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const body = await req.json()
  const { is_active, name_en, cover_params } = body as { is_active?: unknown; name_en?: unknown; cover_params?: unknown }
  const patch: { is_active?: boolean; name_en?: string | null; cover_params?: Json | null } = {}

  if (is_active !== undefined) {
    if (typeof is_active !== 'boolean') {
      return NextResponse.json({ error: 'is_active는 boolean이어야 합니다.' }, { status: 400 })
    }
    patch.is_active = is_active
  }
  if (name_en !== undefined) {
    if (name_en !== null && typeof name_en !== 'string') {
      return NextResponse.json({ error: 'name_en은 문자열이거나 null이어야 합니다.' }, { status: 400 })
    }
    const v = name_en === null ? '' : name_en.trim().toUpperCase()
    if (v.length > 60) {
      return NextResponse.json({ error: 'name_en은 60자 이하여야 합니다.' }, { status: 400 })
    }
    patch.name_en = v === '' ? null : v
  }
  if (cover_params !== undefined) {
    if (cover_params !== null && !isValidCoverParams(cover_params)) {
      return NextResponse.json({ error: 'cover_params 모양이 올바르지 않습니다.' }, { status: 400 })
    }
    patch.cover_params = cover_params as Json | null
  }
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'is_active, name_en, cover_params 중 하나 이상이 필요합니다.' }, { status: 400 })
  }

  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('item_books')
    .update(patch)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('[itembooks PATCH 활성 전환 오류]', error)
    return NextResponse.json({ error: SAVE_ERROR_MESSAGE }, { status: 500 })
  }

  return NextResponse.json({ itemBook: data })
}

/**
 * 하드 삭제 — 참조 가드는 `lib/admin/reference-guards.ts`가 단일 출처다(티켓 20260907_1134).
 * `user_item_book_slots`·`user_item_book_completions`는 CASCADE라 그냥 삭제하면 유저 진행
 * 기록이 조용히 사라진다. 참조가 있으면 비활성화를 안내한다.
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminUser()
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const supabase = createServiceClient()

  const { data: existing, error: fetchError } = await supabase.from('item_books').select('id').eq('id', id).single()
  if (fetchError || !existing) {
    return NextResponse.json({ error: '컬렉션을 찾을 수 없습니다.' }, { status: 404 })
  }

  const { counts, error: refError } = await collectItemBookReferences(supabase, [id])
  if (refError) {
    console.error('[itembooks DELETE] 참조 카운트 조회 실패 — 하드 삭제를 차단합니다:', refError)
    return NextResponse.json(
      { error: '삭제할 수 없습니다. 이력 조회 중 오류가 발생했어요. 다시 시도해도 같으면 개발자에게 전달해 주세요.' },
      { status: 500 }
    )
  }

  const summary = summarizeReference(ITEM_BOOK_REFERENCE_SOURCES, counts.get(id)!)
  if (summary.blockingTotal > 0) {
    return NextResponse.json(
      {
        error: `삭제할 수 없습니다. 이 컬렉션에 유저 진행 기록이 ${summary.blockingTotal}건 있습니다(${summary.hitLabels}). 비활성화를 이용해주세요.`,
      },
      { status: 409 }
    )
  }

  const { error } = await supabase.from('item_books').delete().eq('id', id)
  if (error) {
    console.error('[itembooks DELETE 삭제 오류]', error)
    return NextResponse.json({ error: DELETE_ERROR_MESSAGE }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
