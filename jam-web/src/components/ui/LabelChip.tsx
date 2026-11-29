import React from 'react';
import type { ReactNode, CSSProperties, HTMLAttributes } from 'react';

export interface LabelChipProps extends HTMLAttributes<HTMLSpanElement> {
  /**
   * 색조. `default`(기본)는 `--background-secondary` 채움 + `--foreground` 글자로 기본 `Card`(흰 면) 위에서 쓴다.
   * `inverse`는 `--background-inverse`(어두운 알약) 채움 + `--snow` 글자로 서비스 바탕 위(기사 화면)에서 쓴다. 바탕이 #262626이라 알약(#171717)과의 대비가 낮다 — 기사 화면에서 보며 정한다(티켓 20261129_1406 잔여 이슈).
   */
  tone?: 'default' | 'inverse';
  /**
   * 라벨 글자. `null`/`undefined`/`''`이면 아무것도 그리지 않는다(빈 필이 남지 않게).
   * 영문은 대문자로 보이고(`text-transform: uppercase`) 한글은 영향이 없다.
   */
  children?: ReactNode;
  /** 배치용 클래스(예: flex-col 카드 안에서 `self-start`). 배치는 컴포넌트가 정하지 않는다 */
  className?: string;
  style?: CSSProperties;
}

/** 색조별 배경·글자색. 나머지 모양(12px bold 대문자·padding·radius·lineHeight)은 두 색조가 같다. */
const TONES = {
  default: { background: 'var(--background-secondary)', color: 'var(--foreground)' },
  inverse: { background: 'var(--background-inverse)', color: 'var(--snow)' },
};

/**
 * LabelChip — 카드 좌상단에 놓는 «라벨 필». 티켓 20261001_1204(상위 20260930_1453 b0).
 *
 * 홈 화면 세 곳(`TodayStatusStrip`의 CellLabel · `OnboardingQuestCard`의 Chip ·
 * `TodayCardStack`의 TemplateChip)에 같은 Tailwind 클래스 문자열로 복제돼 있던 마크업을
 * 하나로 합쳤다(티켓 20260927_2235). 인라인 style은 그 클래스를 **계산값 그대로** 옮긴 것이다
 * (`px-2.5`=10px · `py-1.5`=6px, root 16px 기준) — 호출부 렌더가 픽셀 단위로 같아야 해서
 * 여기서 다듬지 않는다. `letterSpacing`·`minHeight`·`nowrap`·그림자는 일부러 넣지 않았다.
 *
 * 왜 기존 컴포넌트가 아닌가: `RarityBadge`는 등급 전용, `BadgeLevelChip`은 Lv.N 필
 * 전용이다.
 *
 * 변형은 `tone` 하나뿐이다(티켓 20261001_1737, 1248). `default`(기본)는 `--background-secondary` 채움 + `--foreground` 글자로
 * 기본 `Card`(흰 면) 위와 사진 위 어두운 막 위에서 쓰고(티켓 20261015_2133: 면을 `--background`에서 올려 흰 카드 위 윤곽을 살렸다),
 * `inverse`는 `--background-inverse`(어두운 알약) 채움 + `--snow` 글자로 서비스 바탕 위(기사 화면)에서 쓴다. 바탕이 #262626이라 알약(#171717)과의 대비가 낮다 — 기사 화면에서 보며 정한다(티켓 20261129_1406 잔여 이슈).
 * 두 색조는 배경·글자색만 다르고 나머지(12px bold 대문자·padding 6px 10px·
 * `--radius-full`·lineHeight 1)는 같다. `size` 변형은 없다.
 * `self-start` 같은 배치는 부모가 flex-col이냐 row 안이냐에 따라 달라지는 호출부 몫이라
 * 컴포넌트에 굳히지 않는다(`className`으로 넘긴다).
 *
 * 비인터랙티브 `<span>` — 터치 대상이 아니다(44px 규칙 비해당). `children`이 비어 있으면
 * 빈 필이 남지 않게 아무것도 그리지 않는다.
 *
 * @summary 카드 좌상단에 붙는 작은 라벨 칩이다. 오늘 현황 줄·정지 안내·획득 이력의 «처음 받은 날»·기사 화면에서 쓴다.
 */
export function LabelChip({ tone = 'default', children, className = '', style = {}, ...rest }: LabelChipProps) {
  if (children == null || children === '') return null;
  return (
    <span
      className={`font-bold ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontSize: 'var(--text-xs)',
        lineHeight: 'var(--text-xs--line-height)',
        textTransform: 'uppercase',
        padding: 'var(--chip-padding)',
        borderRadius: 'var(--radius-full)',
        ...(TONES[tone] ?? TONES.default),
        ...style,
      }}
      {...rest}
    >
      {children}
    </span>
  );
}
