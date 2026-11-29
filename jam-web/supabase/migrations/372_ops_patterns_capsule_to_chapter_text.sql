-- 372: 운영 패턴 사전(ops_patterns) 6행의 «캡슐» 문장을 챕터 구조 문장으로 바꾼다 (티켓 20261127_1745 잔여 1, 챕터 게이지 전환 배포 창)
-- 원천: scripts/data/ops-pattern-topics.json(2026-11-28 C12에서 «캡슐» 18곳을 챕터 문장으로 고친 원고). 이 파일은 그 원고에서 P21·P22·P24·P25·P36·P38의
--   name·principle·user_experience·menus·angles를 옮겨 만들었다(angles 각 항목에는 312와 같이 그 주제의 needs를 넣는다). 손으로 고친 문장은 없다.
-- 312(ON CONFLICT DO NOTHING 시드)는 이미 적용돼 다시 돌려도 기존 행을 바꾸지 않으므로 UPDATE로 고친다.
--
-- 대상 조건: origin = 'seed' AND updated_by IS NULL(사람이 고친 적 없는 행만). 2026-11-30 읽기: 6행 모두 seed, updated_by NULL, created_at = updated_at = 2026-11-02.
-- P24 topic 키(service/capsule-chapter)는 바꾸지 않는다. 화면에 보이지 않는 내부 키이고 트렌드 리서치 폴더 규칙(docs/operations/trendresearch/README.md 92줄)과
--   지난 주간 보고서가 같은 키를 쓰므로, 키를 바꾸면 그 규칙을 함께 옮겨야 한다(카리나 판단 2026-11-30, 사용자에게 보고).
-- 백업: 바꾸기 전 6행 전체를 ops_patterns_backup_372에 남긴다. 되돌림 SQL은 파일 끝.
-- 실행: BEGIN/COMMIT 포함, 한 번의 호출.

BEGIN;

CREATE TABLE public.ops_patterns_backup_372 AS
  SELECT * FROM public.ops_patterns WHERE pattern_no IN ('P21','P22','P24','P25','P36','P38');
ALTER TABLE public.ops_patterns_backup_372 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ops_patterns_backup_372 FROM anon, authenticated;

UPDATE public.ops_patterns
   SET name = '액티비티 배지',
       principle = '액티비티 배지는 어떤 움직임이었나와 서비스에서 무엇을 했나를 기록한다. 조건은 시간대(새벽·오전·점심·오후·저녁·밤), 요일·주말, 월·계절, 종목, 거리·페이스·움직인 시간·오른 높이·해발, 누적과 연속, 장소 종류, 서비스 활동 횟수(믹스·드랍·픽업·컬렉션 완성 등), 팔로워 수다. 숨김 배지는 소개하지 않는다. 밤 배지는 트라이브 서사를 담지 않는다.',
       user_experience = '내 움직임이 이름 붙은 배지로 돌아오고, 다음 단계까지 얼마 남았는지가 한 줄로 보인다.',
       menus = ARRAY['배지', '미션', '홈피드']::text[],
       angles = '[{"type": "소개", "title": "이번 주 받을 수 있는 계열 하나", "note": "조건과 서사를 한 계열씩 소개한다", "needs": ["badges", "kpi"]}, {"type": "소개", "title": "시간대 배지", "note": "새벽형, 저녁형처럼 시간대 조건이 붙은 배지를 소개한다", "needs": ["badges", "kpi"]}, {"type": "소개", "title": "계절 배지", "note": "지금 계절에만 받는 배지를 소개한다", "needs": ["badges", "kpi"]}, {"type": "소개", "title": "종목별 배지", "note": "걷기·러닝·자전거·등산 배지를 종목마다 소개한다", "needs": ["badges", "kpi"]}, {"type": "소개", "title": "단계 배지의 다음 단계", "note": "Common에서 Mystic까지 단계의 조건 값을 보여 준다", "needs": ["badges", "kpi"]}, {"type": "미션", "title": "이번 주 활동 N회·연속 N일", "note": "활동 횟수와 연속 일수 조건 미션", "needs": ["badges", "kpi"]}, {"type": "큐레이션", "title": "받기 쉬운 배지 3개", "note": "Common 중심으로 조건이 가벼운 배지를 소개한다", "needs": ["badges", "kpi"]}, {"type": "큐레이션", "title": "아직 받은 사람이 적은 배지 3개", "note": "획득 수 집계로 고른다(개인 없음)", "needs": ["badges", "kpi"]}, {"type": "소개", "title": "서비스 안에서 한 일로 받는 배지", "note": "믹스·드랍·챕터 보상으로 받는 배지를 소개한다", "needs": ["badges", "kpi"]}, {"type": "현황", "title": "새로 열린 계열", "note": "새 계열의 이름과 조건을 알린다", "needs": ["badges", "kpi"]}, {"type": "회고", "title": "지난주 가장 많이 받은 배지", "note": "획득 수 집계(개인 없음)", "needs": ["badges", "kpi"]}]'::jsonb,
       updated_at = now(),
       updated_by = 'migration-372'
 WHERE pattern_no = 'P21' AND origin = 'seed' AND updated_by IS NULL;

UPDATE public.ops_patterns
   SET name = '아이템 배지와 컬렉션',
       principle = '컬렉션은 9종이 4등급(Common·Rare·Epic·Mystic)으로 있고 같은 등급으로 9칸을 채우면 완성이다. 처음 연 컬렉션 15개에서 시작해 석 달마다 하나씩 늘어난다. 아이템 배지는 개체마다 일련번호가 있다. 얻는 길은 챕터 보상·미션 보상·드랍 픽업·믹스다(item-paths로 읽는다).',
       user_experience = '컬렉션 한 칸을 채울 길이 눈에 보여서, 이번 주에 어디서 무엇을 하면 그 칸이 채워지는지 안다.',
       menus = ARRAY['컬렉션', '인벤토리', '믹스', '홈피드']::text[],
       angles = '[{"type": "소개", "title": "컬렉션 한 개의 9종과 4등급", "note": "한 컬렉션의 구성과 이야기를 소개한다", "needs": ["item-paths"]}, {"type": "현황", "title": "새로 열린 컬렉션", "note": "석 달마다 열리는 컬렉션을 알린다", "needs": ["item-paths"]}, {"type": "큐레이션", "title": "열린 컬렉션 3개와 얻는 길", "note": "컬렉션마다 얻는 길을 item-paths로 보여 준다", "needs": ["item-paths"]}, {"type": "미션", "title": "컬렉션 칸 N개 채우기", "note": "칸 수 조건 미션(조건 확인 필요)", "needs": ["item-paths"]}, {"type": "미션", "title": "한 등급 완성", "note": "등급별 완성 보상(Common 100~Mystic 800포인트)을 조건으로 보여 준다", "needs": ["item-paths"]}, {"type": "소개", "title": "트라이브를 넘어 꽂을 수 있는 컬렉션", "note": "다른 트라이브의 아이템 배지를 꽂을 수 있는 컬렉션 한 개를 소개한다", "needs": ["item-paths"]}, {"type": "이야기", "title": "컬렉션에 담긴 이야기 한 칸씩", "note": "칸마다 이야기를 회차로 푼다", "needs": ["item-paths"]}, {"type": "현황", "title": "이번 주 컬렉션 완성 건수", "note": "완성 집계(개인 없음)", "needs": ["item-paths"]}, {"type": "큐레이션", "title": "이번 주 얻기 쉬운 길", "note": "동기화·챕터 보상·픽업 중 가까운 길을 소개한다", "needs": ["item-paths"]}, {"type": "회고", "title": "지난주 모두가 채운 칸", "note": "채운 칸 합계(집계만)", "needs": ["item-paths"]}]'::jsonb,
       updated_at = now(),
       updated_by = 'migration-372'
 WHERE pattern_no = 'P22' AND origin = 'seed' AND updated_by IS NULL;

UPDATE public.ops_patterns
   SET name = '챕터',
       principle = '받은 잼이 쌓여 필요한 잼에 닿으면 챕터가 오르고, 넘친 잼은 다음 챕터로 이월한다. 챕터가 오를 때 챕터 보상으로 아이템 배지가 나오며, 다른 트라이브의 것도 확률로 나온다(확률 안내 페이지). 챕터는 남과 겨루는 값이 아니다. 홈의 챕터 게이지 카드에 챕터 번호와 게이지가 보인다. 운영 신호(챕터 오름 수, 대기 보상 유저 비율)의 주의·중단 임계는 오픈 4주 관찰값으로 정한다.',
       user_experience = '운동을 마치고 동기화하면 챕터 게이지가 차올라, 챕터가 오를 때 아이템 배지가 보상으로 돌아온다.',
       menus = ARRAY['챕터', '홈피드', '프로필']::text[],
       angles = '[{"type": "유도", "title": "어제 한 활동 동기화하기", "note": "동기화하지 않은 활동이 있는 유저에게 권한다(개인화)", "needs": ["kpi"]}, {"type": "미션", "title": "이번 주 활동 거리·시간·횟수 N", "note": "거리·움직인 시간·활동 횟수 조건", "needs": ["kpi"]}, {"type": "소개", "title": "챕터 보상으로 나온 아이템 배지 한 개", "note": "챕터 보상으로 나올 수 있는 아이템 배지를 소개한다(확률은 확률 안내 페이지)", "needs": ["kpi"]}, {"type": "소개", "title": "챕터가 오를 때 받는 챕터 배지", "note": "다음 챕터의 챕터 배지를 소개한다", "needs": ["kpi"]}, {"type": "회고", "title": "지난주의 나와 견주기", "note": "지난주 활동량과 비교한 카드(개인화, 순위 없음)", "needs": ["kpi"]}, {"type": "현황", "title": "이번 주 챕터가 오른 횟수", "note": "전체 합계(집계만)", "needs": ["kpi"]}, {"type": "소개", "title": "잠긴 채 나온 아이템 배지", "note": "잠김 표시와 여는 값을 보여 준다", "needs": ["kpi"]}, {"type": "이야기", "title": "챕터가 오른 장면", "note": "챕터가 오른 순간을 서사로 풀되 개인을 드러내지 않는다", "needs": ["kpi"]}, {"type": "미션", "title": "연속 활동 N일", "note": "연속 일수 조건, 쉬어도 이미 받은 배지는 잃지 않는다", "needs": ["kpi"]}, {"type": "유도", "title": "인벤토리 칸 비우고 받기", "note": "빈칸이 없어 못 받은 보상이 있을 때 비우는 길을 안내한다(개인화)", "needs": ["kpi"]}]'::jsonb,
       updated_at = now(),
       updated_by = 'migration-372'
 WHERE pattern_no = 'P24' AND origin = 'seed' AND updated_by IS NULL;

UPDATE public.ops_patterns
   SET name = '트라이브',
       principle = '트라이브는 다섯이고 가입 때 하나를 고른다. 소속은 받는 아이템 배지의 출처를 정하며 기능과 규칙은 트라이브마다 같다. 미션은 트라이브 미션(참가 트라이브 제한)과 공통 미션이 있다. 세계관은 윈터가 검수한다.',
       user_experience = '내 트라이브의 이야기와 컬렉션을 따라가고, 다른 트라이브의 것은 드랍·챕터 보상·믹스로 얻는 재미를 안다.',
       menus = ARRAY['트라이브', '컬렉션', '미션', '믹스']::text[],
       angles = '[{"type": "이야기", "title": "이번 주 트라이브 한 곳의 이야기", "note": "세계관 장면 하나를 풀고 컬렉션이나 미션으로 잇는다", "needs": ["item-paths", "trends"]}, {"type": "미션", "title": "트라이브 미션", "note": "참가 트라이브를 제한한 미션(조건 확인 필요)", "needs": ["item-paths", "trends"]}, {"type": "미션", "title": "공통 미션", "note": "모든 트라이브가 참가하는 미션", "needs": ["item-paths", "trends"]}, {"type": "큐레이션", "title": "다섯 트라이브의 컬렉션 하나씩", "note": "트라이브마다 컬렉션 한 개를 소개한다", "needs": ["item-paths", "trends"]}, {"type": "소개", "title": "다른 트라이브의 아이템 배지를 얻는 길", "note": "드랍 픽업, 챕터 보상, 믹스, 미션 보상 중 한 길을 구체적인 아이템 배지로 소개한다", "needs": ["item-paths", "trends"]}, {"type": "이야기", "title": "트라이브 컬렉션 이야기 회차", "note": "회차마다 카드 한 장", "needs": ["item-paths", "trends"]}, {"type": "이야기", "title": "절기와 기념일에 닿는 세계관", "note": "입동 같은 절기에 맞는 장면", "needs": ["item-paths", "trends"]}, {"type": "현황", "title": "트라이브가 함께 놓은 드랍 합계", "note": "순위 없이 합계만", "needs": ["item-paths", "trends"]}, {"type": "소개", "title": "새로 열리는 컬렉션 예고", "note": "석 달마다 열리는 컬렉션의 첫 장면", "needs": ["item-paths", "trends"]}, {"type": "이야기", "title": "세계관 속 장소 이야기", "note": "체크인 장소와 세계관 장면을 잇는다", "needs": ["item-paths", "trends"]}]'::jsonb,
       updated_at = now(),
       updated_by = 'migration-372'
 WHERE pattern_no = 'P25' AND origin = 'seed' AND updated_by IS NULL;

UPDATE public.ops_patterns
   SET name = '묶음: 우리 트라이브',
       principle = '트라이브 이야기, 컬렉션, 믹스 단서를 한 트라이브의 한 주로 묶는다. 윈터가 세계관을 검수하고 설명은 조건표처럼 명확히 쓴다.',
       user_experience = '내 트라이브의 한 주가 이야기와 컬렉션과 미션으로 이어져 있다.',
       menus = ARRAY['트라이브', '컬렉션', '믹스', '미션']::text[],
       angles = '[{"type": "이야기", "title": "트라이브 이야기 1막", "note": "한 주의 시작 장면", "needs": ["item-paths", "trends"]}, {"type": "소개", "title": "그 트라이브의 컬렉션 한 개", "note": "구성과 얻는 길", "needs": ["item-paths", "trends"]}, {"type": "미션", "title": "트라이브 미션", "note": "참가 트라이브 제한(조건 확인 필요)", "needs": ["item-paths", "trends"]}, {"type": "소개", "title": "단서 레시피 한 단계", "note": "트라이브를 넘는 재료", "needs": ["item-paths", "trends"]}, {"type": "현황", "title": "그 트라이브가 이번 주 놓은 드랍", "note": "합계만", "needs": ["item-paths", "trends"]}, {"type": "이야기", "title": "트라이브 이야기 2막", "note": "주 후반 장면", "needs": ["item-paths", "trends"]}, {"type": "큐레이션", "title": "그 트라이브 컬렉션의 얻는 길 3가지", "note": "동기화·챕터 보상·미션 보상 중 가까운 길", "needs": ["item-paths", "trends"]}, {"type": "유도", "title": "다른 트라이브의 것을 주워 보기", "note": "드랍 픽업으로 얻는 길을 장소 한 곳과 함께 권한다", "needs": ["item-paths", "trends"]}, {"type": "회고", "title": "지난주 이 트라이브에서 완성된 컬렉션 수", "note": "집계만, 순위 없음", "needs": ["item-paths", "trends"]}, {"type": "이야기", "title": "트라이브 이야기 3막", "note": "주 마지막 장면과 다음 주 예고", "needs": ["item-paths", "trends"]}]'::jsonb,
       updated_at = now(),
       updated_by = 'migration-372'
 WHERE pattern_no = 'P36' AND origin = 'seed' AND updated_by IS NULL;

UPDATE public.ops_patterns
   SET name = '묶음: 다시 돌아오기',
       principle = '쉬다 돌아온 유저를 나무라지 않고 맞는다. 회복 배지(활동 공백 뒤 첫 활동), 챕터, 지난주의 나를 한 묶음으로 둔다. 주에 며칠만 나와도 인정한다.',
       user_experience = '며칠 쉬어도 다시 나온 날이 환영받고 가볍게 이어 갈 목표가 생긴다.',
       menus = ARRAY['배지', '챕터', '홈피드', '미션']::text[],
       angles = '[{"type": "소개", "title": "쉬었다 돌아온 날 받는 회복 배지", "note": "활동 공백 뒤 첫 활동 조건", "needs": ["badges", "kpi"]}, {"type": "미션", "title": "10분 활동 한 번", "note": "인정 최소 시간 조건", "needs": ["badges", "kpi"]}, {"type": "회고", "title": "지난주의 나와 견주기", "note": "개인화, 순위 없음", "needs": ["badges", "kpi"]}, {"type": "유도", "title": "동기화하고 챕터 게이지 채우기", "note": "동기화하지 않은 활동 안내(개인화)", "needs": ["badges", "kpi"]}, {"type": "이야기", "title": "돌아온 날의 한 장면", "note": "서사 한 컷", "needs": ["badges", "kpi"]}, {"type": "현황", "title": "이번 주 다시 나온 활동일 수", "note": "집계만", "needs": ["badges", "kpi"]}, {"type": "유도", "title": "짧게 걷고 동기화하기", "note": "10분 활동과 동기화를 함께 권한다", "needs": ["badges", "kpi"]}, {"type": "큐레이션", "title": "다시 시작하기 좋은 가까운 장소 3곳", "note": "체크인 배지가 붙은 장소 중 가까운 곳", "needs": ["badges", "kpi"]}, {"type": "미션", "title": "이번 주 이틀만 나오기", "note": "주 활동일 조건, 며칠만 나와도 인정", "needs": ["badges", "kpi"]}, {"type": "소개", "title": "쉬어도 잃지 않는 것", "note": "이미 받은 배지와 포인트가 유지된다는 점을 배지 한 개로 보여 준다", "needs": ["badges", "kpi"]}]'::jsonb,
       updated_at = now(),
       updated_by = 'migration-372'
 WHERE pattern_no = 'P38' AND origin = 'seed' AND updated_by IS NULL;

DO $check$
DECLARE v_backup int; v_updated int; v_left int;
BEGIN
  SELECT count(*) INTO v_backup FROM public.ops_patterns_backup_372;
  SELECT count(*) INTO v_updated FROM public.ops_patterns WHERE updated_by = 'migration-372';
  SELECT count(*) INTO v_left FROM public.ops_patterns p
   WHERE p.pattern_no IN ('P21','P22','P24','P25','P36','P38')
     AND (p.name || p.principle || p.user_experience || array_to_string(p.menus, ' ') || p.angles::text) LIKE '%캡슐%';
  IF v_backup <> 6 OR v_updated <> 6 OR v_left <> 0 THEN
    RAISE EXCEPTION '372: 기대와 다르다(백업 %, 갱신 %, «캡슐» 남은 행 %). 전체를 되돌린다', v_backup, v_updated, v_left;
  END IF;
END
$check$;

COMMIT;

-- 되돌림 SQL (백업 표에서 6행의 문장 칸을 되돌린다)
--   BEGIN;
--   UPDATE public.ops_patterns p
--      SET name = b.name, principle = b.principle, user_experience = b.user_experience, menus = b.menus, angles = b.angles,
--          updated_at = b.updated_at, updated_by = b.updated_by
--     FROM public.ops_patterns_backup_372 b
--    WHERE p.pattern_no = b.pattern_no;
--   DROP TABLE public.ops_patterns_backup_372;
--   COMMIT;
