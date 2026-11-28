/**
 * 정책 대시보드와 생태계 상황판이 함께 쓰는 정책 실시간 설정값 읽기 (티켓 20261026_2027 3-1). 서버에서만 쓴다.
 *
 * 설정값 여섯 묶음(잼·어뷰징·조합·인벤토리·시스템 드랍·챕터 오름 보상)을 따로 읽고(`Promise.allSettled`) 읽은 것만 한 객체로 합친다. 한 묶음이 실패해도 던지지 않고
 * 그 묶음의 값만 빠진다(정책 카드는 값이 없으면 «읽지 못함» 쪽으로 보인다).
 */
import { getJamPolicy } from '@/lib/jam/policy'
import { getAbusingPolicy } from '@/lib/abusing/policy'
import { getCombinePolicy } from '@/lib/combine/policy'
import { getInventoryPolicy } from '@/lib/inventory/policy'
import { getAmbientDropConfig } from '@/lib/ambient-drop/config'
import { getChapterRewardPolicy } from '@/lib/chapter/reward/policy'
import { createServiceClient } from '@/lib/supabase/server'

/**
 * 챕터 오름 보상 설정(`chapter_reward_policy`) 읽기. 읽지 못하면 던진다(호출부가 그 묶음만 뺀다).
 * 클라이언트 생성이 던져도 그 묶음의 실패로 다루도록 함수 안에서 만든다.
 */
export async function loadChapterRewardPolicyValues() {
  return getChapterRewardPolicy(createServiceClient())
}

export async function loadPolicyLiveValues(): Promise<Record<string, unknown>> {
  const [jamRes, abusingRes, combineRes, inventoryRes, ambientRes, chapterRewardRes] =
    await Promise.allSettled([
      getJamPolicy(),
      getAbusingPolicy(),
      getCombinePolicy(),
      getInventoryPolicy(),
      getAmbientDropConfig(),
      loadChapterRewardPolicyValues(),
    ])

  // 챕터 오름 보상 설정의 `rarity_*`는 시스템 드랍 설정(`ambient_drop_config`)과 열 이름이 같다. 보상 값을 맨 앞에 두어
  // 다른 묶음이 같은 키를 가지면 그쪽 값이 이긴다(카드는 `adminLink.liveField`로 키 하나만 읽고, 보상 카드가 읽는 키는
  // 겹치지 않는 `pity_epic_threshold`뿐이다).
  return {
    ...(chapterRewardRes.status === 'fulfilled' ? chapterRewardRes.value : {}),
    ...(jamRes.status === 'fulfilled' ? jamRes.value : {}),
    ...(abusingRes.status === 'fulfilled' ? abusingRes.value : {}),
    ...(combineRes.status === 'fulfilled' ? combineRes.value : {}),
    ...(inventoryRes.status === 'fulfilled' ? inventoryRes.value : {}),
    ...(ambientRes.status === 'fulfilled' ? ambientRes.value : {}),
  }
}
