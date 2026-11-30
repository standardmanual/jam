/**
 * /api/admin/asset-generator/presets — 목록·저장(신규/덮어쓰기) (티켓 20260924_2159)
 * supabase 클라이언트는 최소 체이닝만 흉내 낸 스텁으로 바꿔, 저장 시 upload 경로·insert/update
 * 페이로드가 규칙(텍스트 content 유지, 이미지 assetUrl을 저장소 공개 URL로 치환)대로
 * 만들어지는지만 본다.
 * 실행: cd jam-web && npx vitest run src/app/api/admin/asset-generator/presets/__tests__/route.test.ts
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

const ADMIN_ID = '00000000-0000-4000-8000-0000000000aa'

function makeQueryBuilder(result: { data: unknown; error: { message: string } | null }) {
  const builder: Record<string, unknown> = {}
  const chain = ['select', 'insert', 'update', 'delete', 'eq', 'order'] as const
  for (const method of chain) {
    builder[method] = vi.fn((...args: unknown[]) => {
      if (method === 'insert') (builder as { insertPayload?: unknown }).insertPayload = args[0]
      if (method === 'update') (builder as { updatePayload?: unknown }).updatePayload = args[0]
      return builder
    })
  }
  builder.maybeSingle = vi.fn(async () => result)
  builder.single = vi.fn(async () => result)
  ;(builder as { then: PromiseLike<typeof result>['then'] }).then = (resolve, reject) =>
    Promise.resolve(result).then(resolve, reject)
  return builder as unknown as Record<string, ReturnType<typeof vi.fn>> & {
    insertPayload?: unknown
    updatePayload?: unknown
  }
}

let presetsBuilder = makeQueryBuilder({ data: null, error: null })
const fromMock = vi.fn(() => presetsBuilder)

const uploadMock = vi.fn(async () => ({ error: null as { message: string } | null }))
const getPublicUrlMock = vi.fn((path: string) => ({ data: { publicUrl: `https://ceehnkzdbecxwzxrhhns.supabase.co/images/${path}` } }))
const storageFromMock = vi.fn(() => ({ upload: uploadMock, getPublicUrl: getPublicUrlMock }))

// 세션은 createClient의 getUser로 흉내 낸다 — 읽기 토큰 경로(requireAdminRead)가 auth.ts 내부의
// getAdminUser를 부르므로 auth 모듈을 통째로 목킹하면 토큰 분기를 검증할 수 없다(티켓 20260926_1203).
// ADMIN_EMAILS 화이트리스트에 든 이메일은 DB 조회 없이 어드민으로 통과한다.
let sessionUser: { id: string; email: string } | null = { id: ADMIN_ID, email: 'admin@jam.app' }
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: sessionUser } }) } }),
  createServiceClient: () => ({ from: fromMock, storage: { from: storageFromMock } }),
}))

const READ_TOKEN = 'test-admin-read-token'

const { GET, POST } = await import('../route')

function makeTextLayer(id: string, content: string) {
  return {
    type: 'text',
    id,
    content,
    font: { family: 'system-ui', weight: 400 },
    sizePct: 10,
    letterSpacing: 0,
    lineHeight: 1.2,
    align: 'center',
    color: '#111111',
    xPct: 50,
    yPct: 50,
    rotationDeg: 0,
    opacityPct: 100,
  }
}

function makeImageLayer(id: string, assetUrl: string) {
  return {
    type: 'image',
    id,
    assetUrl,
    xPct: 50,
    yPct: 50,
    widthPct: 30,
    rotationDeg: 0,
    opacityPct: 100,
  }
}

function postReq(form: FormData): NextRequest {
  return new NextRequest('https://j-a-m.app/api/admin/asset-generator/presets', { method: 'POST', body: form })
}

function getReq(query = '', headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(`https://j-a-m.app/api/admin/asset-generator/presets${query}`, { headers })
}

beforeEach(() => {
  vi.stubEnv('ADMIN_EMAILS', 'admin@jam.app')
  vi.stubEnv('ADMIN_API_READ_TOKEN', READ_TOKEN)
  // 저장 검증이 이미지 주소 호스트를 이 값에서 읽는다(티켓 20261007_1602). vitest.setup.ts가 기본으로 지운다.
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://ceehnkzdbecxwzxrhhns.supabase.co')
  sessionUser = { id: ADMIN_ID, email: 'admin@jam.app' }
  presetsBuilder = makeQueryBuilder({ data: null, error: null })
  fromMock.mockReset().mockImplementation(() => presetsBuilder)
  uploadMock.mockReset().mockResolvedValue({ error: null })
  getPublicUrlMock.mockReset().mockImplementation((path: string) => ({ data: { publicUrl: `https://ceehnkzdbecxwzxrhhns.supabase.co/images/${path}` } }))
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('GET', () => {
  it('무권한이면 403', async () => {
    sessionUser = null
    const res = await GET(getReq())
    expect(res.status).toBe(403)
  })

  it('세션 없이 유효한 읽기 토큰이면 200과 { presets }를 돌려준다(티켓 20260926_1203)', async () => {
    sessionUser = null
    presetsBuilder = makeQueryBuilder({
      data: [{ id: 'p1', name: '프리셋 A', stage_ratio: '1:1', created_at: 't1', updated_at: 't2' }],
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)
    const res = await GET(getReq('', { 'x-admin-read-token': READ_TOKEN }))
    expect(res.status).toBe(200)
    expect((await res.json()).presets).toHaveLength(1)
  })

  it('세션 없이 targetType=home_feed 필터도 토큰 경로에서 동작한다(티켓 20260926_1203)', async () => {
    sessionUser = null
    presetsBuilder = makeQueryBuilder({ data: [], error: null })
    fromMock.mockImplementation(() => presetsBuilder)
    const res = await GET(getReq('?targetType=home_feed', { 'x-admin-read-token': READ_TOKEN }))
    expect(res.status).toBe(200)
    expect(presetsBuilder.eq).toHaveBeenCalledWith('target_type', 'home_feed')
  })

  it('세션 없이 잘못된 토큰이면 403이고 DB를 조회하지 않는다(티켓 20260926_1203)', async () => {
    sessionUser = null
    const res = await GET(getReq('', { 'x-admin-read-token': 'wrong-token' }))
    expect(res.status).toBe(403)
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('유효한 토큰이어도 targetType이 올바르지 않으면 400이다(티켓 20260926_1203)', async () => {
    sessionUser = null
    const res = await GET(getReq('?targetType=not-a-type', { 'x-admin-read-token': READ_TOKEN }))
    expect(res.status).toBe(400)
  })

  it('목록을 요약 형태로 돌려준다', async () => {
    presetsBuilder = makeQueryBuilder({
      data: [{ id: 'p1', name: '프리셋 A', stage_ratio: '1:1', created_at: 't1', updated_at: 't2' }],
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)
    const res = await GET(getReq())
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.presets).toEqual([{ id: 'p1', name: '프리셋 A', stageRatio: '1:1', createdAt: 't1', updatedAt: 't2' }])
  })

  it('targetType 쿼리가 있으면 그 유형으로 필터링한다(티켓 20260925_1405)', async () => {
    presetsBuilder = makeQueryBuilder({ data: [], error: null })
    fromMock.mockImplementation(() => presetsBuilder)
    const res = await GET(getReq('?targetType=mission'))
    expect(res.status).toBe(200)
    expect(presetsBuilder.eq).toHaveBeenCalledWith('target_type', 'mission')
  })

  it('targetType 쿼리가 올바르지 않으면 400', async () => {
    const res = await GET(getReq('?targetType=not-a-type'))
    expect(res.status).toBe(400)
  })

  it('targetType=collection이면 target_type=collection으로만 필터링한다(티켓 20260925_1408)', async () => {
    presetsBuilder = makeQueryBuilder({ data: [], error: null })
    fromMock.mockImplementation(() => presetsBuilder)
    const res = await GET(getReq('?targetType=collection'))
    expect(res.status).toBe(200)
    expect(presetsBuilder.eq).toHaveBeenCalledWith('target_type', 'collection')
  })

  it('targetType=home_feed면 다른 유형과 섞이지 않게 필터링한다(티켓 20260925_1410)', async () => {
    presetsBuilder = makeQueryBuilder({ data: [], error: null })
    fromMock.mockImplementation(() => presetsBuilder)
    const res = await GET(getReq('?targetType=home_feed'))
    expect(res.status).toBe(200)
    expect(presetsBuilder.eq).toHaveBeenCalledWith('target_type', 'home_feed')
  })
})

describe('POST — 신규 저장', () => {
  it('세션 없이 읽기 토큰만 있으면 403이고 저장하지 않는다(티켓 20260926_1203)', async () => {
    sessionUser = null
    const form = new FormData()
    form.append('name', '프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', '[]')
    const res = await POST(
      new NextRequest('https://j-a-m.app/api/admin/asset-generator/presets', {
        method: 'POST',
        body: form,
        headers: { 'x-admin-read-token': READ_TOKEN },
      })
    )
    expect(res.status).toBe(403)
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('이름이 비어 있으면 400', async () => {
    const form = new FormData()
    form.append('name', '  ')
    form.append('stageRatio', '1:1')
    form.append('layers', '[]')
    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
  })

  it('대상 유형이 없거나 올바르지 않으면 400', async () => {
    const form = new FormData()
    form.append('name', '프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'not-a-type')
    form.append('layers', '[]')
    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
  })

  it('이미지 레이어의 blob URL을 저장소에 업로드하고 insert payload의 assetUrl을 공개 URL로 바꾼다', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '프리셋 A', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)

    const layers = [makeTextLayer('t1', '배지 이름'), makeImageLayer('i1', 'blob:http://localhost/abc')]
    const form = new FormData()
    form.append('name', '프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', JSON.stringify(layers))
    form.append('image_i1', new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))

    const res = await POST(postReq(form))
    expect(res.status).toBe(200)

    expect(uploadMock).toHaveBeenCalledTimes(1)
    const [uploadPath] = uploadMock.mock.calls[0] as unknown as [string, Buffer, unknown]
    expect(uploadPath).toMatch(/^asset-generator\/presets\/[^/]+\/i1\.png$/)

    const insertPayload = presetsBuilder.insertPayload as {
      target_type: string
      created_by: string
      layers: Array<{ type: string; content?: string; assetUrl?: string }>
    }
    expect(insertPayload.target_type).toBe('badge')
    expect(insertPayload.created_by).toBe(ADMIN_ID)
    expect(insertPayload.layers[0]).toMatchObject({ type: 'text', content: '배지 이름' })
    expect(insertPayload.layers[1].assetUrl).toBe(`https://ceehnkzdbecxwzxrhhns.supabase.co/images/${uploadPath}`)
  })

  it('대상 유형이 mission이면 이미지 레이어 + 텍스트 레이어를 함께 저장한다(티켓 20260925_1406)', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-mission-preset-id', name: '미션 프리셋 A', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)

    const layers = [makeTextLayer('t1', '미션 이름'), makeImageLayer('i1', 'blob:http://localhost/abc')]
    const form = new FormData()
    form.append('name', '미션 프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'mission')
    form.append('layers', JSON.stringify(layers))
    form.append('image_i1', new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))

    const res = await POST(postReq(form))
    expect(res.status).toBe(200)

    const insertPayload = presetsBuilder.insertPayload as {
      target_type: string
      layers: Array<{ type: string; content?: string; assetUrl?: string }>
    }
    expect(insertPayload.target_type).toBe('mission')
    expect(insertPayload.layers).toHaveLength(2)
    expect(insertPayload.layers[0]).toMatchObject({ type: 'text', content: '미션 이름' })
    expect(insertPayload.layers[1].type).toBe('image')
    expect(insertPayload.layers[1].assetUrl).toMatch(/^https:\/\/ceehnkzdbecxwzxrhhns\.supabase\.co\//)
  })

  it('이미 저장소 URL(http)인 이미지 레이어는 다시 업로드하지 않는다', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '프리셋 A', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)

    const layers = [makeImageLayer('i1', 'https://ceehnkzdbecxwzxrhhns.supabase.co/images/existing.png')]
    const form = new FormData()
    form.append('name', '프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', JSON.stringify(layers))

    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    expect(uploadMock).not.toHaveBeenCalled()
    const insertPayload = presetsBuilder.insertPayload as { layers: Array<{ assetUrl?: string }> }
    expect(insertPayload.layers[0].assetUrl).toBe('https://ceehnkzdbecxwzxrhhns.supabase.co/images/existing.png')
  })

  it('target_type=home_feed로 이미지+텍스트 레이어를 저장한다(티켓 20260925_1410)', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '홈피드 프리셋 A', stage_ratio: '4:5', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)

    const layers = [makeTextLayer('t1', '홈피드 카드 제목'), makeImageLayer('i1', 'blob:http://localhost/abc')]
    const form = new FormData()
    form.append('name', '홈피드 프리셋 A')
    form.append('stageRatio', '4:5')
    form.append('targetType', 'home_feed')
    form.append('layers', JSON.stringify(layers))
    form.append('image_i1', new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))

    const res = await POST(postReq(form))
    expect(res.status).toBe(200)

    const insertPayload = presetsBuilder.insertPayload as { target_type: string }
    expect(insertPayload.target_type).toBe('home_feed')
  })

  it('blob URL 이미지 레이어인데 파일이 없으면 400', async () => {
    const layers = [makeImageLayer('i1', 'blob:http://localhost/abc')]
    const form = new FormData()
    form.append('name', '프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', JSON.stringify(layers))

    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('targetType=collection으로 저장하면 insert payload의 target_type이 collection이다(티켓 20260925_1408)', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '컬렉션 프리셋', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)

    const layers = [makeTextLayer('t1', '컬렉션 이름'), makeImageLayer('i1', 'https://ceehnkzdbecxwzxrhhns.supabase.co/images/existing.png')]
    const form = new FormData()
    form.append('name', '컬렉션 프리셋')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'collection')
    form.append('layers', JSON.stringify(layers))

    const res = await POST(postReq(form))
    expect(res.status).toBe(200)

    const insertPayload = presetsBuilder.insertPayload as {
      target_type: string
      layers: Array<{ type: string; content?: string; assetUrl?: string }>
    }
    expect(insertPayload.target_type).toBe('collection')
    expect(insertPayload.layers[0]).toMatchObject({ type: 'text', content: '컬렉션 이름' })
    expect(insertPayload.layers[1].assetUrl).toBe('https://ceehnkzdbecxwzxrhhns.supabase.co/images/existing.png')
  })
})

describe('POST — 덮어쓰기', () => {
  it('id가 있으면 update를 호출하고 존재하지 않으면 404', async () => {
    presetsBuilder = makeQueryBuilder({ data: null, error: null })
    fromMock.mockImplementation(() => presetsBuilder)

    const form = new FormData()
    form.append('id', 'existing-id')
    form.append('name', '프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', '[]')

    const res = await POST(postReq(form))
    expect(res.status).toBe(404)
  })

  it('존재하는 프리셋이면 update payload에 새 이름·target_type·stage_ratio를 담는다', async () => {
    let call = 0
    presetsBuilder = makeQueryBuilder({ data: { id: 'existing-id' }, error: null })
    fromMock.mockImplementation(() => {
      call += 1
      if (call === 1) return presetsBuilder // findErr 조회(existing 존재 확인)
      const updateBuilder = makeQueryBuilder({
        data: { id: 'existing-id', name: '프리셋 B', stage_ratio: '4:5', created_at: 't1', updated_at: 't2' },
        error: null,
      })
      presetsBuilder = updateBuilder
      return updateBuilder
    })

    const form = new FormData()
    form.append('id', 'existing-id')
    form.append('name', '프리셋 B')
    form.append('stageRatio', '4:5')
    form.append('targetType', 'mission')
    form.append('layers', '[]')

    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    const updatePayload = presetsBuilder.updatePayload as { name: string; target_type: string; stage_ratio: string }
    expect(updatePayload.name).toBe('프리셋 B')
    expect(updatePayload.target_type).toBe('mission')
    expect(updatePayload.stage_ratio).toBe('4:5')
  })
})

describe('POST — 스토리지 경로 값 검증과 업로드 순서(티켓 20260926_0201)', () => {
  function baseForm(layers: unknown[] = []) {
    const form = new FormData()
    form.append('name', '프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', JSON.stringify(layers))
    return form
  }

  it('세션이 없으면 403이고 DB·저장소를 건드리지 않는다', async () => {
    sessionUser = null
    const res = await POST(postReq(baseForm()))
    expect(res.status).toBe(403)
    expect(fromMock).not.toHaveBeenCalled()
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it.each(['../other', 'a/b', 'a b', 'a.b', 'x'.repeat(101)])('형식이 틀린 프리셋 id(%s)는 400이고 아무것도 쓰지 않는다', async (badId) => {
    const layers = [makeImageLayer('i1', 'blob:http://localhost/abc')]
    const form = baseForm(layers)
    form.append('id', badId)
    form.append('image_i1', new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
    expect(uploadMock).not.toHaveBeenCalled()
    expect(fromMock).not.toHaveBeenCalled()
  })

  it.each(['../x', 'a/b', 'a b', 'a.b', ''])('형식이 틀린 이미지 레이어 id(%j)는 400이고 아무것도 쓰지 않는다', async (badLayerId) => {
    const layers = [makeImageLayer(badLayerId, 'blob:http://localhost/abc')]
    const form = baseForm(layers)
    form.append(`image_${badLayerId}`, new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
    expect(uploadMock).not.toHaveBeenCalled()
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('두 번째 이미지 레이어 id만 틀려도 첫 번째 레이어를 올리기 전에 400이다', async () => {
    const layers = [makeImageLayer('i1', 'blob:http://localhost/a'), makeImageLayer('../evil', 'blob:http://localhost/b')]
    const form = baseForm(layers)
    form.append('image_i1', new File(['a'], 'i1.png', { type: 'image/png' }))
    form.append('image_../evil', new File(['b'], 'evil.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it.each([[null], [1], ['text'], [[]]])('layers에 객체가 아닌 원소(%j)가 있으면 400이고 아무것도 쓰지 않는다(티켓 20260926_1456)', async (bad) => {
    const res = await POST(postReq(baseForm([makeTextLayer('t1', '이름'), bad])))
    expect(res.status).toBe(400)
    expect(uploadMock).not.toHaveBeenCalled()
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('텍스트 레이어 id는 경로에 쓰이지 않으므로 검사하지 않는다', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '프리셋 A', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)
    const res = await POST(postReq(baseForm([makeTextLayer('텍스트 1', '이름')])))
    expect(res.status).toBe(200)
  })

  it('UUID 형식 레이어 id와 image-layer 폴백 id는 통과한다', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '프리셋 A', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)
    const uuid = '3f2a9c1e-0000-4000-8000-0000000000aa'
    const fallback = 'image-layer-1727340000000-k3j9x2ab'
    const layers = [makeImageLayer(uuid, 'blob:http://localhost/a'), makeImageLayer(fallback, 'blob:http://localhost/b')]
    const form = baseForm(layers)
    form.append(`image_${uuid}`, new File(['a'], 'a.png', { type: 'image/png' }))
    form.append(`image_${fallback}`, new File(['b'], 'b.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    expect(uploadMock).toHaveBeenCalledTimes(2)
  })

  it('없는 id로 덮어쓰면 404이고 이미지를 업로드하지 않는다(존재 확인이 업로드보다 먼저)', async () => {
    presetsBuilder = makeQueryBuilder({ data: null, error: null })
    fromMock.mockImplementation(() => presetsBuilder)
    const layers = [makeImageLayer('i1', 'blob:http://localhost/abc')]
    const form = baseForm(layers)
    form.append('id', 'missing-id')
    form.append('image_i1', new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(404)
    expect(uploadMock).not.toHaveBeenCalled()
    expect(presetsBuilder.updatePayload).toBeUndefined()
  })

  it('존재 확인이 DB 오류면 500이고 업로드하지 않는다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    presetsBuilder = makeQueryBuilder({ data: null, error: { message: 'db down' } })
    fromMock.mockImplementation(() => presetsBuilder)
    const layers = [makeImageLayer('i1', 'blob:http://localhost/abc')]
    const form = baseForm(layers)
    form.append('id', 'existing-id')
    form.append('image_i1', new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(500)
    expect(JSON.stringify(await res.json())).not.toContain('db down')
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('존재하는 id로 덮어쓰면 그 id 폴더에 업로드한다', async () => {
    let call = 0
    presetsBuilder = makeQueryBuilder({ data: { id: 'existing-id' }, error: null })
    fromMock.mockImplementation(() => {
      call += 1
      if (call === 1) return presetsBuilder
      return makeQueryBuilder({
        data: { id: 'existing-id', name: '프리셋 A', stage_ratio: '1:1', created_at: 't1', updated_at: 't2' },
        error: null,
      })
    })
    const layers = [makeImageLayer('i1', 'blob:http://localhost/abc')]
    const form = baseForm(layers)
    form.append('id', 'existing-id')
    form.append('image_i1', new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    const [uploadPath] = uploadMock.mock.calls[0] as unknown as [string]
    expect(uploadPath).toBe('asset-generator/presets/existing-id/i1.png')
  })
})

describe('POST — 입력 경계(티켓 20260926_0201)', () => {
  function formWith(overrides: Record<string, string>) {
    const form = new FormData()
    const fields: Record<string, string> = { name: '프리셋 A', stageRatio: '1:1', targetType: 'badge', layers: '[]', ...overrides }
    for (const [key, value] of Object.entries(fields)) form.append(key, value)
    return form
  }

  it('이름이 60자면 통과하고 61자면 400이다', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '가', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)
    expect((await POST(postReq(formWith({ name: '가'.repeat(60) })))).status).toBe(200)
    expect((await POST(postReq(formWith({ name: '가'.repeat(61) })))).status).toBe(400)
  })

  it('허용 목록에 없는 stageRatio는 400', async () => {
    const res = await POST(postReq(formWith({ stageRatio: '3:2' })))
    expect(res.status).toBe(400)
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('stageRatio 16:9는 받아들여 stage_ratio로 저장한다(티켓 20261001_1202)', async () => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '프리셋 A', stage_ratio: '16:9', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)

    const res = await POST(postReq(formWith({ stageRatio: '16:9' })))
    expect(res.status).toBe(200)
    expect((presetsBuilder.insertPayload as { stage_ratio: string }).stage_ratio).toBe('16:9')
  })

  it('기존 세 비율(1:1·4:5·9:16)도 계속 받아들인다', async () => {
    for (const stageRatio of ['1:1', '4:5', '9:16']) {
      presetsBuilder = makeQueryBuilder({
        data: { id: 'new-preset-id', name: '프리셋 A', stage_ratio: stageRatio, created_at: 't1', updated_at: 't1' },
        error: null,
      })
      fromMock.mockImplementation(() => presetsBuilder)
      const res = await POST(postReq(formWith({ stageRatio })))
      expect(res.status).toBe(200)
    }
  })

  it('layers가 JSON이 아니면 400', async () => {
    const res = await POST(postReq(formWith({ layers: '{not json' })))
    expect(res.status).toBe(400)
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('layers가 배열이 아니면 400', async () => {
    const res = await POST(postReq(formWith({ layers: '{"a":1}' })))
    expect(res.status).toBe(400)
    expect(fromMock).not.toHaveBeenCalled()
  })
})

describe('DB·스토리지 오류 원문 미노출(티켓 20260926_1602)', () => {
  let errorSpy: { mock: { calls: unknown[][] }; mockRestore: () => void }

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    errorSpy.mockRestore()
  })

  function saveForm(layers: unknown[] = []) {
    const form = new FormData()
    form.append('name', '프리셋 A')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', JSON.stringify(layers))
    return form
  }

  async function expectFixedError(res: Response, raw: string) {
    expect(res.status).toBe(500)
    const text = JSON.stringify(await res.json())
    expect(text).not.toContain(raw)
    expect(errorSpy.mock.calls.some((c) => String(c[0]).startsWith('[presets'))).toBe(true)
  }

  it('목록 조회 오류(GET)', async () => {
    presetsBuilder = makeQueryBuilder({ data: null, error: { message: 'list boom' } })
    fromMock.mockImplementation(() => presetsBuilder)
    await expectFixedError(await GET(getReq()), 'list boom')
  })

  it('덮어쓰기 대상 조회 오류(POST)', async () => {
    presetsBuilder = makeQueryBuilder({ data: null, error: { message: 'find boom' } })
    fromMock.mockImplementation(() => presetsBuilder)
    const form = saveForm()
    form.append('id', 'existing-id')
    await expectFixedError(await POST(postReq(form)), 'find boom')
  })

  it('이미지 업로드 오류(POST)', async () => {
    uploadMock.mockResolvedValue({ error: { message: 'upload boom' } })
    const form = saveForm([makeImageLayer('i1', 'blob:http://localhost/abc')])
    form.append('image_i1', new File(['fake-png-bytes'], 'i1.png', { type: 'image/png' }))
    await expectFixedError(await POST(postReq(form)), 'upload boom')
  })

  it('신규 저장 insert 오류(POST)', async () => {
    presetsBuilder = makeQueryBuilder({ data: null, error: { message: 'insert boom' } })
    fromMock.mockImplementation(() => presetsBuilder)
    await expectFixedError(await POST(postReq(saveForm())), 'insert boom')
  })

  it('덮어쓰기 update 오류(POST)', async () => {
    let call = 0
    fromMock.mockImplementation(() => {
      call += 1
      return call === 1
        ? makeQueryBuilder({ data: { id: 'existing-id' }, error: null })
        : makeQueryBuilder({ data: null, error: { message: 'update boom' } })
    })
    const form = saveForm()
    form.append('id', 'existing-id')
    await expectFixedError(await POST(postReq(form)), 'update boom')
  })
})

describe('POST — 프리셋 저장 검증(티켓 20261007_1602)', () => {
  const STORAGE_HOST = 'ceehnkzdbecxwzxrhhns.supabase.co'

  beforeEach(() => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '프리셋', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)
  })

  function formWith(layers: unknown[], targetType = 'badge') {
    const form = new FormData()
    form.append('name', '프리셋')
    form.append('stageRatio', '1:1')
    form.append('targetType', targetType)
    form.append('layers', JSON.stringify(layers))
    return form
  }

  async function expectRejected(layers: unknown[], messagePart: string) {
    presetsBuilder.insert.mockClear()
    const res = await POST(postReq(formWith(layers)))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toContain(messagePart)
    expect(body.error).toMatch(/요\.$/)
    expect(presetsBuilder.insert).not.toHaveBeenCalled()
    expect(uploadMock).not.toHaveBeenCalled()
  }

  // 운영 DB 기존 프리셋 2개의 실제 모양(홈피드: 오버레이 켬, 미션: 오버레이 끔, 색 #ffffff, 같은 호스트)
  it('운영 기존 프리셋 홈피드 모양(overlayEnabled true·#ffffff·저장소 호스트)은 통과한다', async () => {
    const layers = [
      {
        ...makeImageLayer('i1', `https://${STORAGE_HOST}/storage/v1/object/public/images/asset-generator/presets/p1/i1.png`),
        overlayEnabled: true,
        overlayColor: '#ffffff',
      },
      makeTextLayer('t1', '홈피드'),
    ]
    const res = await POST(postReq(formWith(layers, 'home_feed')))
    expect(res.status).toBe(200)
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('운영 기존 프리셋 미션 모양(overlayEnabled false·#ffffff·저장소 호스트)은 통과한다', async () => {
    const layers = [
      {
        ...makeImageLayer('i1', `https://${STORAGE_HOST}/storage/v1/object/public/images/asset-generator/presets/p2/i1.png`),
        overlayEnabled: false,
        overlayColor: '#ffffff',
      },
    ]
    const res = await POST(postReq(formWith(layers, 'mission')))
    expect(res.status).toBe(200)
  })

  it('overlayColor가 #rrggbb가 아니면 400이다', async () => {
    for (const color of ['#fff', 'red', '#ggghhh', '#ffffff00', 'ffffff', 123]) {
      await expectRejected(
        [{ ...makeImageLayer('i1', `https://${STORAGE_HOST}/a.png`), overlayEnabled: true, overlayColor: color }],
        '오버레이 색'
      )
    }
  })

  it('overlayEnabled true인데 색이 없으면 400이다', async () => {
    await expectRejected([{ ...makeImageLayer('i1', `https://${STORAGE_HOST}/a.png`), overlayEnabled: true }], '색이 비어 있어요')
  })

  it('overlayEnabled false에 색이 없으면 통과한다', async () => {
    const res = await POST(postReq(formWith([{ ...makeImageLayer('i1', `https://${STORAGE_HOST}/a.png`), overlayEnabled: false }])))
    expect(res.status).toBe(200)
  })

  it('저장소 호스트가 아닌 이미지 주소는 400이다(다른 호스트·http·서브도메인 위장)', async () => {
    for (const url of [
      'https://evil.example.com/a.png',
      `http://${STORAGE_HOST}/a.png`,
      `https://${STORAGE_HOST}.evil.com/a.png`,
      `https://evil.com/${STORAGE_HOST}/a.png`,
      'https://',
    ]) {
      await expectRejected([makeImageLayer('i1', url)], '이미지 주소')
    }
  })

  it('NEXT_PUBLIC_SUPABASE_URL이 없으면 저장된 주소를 모두 거절한다', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    await expectRejected([makeImageLayer('i1', `https://${STORAGE_HOST}/a.png`)], '이미지 주소')
  })

  it('blob URL은 호스트 검사 대상이 아니라 업로드 경로로 간다', async () => {
    const form = formWith([makeImageLayer('i1', 'blob:http://localhost/abc')])
    form.append('image_i1', new File(['x'], 'i1.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    expect(uploadMock).toHaveBeenCalledTimes(1)
  })
})

describe('POST — 모드별 설정값 engineState(티켓 20261103_1736)', () => {
  const STORAGE_HOST = 'ceehnkzdbecxwzxrhhns.supabase.co'

  function makeEngineState(overrides: Record<string, unknown> = {}) {
    return {
      mode: '3d',
      version: 1,
      state: {
        source: 'svg',
        fontFamily: 'Poppins',
        fontWeight: 700,
        text: 'JAM',
        params: {
          depth: 0.3,
          frameWidth: 0.03,
          frameFrontProtrusion: 0.016,
          frameBevelRadius: 0.0145,
          tileBevelRadius: 0.016,
          tileThickness: 0.036,
          cornerRadiusOuter: 0.05,
          cornerRadiusInner: 0.04,
          gap: 0.0012,
        },
        paletteId: 'steel-sky',
        frameColor: '#9ba3ab',
        tileColor: '#7cc4f0',
        rotX: 14,
        rotY: 22,
        rotZ: 3,
        zoom: 100,
        view: 'perspective',
        svgName: 'logo.svg',
        ...overrides,
      },
    }
  }

  function baseForm() {
    const form = new FormData()
    form.append('name', '프리셋')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', '[]')
    return form
  }

  beforeEach(() => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '프리셋', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)
  })

  it('정상 값은 검증해 insert payload의 engine_state에 담는다', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeEngineState({ svgName: undefined })))
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    const payload = presetsBuilder.insertPayload as { engine_state: { mode: string; version: number; state: Record<string, unknown> } }
    expect(payload.engine_state).toMatchObject({ mode: '3d', version: 1, state: { zoom: 100, view: 'perspective' } })
    expect(payload.engine_state.state).not.toHaveProperty('svgUrl')
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('올린 SVG는 프리셋 폴더에 올리고 state에는 주소만 담는다', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeEngineState()))
    form.append('engineSvg', new File(['<svg></svg>'], 'engine-3d.svg', { type: 'image/svg+xml' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    expect(uploadMock).toHaveBeenCalledTimes(1)
    const [path, , options] = uploadMock.mock.calls[0] as unknown as [string, Buffer, { contentType: string }]
    expect(path).toMatch(/^asset-generator\/presets\/[^/]+\/engine-3d\.svg$/)
    expect(options.contentType).toBe('image/svg+xml')
    const payload = presetsBuilder.insertPayload as { engine_state: { state: Record<string, unknown> } }
    expect(payload.engine_state.state.svgUrl).toBe(`https://${STORAGE_HOST}/images/${path}`)
    expect(payload.engine_state.state.svgName).toBe('logo.svg')
    expect(JSON.stringify(payload.engine_state)).not.toContain('<svg')
  })

  it('클라이언트가 보낸 svgUrl은 파일이 없으면 버린다', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeEngineState({ svgUrl: `https://${STORAGE_HOST}/images/other.svg` })))
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    const payload = presetsBuilder.insertPayload as { engine_state: { state: Record<string, unknown> } }
    expect(payload.engine_state.state).not.toHaveProperty('svgUrl')
    expect(payload.engine_state.state).not.toHaveProperty('svgName')
  })

  it('engineState 칸이 없으면 engine_state는 null이다(기존 동작)', async () => {
    const res = await POST(postReq(baseForm()))
    expect(res.status).toBe(200)
    expect((presetsBuilder.insertPayload as { engine_state: unknown }).engine_state).toBeNull()
  })

  async function expectRejected(form: FormData, messagePart: string) {
    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toContain(messagePart)
    expect(body.error).toMatch(/요\.$/)
    expect(presetsBuilder.insert).not.toHaveBeenCalled()
    expect(uploadMock).not.toHaveBeenCalled()
  }

  it('JSON이 아니면 400이다', async () => {
    const form = baseForm()
    form.append('engineState', '{not json')
    await expectRejected(form, '제작 설정')
  })

  it('숫자가 유한수가 아니거나 알 수 없는 mode면 400이다', async () => {
    const bad = baseForm()
    bad.append('engineState', JSON.stringify(makeEngineState({ rotX: null })))
    await expectRejected(bad, '제작 설정')
    const unknown = baseForm()
    unknown.append('engineState', JSON.stringify({ ...makeEngineState(), mode: 'cube' }))
    await expectRejected(unknown, '모드나 버전')
  })

  it('32KB를 넘으면 400이고 파일을 올리지 않는다', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeEngineState({ text: 'x'.repeat(40 * 1024) })))
    form.append('engineSvg', new File(['<svg></svg>'], 'engine-3d.svg', { type: 'image/svg+xml' }))
    await expectRejected(form, '32KB')
  })

  it('저장소가 아닌 svgUrl이 들어 있으면 400이다', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeEngineState({ svgUrl: 'https://evil.com/a.svg' })))
    await expectRejected(form, '제작 설정')
  })

  it('덮어쓸 때 engineState가 없으면 update payload의 engine_state를 null로 비운다', async () => {
    let call = 0
    presetsBuilder = makeQueryBuilder({ data: { id: 'existing-id' }, error: null })
    fromMock.mockImplementation(() => {
      call += 1
      if (call === 1) return presetsBuilder
      const updateBuilder = makeQueryBuilder({
        data: { id: 'existing-id', name: '프리셋', stage_ratio: '1:1', created_at: 't1', updated_at: 't2' },
        error: null,
      })
      presetsBuilder = updateBuilder
      return updateBuilder
    })
    const form = baseForm()
    form.append('id', 'existing-id')
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    expect((presetsBuilder.updatePayload as { engine_state: unknown }).engine_state).toBeNull()
  })
})

describe('POST — 제작 탭 전체 값 v2 studio(티켓 20261130_1530)', () => {
  const STORAGE_HOST = 'ceehnkzdbecxwzxrhhns.supabase.co'
  type Loose = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any -- 사유: 테스트 픽스처를 자유롭게 고치기 위한 느슨한 타입

  function makeStudio(patch: (state: Loose) => void = () => {}) {
    const state: Loose = {
      engineMode: 'ribbon',
      shape: {
        shape: 'tube', glyph: 'custom1',
        segments: [{ h: 120, rt: 40, rb: 40, w: 100 }],
        width: 300, overlap: 10, metaball: false, merge: 30, soft: 38, scale: 100, rotation: 0, warp: 0,
        grad: 'morning', colors: ['#6938ef', '#f8667f', '#ff9446', '#6f8cff', '#1c4fe0', '#9db4ff'],
        direction: 0, flow: 50, shift: 0, contour: 20, rim: 30, bgMode: 'gradient', bgA: '#3f78f2', bgB: '#f8607f',
        bgAngle: 135, grain: 10, animate: true, speed: 50, metal: 0, vivid: 0, seed: 3,
      },
      customShapes: [{ key: 'custom1', name: '별', width: 380, ext: 'png', url: `https://${STORAGE_HOST}/images/old.png` }],
      ribbon: {
        sizePct: 22, blurPct: 0, rotationDeg: 0, followPath: false, direction: 'h',
        backgroundColor: '#ff1a00', startColor: '#ff1a00', endColor: '#ff4dff', linkStartToBackground: true,
        irregularityPct: 35, seed: 7, speed: 1500, gap: 14, count: 260,
        source: { kind: 'upload', ext: 'svg', fileName: 'stamp.svg' },
      },
      logo3d: {
        source: 'font', fontFamily: 'Poppins', fontWeight: 700, text: 'JAM',
        params: { depth: 0.3, frameWidth: 0.03, frameFrontProtrusion: 0.016, frameBevelRadius: 0.0145, tileBevelRadius: 0.016, tileThickness: 0.036, cornerRadiusOuter: 0.05, cornerRadiusInner: 0.04, gap: 0.0012 },
        paletteId: 'steel-sky', frameColor: '#9ba3ab', tileColor: '#7cc4f0', rotX: 14, rotY: 22, rotZ: 3, zoom: 100, view: 'perspective',
      },
      randOn: Object.fromEntries(['count', 'heights', 'radii', 'overlap', 'metaball', 'colors', 'size', 'rotation', 'warp', 'soft'].map((k) => [k, true])),
      exportSize: 2048,
      videoSize: 1080,
    }
    patch(state)
    return { mode: 'studio', version: 2, state }
  }

  function baseForm() {
    const form = new FormData()
    form.append('name', '프리셋')
    form.append('stageRatio', '1:1')
    form.append('targetType', 'badge')
    form.append('layers', '[]')
    return form
  }

  beforeEach(() => {
    presetsBuilder = makeQueryBuilder({
      data: { id: 'new-preset-id', name: '프리셋', stage_ratio: '1:1', created_at: 't1', updated_at: 't1' },
      error: null,
    })
    fromMock.mockImplementation(() => presetsBuilder)
  })

  it('업로드 파일을 각 경로에 올리고 주소만 담는다(클라이언트 주소는 덮는다)', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeStudio()))
    form.append('ribbonSource', new File(['<svg></svg>'], 'stamp.svg', { type: 'image/svg+xml' }))
    form.append('shapeSource_custom1', new File(['png'], 'star.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    const paths = uploadMock.mock.calls.map((c) => (c as unknown as [string])[0])
    expect(paths).toHaveLength(2)
    expect(paths.some((p) => /^asset-generator\/presets\/[^/]+\/ribbon-source\.svg$/.test(p))).toBe(true)
    const shapePath = paths.find((p) => /\/shape-custom1\.png$/.test(p))!
    const payload = presetsBuilder.insertPayload as { engine_state: { mode: string; state: Loose } }
    expect(payload.engine_state.mode).toBe('studio')
    expect(payload.engine_state.state.customShapes[0].url).toBe(`https://${STORAGE_HOST}/images/${shapePath}`)
    expect(payload.engine_state.state.ribbon.source.url).toMatch(/ribbon-source\.svg$/)
  })

  it('파일이 없으면 주소 없이 저장하고 업로드하지 않는다', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeStudio()))
    const res = await POST(postReq(form))
    expect(res.status).toBe(200)
    expect(uploadMock).not.toHaveBeenCalled()
    const payload = presetsBuilder.insertPayload as { engine_state: { state: Loose } }
    expect(payload.engine_state.state.customShapes[0]).not.toHaveProperty('url')
    expect(payload.engine_state.state.ribbon.source).not.toHaveProperty('url')
  })

  it('깨진 v2 값은 400이고 파일을 올리지 않는다', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeStudio((s) => (s.shape.bgA = 'red'))))
    form.append('shapeSource_custom1', new File(['png'], 'star.png', { type: 'image/png' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
    expect(uploadMock).not.toHaveBeenCalled()
  })

  it('5MB를 넘는 파일은 400이다', async () => {
    const form = baseForm()
    form.append('engineState', JSON.stringify(makeStudio()))
    form.append('ribbonSource', new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.svg', { type: 'image/svg+xml' }))
    const res = await POST(postReq(form))
    expect(res.status).toBe(400)
    expect(uploadMock).not.toHaveBeenCalled()
  })

  describe('«유지» 항목(티켓 20261130_1701)', () => {
    const OLD = (name: string) => `https://${STORAGE_HOST}/images/asset-generator/presets/existing-id/${name}`
    const priorRow = () => {
      const prior = makeStudio((s) => {
        s.customShapes = [{ key: 'custom1', name: '별', width: 380, ext: 'svg', url: OLD('shape-custom1.svg') }]
        s.ribbon.source = { kind: 'upload', ext: 'png', fileName: 'old-stamp.png', url: OLD('ribbon-source.png') }
        s.logo3d.source = 'svg'
        s.logo3d.svgName = 'old.svg'
        s.logo3d.svgUrl = OLD('engine-3d.svg')
      })
      return prior
    }
    const useRow = (engineState: unknown) => {
      presetsBuilder = makeQueryBuilder({
        data: { id: 'existing-id', engine_state: engineState, name: '프리셋', stage_ratio: '1:1', created_at: 't1', updated_at: 't2' },
        error: null,
      })
      fromMock.mockImplementation(() => presetsBuilder)
    }
    const keepRequest = (id: string | null) => {
      const form = baseForm()
      if (id) form.append('id', id)
      form.append(
        'engineState',
        JSON.stringify(
          makeStudio((s) => {
            s.customShapes = [{ key: 'custom1', name: '별', width: 380, ext: 'png', keep: true }]
            s.ribbon.source = { kind: 'upload', ext: 'png', fileName: 'old-stamp.png', keep: true }
            s.logo3d.source = 'svg'
            s.logo3d.svgName = 'old.svg'
            s.logo3d.keep = true
          })
        )
      )
      return form
    }
    const saved = () => (presetsBuilder.updatePayload as { engine_state: { state: Loose } }).engine_state.state

    it('덮어쓰기에서 그 행의 기존 주소를 옮기고 keep은 남기지 않는다', async () => {
      useRow(priorRow())
      const res = await POST(postReq(keepRequest('existing-id')))
      expect(res.status).toBe(200)
      expect(uploadMock).not.toHaveBeenCalled()
      const s = saved()
      expect(s.customShapes).toEqual([{ key: 'custom1', name: '별', width: 380, ext: 'svg', url: OLD('shape-custom1.svg') }])
      expect(s.ribbon.source).toEqual({ kind: 'upload', ext: 'png', fileName: 'old-stamp.png', url: OLD('ribbon-source.png') })
      expect(s.logo3d.svgUrl).toBe(OLD('engine-3d.svg'))
      expect(s.logo3d.svgName).toBe('old.svg')
      expect(JSON.stringify(presetsBuilder.updatePayload)).not.toContain('keep')
    })

    it('새 저장(id 없음)에서는 keep을 무시한다 — 주소를 만들지 않는다', async () => {
      const res = await POST(postReq(keepRequest(null)))
      expect(res.status).toBe(200)
      const state = (presetsBuilder.insertPayload as { engine_state: { state: Loose } }).engine_state.state
      expect(state.customShapes).toEqual([])
      expect(state.ribbon.source).toEqual({ kind: 'letter', letter: 'J' })
      expect(state.logo3d).not.toHaveProperty('svgUrl')
      expect(JSON.stringify(presetsBuilder.insertPayload)).not.toContain('keep')
    })

    it('행에 옮길 주소가 없으면 지금처럼 뺀다(쉐입 제외·리본 글자 J·3D SVG 없음)', async () => {
      useRow(null)
      const res = await POST(postReq(keepRequest('existing-id')))
      expect(res.status).toBe(200)
      const s = saved()
      expect(s.customShapes).toEqual([])
      expect(s.ribbon.source).toEqual({ kind: 'letter', letter: 'J' })
      expect(s.logo3d).not.toHaveProperty('svgUrl')
    })

    it('같은 요청에 파일이 있으면 파일이 우선한다', async () => {
      useRow(priorRow())
      const form = keepRequest('existing-id')
      form.append('shapeSource_custom1', new File(['png'], 'star.png', { type: 'image/png' }))
      form.append('ribbonSource', new File(['png'], 'stamp.png', { type: 'image/png' }))
      form.append('engineSvg', new File(['<svg></svg>'], 'new.svg', { type: 'image/svg+xml' }))
      const res = await POST(postReq(form))
      expect(res.status).toBe(200)
      expect(uploadMock).toHaveBeenCalledTimes(3)
      const s = saved()
      expect(s.customShapes[0].url).toMatch(/shape-custom1\.png$/)
      expect(s.ribbon.source.url).toMatch(/ribbon-source\.png$/)
      expect(s.logo3d.svgUrl).toMatch(/engine-3d\.svg$/)
    })

    it('v1 3D 행의 SVG 주소도 옮긴다', async () => {
      const v1 = { mode: '3d', version: 1, state: { ...(priorRow().state.logo3d as Loose) } }
      useRow(v1)
      const form = keepRequest('existing-id')
      const res = await POST(postReq(form))
      expect(res.status).toBe(200)
      expect(saved().logo3d.svgUrl).toBe(OLD('engine-3d.svg'))
    })

    it('keep에 true가 아닌 값이 오면 400이다', async () => {
      const form = baseForm()
      form.append('engineState', JSON.stringify(makeStudio((s) => (s.customShapes[0].keep = 'yes'))))
      const res = await POST(postReq(form))
      expect(res.status).toBe(400)
    })

    it('클라이언트가 keep과 함께 보낸 주소는 저장하지 않는다', async () => {
      useRow(priorRow())
      const form = baseForm()
      form.append('id', 'existing-id')
      form.append(
        'engineState',
        JSON.stringify(makeStudio((s) => (s.customShapes = [{ key: 'custom1', name: '별', width: 380, ext: 'png', keep: true, url: `https://${STORAGE_HOST}/images/evil.png` }]))),
      )
      await POST(postReq(form))
      expect(saved().customShapes[0].url).toBe(OLD('shape-custom1.svg'))
    })
  })
})
